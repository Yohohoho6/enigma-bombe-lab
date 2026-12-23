import { keyToPositions } from './constants';
import { encryptText } from './enigma';
import type { ChallengePreset, PlugboardPair, RotorTriple } from './types';

interface RawPreset {
  id: string;
  title: string;
  difficulty: 'Easy' | 'Medium';
  description: string;
  rotorOrder: RotorTriple;
  ringKey: string;
  startKey: string;
  reflector: 'UKW-B' | 'UKW-C';
  plugboardPairs: PlugboardPair[];
  crib: string;
  offset: number;
  plaintext: string;
}

const RAW_PRESETS: readonly RawPreset[] = [
  {
    id: 'hut8-weather',
    title: 'Hut 8 Weather',
    difficulty: 'Easy',
    description: 'Single-order North Sea weather dispatch, no plugboard pairs',
    rotorOrder: ['I', 'II', 'III'],
    ringKey: 'AAA',
    startKey: 'QWE',
    reflector: 'UKW-B',
    plugboardPairs: [],
    crib: 'WETTERBERICHT',
    offset: 0,
    plaintext: 'WETTERBERICHTNORDSEEWINDSTAERKEFUENF',
  },
  {
    id: 'imitation-game',
    title: 'Imitation Game',
    difficulty: 'Medium',
    description: 'Active Steckerbrett pairs with offset crib across Hut 8 intercept',
    rotorOrder: ['II', 'I', 'III'],
    ringKey: 'AAA',
    startKey: 'BLT',
    reflector: 'UKW-B',
    plugboardPairs: [
      ['A', 'M'],
      ['F', 'I'],
      ['N', 'V'],
      ['P', 'S'],
      ['T', 'U'],
      ['W', 'Z'],
    ],
    crib: 'WETTERBERICHTNORDSEE',
    offset: 5,
    plaintext: 'ALPHAWETTERBERICHTNORDSEETURINGBOMBE',
  },
  {
    id: 'berlin-dispatch',
    title: 'Berlin Dispatch',
    difficulty: 'Medium',
    description: 'Steckered intercept with non-trivial rotor order and offset crib',
    rotorOrder: ['III', 'II', 'I'],
    ringKey: 'AAA',
    startKey: 'KDO',
    reflector: 'UKW-B',
    plugboardPairs: [
      ['B', 'Q'],
      ['E', 'J'],
      ['R', 'T'],
      ['W', 'X'],
    ],
    crib: 'OBERKOMMANDODERWEHRMACHT',
    offset: 4,
    plaintext: 'FUNKOBERKOMMANDODERWEHRMACHTBERLIN',
  },
];

export const CHALLENGE_PRESETS: readonly ChallengePreset[] = RAW_PRESETS.map((raw) => {
  const ringSettings = keyToPositions(raw.ringKey);
  const startPositions = keyToPositions(raw.startKey);
  const ciphertext = encryptText(raw.plaintext, {
    rotorOrder: raw.rotorOrder,
    ringSettings,
    positions: startPositions,
    reflector: raw.reflector,
    plugboardPairs: raw.plugboardPairs,
    nonAlphaMode: 'ignore',
  }).output;

  return {
    id: raw.id,
    title: raw.title,
    difficulty: raw.difficulty,
    description: raw.description,
    rotorOrder: raw.rotorOrder,
    ringSettings,
    startPositions,
    startKey: raw.startKey,
    reflector: raw.reflector,
    plugboardPairs: raw.plugboardPairs,
    crib: raw.crib,
    offset: raw.offset,
    plaintext: raw.plaintext,
    ciphertext,
  };
});
