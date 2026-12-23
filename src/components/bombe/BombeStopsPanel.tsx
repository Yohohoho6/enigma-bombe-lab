import type { BombeStop } from '../../crypto/types';

interface BombeStopsPanelProps {
  stops: BombeStop[];
  selectedStopIndex: number | null;
  onSelectStop: (index: number) => void;
  onVerifyStopInEnigma: (stop: BombeStop) => void;
}

export function BombeStopsPanel({
  stops,
  selectedStopIndex,
  onSelectStop,
  onVerifyStopInEnigma,
}: BombeStopsPanelProps) {
  const activeStop =
    selectedStopIndex !== null ? (stops[selectedStopIndex] ?? null) : (stops[0] ?? null);

  return (
    <article
      data-tour="bombe-stops"
      className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-md"
    >
      <header className="flex items-center justify-between gap-gutter-sm">
        <div>
          <h2 className="font-title text-title-lg text-on-surface">Bombe Stops Found</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Click a stop to inspect or verify in Enigma
          </p>
        </div>
        <span
          className={
            stops.length > 0
              ? 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums'
              : 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-surface-container border border-outline-variant font-label text-label-sm text-on-surface-variant tabular-nums'
          }
        >
          {stops.length} Stop{stops.length === 1 ? '' : 's'}
        </span>
      </header>

      <div className="flex flex-col gap-gutter-xs max-h-48 overflow-y-auto">
        {stops.length === 0 ? (
          <p className="font-body text-body-md text-on-surface-variant">
            No Bombe stops recorded yet.
          </p>
        ) : (
          stops.map((stop, idx) => {
            const isSelected = idx === (selectedStopIndex ?? 0);
            return (
              <div
                key={`${stop.rotorOrder.join('-')}-${stop.startKey}-${idx}`}
                className={
                  isSelected
                    ? 'p-gutter-sm rounded bg-surface-container border border-primary flex flex-col gap-gutter-xs'
                    : 'p-gutter-sm rounded bg-surface-container-lowest border border-outline-variant hover:bg-surface-container flex flex-col gap-gutter-xs transition-colors duration-state-change'
                }
              >
                <button
                  type="button"
                  onClick={() => onSelectStop(idx)}
                  className="w-full text-left flex items-center justify-between gap-gutter-sm"
                >
                  <span className="font-mono text-mono-md text-primary shrink-0">
                    {stop.rotorOrder.join('-')} · {stop.startKey}
                  </span>
                  <span className="font-mono text-mono-sm text-on-surface-variant truncate">
                    {stop.testRegister}={stop.registerPartner} ({stop.deducedPlugboard.length}{' '}
                    plugs)
                  </span>
                </button>

                <div className="flex items-center justify-between gap-gutter-xs">
                  <span className="font-mono text-mono-sm text-on-surface-variant truncate">
                    {stop.decodedPreview}
                  </span>
                  <button
                    type="button"
                    data-tour={idx === 0 ? 'verify-first-stop' : undefined}
                    onClick={() => onVerifyStopInEnigma(stop)}
                    className="shrink-0 px-gutter-sm py-0.5 rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-sm transition-colors duration-state-change"
                  >
                    Verify Stop in Enigma
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant">
            Decoded Secret Message
          </span>
          <span className="font-mono text-mono-sm text-primary">
            {activeStop ? `KEY: ${activeStop.startKey}` : 'KEY: —'}
          </span>
        </div>

        <p className="font-mono text-mono-md text-on-surface break-all">
          {activeStop
            ? activeStop.decodedPreview
            : 'Run Christopher to locate matching rotor keys.'}
        </p>

        {activeStop && (
          <div className="flex flex-wrap items-center gap-1 pt-gutter-xs border-t border-outline-variant">
            <span className="font-label text-label-sm text-on-surface-variant mr-1">
              Deduced Stecker:
            </span>
            {activeStop.deducedPlugboard.length === 0 ? (
              <span className="font-mono text-mono-sm text-on-surface-variant">None required</span>
            ) : (
              activeStop.deducedPlugboard.map(([a, b]) => (
                <span
                  key={`${a}-${b}`}
                  className="px-gutter-xs py-0.5 rounded-full bg-primary text-on-primary font-mono text-mono-sm"
                >
                  {a}↔{b}
                </span>
              ))
            )}
          </div>
        )}
      </div>
    </article>
  );
}
