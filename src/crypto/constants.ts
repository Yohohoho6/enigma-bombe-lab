import type {
  PositionTriple,
  ReflectorId,
  ReflectorSpec,
  RotorId,
  RotorSpec,
  RotorTriple,
} from './types';

export const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const ALPHABET_SIZE = 26;
export const MAX_PLUGBOARD_PAIRS = 10;
export const POSITIONS_PER_ORDER = 17576;

export const QWERTZ_ROWS: readonly (readonly string[])[] = [
  ['Q', 'W', 'E', 'R', 'T', 'Z', 'U', 'I', 'O'],
  ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K'],
  ['P', 'Y', 'X', 'C', 'V', 'B', 'N', 'M', 'L'],
];

export const ROTOR_IDS: readonly RotorId[] = ['I', 'II', 'III', 'IV', 'V'];
export const REFLECTOR_IDS: readonly ReflectorId[] = ['UKW-B', 'UKW-C'];

export function mod26(value: number): number {
  return ((value % ALPHABET_SIZE) + ALPHABET_SIZE) % ALPHABET_SIZE;
}

export function charToIndex(char: string): number {
  const code = char.charCodeAt(0) - 65;
  if (code < 0 || code >= ALPHABET_SIZE) {
    throw new Error(`Invalid alphabet character: ${char}`);
  }
  return code;
}

export function indexToChar(index: number): string {
  return ALPHABET[mod26(index)] as string;
}

export function positionsToKey(positions: PositionTriple): string {
  return `${indexToChar(positions[0])}${indexToChar(positions[1])}${indexToChar(positions[2])}`;
}

export function keyToPositions(key: string): PositionTriple {
  const clean = key.toUpperCase().replace(/[^A-Z]/g, '');
  if (clean.length !== 3) {
    throw new Error(`Rotor key must be exactly 3 letters A-Z, received: ${key}`);
  }
  return [
    charToIndex(clean[0] as string),
    charToIndex(clean[1] as string),
    charToIndex(clean[2] as string),
  ];
}

function buildRotorSpec(id: RotorId, wiring: string, notch: string): RotorSpec {
  const forward: number[] = new Array<number>(ALPHABET_SIZE);
  const reverse: number[] = new Array<number>(ALPHABET_SIZE);

  for (let i = 0; i < ALPHABET_SIZE; i++) {
    const outIdx = charToIndex(wiring[i] as string);
    forward[i] = outIdx;
    reverse[outIdx] = i;
  }

  return {
    id,
    wiring,
    notch,
    notchIndex: charToIndex(notch),
    forward,
    reverse,
  };
}

function buildReflectorSpec(id: ReflectorId, wiring: string): ReflectorSpec {
  const mapping: number[] = new Array<number>(ALPHABET_SIZE);
  for (let i = 0; i < ALPHABET_SIZE; i++) {
    mapping[i] = charToIndex(wiring[i] as string);
  }
  return { id, wiring, mapping };
}

export const ROTORS: Record<RotorId, RotorSpec> = {
  I: buildRotorSpec('I', 'EKMFLGDQVZNTOWYHXUSPAIBRCJ', 'Q'),
  II: buildRotorSpec('II', 'AJDKSIRUXBLHWTMCQGZNPYFVOE', 'E'),
  III: buildRotorSpec('III', 'BDFHJLCPRTXVZNYEIWGAKMUSQO', 'V'),
  IV: buildRotorSpec('IV', 'ESOVPZJAYQUIRHXLNFTGKDCMWB', 'J'),
  V: buildRotorSpec('V', 'VZBRGITYUPSDNHLXAWMJQOFECK', 'Z'),
};

export const REFLECTORS: Record<ReflectorId, ReflectorSpec> = {
  'UKW-B': buildReflectorSpec('UKW-B', 'YRUHQSLDPXNGOKMIEBFZCWVJAT'),
  'UKW-C': buildReflectorSpec('UKW-C', 'FVPJIAOYEDRZXWGCTKUQSBNMHL'),
};

function generateAllRotorOrders(): RotorTriple[] {
  const orders: RotorTriple[] = [];
  for (const left of ROTOR_IDS) {
    for (const middle of ROTOR_IDS) {
      if (middle === left) continue;
      for (const right of ROTOR_IDS) {
        if (right === left || right === middle) continue;
        orders.push([left, middle, right]);
      }
    }
  }
  return orders;
}

export const ALL_ROTOR_ORDERS: readonly RotorTriple[] = generateAllRotorOrders();
