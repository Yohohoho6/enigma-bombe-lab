import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ALL_ROTOR_ORDERS,
  POSITIONS_PER_ORDER,
  mod26,
  positionsToKey,
} from '../crypto/constants';
import { buildMenuGraph, findValidCribOffsets, sanitizeAlpha, validateCribAlignment } from '../crypto/menuBuilder';
import { CHALLENGE_PRESETS } from '../crypto/presets';
import type {
  BombeProgress,
  BombeSpeed,
  BombeStop,
  BombeWorkerCommand,
  BombeWorkerEvent,
  ChallengePreset,
  MenuGraph,
  PositionTriple,
  ReflectorId,
  RotorId,
  RotorTriple,
} from '../crypto/types';

export type BombeRunStatus = 'idle' | 'running' | 'paused' | 'complete' | 'cancelled' | 'error';

export type BombeOrderMode = 'single' | 'multi';

function createInitialProgress(order: RotorTriple, totalOrders: number): BombeProgress {
  return {
    tested: 0,
    total: totalOrders * POSITIONS_PER_ORDER,
    eliminated: 0,
    stopsFound: 0,
    currentRotorOrder: order,
    currentPositions: [0, 0, 0],
    currentKey: 'AAA',
    currentBankOutput: '',
    percent: 0,
    elapsedMs: 0,
    etaMs: 0,
  };
}

