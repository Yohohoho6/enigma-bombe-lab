import { useMemo, useState } from 'react';
import { findValidCribOffsets, sanitizeAlpha, validateCribAlignment } from '../../crypto/menuBuilder';

interface QuickCribDebuggerProps {
  defaultCiphertext: string;
  defaultCrib: string;
  defaultOffset: number;
  onStepMachine: () => void;
  onLaunchChristopher: (ciphertext: string, crib: string, offset: number) => void;
}

export function QuickCribDebugger({
  defaultCiphertext,
  defaultCrib,
  defaultOffset,
  onStepMachine,
  onLaunchChristopher,
}: QuickCribDebuggerProps) {
  const [cipher, setCipher] = useState(defaultCiphertext);
  const [crib, setCrib] = useState(defaultCrib);
  const [offset, setOffset] = useState(defaultOffset);

  const cleanCipher = useMemo(() => sanitizeAlpha(cipher), [cipher]);
  const cleanCrib = useMemo(() => sanitizeAlpha(crib), [crib]);
  const alignment = useMemo(
    () => validateCribAlignment(cleanCipher, cleanCrib, offset),
    [cleanCipher, cleanCrib, offset],
  );
  const validOffsets = useMemo(
    () => findValidCribOffsets(cleanCipher, cleanCrib),
    [cleanCipher, cleanCrib],
  );

  return (
    <article className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-md">
      <header className="flex items-center justify-between gap-gutter-sm">
        <div>
          <h2 className="font-headline text-headline-md text-on-surface">Bombe Crib Check</h2>
          <p className="font-body text-body-md text-on-surface-variant">
            Validate crib alignment before sweeping
          </p>
        </div>
        <span
          className={
            alignment.valid
              ? 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-secondary-container text-on-secondary-container font-label text-label-sm tabular-nums'
              : 'inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-error-container text-on-error-container font-label text-label-sm tabular-nums'
          }
        >
          {alignment.valid ? `${validOffsets.length} Valid` : 'Clash'}
        </span>
      </header>

      <div className="flex flex-col gap-gutter-sm">
        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-on-surface">Ciphertext Intercept</span>
          <div className="relative flex items-center">
            <span
              className="material-symbols-outlined text-title-md text-on-surface-variant absolute left-gutter-sm pointer-events-none"
              aria-hidden="true"
            >
              key
            </span>
            <input
              type="text"
              value={cipher}
              onChange={(e) => setCipher(e.target.value)}
              placeholder="ENTER CIPHERTEXT"
              className="w-full pl-gutter-xl pr-gutter-md py-gutter-sm rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary uppercase"
            />
          </div>
        </label>

        <div className="grid grid-cols-3 gap-gutter-sm">
          <label className="col-span-2 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface">Known Crib Word</span>
            <input
              type="text"
              value={crib}
              onChange={(e) => setCrib(e.target.value)}
              placeholder="e.g. WETTERBERICHT"
              className="w-full px-gutter-sm py-gutter-sm rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary uppercase"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface">Crib Offset</span>
            <input
              type="number"
              min={0}
              max={Math.max(0, cleanCipher.length - cleanCrib.length)}
              value={offset}
              onChange={(e) => setOffset(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-gutter-sm py-gutter-sm rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface focus:border-primary focus:ring-1 focus:ring-primary tabular-nums"
            />
          </label>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-sm flex flex-col gap-gutter-xs">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant">
            Crib Alignment Check
          </span>
          <span
            className={
              alignment.valid
                ? 'font-label text-label-sm text-primary'
                : 'font-label text-label-sm text-error'
            }
          >
            {alignment.pairs.length === 0
              ? 'Crib exceeds cipher length'
              : alignment.valid
                ? 'Valid alignment'
                : `${alignment.clashes.length} Self-encryption clash${alignment.clashes.length > 1 ? 'es' : ''}`}
          </span>
        </div>

        <div className="flex flex-wrap gap-gutter-xs font-mono text-mono-sm">
          {alignment.pairs.slice(0, 14).map((p) => (
            <span
              key={p.index}
              className={
                p.clash
                  ? 'px-gutter-xs py-0.5 rounded bg-error-container text-on-error-container border border-error'
                  : 'px-gutter-xs py-0.5 rounded bg-surface-container text-on-surface border border-outline-variant'
              }
            >
              {p.cipherChar}→{p.cribChar}
            </span>
          ))}
        </div>
      </div>

      <footer className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
        <button
          type="button"
          onClick={onStepMachine}
          className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container transition-colors duration-state-change"
        >
          <span className="font-label text-label-lg">Step Key</span>
        </button>

        <button
          type="button"
          disabled={!alignment.valid}
          onClick={() => onLaunchChristopher(cleanCipher, cleanCrib, offset)}
          className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-primary text-on-primary hover:bg-primary-container disabled:opacity-50 transition-colors duration-state-change ease-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            play_arrow
          </span>
          <span className="font-label text-label-lg">Run in Christopher</span>
        </button>
      </footer>
    </article>
  );
}
