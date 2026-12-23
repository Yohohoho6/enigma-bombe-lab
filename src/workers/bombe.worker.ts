import { POSITIONS_PER_ORDER, positionsToKey } from '../crypto/constants';
import { computeBankOutput, evaluatePosition, indexToPositions } from '../crypto/bombe';
import { buildMenuGraph } from '../crypto/menuBuilder';
import type {
  BombeProgress,
  BombeSpeed,
  BombeStop,
  BombeSweepConfig,
  BombeWorkerCommand,
  BombeWorkerEvent,
  MenuGraph,
  RotorTriple,
} from '../crypto/types';

interface WorkerSession {
  config: BombeSweepConfig;
  menu: MenuGraph;
  speed: BombeSpeed;
  orderIndex: number;
  positionIndex: number;
  tested: number;
  total: number;
  eliminated: number;
  stops: BombeStop[];
  startedAt: number;
  lastEmitAt: number;
  paused: boolean;
  cancelled: boolean;
  timerId: ReturnType<typeof setTimeout> | null;
}

const SPEED_PARAMS: Record<
  BombeSpeed,
  { batchSize: number; delayMs: number; emitIntervalMs: number }
> = {
  step: { batchSize: 1, delayMs: 0, emitIntervalMs: 0 },
  slow: { batchSize: 12, delayMs: 55, emitIntervalMs: 0 },
  fast: { batchSize: 180, delayMs: 16, emitIntervalMs: 45 },
  max: { batchSize: 320, delayMs: 0, emitIntervalMs: 50 },
};

let session: WorkerSession | null = null;

function emit(event: BombeWorkerEvent): void {
  self.postMessage(event);
}

function buildProgress(
  current: WorkerSession,
  rotorOrder: RotorTriple,
  posIndex: number,
  lastStop: BombeStop | null,
): BombeProgress {
  const positions = indexToPositions(posIndex);
  const elapsedMs = Date.now() - current.startedAt;
  const rate = current.tested > 0 ? elapsedMs / current.tested : 0;
  const etaMs = Math.max(0, Math.round(rate * (current.total - current.tested)));

  return {
    tested: current.tested,
    total: current.total,
    eliminated: current.eliminated,
    stopsFound: current.stops.length,
    currentRotorOrder: rotorOrder,
    currentPositions: positions,
    currentKey: positionsToKey(positions),
    currentBankOutput: computeBankOutput(
      current.menu.ciphertext,
      current.menu.offset,
      current.menu.crib.length,
      rotorOrder,
      positions,
      current.config.ringSettings,
      current.config.reflector,
      lastStop?.deducedPlugboard ?? [],
    ),
    percent: current.total > 0 ? (current.tested / current.total) * 100 : 100,
    elapsedMs,
    etaMs,
  };
}

function clearSessionTimer(current: WorkerSession | null): void {
  if (current && current.timerId !== null) {
    clearTimeout(current.timerId);
    current.timerId = null;
  }
}

