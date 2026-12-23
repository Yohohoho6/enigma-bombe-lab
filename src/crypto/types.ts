export type RotorId = 'I' | 'II' | 'III' | 'IV' | 'V';

export type ReflectorId = 'UKW-B' | 'UKW-C';

export type RotorTriple = [RotorId, RotorId, RotorId];

export type PositionTriple = [number, number, number];

export type PlugboardPair = [string, string];

export type NonAlphaMode = 'ignore' | 'passthrough';

export interface RotorSpec {
  readonly id: RotorId;
  readonly wiring: string;
  readonly notch: string;
  readonly notchIndex: number;
  readonly forward: readonly number[];
  readonly reverse: readonly number[];
}

export interface ReflectorSpec {
  readonly id: ReflectorId;
  readonly wiring: string;
  readonly mapping: readonly number[];
}

export interface EnigmaConfig {
  rotorOrder: RotorTriple;
  ringSettings: PositionTriple;
  positions: PositionTriple;
  reflector: ReflectorId;
  plugboardPairs: PlugboardPair[];
  nonAlphaMode?: NonAlphaMode;
}

export interface SignalTrace {
  input: string;
  plugboardIn: string;
  rightForward: string;
  middleForward: string;
  leftForward: string;
  reflector: string;
  leftReverse: string;
  middleReverse: string;
  rightReverse: string;
  plugboardOut: string;
  output: string;
  positionsBefore: PositionTriple;
  positionsAfter: PositionTriple;
  activeOffsets: PositionTriple;
}

export interface EnigmaStepResult {
  outputChar: string;
  nextPositions: PositionTriple;
  trace: SignalTrace;
}

export interface BatchEncryptResult {
  output: string;
  finalPositions: PositionTriple;
  traces: SignalTrace[];
}

export interface CribAlignmentPair {
  index: number;
  cipherChar: string;
  cribChar: string;
  clash: boolean;
}

export interface CribAlignment {
  offset: number;
  valid: boolean;
  clashes: number[];
  pairs: CribAlignmentPair[];
}

export interface MenuEdge {
  from: number;
  to: number;
  fromChar: string;
  toChar: string;
  stepOffset: number;
  cribIndex: number;
}

export interface MenuLoop {
  nodes: number[];
  letters: string[];
  edgeIndices: number[];
}

export interface MenuGraph {
  ciphertext: string;
  crib: string;
  offset: number;
  nodes: number[];
  nodeLetters: string[];
  edges: MenuEdge[];
  adjacency: Record<number, number[]>;
  degrees: Record<number, number>;
  loops: MenuLoop[];
  testRegister: number;
  testRegisterLetter: string;
}

export type BombeSpeed = 'step' | 'slow' | 'fast' | 'max';

export type BombeStopDetectionMode = 'direct' | 'complement';

export interface BombeStop {
  rotorOrder: RotorTriple;
  startPositions: PositionTriple;
  startKey: string;
  ringSettings: PositionTriple;
  effectiveCorePositions: PositionTriple;
  effectiveCoreKey: string;
  reflector: ReflectorId;
  testRegister: string;
  registerPartner: string;
  deducedPlugboard: PlugboardPair[];
  selfSteckered: string[];
  middleTurnoverInWindow: boolean;
  turnoverMode: 'modeled' | 'ignored';
  detectionMode: BombeStopDetectionMode;
  decodedPreview: string;
}

export interface BombeEvaluationResult {
  stop: BombeStop | null;
  contradictions: number;
}

export interface BombeSweepConfig {
  ciphertext: string;
  crib: string;
  offset: number;
  rotorOrders: RotorTriple[];
  ringSettings: PositionTriple;
  reflector: ReflectorId;
  maxStops?: number;
}

export interface BombeProgress {
  tested: number;
  total: number;
  eliminated: number;
  stopsFound: number;
  currentRotorOrder: RotorTriple;
  currentPositions: PositionTriple;
  currentKey: string;
  currentBankOutput: string;
  percent: number;
  elapsedMs: number;
  etaMs: number;
}

export interface BombeSweepResult {
  stops: BombeStop[];
  tested: number;
  eliminated: number;
}

export type BombeWorkerCommand =
  | { type: 'start'; config: BombeSweepConfig; speed: BombeSpeed }
  | { type: 'pause' }
  | { type: 'resume' }
  | { type: 'step' }
  | { type: 'setSpeed'; speed: BombeSpeed }
  | { type: 'cancel' };

export type BombeWorkerEvent =
  | { type: 'progress'; progress: BombeProgress }
  | { type: 'stopFound'; stop: BombeStop; progress: BombeProgress }
  | { type: 'complete'; stops: BombeStop[]; progress: BombeProgress }
  | { type: 'paused'; progress: BombeProgress }
  | { type: 'cancelled'; progress: BombeProgress }
  | { type: 'error'; message: string };

export interface ChallengePreset {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium' | 'Custom';
  description: string;
  rotorOrder: RotorTriple;
  ringSettings: PositionTriple;
  startPositions: PositionTriple;
  startKey: string;
  reflector: ReflectorId;
  plugboardPairs: PlugboardPair[];
  crib: string;
  offset: number;
  plaintext: string;
  ciphertext: string;
}
