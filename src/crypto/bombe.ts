import {
  ALPHABET_SIZE,
  MAX_PLUGBOARD_PAIRS,
  POSITIONS_PER_ORDER,
  indexToChar,
  mod26,
  positionsToKey,
} from './constants';
import {
  computeActiveOffsets,
  encryptText,
  scrambleThroughRotors,
  stepRotors,
  validateRotorOrder,
} from './enigma';
import { buildMenuGraph } from './menuBuilder';
import type {
  BombeEvaluationResult,
  BombeProgress,
  BombeStop,
  BombeStopDetectionMode,
  BombeSweepConfig,
  BombeSweepResult,
  MenuGraph,
  PlugboardPair,
  PositionTriple,
  ReflectorId,
  RotorTriple,
} from './types';

export function indexToPositions(index: number): PositionTriple {
  const clamped = ((index % POSITIONS_PER_ORDER) + POSITIONS_PER_ORDER) % POSITIONS_PER_ORDER;
  const left = Math.floor(clamped / 676);
  const middle = Math.floor((clamped % 676) / 26);
  const right = clamped % 26;
  return [left, middle, right];
}

export function positionsToIndex(positions: PositionTriple): number {
  return mod26(positions[0]) * 676 + mod26(positions[1]) * 26 + mod26(positions[2]);
}

interface CompiledEdge {
  from: number;
  to: number;
  table: Uint8Array;
}

function buildCompiledEdges(
  menu: MenuGraph,
  rotorOrder: RotorTriple,
  startPositions: PositionTriple,
  ringSettings: PositionTriple,
  reflector: ReflectorId,
): { compiledEdges: CompiledEdge[]; middleTurnoverInWindow: boolean } {
  const maxStep = menu.offset + menu.crib.length;
  const stepPositions: PositionTriple[] = new Array<PositionTriple>(maxStep + 1);
  stepPositions[0] = [
    mod26(startPositions[0]),
    mod26(startPositions[1]),
    mod26(startPositions[2]),
  ];

  for (let s = 1; s <= maxStep; s++) {
    stepPositions[s] = stepRotors(stepPositions[s - 1] as PositionTriple, rotorOrder);
  }

  const firstWindowPos = stepPositions[menu.offset + 1] as PositionTriple;
  const lastWindowPos = stepPositions[maxStep] as PositionTriple;
  const middleTurnoverInWindow = firstWindowPos[1] !== lastWindowPos[1];

  const compiledEdges: CompiledEdge[] = menu.edges.map((edge) => {
    const pos = stepPositions[edge.stepOffset] as PositionTriple;
    const table = new Uint8Array(ALPHABET_SIZE);
    for (let c = 0; c < ALPHABET_SIZE; c++) {
      table[c] = scrambleThroughRotors(c, rotorOrder, pos, ringSettings, reflector);
    }
    return {
      from: edge.from,
      to: edge.to,
      table,
    };
  });

  return { compiledEdges, middleTurnoverInWindow };
}

function propagateHypothesis(
  testRegister: number,
  seedValue: number,
  adjByNode: CompiledEdge[][],
  energized: Uint8Array,
  queue: Int32Array,
): number {
  energized.fill(0);
  let head = 0;
  let tail = 0;

  const enqueue = (wire: number, val: number) => {
    const cellA = wire * ALPHABET_SIZE + val;
    if (energized[cellA] === 0) {
      energized[cellA] = 1;
      queue[tail++] = cellA;
    }
    const cellB = val * ALPHABET_SIZE + wire;
    if (energized[cellB] === 0) {
      energized[cellB] = 1;
      queue[tail++] = cellB;
    }
  };

  enqueue(testRegister, seedValue);

  while (head < tail) {
    const cell = queue[head++] as number;
    const wire = Math.floor(cell / ALPHABET_SIZE);
    const val = cell % ALPHABET_SIZE;
    const incident = adjByNode[wire];
    if (!incident) continue;

    for (let i = 0; i < incident.length; i++) {
      const edge = incident[i] as CompiledEdge;
      const otherWire = edge.from === wire ? edge.to : edge.from;
      const mappedVal = edge.table[val] as number;
      enqueue(otherWire, mappedVal);
    }
  }

  let regCount = 0;
  const regBase = testRegister * ALPHABET_SIZE;
  for (let v = 0; v < ALPHABET_SIZE; v++) {
    if (energized[regBase + v] === 1) {
      regCount++;
    }
  }
  return regCount;
}

