import { describe, expect, it } from 'vitest';
import {
  ALPHABET,
  ALL_ROTOR_ORDERS,
  REFLECTORS,
  REFLECTOR_IDS,
  ROTORS,
  ROTOR_IDS,
  keyToPositions,
  positionsToKey,
} from '../crypto/constants';
import {
  buildPlugboardMap,
  encryptChar,
  encryptText,
  stepRotors,
  validatePlugboardPairs,
  validateRotorOrder,
} from '../crypto/enigma';
import type { EnigmaConfig, PlugboardPair, PositionTriple, RotorTriple } from '../crypto/types';

describe('Enigma M3 historical tables & structural invariants', () => {
  it('defines 5 rotors each with 26 unique A-Z letters and valid notches', () => {
    expect(ROTOR_IDS).toEqual(['I', 'II', 'III', 'IV', 'V']);
    for (const id of ROTOR_IDS) {
      const rotor = ROTORS[id];
      expect(rotor.wiring).toHaveLength(26);
      expect(new Set(rotor.wiring.split('')).size).toBe(26);
      expect(ALPHABET.includes(rotor.notch)).toBe(true);
      for (let i = 0; i < 26; i++) {
        const fwd = rotor.forward[i] as number;
        expect(rotor.reverse[fwd]).toBe(i);
      }
    }
  });

  it('defines UKW-B and UKW-C as involutions with 26 unique letters and zero fixed points', () => {
    expect(REFLECTOR_IDS).toEqual(['UKW-B', 'UKW-C']);
    for (const id of REFLECTOR_IDS) {
      const ref = REFLECTORS[id];
      expect(ref.wiring).toHaveLength(26);
      expect(new Set(ref.wiring.split('')).size).toBe(26);
      for (let i = 0; i < 26; i++) {
        const mapped = ref.mapping[i] as number;
        expect(mapped).not.toBe(i);
        expect(ref.mapping[mapped]).toBe(i);
      }
    }
  });

  it('enumerates all 60 distinct 3-rotor permutations from I-V', () => {
    expect(ALL_ROTOR_ORDERS).toHaveLength(60);
    for (const order of ALL_ROTOR_ORDERS) {
      expect(new Set(order).size).toBe(3);
    }
  });

  it('rejects duplicate rotor IDs and invalid plugboard assignments', () => {
    expect(() => validateRotorOrder(['I', 'I', 'III'])).toThrow();
    expect(() => validateRotorOrder(['II', 'IV', 'II'])).toThrow();
    expect(validatePlugboardPairs([['A', 'A']]).valid).toBe(false);
    expect(validatePlugboardPairs([['A', 'B'], ['B', 'C']]).valid).toBe(false);
    expect(
      validatePlugboardPairs([
        ['A', 'B'],
        ['C', 'D'],
        ['E', 'F'],
        ['G', 'H'],
        ['I', 'J'],
        ['K', 'L'],
        ['M', 'N'],
        ['O', 'P'],
        ['Q', 'R'],
        ['S', 'T'],
        ['U', 'V'],
      ]).valid,
    ).toBe(false);

    const map = buildPlugboardMap([
      ['A', 'M'],
      ['F', 'I'],
    ]);
    expect(map[0]).toBe(12);
    expect(map[12]).toBe(0);
    expect(map[5]).toBe(8);
    expect(map[8]).toBe(5);
  });
});

