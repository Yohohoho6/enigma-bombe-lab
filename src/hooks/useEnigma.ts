import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ALPHABET,
  MAX_PLUGBOARD_PAIRS,
  mod26,
  positionsToKey,
} from '../crypto/constants';
import {
  encryptChar,
  encryptText,
  stepRotors,
  validatePlugboardPairs,
} from '../crypto/enigma';
import type {
  BombeStop,
  ChallengePreset,
  NonAlphaMode,
  PlugboardPair,
  PositionTriple,
  ReflectorId,
  RotorId,
  RotorTriple,
  SignalTrace,
} from '../crypto/types';

export interface EnigmaHistoryEntry {
  id: number;
  input: string;
  output: string;
  rotorBefore: string;
  rotorAfter: string;
}

export interface VerifiedStopBanner {
  startKey: string;
  rotorOrder: RotorTriple;
  ringKey: string;
  effectiveCoreKey: string;
  nonDefaultRings: boolean;
  deducedCount: number;
}

export function useEnigma(isActiveView: boolean) {
  const [rotorOrder, setRotorOrderState] = useState<RotorTriple>(['I', 'II', 'III']);
  const [ringSettings, setRingSettingsState] = useState<PositionTriple>([0, 0, 0]);
  const [initialPositions, setInitialPositions] = useState<PositionTriple>([0, 0, 0]);
  const [positions, setPositions] = useState<PositionTriple>([0, 0, 0]);
  const [reflector, setReflector] = useState<ReflectorId>('UKW-B');
  const [plugboardPairs, setPlugboardPairs] = useState<PlugboardPair[]>([]);
  const [pendingPlug, setPendingPlug] = useState<string | null>(null);
  const [plugError, setPlugError] = useState<string | null>(null);
  const [nonAlphaMode, setNonAlphaMode] = useState<NonAlphaMode>('ignore');
  const [groupByFive, setGroupByFive] = useState<boolean>(true);
  const [activeLamp, setActiveLamp] = useState<string | null>(null);
  const [lastTrace, setLastTrace] = useState<SignalTrace | null>(null);
  const [tapeIn, setTapeIn] = useState<string>('');
  const [tapeOut, setTapeOut] = useState<string>('');
  const [history, setHistory] = useState<EnigmaHistoryEntry[]>([]);
  const [batchInput, setBatchInput] = useState<string>('');
  const [batchOutput, setBatchOutput] = useState<string>('');
  const [verifiedStopBanner, setVerifiedStopBanner] = useState<VerifiedStopBanner | null>(null);

  const historyCounterRef = useRef<number>(1);
  const stateRef = useRef({
    rotorOrder,
    ringSettings,
    positions,
    reflector,
    plugboardPairs,
  });

  stateRef.current = {
    rotorOrder,
    ringSettings,
    positions,
    reflector,
    plugboardPairs,
  };

  const pressKey = useCallback((rawLetter: string) => {
    const letter = rawLetter.toUpperCase();
    if (letter.length !== 1 || !ALPHABET.includes(letter)) return;

    const current = stateRef.current;
    const result = encryptChar(letter, {
      rotorOrder: current.rotorOrder,
      ringSettings: current.ringSettings,
      positions: current.positions,
      reflector: current.reflector,
      plugboardPairs: current.plugboardPairs,
    });

    setPositions(result.nextPositions);
    setActiveLamp(result.outputChar);
    setLastTrace(result.trace);
    setTapeIn((prev) => prev + letter);
    setTapeOut((prev) => prev + result.outputChar);
    setVerifiedStopBanner(null);

    const entryId = historyCounterRef.current++;
    setHistory((prev) => [
      {
        id: entryId,
        input: letter,
        output: result.outputChar,
        rotorBefore: positionsToKey(result.trace.positionsBefore),
        rotorAfter: positionsToKey(result.trace.positionsAfter),
      },
      ...prev.slice(0, 49),
    ]);
  }, []);

  useEffect(() => {
    if (!isActiveView) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = event.key.toUpperCase();
      if (key.length === 1 && ALPHABET.includes(key)) {
        event.preventDefault();
        pressKey(key);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isActiveView, pressKey]);

  const setRotorType = useCallback((slotIndex: 0 | 1 | 2, nextRotor: RotorId) => {
    setRotorOrderState((prev) => {
      const existingIndex = prev.indexOf(nextRotor);
      const updated: RotorTriple = [...prev] as RotorTriple;
      if (existingIndex !== -1 && existingIndex !== slotIndex) {
        updated[existingIndex] = prev[slotIndex];
      }
      updated[slotIndex] = nextRotor;
      return updated;
    });
    setVerifiedStopBanner(null);
  }, []);

  const setRingSetting = useCallback((slotIndex: 0 | 1 | 2, ring: number) => {
    setRingSettingsState((prev) => {
      const updated: PositionTriple = [...prev] as PositionTriple;
      updated[slotIndex] = mod26(ring);
      return updated;
    });
    setVerifiedStopBanner(null);
  }, []);

  const stepRotorManual = useCallback((slotIndex: 0 | 1 | 2, delta: 1 | -1) => {
    setPositions((prev) => {
      const updated: PositionTriple = [...prev] as PositionTriple;
      updated[slotIndex] = mod26(updated[slotIndex] + delta);
      if (tapeIn.length === 0) {
        setInitialPositions(updated);
      }
      return updated;
    });
    setVerifiedStopBanner(null);
  }, [tapeIn.length]);

  const setRotorPosition = useCallback((slotIndex: 0 | 1 | 2, pos: number) => {
    setPositions((prev) => {
      const updated: PositionTriple = [...prev] as PositionTriple;
      updated[slotIndex] = mod26(pos);
      if (tapeIn.length === 0) {
        setInitialPositions(updated);
      }
      return updated;
    });
    setVerifiedStopBanner(null);
  }, [tapeIn.length]);

  const stepMachineOnce = useCallback(() => {
    setPositions((prev) => stepRotors(prev, stateRef.current.rotorOrder));
  }, []);

  const togglePlugLetter = useCallback((rawLetter: string) => {
    const letter = rawLetter.toUpperCase();
    setPlugError(null);

    const existingPairIndex = plugboardPairs.findIndex(
      ([a, b]) => a === letter || b === letter,
    );
    if (existingPairIndex !== -1) {
      setPlugboardPairs((prev) => prev.filter((_, idx) => idx !== existingPairIndex));
      setPendingPlug(null);
      return;
    }

    if (pendingPlug === null) {
      if (plugboardPairs.length >= MAX_PLUGBOARD_PAIRS) {
        setPlugError(`Maximum of ${MAX_PLUGBOARD_PAIRS} plugboard pairs reached. Disconnect a pair first.`);
        return;
      }
      setPendingPlug(letter);
      return;
    }

    if (pendingPlug === letter) {
      setPendingPlug(null);
      return;
    }

    const candidate: PlugboardPair =
      pendingPlug < letter ? [pendingPlug, letter] : [letter, pendingPlug];
    const nextPairs = [...plugboardPairs, candidate];
    const validation = validatePlugboardPairs(nextPairs);
    if (!validation.valid) {
      setPlugError(validation.error);
      setPendingPlug(null);
      return;
    }

    setPlugboardPairs(nextPairs);
    setPendingPlug(null);
  }, [pendingPlug, plugboardPairs]);

  const removePlugPair = useCallback((letterA: string) => {
    setPlugboardPairs((prev) => prev.filter(([a, b]) => a !== letterA && b !== letterA));
    setPlugError(null);
  }, []);

  const clearPlugboard = useCallback(() => {
    setPlugboardPairs([]);
    setPendingPlug(null);
    setPlugError(null);
  }, []);

  const applyPlugboardPairs = useCallback((pairs: PlugboardPair[]) => {
    const validation = validatePlugboardPairs(pairs);
    if (!validation.valid) {
      setPlugError(validation.error);
      return;
    }
    setPlugboardPairs([...pairs]);
    setPendingPlug(null);
    setPlugError(null);
  }, []);

  const runDemoTyping = useCallback((word: string) => {
    const clean = word.toUpperCase().replace(/[^A-Z]/g, '');
    if (!clean) return;
    const baseOrder: RotorTriple = ['I', 'II', 'III'];
    const baseRings: PositionTriple = [0, 0, 0];
    const baseStart: PositionTriple = [0, 0, 0];
    const result = encryptText(clean, {
      rotorOrder: baseOrder,
      ringSettings: baseRings,
      positions: baseStart,
      reflector: 'UKW-B',
      plugboardPairs: [],
      nonAlphaMode: 'ignore',
    });

    setRotorOrderState(baseOrder);
    setRingSettingsState(baseRings);
    setInitialPositions(baseStart);
    setPositions(result.finalPositions);
    setReflector('UKW-B');
    setPlugboardPairs([]);
    setPendingPlug(null);
    setPlugError(null);
    setTapeIn(clean);
    setTapeOut(result.output);
    setVerifiedStopBanner(null);

    const newEntries: EnigmaHistoryEntry[] = [...result.traces]
      .reverse()
      .map((trace) => ({
        id: historyCounterRef.current++,
        input: trace.input,
        output: trace.output,
        rotorBefore: positionsToKey(trace.positionsBefore),
        rotorAfter: positionsToKey(trace.positionsAfter),
      }));
    setHistory(newEntries);

    const latest = result.traces[result.traces.length - 1] ?? null;
    setLastTrace(latest);
    setActiveLamp(latest ? latest.output : null);
  }, []);

  const clearTape = useCallback(() => {
    setTapeIn('');
    setTapeOut('');
    setHistory([]);
    setLastTrace(null);
    setActiveLamp(null);
  }, []);

  const resetToInitial = useCallback(() => {
    setPositions([...initialPositions] as PositionTriple);
    setTapeIn('');
    setTapeOut('');
    setHistory([]);
    setLastTrace(null);
    setActiveLamp(null);
  }, [initialPositions]);

  const resetMachine = useCallback(() => {
    setRotorOrderState(['I', 'II', 'III']);
    setRingSettingsState([0, 0, 0]);
    setInitialPositions([0, 0, 0]);
    setPositions([0, 0, 0]);
    setReflector('UKW-B');
    setPlugboardPairs([]);
    setPendingPlug(null);
    setPlugError(null);
    setTapeIn('');
    setTapeOut('');
    setHistory([]);
    setLastTrace(null);
    setActiveLamp(null);
    setBatchInput('');
    setBatchOutput('');
    setVerifiedStopBanner(null);
  }, []);

  const runBatchEncrypt = useCallback(
    (overrideText?: string) => {
      const source = overrideText !== undefined ? overrideText : batchInput;
      if (!source.trim()) {
        setBatchOutput('');
        return '';
      }

      const startPos: PositionTriple = [...initialPositions] as PositionTriple;
      const result = encryptText(source, {
        rotorOrder,
        ringSettings,
        positions: startPos,
        reflector,
        plugboardPairs,
        nonAlphaMode,
      });

      setBatchInput(source);
      setBatchOutput(result.output);
      setPositions(result.finalPositions);
      setTapeIn(source.toUpperCase().replace(/[^A-Z]/g, ''));
      setTapeOut(result.output.toUpperCase().replace(/[^A-Z]/g, ''));
      if (result.traces.length > 0) {
        const latest = result.traces[result.traces.length - 1] as SignalTrace;
        setLastTrace(latest);
        setActiveLamp(latest.output);
      }
      return result.output;
    },
    [batchInput, initialPositions, nonAlphaMode, plugboardPairs, reflector, ringSettings, rotorOrder],
  );

  const applyPreset = useCallback((preset: ChallengePreset) => {
    setRotorOrderState([...preset.rotorOrder] as RotorTriple);
    setRingSettingsState([...preset.ringSettings] as PositionTriple);
    setInitialPositions([...preset.startPositions] as PositionTriple);
    setPositions([...preset.startPositions] as PositionTriple);
    setReflector(preset.reflector);
    setPlugboardPairs([...preset.plugboardPairs]);
    setPendingPlug(null);
    setPlugError(null);
    setTapeIn('');
    setTapeOut('');
    setHistory([]);
    setLastTrace(null);
    setActiveLamp(null);
    setBatchInput(preset.ciphertext);
    setBatchOutput(preset.plaintext);
    setVerifiedStopBanner(null);
  }, []);

  const applyStopFromBombe = useCallback((stop: BombeStop, ciphertext: string) => {
    const cleanCipher = ciphertext.toUpperCase().replace(/[^A-Z]/g, '');
    setRotorOrderState([...stop.rotorOrder] as RotorTriple);
    setRingSettingsState([...stop.ringSettings] as PositionTriple);
    setInitialPositions([...stop.startPositions] as PositionTriple);
    setReflector(stop.reflector);
    setPlugboardPairs([...stop.deducedPlugboard]);
    setPendingPlug(null);
    setPlugError(null);

    const decrypted = encryptText(cleanCipher, {
      rotorOrder: stop.rotorOrder,
      ringSettings: stop.ringSettings,
      positions: stop.startPositions,
      reflector: stop.reflector,
      plugboardPairs: stop.deducedPlugboard,
      nonAlphaMode: 'ignore',
    });

    setPositions([...stop.startPositions] as PositionTriple);
    setBatchInput(cleanCipher);
    setBatchOutput(decrypted.output);
    setTapeIn(cleanCipher);
    setTapeOut(decrypted.output);
    if (decrypted.traces.length > 0) {
      const latest = decrypted.traces[decrypted.traces.length - 1] as SignalTrace;
      setLastTrace(latest);
      setActiveLamp(latest.output);
    }

    const ringKey = positionsToKey(stop.ringSettings);
    setVerifiedStopBanner({
      startKey: stop.startKey,
      rotorOrder: [...stop.rotorOrder] as RotorTriple,
      ringKey,
      effectiveCoreKey: stop.effectiveCoreKey,
      nonDefaultRings: ringKey !== 'AAA',
      deducedCount: stop.deducedPlugboard.length,
    });
  }, []);

  return {
    rotorOrder,
    ringSettings,
    initialPositions,
    positions,
    reflector,
    plugboardPairs,
    pendingPlug,
    plugError,
    nonAlphaMode,
    groupByFive,
    activeLamp,
    lastTrace,
    tapeIn,
    tapeOut,
    history,
    batchInput,
    batchOutput,
    verifiedStopBanner,
    setReflector,
    setNonAlphaMode,
    setGroupByFive,
    setBatchInput,
    pressKey,
    setRotorType,
    setRingSetting,
    stepRotorManual,
    setRotorPosition,
    stepMachineOnce,
    togglePlugLetter,
    removePlugPair,
    clearPlugboard,
    applyPlugboardPairs,
    runDemoTyping,
    clearTape,
    resetToInitial,
    resetMachine,
    runBatchEncrypt,
    applyPreset,
    applyStopFromBombe,
  };
}
