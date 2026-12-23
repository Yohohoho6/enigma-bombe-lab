import { describe, expect, it } from 'vitest';
import { keyToPositions } from '../crypto/constants';
import { encryptText } from '../crypto/enigma';
import { buildMenuGraph, findValidCribOffsets, validateCribAlignment } from '../crypto/menuBuilder';
import { evaluatePosition, sweepBombe } from '../crypto/bombe';
import type { PlugboardPair, RotorTriple } from '../crypto/types';

describe('Crib alignment validator and menu builder', () => {
  it('rejects every offset where ciphertext[i] === crib[i]', () => {
    const ciphertext = 'ABCDEFGHWETTERXYZAB';
    const crib = 'WETTER';
    const validOffsets = findValidCribOffsets(ciphertext, crib);

    for (let offset = 0; offset <= ciphertext.length - crib.length; offset++) {
      let hasClash = false;
      for (let i = 0; i < crib.length; i++) {
        if (ciphertext[offset + i] === crib[i]) {
          hasClash = true;
          break;
        }
      }
      const alignment = validateCribAlignment(ciphertext, crib, offset);
      expect(alignment.valid).toBe(!hasClash);
      expect(validOffsets.some((v) => v.offset === offset)).toBe(!hasClash);
    }

    const exactClash = validateCribAlignment(ciphertext, crib, 8);
    expect(exactClash.valid).toBe(false);
    expect(exactClash.clashes).toHaveLength(6);
  });

  it('builds a letter-loop menu graph and picks the highest-connectivity test register', () => {
    const rotorOrder: RotorTriple = ['I', 'II', 'III'];
    const plaintext = 'WETTERBERICHTNORDSEEWETTER';
    const ciphertext = encryptText(plaintext, {
      rotorOrder,
      ringSettings: [0, 0, 0],
      positions: keyToPositions('QWE'),
      reflector: 'UKW-B',
      plugboardPairs: [
        ['A', 'M'],
        ['E', 'R'],
      ],
    }).output;

    const menu = buildMenuGraph(ciphertext, 'WETTERBERICHTNORDSEE', 0);
    expect(menu.edges).toHaveLength(20);
    expect(menu.nodes.length).toBeGreaterThan(4);
    expect(menu.loops.length).toBeGreaterThan(0);

    const maxDegree = Math.max(...Object.values(menu.degrees));
    expect(menu.degrees[menu.testRegister]).toBe(maxDegree);

    const triangleMenu = buildMenuGraph('BCA', 'ABC', 0);
    expect(triangleMenu.loops).toHaveLength(1);
    expect(triangleMenu.loops[0]?.edgeIndices).toHaveLength(3);
  });
});

describe('Turing-Welchman Bombe engine with Diagonal Board', () => {
  it('recovers the exact true stop and consistent plugboard pairs when active plugboard pairs are present', () => {
    const rotorOrder: RotorTriple = ['I', 'II', 'III'];
    const ringSettings = keyToPositions('AAA');
    const trueStart = keyToPositions('GKT');
    const truePlugs: PlugboardPair[] = [
      ['A', 'M'],
      ['F', 'I'],
      ['N', 'V'],
      ['P', 'S'],
      ['T', 'U'],
      ['W', 'Z'],
    ];
    const plaintext = 'WETTERBERICHTNORDSEEOBERKOMMANDO';
    const crib = 'WETTERBERICHTNORDSEE';

    const ciphertext = encryptText(plaintext, {
      rotorOrder,
      ringSettings,
      positions: trueStart,
      reflector: 'UKW-B',
      plugboardPairs: truePlugs,
    }).output;

    const sweep = sweepBombe({
      ciphertext,
      crib,
      offset: 0,
      rotorOrders: [rotorOrder],
      ringSettings,
      reflector: 'UKW-B',
    });

    expect(sweep.tested).toBe(17576);
    expect(sweep.eliminated).toBeGreaterThan(17500);

    const trueStop = sweep.stops.find((s) => s.startKey === 'GKT');
    expect(trueStop).toBeDefined();
    expect(trueStop?.rotorOrder).toEqual(rotorOrder);
    expect(trueStop?.turnoverMode).toBe('modeled');

    const plugLookup = new Map<string, string>();
    for (const [a, b] of truePlugs) {
      plugLookup.set(a, b);
      plugLookup.set(b, a);
    }

    for (const [a, b] of trueStop?.deducedPlugboard ?? []) {
      expect(plugLookup.get(a)).toBe(b);
    }
    for (const selfLetter of trueStop?.selfSteckered ?? []) {
      expect(plugLookup.has(selfLetter)).toBe(false);
    }

    expect(trueStop?.deducedPlugboard.length).toBeGreaterThan(0);
    expect(trueStop?.decodedPreview.slice(0, crib.length)).toBe(crib);
  });

  it('accurately handles non-AAA ring settings and records effective core positions', () => {
    const rotorOrder: RotorTriple = ['III', 'II', 'I'];
    const ringSettings = keyToPositions('BDR');
    const trueStart = keyToPositions('KDO');
    const truePlugs: PlugboardPair[] = [
      ['B', 'Q'],
      ['E', 'J'],
      ['R', 'T'],
      ['W', 'X'],
    ];
    const plaintext = 'ALPHAWETTERBERICHTNORDSEESTATION';
    const crib = 'WETTERBERICHTNORDSEE';
    const offset = 5;

    const ciphertext = encryptText(plaintext, {
      rotorOrder,
      ringSettings,
      positions: trueStart,
      reflector: 'UKW-B',
      plugboardPairs: truePlugs,
    }).output;

    const menu = buildMenuGraph(ciphertext, crib, offset);
    const evaluation = evaluatePosition(
      menu,
      rotorOrder,
      trueStart,
      ringSettings,
      'UKW-B',
    );

    expect(evaluation.stop).not.toBeNull();
    expect(evaluation.stop?.startKey).toBe('KDO');
    expect(evaluation.stop?.effectiveCorePositions).toEqual([
      (10 - 1 + 26) % 26,
      (3 - 3 + 26) % 26,
      (14 - 17 + 26) % 26,
    ]);
    expect(evaluation.stop?.decodedPreview.slice(offset, offset + crib.length)).toBe(crib);
  });
});
