import { ALPHABET, MAX_PLUGBOARD_PAIRS } from '../../crypto/constants';
import type { PlugboardPair } from '../../crypto/types';

interface PlugboardProps {
  pairs: PlugboardPair[];
  pendingPlug: string | null;
  error: string | null;
  onToggleLetter: (letter: string) => void;
  onRemovePair: (letterA: string) => void;
  onClear: () => void;
}

export function Plugboard({
  pairs,
  pendingPlug,
  error,
  onToggleLetter,
  onRemovePair,
  onClear,
}: PlugboardProps) {
  const pairedSet = new Set<string>();
  for (const [a, b] of pairs) {
    pairedSet.add(a);
    pairedSet.add(b);
  }

  return (
    <div
      data-tour="enigma-plugboard"
      className="bg-surface-container rounded-lg p-gutter-md border border-outline-variant flex flex-col gap-gutter-sm"
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <div>
          <span className="font-label text-label-sm text-on-surface">
            Steckerbrett (Plugboard · {pairs.length}/{MAX_PLUGBOARD_PAIRS} pairs)
          </span>
          <p className="font-body text-body-md text-on-surface-variant">
            Click two letters to patch or click a patched letter to disconnect
          </p>
        </div>
        <button
          type="button"
          onClick={onClear}
          className="px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-on-surface hover:bg-surface-variant transition-colors duration-state-change shrink-0"
        >
          Clear Plugs
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="px-gutter-sm py-gutter-xs rounded bg-error-container text-on-error-container border border-error font-label text-label-sm"
        >
          {error}
        </div>
      )}

      <div className="grid grid-cols-9 sm:grid-cols-13 gap-gutter-xs">
        {ALPHABET.split('').map((letter) => {
          const isPending = pendingPlug === letter;
          const isPaired = pairedSet.has(letter);
          return (
            <button
              key={letter}
              type="button"
              data-plug={letter}
              onClick={() => onToggleLetter(letter)}
              className={
                isPending
                  ? 'h-7 rounded font-mono text-mono-sm border bg-secondary-container text-on-secondary-container border-secondary transition-colors duration-state-change flex items-center justify-center'
                  : isPaired
                    ? 'h-7 rounded font-mono text-mono-sm border bg-primary text-on-primary border-primary transition-colors duration-state-change flex items-center justify-center'
                    : 'h-7 rounded font-mono text-mono-sm border bg-surface-container-lowest text-on-surface border-outline-variant hover:bg-surface-variant transition-colors duration-state-change flex items-center justify-center'
              }
            >
              {letter}
            </button>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center gap-gutter-xs min-h-[28px]">
        {pairs.length === 0 ? (
          <span className="font-body text-body-md text-on-surface-variant">
            {pendingPlug
              ? `Select second letter to pair with ${pendingPlug}`
              : 'No plugboard pairs patched'}
          </span>
        ) : (
          pairs.map(([a, b]) => (
            <button
              key={`${a}-${b}`}
              type="button"
              onClick={() => onRemovePair(a)}
              title={`Disconnect ${a}↔${b}`}
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded-full bg-primary text-on-primary hover:bg-primary-container font-mono text-mono-sm transition-colors duration-state-change"
            >
              <span>
                {a}↔{b}
              </span>
              <span aria-hidden="true">×</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