function extractConsistentStecker(
  energized: Uint8Array,
): { pairs: PlugboardPair[]; selfSteckered: string[] } | null {
  const pairs: PlugboardPair[] = [];
  const selfSteckered: string[] = [];

  for (let wire = 0; wire < ALPHABET_SIZE; wire++) {
    let count = 0;
    let partner = -1;
    const base = wire * ALPHABET_SIZE;

    for (let val = 0; val < ALPHABET_SIZE; val++) {
      if (energized[base + val] === 1) {
        count++;
        partner = val;
      }
    }

    if (count > 1) {
      return null;
    }

    if (count === 1) {
      if (partner === wire) {
        selfSteckered.push(indexToChar(wire));
      } else if (wire < partner) {
        pairs.push([indexToChar(wire), indexToChar(partner)]);
      }
    }
  }

  if (pairs.length > MAX_PLUGBOARD_PAIRS) {
    return null;
  }

  return { pairs, selfSteckered };
}

export function evaluatePosition(
  menu: MenuGraph,
  rotorOrder: RotorTriple,
  startPositions: PositionTriple,
  ringSettings: PositionTriple,
  reflector: ReflectorId,
): BombeEvaluationResult {
  validateRotorOrder(rotorOrder);

  const { compiledEdges, middleTurnoverInWindow } = buildCompiledEdges(
    menu,
    rotorOrder,
    startPositions,
    ringSettings,
    reflector,
  );

  const adjByNode: CompiledEdge[][] = Array.from({ length: ALPHABET_SIZE }, () => []);
  for (const edge of compiledEdges) {
    adjByNode[edge.from]?.push(edge);
    adjByNode[edge.to]?.push(edge);
  }

  const energized = new Uint8Array(ALPHABET_SIZE * ALPHABET_SIZE);
  const queue = new Int32Array(ALPHABET_SIZE * ALPHABET_SIZE);
  const visitedRegisterVals = new Uint8Array(ALPHABET_SIZE);
  let contradictions = 0;

  const finalizeStop = (
    partnerIndex: number,
    detectionMode: BombeStopDetectionMode,
  ): BombeStop | null => {
    const cleanCount = propagateHypothesis(
      menu.testRegister,
      partnerIndex,
      adjByNode,
      energized,
      queue,
    );
    if (cleanCount !== 1) {
      return null;
    }

    const extracted = extractConsistentStecker(energized);
    if (!extracted) {
      return null;
    }

    const effectiveCorePositions = computeActiveOffsets(startPositions, ringSettings);
    const decodedPreview = encryptText(menu.ciphertext, {
      rotorOrder,
      ringSettings,
      positions: startPositions,
      reflector,
      plugboardPairs: extracted.pairs,
      nonAlphaMode: 'ignore',
    }).output;

    return {
      rotorOrder: [...rotorOrder] as RotorTriple,
      startPositions: [
        mod26(startPositions[0]),
        mod26(startPositions[1]),
        mod26(startPositions[2]),
      ],
      startKey: positionsToKey(startPositions),
      ringSettings: [
        mod26(ringSettings[0]),
        mod26(ringSettings[1]),
        mod26(ringSettings[2]),
      ],
      effectiveCorePositions,
      effectiveCoreKey: positionsToKey(effectiveCorePositions),
      reflector,
      testRegister: menu.testRegisterLetter,
      registerPartner: indexToChar(partnerIndex),
      deducedPlugboard: extracted.pairs,
      selfSteckered: extracted.selfSteckered,
      middleTurnoverInWindow,
      turnoverMode: 'modeled',
      detectionMode,
      decodedPreview,
    };
  };

  for (let seed = 0; seed < ALPHABET_SIZE; seed++) {
    if (visitedRegisterVals[seed] === 1) continue;

    const regCount = propagateHypothesis(
      menu.testRegister,
      seed,
      adjByNode,
      energized,
      queue,
    );

    if (regCount === ALPHABET_SIZE) {
      return { stop: null, contradictions: contradictions + 1 };
    }

    if (regCount === ALPHABET_SIZE - 1) {
      const regBase = menu.testRegister * ALPHABET_SIZE;
      let complementVal = -1;
      for (let v = 0; v < ALPHABET_SIZE; v++) {
        if (energized[regBase + v] === 0) {
          complementVal = v;
          break;
        }
      }
      if (complementVal >= 0) {
        const stop = finalizeStop(complementVal, 'complement');
        if (stop) {
          return { stop, contradictions };
        }
      }
      return { stop: null, contradictions: contradictions + 1 };
    }

    const regBase = menu.testRegister * ALPHABET_SIZE;
    for (let v = 0; v < ALPHABET_SIZE; v++) {
      if (energized[regBase + v] === 1) {
        visitedRegisterVals[v] = 1;
      }
    }

    if (regCount === 1) {
      const stop = finalizeStop(seed, 'direct');
      if (stop) {
        return { stop, contradictions };
      }
      contradictions++;
    } else {
      contradictions++;
    }
  }

  return { stop: null, contradictions };
}