function processBatch(singleStep: boolean): void {
  if (!session || session.cancelled) return;
  if (session.paused && !singleStep) return;

  const current = session;
  const maxStops = current.config.maxStops ?? 64;
  const params = singleStep
    ? { batchSize: 1, delayMs: 0, emitIntervalMs: 0 }
    : SPEED_PARAMS[current.speed];
  let processed = 0;
  let lastOrder = current.config.rotorOrders[current.orderIndex] as RotorTriple;
  let lastPosIndex = current.positionIndex;
  let lastStop: BombeStop | null = null;

  while (
    processed < params.batchSize &&
    current.orderIndex < current.config.rotorOrders.length
  ) {
    const rotorOrder = current.config.rotorOrders[current.orderIndex] as RotorTriple;
    const posIndex = current.positionIndex;
    const positions = indexToPositions(posIndex);
    lastOrder = rotorOrder;
    lastPosIndex = posIndex;

    const evaluation = evaluatePosition(
      current.menu,
      rotorOrder,
      positions,
      current.config.ringSettings,
      current.config.reflector,
    );

    current.tested++;
    processed++;

    if (evaluation.stop) {
      current.stops.push(evaluation.stop);
      lastStop = evaluation.stop;
      current.lastEmitAt = Date.now();
      emit({
        type: 'stopFound',
        stop: evaluation.stop,
        progress: buildProgress(current, rotorOrder, posIndex, evaluation.stop),
      });
    } else {
      current.eliminated++;
    }

    current.positionIndex++;
    if (current.positionIndex >= POSITIONS_PER_ORDER) {
      current.positionIndex = 0;
      current.orderIndex++;
    }

    if (current.stops.length >= maxStops) {
      current.orderIndex = current.config.rotorOrders.length;
      break;
    }
  }

  if (current.orderIndex >= current.config.rotorOrders.length) {
    clearSessionTimer(current);
    const finalProgress = buildProgress(current, lastOrder, lastPosIndex, lastStop);
    emit({
      type: 'complete',
      stops: current.stops,
      progress: finalProgress,
    });
    session = null;
    return;
  }

  const now = Date.now();
  if (singleStep || params.emitIntervalMs === 0 || now - current.lastEmitAt >= params.emitIntervalMs) {
    current.lastEmitAt = now;
    const progress = buildProgress(current, lastOrder, lastPosIndex, lastStop);
    emit({ type: 'progress', progress });

    if (singleStep || current.speed === 'step') {
      current.paused = true;
      emit({ type: 'paused', progress });
      return;
    }
  } else if (current.speed === 'step') {
    const progress = buildProgress(current, lastOrder, lastPosIndex, lastStop);
    current.paused = true;
    emit({ type: 'paused', progress });
    return;
  }

  current.timerId = setTimeout(() => {
    current.timerId = null;
    processBatch(false);
  }, params.delayMs);
}

self.onmessage = (event: MessageEvent<BombeWorkerCommand>) => {
  const command = event.data;

  switch (command.type) {
    case 'start': {
      clearSessionTimer(session);
      try {
        const menu = buildMenuGraph(
          command.config.ciphertext,
          command.config.crib,
          command.config.offset,
        );
        const total = command.config.rotorOrders.length * POSITIONS_PER_ORDER;
        session = {
          config: command.config,
          menu,
          speed: command.speed,
          orderIndex: 0,
          positionIndex: 0,
          tested: 0,
          total,
          eliminated: 0,
          stops: [],
          startedAt: Date.now(),
          lastEmitAt: 0,
          paused: false,
          cancelled: false,
          timerId: null,
        };
        processBatch(command.speed === 'step');
      } catch (err) {
        emit({
          type: 'error',
          message: err instanceof Error ? err.message : 'Failed to initialize Bombe sweep',
        });
      }
      break;
    }
    case 'pause': {
      if (!session) break;
      session.paused = true;
      clearSessionTimer(session);
      const order =
        session.config.rotorOrders[
          Math.min(session.orderIndex, session.config.rotorOrders.length - 1)
        ] as RotorTriple;
      emit({
        type: 'paused',
        progress: buildProgress(session, order, session.positionIndex, null),
      });
      break;
    }
    case 'resume': {
      if (!session || session.cancelled) break;
      session.paused = false;
      clearSessionTimer(session);
      processBatch(session.speed === 'step');
      break;
    }
    case 'step': {
      if (!session || session.cancelled) break;
      session.paused = true;
      clearSessionTimer(session);
      processBatch(true);
      break;
    }
    case 'setSpeed': {
      if (!session) break;
      session.speed = command.speed;
      if (!session.paused && command.speed !== 'step') {
        clearSessionTimer(session);
        processBatch(false);
      }
      break;
    }
    case 'cancel': {
      if (!session) break;
      session.cancelled = true;
      clearSessionTimer(session);
      const order =
        session.config.rotorOrders[
          Math.min(session.orderIndex, session.config.rotorOrders.length - 1)
        ] as RotorTriple;
      emit({
        type: 'cancelled',
        progress: buildProgress(session, order, session.positionIndex, null),
      });
      session = null;
      break;
    }
  }
};
