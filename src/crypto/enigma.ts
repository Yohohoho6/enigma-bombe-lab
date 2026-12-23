import {
  ALPHABET_SIZE,
  MAX_PLUGBOARD_PAIRS,
  REFLECTORS,
  ROTORS,
  charToIndex,
  indexToChar,
  mod26,
} from './constants';
import type {
  BatchEncryptResult,
  EnigmaConfig,
  EnigmaStepResult,
  PlugboardPair,
  PositionTriple,
  ReflectorId,
  RotorId,
  RotorTriple,
  SignalTrace,
} from './types';

export function validateRotorOrder(rotorOrder: RotorTriple): void {
  const [left, middle, right] = rotorOrder;
  if (left === middle || left === right || middle === right) {
    throw new Error(`Duplicate rotor IDs are not permitted: ${rotorOrder.join('-')}`);
  }
}

export function validatePlugboardPairs(pairs: PlugboardPair[]): {
  valid: boolean;
  error: string | null;
} {
  if (pairs.length > MAX_PLUGBOARD_PAIRS) {
    return {
      valid: false,
      error: `Plugboard supports at most ${MAX_PLUGBOARD_PAIRS} letter pairs`,
    };
  }

  const used = new Set<string>();
  for (const [rawA, rawB] of pairs) {
    const a = rawA.toUpperCase();
    const b = rawB.toUpperCase();
    if (!/^[A-Z]$/.test(a) || !/^[A-Z]$/.test(b)) {
      return { valid: false, error: `Invalid plugboard letters: ${rawA}-${rawB}` };
    }
    if (a === b) {
      return { valid: false, error: `Self-mapping is not permitted on plugboard: ${a}-${b}` };
    }
    if (used.has(a) || used.has(b)) {
      return { valid: false, error: `Duplicate plugboard assignment involving ${a} or ${b}` };
    }
    used.add(a);
    used.add(b);
  }

  return { valid: true, error: null };
}

export function buildPlugboardMap(pairs: PlugboardPair[]): number[] {
  const validation = validatePlugboardPairs(pairs);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Invalid plugboard configuration');
  }

  const map: number[] = Array.from({ length: ALPHABET_SIZE }, (_, i) => i);
  for (const [rawA, rawB] of pairs) {
    const a = charToIndex(rawA.toUpperCase());
    const b = charToIndex(rawB.toUpperCase());
    map[a] = b;
    map[b] = a;
  }
  return map;
}

export function computeActiveOffsets(
  positions: PositionTriple,
  ringSettings: PositionTriple,
): PositionTriple {
  return [
    mod26(positions[0] - ringSettings[0]),
    mod26(positions[1] - ringSettings[1]),
    mod26(positions[2] - ringSettings[2]),
  ];
}

export function stepRotors(
  positions: PositionTriple,
  rotorOrder: RotorTriple,
): PositionTriple {
  let left = mod26(positions[0]);
  let middle = mod26(positions[1]);
  let right = mod26(positions[2]);

  const middleNotch = ROTORS[rotorOrder[1]].notchIndex;
  const rightNotch = ROTORS[rotorOrder[2]].notchIndex;

  const middleAtNotch = middle === middleNotch;
  const rightAtNotch = right === rightNotch;

  if (middleAtNotch) {
    left = mod26(left + 1);
    middle = mod26(middle + 1);
  } else if (rightAtNotch) {
    middle = mod26(middle + 1);
  }
  right = mod26(right + 1);

  return [left, middle, right];
}

export function stepRotorsN(
  positions: PositionTriple,
  rotorOrder: RotorTriple,
  steps: number,
): PositionTriple {
  let current: PositionTriple = [
    mod26(positions[0]),
    mod26(positions[1]),
    mod26(positions[2]),
  ];
  for (let i = 0; i < steps; i++) {
    current = stepRotors(current, rotorOrder);
  }
  return current;
}

export function passRotorForward(
  signal: number,
  rotorId: RotorId,
  position: number,
  ringSetting: number,
): number {
  const offset = mod26(position - ringSetting);
  const entry = mod26(signal + offset);
  const wired = ROTORS[rotorId].forward[entry] as number;
  return mod26(wired - offset);
}

export function passRotorReverse(
  signal: number,
  rotorId: RotorId,
  position: number,
  ringSetting: number,
): number {
  const offset = mod26(position - ringSetting);
  const entry = mod26(signal + offset);
  const wired = ROTORS[rotorId].reverse[entry] as number;
  return mod26(wired - offset);
}

export function scrambleThroughRotors(
  signal: number,
  rotorOrder: RotorTriple,
  positions: PositionTriple,
  ringSettings: PositionTriple,
  reflector: ReflectorId,
): number {
  let value = passRotorForward(signal, rotorOrder[2], positions[2], ringSettings[2]);
  value = passRotorForward(value, rotorOrder[1], positions[1], ringSettings[1]);
  value = passRotorForward(value, rotorOrder[0], positions[0], ringSettings[0]);
  value = REFLECTORS[reflector].mapping[value] as number;
  value = passRotorReverse(value, rotorOrder[0], positions[0], ringSettings[0]);
  value = passRotorReverse(value, rotorOrder[1], positions[1], ringSettings[1]);
  value = passRotorReverse(value, rotorOrder[2], positions[2], ringSettings[2]);
  return value;
}

