import { indexToChar } from '../../crypto/constants';
import { stepRotors } from '../../crypto/enigma';
import type { BombeProgress, BombeSpeed, BombeStop, PositionTriple } from '../../crypto/types';
import type { BombeRunStatus } from '../../hooks/useBombe';

interface DrumRackProps {
  progress: BombeProgress;
  status: BombeRunStatus;
  speed: BombeSpeed;
  selectedStop: BombeStop | null;
  errorMessage: string | null;
  onChangeSpeed: (speed: BombeSpeed) => void;
  onStart: () => void;
  onPause: () => void;
  onResume: () => void;
  onStep: () => void;
  onCancel: () => void;
}

const SPEED_OPTIONS: { id: BombeSpeed; label: string }[] = [
  { id: 'step', label: 'Step' },
  { id: 'slow', label: 'Slow' },
  { id: 'fast', label: 'Fast' },
  { id: 'max', label: 'Max' },
];

function formatEta(ms: number): string {
  if (ms <= 0) return '0s';
  const seconds = Math.ceil(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const mins = Math.floor(seconds / 60);
  const rem = seconds % 60;
  return `${mins}m ${rem}s`;
}

export function DrumRack({
  progress,
  status,
  speed,
  selectedStop,
  errorMessage,
  onChangeSpeed,
  onStart,
  onPause,
  onResume,
  onStep,
  onCancel,
}: DrumRackProps) {
  const displayPositions: PositionTriple =
    status !== 'running' && selectedStop
      ? selectedStop.startPositions
      : progress.currentPositions;
  const displayOrder =
    status !== 'running' && selectedStop
      ? selectedStop.rotorOrder
      : progress.currentRotorOrder;
  const isStopHighlight = status !== 'running' && selectedStop !== null;

  const banks: PositionTriple[] = [];
  let current: PositionTriple = [...displayPositions] as PositionTriple;
  for (let b = 0; b < 4; b++) {
    banks.push(current);
    current = stepRotors(current, displayOrder);
  }

  const statusText =
    status === 'running'
      ? 'Sweeping Drums'
      : status === 'paused'
        ? 'Paused'
        : status === 'complete'
          ? selectedStop
            ? 'Stop Located'
            : 'Sweep Complete'
          : status === 'cancelled'
            ? 'Cancelled'
            : status === 'error'
              ? 'Error'
              : 'Standby';

  return (
    <section className="lg:col-span-5 flex flex-col gap-gutter-md">
      <article
        data-tour="bombe-rack"
        className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md"
      >
        <header className="flex items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-md">
          <div>
            <h2 className="font-headline text-headline-md text-on-surface">
              Christopher Drum Rack
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              4 parallel scrambler banks · Order {displayOrder.join('–')}
            </p>
          </div>
          <span
            className={
              status === 'running' || isStopHighlight
                ? 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm'
                : status === 'error'
                  ? 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-error-container text-on-error-container font-label text-label-sm'
                  : 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-surface-container border border-outline-variant font-label text-label-sm text-on-surface-variant'
            }
          >
            {statusText}
          </span>
        </header>

        {errorMessage && (
          <div
            role="alert"
            className="px-gutter-sm py-gutter-xs rounded bg-error-container text-on-error-container border border-error font-body text-body-md"
          >
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-2 gap-gutter-md">
          {banks.map((bankPos, bankIdx) => (
            <div
              key={bankIdx}
              className={
                isStopHighlight
                  ? 'rounded-lg border p-gutter-sm flex flex-col gap-gutter-xs transition-colors duration-state-change bg-secondary-container text-on-secondary-container border-secondary'
                  : 'rounded-lg border p-gutter-sm flex flex-col gap-gutter-xs transition-colors duration-state-change bg-surface-container border-outline-variant text-on-surface'
              }
            >
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm">Scrambler {bankIdx + 1}</span>
                <span className="font-mono text-mono-sm">+{bankIdx}</span>
              </div>

              <div className="grid grid-cols-3 gap-gutter-xs">
                {bankPos.map((posVal, rotorSlot) => (
                  <div
                    key={rotorSlot}
                    className={
                      isStopHighlight
                        ? 'rounded bg-surface-container-lowest text-on-surface border border-secondary py-gutter-xs flex flex-col items-center'
                        : 'rounded bg-inverse-surface text-inverse-on-surface border border-outline py-gutter-xs flex flex-col items-center'
                    }
                  >
                    <span className="font-label text-label-sm opacity-70">
                      {displayOrder[rotorSlot]}
                    </span>
                    <span className="font-mono text-mono-lg tabular-nums">
                      {indexToChar(posVal)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className="bg-inverse-surface text-inverse-on-surface rounded-lg p-gutter-md border border-outline flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-inverse-on-surface">
              Current Drum Key
            </span>
            <span className="font-mono text-mono-lg text-inverse-primary tabular-nums">
              {displayPositions.map(indexToChar).join(' · ')}
            </span>
          </div>
          <div className="border-t border-outline pt-gutter-sm flex items-center justify-between gap-gutter-sm">
            <span className="font-label text-label-sm text-inverse-on-surface opacity-80">
              Bank Output
            </span>
            <span className="font-mono text-mono-md text-inverse-on-surface tabular-nums truncate">
              {progress.currentBankOutput || '——————'}
            </span>
          </div>
          <div className="border-t border-outline pt-gutter-sm flex flex-col gap-1">
            <div className="w-full h-2 rounded-full bg-surface-dim/20 overflow-hidden">
              <div
                className="h-full bg-secondary-container transition-all duration-state-change"
                style={{ width: `${Math.min(100, progress.percent)}%` }}
              />
            </div>
            <div className="flex items-center justify-between font-mono text-mono-sm text-inverse-on-surface opacity-80 tabular-nums">
              <span>{progress.percent.toFixed(1)}%</span>
              <span>Eliminated: {progress.eliminated.toLocaleString()}</span>
              <span>ETA: {status === 'running' ? formatEta(progress.etaMs) : '—'}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant">Drum Speed</span>
          <div className="inline-flex items-center rounded bg-surface-container border border-outline-variant p-0.5">
            {SPEED_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeSpeed(opt.id)}
                className={
                  speed === opt.id
                    ? 'px-gutter-sm py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm'
                    : 'px-gutter-sm py-gutter-xs rounded text-on-surface hover:bg-surface-container-lowest font-label text-label-sm'
                }
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <footer className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              onClick={onStep}
              className="inline-flex items-center justify-center px-gutter-sm py-gutter-sm rounded bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container transition-colors duration-state-change font-label text-label-lg"
            >
              Step +1
            </button>
            {status === 'running' ? (
              <button
                type="button"
                onClick={onPause}
                className="inline-flex items-center justify-center px-gutter-sm py-gutter-sm rounded bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container transition-colors duration-state-change font-label text-label-lg"
              >
                Pause
              </button>
            ) : status === 'paused' ? (
              <button
                type="button"
                onClick={onResume}
                className="inline-flex items-center justify-center px-gutter-sm py-gutter-sm rounded bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container transition-colors duration-state-change font-label text-label-lg"
              >
                Resume
              </button>
            ) : null}
            {(status === 'running' || status === 'paused') && (
              <button
                type="button"
                onClick={onCancel}
                className="inline-flex items-center justify-center px-gutter-sm py-gutter-sm rounded bg-error-container text-on-error-container border border-error hover:opacity-90 transition-colors duration-state-change font-label text-label-lg"
              >
                Cancel
              </button>
            )}
          </div>

          <button
            type="button"
            data-tour="bombe-run-btn"
            onClick={onStart}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              play_arrow
            </span>
            <span className="font-label text-label-lg">Run Christopher</span>
          </button>
        </footer>
      </article>
    </section>
  );
}