export function computeBankOutput(
  ciphertext: string,
  offset: number,
  cribLength: number,
  rotorOrder: RotorTriple,
  startPositions: PositionTriple,
  ringSettings: PositionTriple,
  reflector: ReflectorId,
  plugboardPairs: PlugboardPair[] = [],
): string {
  const slice = ciphertext.slice(0, offset + cribLength);
  const decoded = encryptText(slice, {
    rotorOrder,
    ringSettings,
    positions: startPositions,
    reflector,
    plugboardPairs,
    nonAlphaMode: 'ignore',
  }).output;
  return decoded.slice(offset);
}

export function sweepBombe(
  config: BombeSweepConfig,
  onProgress?: (progress: BombeProgress) => void,
): BombeSweepResult {
  const menu = buildMenuGraph(config.ciphertext, config.crib, config.offset);
  const total = config.rotorOrders.length * POSITIONS_PER_ORDER;
  const maxStops = config.maxStops ?? 64;
  const stops: BombeStop[] = [];
  let tested = 0;
  let eliminated = 0;
  const startedAt = Date.now();

  for (const rotorOrder of config.rotorOrders) {
    for (let posIndex = 0; posIndex < POSITIONS_PER_ORDER; posIndex++) {
      const startPositions = indexToPositions(posIndex);
      const result = evaluatePosition(
        menu,
        rotorOrder,
        startPositions,
        config.ringSettings,
        config.reflector,
      );
      tested++;

      if (result.stop) {
        stops.push(result.stop);
      } else {
        eliminated++;
      }

      if (onProgress && (tested % 512 === 0 || tested === total)) {
        const elapsedMs = Date.now() - startedAt;
        const rate = tested > 0 ? elapsedMs / tested : 0;
        const etaMs = Math.max(0, Math.round(rate * (total - tested)));
        onProgress({
          tested,
          total,
          eliminated,
          stopsFound: stops.length,
          currentRotorOrder: rotorOrder,
          currentPositions: startPositions,
          currentKey: positionsToKey(startPositions),
          currentBankOutput: computeBankOutput(
            menu.ciphertext,
            menu.offset,
            menu.crib.length,
            rotorOrder,
            startPositions,
            config.ringSettings,
            config.reflector,
            result.stop?.deducedPlugboard ?? [],
          ),
          percent: total > 0 ? (tested / total) * 100 : 100,
          elapsedMs,
          etaMs,
        });
      }

      if (stops.length >= maxStops) {
        return { stops, tested, eliminated };
      }
    }
  }

  return { stops, tested, eliminated };
}