export function encryptChar(char: string, config: EnigmaConfig): EnigmaStepResult {
  validateRotorOrder(config.rotorOrder);
  const plugMap = buildPlugboardMap(config.plugboardPairs);

  const upper = char.toUpperCase();
  const inputIdx = charToIndex(upper);
  const positionsBefore: PositionTriple = [
    mod26(config.positions[0]),
    mod26(config.positions[1]),
    mod26(config.positions[2]),
  ];
  const positionsAfter = stepRotors(positionsBefore, config.rotorOrder);
  const activeOffsets = computeActiveOffsets(positionsAfter, config.ringSettings);

  const plugInIdx = plugMap[inputIdx] as number;
  const rFwdIdx = passRotorForward(
    plugInIdx,
    config.rotorOrder[2],
    positionsAfter[2],
    config.ringSettings[2],
  );
  const mFwdIdx = passRotorForward(
    rFwdIdx,
    config.rotorOrder[1],
    positionsAfter[1],
    config.ringSettings[1],
  );
  const lFwdIdx = passRotorForward(
    mFwdIdx,
    config.rotorOrder[0],
    positionsAfter[0],
    config.ringSettings[0],
  );
  const refIdx = REFLECTORS[config.reflector].mapping[lFwdIdx] as number;
  const lRevIdx = passRotorReverse(
    refIdx,
    config.rotorOrder[0],
    positionsAfter[0],
    config.ringSettings[0],
  );
  const mRevIdx = passRotorReverse(
    lRevIdx,
    config.rotorOrder[1],
    positionsAfter[1],
    config.ringSettings[1],
  );
  const rRevIdx = passRotorReverse(
    mRevIdx,
    config.rotorOrder[2],
    positionsAfter[2],
    config.ringSettings[2],
  );
  const plugOutIdx = plugMap[rRevIdx] as number;
  const outputChar = indexToChar(plugOutIdx);

  const trace: SignalTrace = {
    input: upper,
    plugboardIn: indexToChar(plugInIdx),
    rightForward: indexToChar(rFwdIdx),
    middleForward: indexToChar(mFwdIdx),
    leftForward: indexToChar(lFwdIdx),
    reflector: indexToChar(refIdx),
    leftReverse: indexToChar(lRevIdx),
    middleReverse: indexToChar(mRevIdx),
    rightReverse: indexToChar(rRevIdx),
    plugboardOut: outputChar,
    output: outputChar,
    positionsBefore,
    positionsAfter,
    activeOffsets,
  };

  return {
    outputChar,
    nextPositions: positionsAfter,
    trace,
  };
}

export function encryptText(text: string, config: EnigmaConfig): BatchEncryptResult {
  validateRotorOrder(config.rotorOrder);
  const plugMap = buildPlugboardMap(config.plugboardPairs);
  const nonAlphaMode = config.nonAlphaMode ?? 'ignore';

  let currentPositions: PositionTriple = [
    mod26(config.positions[0]),
    mod26(config.positions[1]),
    mod26(config.positions[2]),
  ];
  const traces: SignalTrace[] = [];
  let output = '';

  for (let i = 0; i < text.length; i++) {
    const rawChar = text[i] as string;
    const upper = rawChar.toUpperCase();
    const code = upper.charCodeAt(0) - 65;

    if (code < 0 || code >= ALPHABET_SIZE) {
      if (nonAlphaMode === 'passthrough') {
        output += rawChar;
      }
      continue;
    }

    const positionsBefore: PositionTriple = [
      currentPositions[0],
      currentPositions[1],
      currentPositions[2],
    ];
    const positionsAfter = stepRotors(positionsBefore, config.rotorOrder);
    const activeOffsets = computeActiveOffsets(positionsAfter, config.ringSettings);

    const plugInIdx = plugMap[code] as number;
    const rFwdIdx = passRotorForward(
      plugInIdx,
      config.rotorOrder[2],
      positionsAfter[2],
      config.ringSettings[2],
    );
    const mFwdIdx = passRotorForward(
      rFwdIdx,
      config.rotorOrder[1],
      positionsAfter[1],
      config.ringSettings[1],
    );
    const lFwdIdx = passRotorForward(
      mFwdIdx,
      config.rotorOrder[0],
      positionsAfter[0],
      config.ringSettings[0],
    );
    const refIdx = REFLECTORS[config.reflector].mapping[lFwdIdx] as number;
    const lRevIdx = passRotorReverse(
      refIdx,
      config.rotorOrder[0],
      positionsAfter[0],
      config.ringSettings[0],
    );
    const mRevIdx = passRotorReverse(
      lRevIdx,
      config.rotorOrder[1],
      positionsAfter[1],
      config.ringSettings[1],
    );
    const rRevIdx = passRotorReverse(
      mRevIdx,
      config.rotorOrder[2],
      positionsAfter[2],
      config.ringSettings[2],
    );
    const plugOutIdx = plugMap[rRevIdx] as number;
    const outputChar = indexToChar(plugOutIdx);

    traces.push({
      input: upper,
      plugboardIn: indexToChar(plugInIdx),
      rightForward: indexToChar(rFwdIdx),
      middleForward: indexToChar(mFwdIdx),
      leftForward: indexToChar(lFwdIdx),
      reflector: indexToChar(refIdx),
      leftReverse: indexToChar(lRevIdx),
      middleReverse: indexToChar(mRevIdx),
      rightReverse: indexToChar(rRevIdx),
      plugboardOut: outputChar,
      output: outputChar,
      positionsBefore,
      positionsAfter,
      activeOffsets,
    });

    currentPositions = positionsAfter;
    output += outputChar;
  }

  return {
    output,
    finalPositions: currentPositions,
    traces,
  };
}