describe('Enigma M3 historical test vectors & mechanics', () => {
  it('encrypts AAAAA -> BDZGO with I-II-III, UKW-B, rings AAA, start AAA, no plugboard', () => {
    const config: EnigmaConfig = {
      rotorOrder: ['I', 'II', 'III'],
      ringSettings: [0, 0, 0],
      positions: [0, 0, 0],
      reflector: 'UKW-B',
      plugboardPairs: [],
    };
    const result = encryptText('AAAAA', config);
    expect(result.output).toBe('BDZGO');
    expect(positionsToKey(result.finalPositions)).toBe('AAF');
  });

  it('implements the double-stepping anomaly ADU -> ADV -> AEW -> BFX for I-II-III', () => {
    const order: RotorTriple = ['I', 'II', 'III'];
    const p0 = keyToPositions('ADU');
    const p1 = stepRotors(p0, order);
    const p2 = stepRotors(p1, order);
    const p3 = stepRotors(p2, order);

    expect(positionsToKey(p1)).toBe('ADV');
    expect(positionsToKey(p2)).toBe('AEW');
    expect(positionsToKey(p3)).toBe('BFX');
  });

  it('returns a complete 11-stage electrical signal trace with active offsets', () => {
    const step = encryptChar('A', {
      rotorOrder: ['I', 'II', 'III'],
      ringSettings: keyToPositions('BDR'),
      positions: keyToPositions('KDO'),
      reflector: 'UKW-B',
      plugboardPairs: [
        ['A', 'M'],
        ['G', 'L'],
      ],
    });

    expect(step.trace.input).toBe('A');
    expect(step.trace.plugboardIn).toBe('M');
    expect(step.trace.output).toBe(step.outputChar);
    expect(step.trace.plugboardOut).toBe(step.outputChar);
    expect(step.outputChar).not.toBe('A');
    expect(positionsToKey(step.trace.positionsBefore)).toBe('KDO');
    expect(positionsToKey(step.trace.positionsAfter)).toBe('KDP');
    expect(step.trace.activeOffsets).toEqual([
      (10 - 1 + 26) % 26,
      (3 - 3 + 26) % 26,
      (15 - 17 + 26) % 26,
    ]);
  });

  it('preserves strict reciprocity across multi-sentence messages with rings and plugboard pairs', () => {
    const cases: {
      message: string;
      rotorOrder: RotorTriple;
      ringSettings: PositionTriple;
      positions: PositionTriple;
      reflector: 'UKW-B' | 'UKW-C';
      plugboardPairs: PlugboardPair[];
      nonAlphaMode: 'ignore' | 'passthrough';
    }[] = [
      {
        message:
          'WETTERBERICHT NORDSEE. WIND STAERKE FUENF AUS NORDWEST. BAROMETER FALLEND.',
        rotorOrder: ['III', 'I', 'V'],
        ringSettings: keyToPositions('FKR'),
        positions: keyToPositions('QWE'),
        reflector: 'UKW-B',
        plugboardPairs: [
          ['A', 'M'],
          ['F', 'I'],
          ['N', 'V'],
          ['P', 'S'],
          ['T', 'U'],
          ['W', 'Z'],
        ],
        nonAlphaMode: 'passthrough',
      },
      {
        message:
          'OBERKOMMANDO DER WEHRMACHT. ALL STATIONS REPORT STATUS AT ZERO SIX HUNDRED HOURS.',
        rotorOrder: ['IV', 'II', 'I'],
        ringSettings: keyToPositions('ZQX'),
        positions: keyToPositions('ADU'),
        reflector: 'UKW-C',
        plugboardPairs: [
          ['B', 'Q'],
          ['C', 'R'],
          ['D', 'I'],
          ['E', 'J'],
          ['K', 'W'],
          ['M', 'T'],
          ['O', 'S'],
          ['P', 'X'],
          ['U', 'Z'],
          ['G', 'H'],
        ],
        nonAlphaMode: 'ignore',
      },
    ];

    for (const c of cases) {
      const cfg: EnigmaConfig = {
        rotorOrder: c.rotorOrder,
        ringSettings: c.ringSettings,
        positions: c.positions,
        reflector: c.reflector,
        plugboardPairs: c.plugboardPairs,
        nonAlphaMode: c.nonAlphaMode,
      };
      const encrypted = encryptText(c.message, cfg);
      const decrypted = encryptText(encrypted.output, cfg);

      const expectedPlain =
        c.nonAlphaMode === 'passthrough'
          ? c.message.toUpperCase()
          : c.message.toUpperCase().replace(/[^A-Z]/g, '');

      expect(decrypted.output).toBe(expectedPlain);
      expect(encrypted.output).not.toBe(expectedPlain);
    }
  });

  it('never encrypts any letter to itself across 10,000+ characters', () => {
    const length = 10400;
    let seed = 1337;
    let plaintext = '';
    for (let i = 0; i < length; i++) {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      plaintext += ALPHABET[seed % 26] as string;
    }

    const encrypted = encryptText(plaintext, {
      rotorOrder: ['II', 'IV', 'V'],
      ringSettings: keyToPositions('MNO'),
      positions: keyToPositions('JEV'),
      reflector: 'UKW-B',
      plugboardPairs: [
        ['A', 'Z'],
        ['C', 'K'],
        ['D', 'P'],
        ['E', 'R'],
        ['G', 'T'],
        ['H', 'Y'],
      ],
      nonAlphaMode: 'ignore',
    });

    expect(encrypted.output).toHaveLength(length);
    for (let i = 0; i < length; i++) {
      expect(encrypted.output[i]).not.toBe(plaintext[i]);
    }
  });
});
