import { useState } from 'react';
import type { EnigmaHistoryEntry } from '../../hooks/useEnigma';

interface CipherTapeProps {
  tapeIn: string;
  tapeOut: string;
  groupByFive: boolean;
  history: EnigmaHistoryEntry[];
  onToggleGroupByFive: () => void;
  onClearTape: () => void;
  onSendToChristopher: (ciphertext: string, crib?: string) => void;
}

function formatFiveLetterGroups(text: string, grouped: boolean): string {
  if (!text) return '—';
  if (!grouped) return text;
  const groups = text.match(/.{1,5}/g);
  return groups ? groups.join(' ') : text;
}

export function CipherTape({
  tapeIn,
  tapeOut,
  groupByFive,
  history,
  onToggleGroupByFive,
  onClearTape,
  onSendToChristopher,
}: CipherTapeProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!tapeOut) return;
    try {
      await navigator.clipboard.writeText(formatFiveLetterGroups(tapeOut, groupByFive));
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <article className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
        <h2 className="font-title text-title-lg text-on-surface">Cipher Tape</h2>
        <div className="flex items-center gap-gutter-xs">
          <button
            type="button"
            onClick={onToggleGroupByFive}
            className={
              groupByFive
                ? 'px-gutter-sm py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm transition-colors duration-state-change'
                : 'px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-on-surface hover:bg-surface-variant transition-colors duration-state-change'
            }
          >
            5-Group
          </button>
          <button
            type="button"
            disabled={!tapeOut}
            onClick={handleCopy}
            className="px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-on-surface hover:bg-surface-variant disabled:opacity-50 transition-colors duration-state-change"
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
          <button
            type="button"
            onClick={onClearTape}
            className="px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-on-surface hover:bg-surface-variant transition-colors duration-state-change"
          >
            Clear Tape
          </button>
        </div>
      </div>

      <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-sm flex flex-col gap-gutter-xs">
        <div className="flex items-baseline justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant shrink-0">IN</span>
          <span className="font-mono text-mono-md text-on-surface break-all text-right">
            {formatFiveLetterGroups(tapeIn, groupByFive)}
          </span>
        </div>
        <div className="border-t border-outline-variant pt-gutter-xs flex items-baseline justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-on-surface-variant shrink-0">OUT</span>
          <span className="font-mono text-mono-md text-secondary break-all text-right">
            {formatFiveLetterGroups(tapeOut, groupByFive)}
          </span>
        </div>
      </div>

      {tapeOut.length > 0 && (
        <button
          type="button"
          onClick={() => onSendToChristopher(tapeOut, tapeIn.slice(0, Math.min(tapeIn.length, 16)))}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-sm transition-colors duration-state-change"
        >
          <span className="material-symbols-outlined text-title-md" aria-hidden="true">
            send
          </span>
          <span>Send Ciphertext to Christopher</span>
        </button>
      )}

      {history.length > 0 && (
        <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
          <span className="font-label text-label-sm text-on-surface-variant">
            Character Log ({history.length})
          </span>
          <div className="max-h-28 overflow-y-auto flex flex-col gap-1">
            {history.slice(0, 12).map((entry) => (
              <div
                key={entry.id}
                className="flex items-center justify-between px-gutter-sm py-0.5 rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm"
              >
                <span className="text-on-surface">
                  {entry.input} → <strong className="text-secondary">{entry.output}</strong>
                </span>
                <span className="text-on-surface-variant tabular-nums">
                  {entry.rotorBefore} → {entry.rotorAfter}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </article>
  );
}
