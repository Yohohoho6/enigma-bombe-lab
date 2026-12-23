import { useState } from 'react';
import { CHALLENGE_PRESETS } from '../../crypto/presets';
import type { BombeStop } from '../../crypto/types';
import type { useBombe } from '../../hooks/useBombe';
import { BombeCabinetCanvas } from './BombeCabinetCanvas';

interface Christopher3DWorkbenchProps {
  bombe: ReturnType<typeof useBombe>;
  onVerifyStopInEnigma: (stop: BombeStop, ciphertext: string) => void;
}

export function Christopher3DWorkbench({
  bombe,
  onVerifyStopInEnigma,
}: Christopher3DWorkbenchProps) {
  const [yaw, setYaw] = useState(-0.32);
  const [pitch, setPitch] = useState(0.16);

  const activePositions =
    bombe.status !== 'running' && bombe.selectedStop
      ? bombe.selectedStop.startPositions
      : bombe.progress.currentPositions;
  const activeOrder =
    bombe.status !== 'running' && bombe.selectedStop
      ? bombe.selectedStop.rotorOrder
      : bombe.progress.currentRotorOrder;
  const isStopHit = bombe.status !== 'running' && bombe.selectedStop !== null;

  const statusPill =
    bombe.status === 'running'
      ? 'Sweeping'
      : bombe.status === 'paused'
        ? 'Paused'
        : isStopHit
          ? 'Stop Located'
          : bombe.status === 'complete'
            ? 'Sweep Complete'
            : 'Standby';

  return (
    <main className="flex-1 w-full max-w-[1440px] mx-auto px-gutter-lg py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      <section className="lg:col-span-8 flex flex-col gap-gutter-md">
        <article className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-md">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                3D Bombe Drum Cabinet
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Drag on the cabinet to orbit in 3D · 12 spinning rotor drums synced to live sweep
              </p>
            </div>

            <div className="flex items-center gap-gutter-xs">
              <button
                type="button"
                onClick={() => {
                  setYaw(0);
                  setPitch(0);
                }}
                className={
                  yaw === 0 && pitch === 0
                    ? 'px-gutter-sm py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm transition-colors duration-state-change'
                    : 'px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-on-surface hover:bg-surface-container transition-colors duration-state-change'
                }
              >
                Front
              </button>
              <button
                type="button"
                onClick={() => {
                  setYaw(-0.32);
                  setPitch(0.16);
                }}
                className={
                  yaw !== 0 || pitch !== 0
                    ? 'px-gutter-sm py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm transition-colors duration-state-change'
                    : 'px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-on-surface hover:bg-surface-container transition-colors duration-state-change'
                }
              >
                3/4 View
              </button>
              <span
                className={
                  bombe.status === 'running' || isStopHit
                    ? 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm'
                    : 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-surface-container border border-outline-variant text-on-surface-variant font-label text-label-sm'
                }
              >
                {statusPill}
              </span>
            </div>
          </header>

          <BombeCabinetCanvas
            positions={activePositions}
            rotorOrder={activeOrder}
            isRunning={bombe.status === 'running'}
            isStopHit={isStopHit}
            testedCount={bombe.progress.tested}
            yaw={yaw}
            pitch={pitch}
            onOrbit={(nextYaw, nextPitch) => {
              setYaw(nextYaw);
              setPitch(nextPitch);
            }}
          />

          <footer className="flex flex-wrap items-center justify-between gap-gutter-md pt-gutter-xs">
            <div className="flex items-center gap-gutter-sm">
              <span className="font-label text-label-sm text-on-surface-variant">
                Sweep Progress:
              </span>
              <span className="font-mono text-mono-md text-on-surface tabular-nums">
                {String(bombe.progress.tested).padStart(5, '0')} / {bombe.progress.total}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={bombe.stepOnce}
                className="px-gutter-md py-gutter-sm rounded bg-surface-container-lowest border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container transition-colors duration-state-change"
              >
                Step +1
              </button>
              {bombe.status === 'running' ? (
                <button
                  type="button"
                  onClick={bombe.pauseSweep}
                  className="px-gutter-md py-gutter-sm rounded bg-surface-container-lowest border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container transition-colors duration-state-change"
                >
                  Pause
                </button>
              ) : bombe.status === 'paused' ? (
                <button
                  type="button"
                  onClick={bombe.resumeSweep}
                  className="px-gutter-md py-gutter-sm rounded bg-surface-container-lowest border border-outline-variant font-label text-label-lg text-on-surface hover:bg-surface-container transition-colors duration-state-change"
                >
                  Resume
                </button>
              ) : null}
              <button
                type="button"
                onClick={bombe.startSweep}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container transition-colors duration-state-change ease-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  play_arrow
                </span>
                <span className="font-label text-label-lg">Run Christopher</span>
              </button>
            </div>
          </footer>
        </article>
      </section>

      <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
        <section className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">Intercept Cases</h2>
            <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-primary/10 text-primary border border-outline-variant font-label text-label-sm tabular-nums">
              {CHALLENGE_PRESETS.length} Cases
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            {CHALLENGE_PRESETS.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => bombe.loadPreset(preset)}
                className="w-full text-left p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant hover:bg-surface-container flex items-center justify-between gap-gutter-sm transition-colors duration-state-change"
              >
                <div>
                  <div className="font-title text-title-md text-on-surface">{preset.title}</div>
                  <div className="font-body text-body-md text-on-surface-variant">
                    Crib: <span className="font-mono text-mono-sm text-on-surface">{preset.crib}</span>
                  </div>
                </div>
                <span className="font-mono text-mono-sm text-primary shrink-0">
                  {preset.startKey}
                </span>
              </button>
            ))}
          </div>
        </section>

        <section className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
          <h2 className="font-title text-title-md text-on-surface">Crib &amp; Cipher Input</h2>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface">Ciphertext</span>
            <input
              type="text"
              value={bombe.ciphertext}
              onChange={(e) => bombe.setCiphertext(e.target.value)}
              className="w-full px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface uppercase focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
          <div className="grid grid-cols-3 gap-gutter-sm">
            <label className="col-span-2 flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface">Known Crib</span>
              <input
                type="text"
                value={bombe.crib}
                onChange={(e) => bombe.setCrib(e.target.value)}
                className="w-full px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface uppercase focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface">Offset</span>
              <input
                type="number"
                min={0}
                value={bombe.offset}
                onChange={(e) => bombe.setOffset(Math.max(0, Number(e.target.value) || 0))}
                className="w-full px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
              />
            </label>
          </div>
        </section>

        <section className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <h2 className="font-title text-title-lg text-on-surface">Bombe Stops</h2>
            <span className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums">
              {bombe.stops.length} Stop{bombe.stops.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs max-h-36 overflow-y-auto">
            {bombe.stops.map((stop, idx) => (
              <div
                key={`${stop.rotorOrder.join('-')}-${stop.startKey}-${idx}`}
                className="p-gutter-xs rounded bg-surface-container-lowest border border-outline-variant flex items-center justify-between gap-gutter-xs"
              >
                <button
                  type="button"
                  onClick={() => bombe.setSelectedStopIndex(idx)}
                  className="text-left flex-1 min-w-0 flex items-center gap-gutter-sm"
                >
                  <span className="font-mono text-mono-md text-primary shrink-0">
                    {stop.startKey}
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant truncate">
                    {stop.decodedPreview}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onVerifyStopInEnigma(stop, bombe.cleanCiphertext)}
                  className="shrink-0 px-gutter-xs py-0.5 rounded bg-primary text-on-primary font-label text-label-sm"
                >
                  Verify
                </button>
              </div>
            ))}
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-sm flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <span className="font-label text-label-sm text-on-surface-variant">
                Decoded Secret
              </span>
              <span className="font-mono text-mono-sm text-primary">
                {bombe.selectedStop ? `KEY: ${bombe.selectedStop.startKey}` : 'KEY: —'}
              </span>
            </div>
            <p className="font-mono text-mono-md text-on-surface break-all">
              {bombe.selectedStop
                ? bombe.selectedStop.decodedPreview
                : 'Click Run Christopher to sweep.'}
            </p>
          </div>
        </section>
      </aside>
    </main>
  );
}