export function useBombe() {
  const defaultPreset = CHALLENGE_PRESETS[0] as ChallengePreset;

  const [ciphertext, setCiphertext] = useState<string>(defaultPreset.ciphertext);
  const [crib, setCrib] = useState<string>(defaultPreset.crib);
  const [offset, setOffset] = useState<number>(defaultPreset.offset);
  const [orderMode, setOrderMode] = useState<BombeOrderMode>('single');
  const [singleRotorOrder, setSingleRotorOrder] = useState<RotorTriple>([
    ...defaultPreset.rotorOrder,
  ] as RotorTriple);
  const [selectedOrderKeys, setSelectedOrderKeys] = useState<string[]>([
    'I-II-III',
    'II-I-III',
    'III-II-I',
    'I-III-II',
  ]);
  const [ringSettings, setRingSettings] = useState<PositionTriple>([0, 0, 0]);
  const [reflector, setReflector] = useState<ReflectorId>('UKW-B');
  const [speed, setSpeedState] = useState<BombeSpeed>('fast');
  const [status, setStatus] = useState<BombeRunStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [stops, setStops] = useState<BombeStop[]>([]);
  const [selectedStopIndex, setSelectedStopIndex] = useState<number | null>(null);
  const [progress, setProgress] = useState<BombeProgress>(() =>
    createInitialProgress(defaultPreset.rotorOrder, 1),
  );

  const workerRef = useRef<Worker | null>(null);

  const cleanCiphertext = useMemo(() => sanitizeAlpha(ciphertext), [ciphertext]);
  const cleanCrib = useMemo(() => sanitizeAlpha(crib), [crib]);

  const validOffsets = useMemo(
    () => findValidCribOffsets(cleanCiphertext, cleanCrib),
    [cleanCiphertext, cleanCrib],
  );

  const currentAlignment = useMemo(
    () => validateCribAlignment(cleanCiphertext, cleanCrib, offset),
    [cleanCiphertext, cleanCrib, offset],
  );

  const menu: MenuGraph | null = useMemo(() => {
    if (!currentAlignment.valid) return null;
    try {
      return buildMenuGraph(cleanCiphertext, cleanCrib, offset);
    } catch {
      return null;
    }
  }, [cleanCiphertext, cleanCrib, currentAlignment.valid, offset]);

  const activeRotorOrders: RotorTriple[] = useMemo(() => {
    if (orderMode === 'single') {
      return [singleRotorOrder];
    }
    const chosen = ALL_ROTOR_ORDERS.filter((o) => selectedOrderKeys.includes(o.join('-')));
    return chosen.length > 0 ? chosen : [singleRotorOrder];
  }, [orderMode, selectedOrderKeys, singleRotorOrder]);

  const terminateWorker = useCallback(() => {
    if (workerRef.current) {
      workerRef.current.terminate();
      workerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      terminateWorker();
    };
  }, [terminateWorker]);

  const ensureWorker = useCallback(() => {
    if (workerRef.current) return workerRef.current;

    const worker = new Worker(new URL('../workers/bombe.worker.ts', import.meta.url), {
      type: 'module',
    });

    worker.onmessage = (event: MessageEvent<BombeWorkerEvent>) => {
      const data = event.data;
      switch (data.type) {
        case 'progress':
          setProgress(data.progress);
          break;
        case 'stopFound':
          setProgress(data.progress);
          setStops((prev) => {
            const exists = prev.some(
              (s) =>
                s.startKey === data.stop.startKey &&
                s.rotorOrder.join('-') === data.stop.rotorOrder.join('-'),
            );
            if (exists) return prev;
            const next = [...prev, data.stop];
            if (prev.length === 0) {
              setSelectedStopIndex(0);
            }
            return next;
          });
          break;
        case 'complete':
          setProgress(data.progress);
          setStops(data.stops);
          if (data.stops.length > 0) {
            setSelectedStopIndex((prev) => (prev === null ? 0 : prev));
          }
          setStatus('complete');
          terminateWorker();
          break;
        case 'paused':
          setProgress(data.progress);
          setStatus('paused');
          break;
        case 'cancelled':
          setProgress(data.progress);
          setStatus('cancelled');
          terminateWorker();
          break;
        case 'error':
          setErrorMessage(data.message);
          setStatus('error');
          terminateWorker();
          break;
      }
    };

    worker.onerror = (err) => {
      setErrorMessage(err.message || 'Bombe worker encountered an unexpected error');
      setStatus('error');
      terminateWorker();
    };

    workerRef.current = worker;
    return worker;
  }, [terminateWorker]);

  const postCommand = useCallback((command: BombeWorkerCommand) => {
    workerRef.current?.postMessage(command);
  }, []);

  const startSweep = useCallback(() => {
    if (!currentAlignment.valid) {
      setErrorMessage('Cannot start sweep: crib alignment contains a self-encryption clash or exceeds ciphertext length.');
      setStatus('error');
      return;
    }

    terminateWorker();
    setErrorMessage(null);
    setStops([]);
    setSelectedStopIndex(null);
    setProgress(createInitialProgress(activeRotorOrders[0] as RotorTriple, activeRotorOrders.length));
    setStatus(speed === 'step' ? 'paused' : 'running');

    const worker = ensureWorker();
    worker.postMessage({
      type: 'start',
      config: {
        ciphertext: cleanCiphertext,
        crib: cleanCrib,
        offset,
        rotorOrders: activeRotorOrders,
        ringSettings,
        reflector,
        maxStops: 64,
      },
      speed,
    } satisfies BombeWorkerCommand);
  }, [
    activeRotorOrders,
    cleanCiphertext,
    cleanCrib,
    currentAlignment.valid,
    ensureWorker,
    offset,
    reflector,
    ringSettings,
    speed,
    terminateWorker,
  ]);

  const pauseSweep = useCallback(() => {
    if (status !== 'running') return;
    postCommand({ type: 'pause' });
  }, [postCommand, status]);

  const resumeSweep = useCallback(() => {
    if (status !== 'paused' || !workerRef.current) return;
    setStatus('running');
    postCommand({ type: 'resume' });
  }, [postCommand, status]);

  const stepOnce = useCallback(() => {
    if (workerRef.current && (status === 'paused' || status === 'running')) {
      postCommand({ type: 'step' });
      return;
    }

    if (!currentAlignment.valid) {
      setErrorMessage('Cannot step: invalid crib alignment.');
      setStatus('error');
      return;
    }

    terminateWorker();
    setErrorMessage(null);
    setStops([]);
    setSelectedStopIndex(null);
    setStatus('paused');

    const worker = ensureWorker();
    worker.postMessage({
      type: 'start',
      config: {
        ciphertext: cleanCiphertext,
        crib: cleanCrib,
        offset,
        rotorOrders: activeRotorOrders,
        ringSettings,
        reflector,
        maxStops: 64,
      },
      speed: 'step',
    } satisfies BombeWorkerCommand);
  }, [
    activeRotorOrders,
    cleanCiphertext,
    cleanCrib,
    currentAlignment.valid,
    ensureWorker,
    offset,
    postCommand,
    reflector,
    ringSettings,
    status,
    terminateWorker,
  ]);

  const cancelSweep = useCallback(() => {
    if (workerRef.current) {
      postCommand({ type: 'cancel' });
      terminateWorker();
    }
    setStatus('cancelled');
  }, [postCommand, terminateWorker]);

  const resetDrums = useCallback(() => {
    terminateWorker();
    setStatus('idle');
    setErrorMessage(null);
    setStops([]);
    setSelectedStopIndex(null);
    setProgress(createInitialProgress(activeRotorOrders[0] as RotorTriple, activeRotorOrders.length));
  }, [activeRotorOrders, terminateWorker]);

  const setSpeed = useCallback(
    (nextSpeed: BombeSpeed) => {
      setSpeedState(nextSpeed);
      if (workerRef.current) {
        postCommand({ type: 'setSpeed', speed: nextSpeed });
      }
    },
    [postCommand],
  );

  const setSingleRotorSlot = useCallback((slotIndex: 0 | 1 | 2, nextRotor: RotorId) => {
    setSingleRotorOrder((prev) => {
      const existingIndex = prev.indexOf(nextRotor);
      const updated: RotorTriple = [...prev] as RotorTriple;
      if (existingIndex !== -1 && existingIndex !== slotIndex) {
        updated[existingIndex] = prev[slotIndex];
      }
      updated[slotIndex] = nextRotor;
      return updated;
    });
  }, []);

  const toggleMultiOrderKey = useCallback((key: string) => {
    setSelectedOrderKeys((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return [...prev, key];
    });
  }, []);

  const selectAllOrders = useCallback(() => {
    setSelectedOrderKeys(ALL_ROTOR_ORDERS.map((o) => o.join('-')));
  }, []);

  const selectPresetSubsetOrders = useCallback(() => {
    setSelectedOrderKeys(['I-II-III', 'II-I-III', 'III-II-I', 'I-III-II', 'II-III-I', 'III-I-II']);
  }, []);

  const setRingSetting = useCallback((slotIndex: 0 | 1 | 2, value: number) => {
    setRingSettings((prev) => {
      const updated: PositionTriple = [...prev] as PositionTriple;
      updated[slotIndex] = mod26(value);
      return updated;
    });
  }, []);

  const loadPreset = useCallback(
    (preset: ChallengePreset) => {
      terminateWorker();
      setCiphertext(preset.ciphertext);
      setCrib(preset.crib);
      setOffset(preset.offset);
      setSingleRotorOrder([...preset.rotorOrder] as RotorTriple);
      setOrderMode(preset.difficulty === 'Medium' ? 'multi' : 'single');
      if (preset.difficulty === 'Medium') {
        const key = preset.rotorOrder.join('-');
        setSelectedOrderKeys((prev) => (prev.includes(key) ? prev : [key, ...prev.slice(0, 3)]));
      }
      setRingSettings([...preset.ringSettings] as PositionTriple);
      setReflector(preset.reflector);
      setStatus('idle');
      setErrorMessage(null);
      setStops([]);
      setSelectedStopIndex(null);
      setProgress(createInitialProgress(preset.rotorOrder, preset.difficulty === 'Medium' ? 4 : 1));
    },
    [terminateWorker],
  );

  const receiveCiphertextFromEnigma = useCallback(
    (incomingCipher: string, suggestedCrib?: string) => {
      terminateWorker();
      const cleanIn = sanitizeAlpha(incomingCipher);
      const nextCrib = suggestedCrib
        ? sanitizeAlpha(suggestedCrib)
        : cleanCrib.length <= cleanIn.length
          ? cleanCrib
          : cleanIn.slice(0, Math.min(cleanIn.length, 6));
      const valid = findValidCribOffsets(cleanIn, nextCrib);
      const nextOffset = valid.length > 0 ? (valid[0]?.offset ?? 0) : 0;

      setCiphertext(cleanIn);
      if (suggestedCrib) {
        setCrib(nextCrib);
      }
      setOffset(nextOffset);
      setStatus('idle');
      setErrorMessage(null);
      setStops([]);
      setSelectedStopIndex(null);
      setProgress(
        createInitialProgress(activeRotorOrders[0] as RotorTriple, activeRotorOrders.length),
      );
    },
    [activeRotorOrders, cleanCrib, terminateWorker],
  );

  const selectedStop: BombeStop | null =
    selectedStopIndex !== null ? (stops[selectedStopIndex] ?? null) : null;

  const ringKey = useMemo(() => positionsToKey(ringSettings), [ringSettings]);

  return {
    ciphertext,
    crib,
    offset,
    cleanCiphertext,
    cleanCrib,
    validOffsets,
    currentAlignment,
    menu,
    orderMode,
    singleRotorOrder,
    selectedOrderKeys,
    activeRotorOrders,
    ringSettings,
    ringKey,
    reflector,
    speed,
    status,
    errorMessage,
    progress,
    stops,
    selectedStopIndex,
    selectedStop,
    setCiphertext,
    setCrib,
    setOffset,
    setOrderMode,
    setSingleRotorSlot,
    toggleMultiOrderKey,
    selectAllOrders,
    selectPresetSubsetOrders,
    setRingSetting,
    setReflector,
    setSpeed,
    setSelectedStopIndex,
    startSweep,
    pauseSweep,
    resumeSweep,
    stepOnce,
    cancelSweep,
    resetDrums,
    loadPreset,
    receiveCiphertextFromEnigma,
  };
}
