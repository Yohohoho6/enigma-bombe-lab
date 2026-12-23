import { useState } from 'react';
import { CHALLENGE_PRESETS } from '../../crypto/presets';
import type { ChallengePreset, NonAlphaMode } from '../../crypto/types';

interface InterceptDossierProps {
  batchInput: string;
  batchOutput: string;
  nonAlphaMode: NonAlphaMode;
  groupByFive: boolean;
  onChangeBatchInput: (val: string) => void;
  onChangeNonAlphaMode: (mode: NonAlphaMode) => void;
  onToggleGroupByFive: () => void;
  onRunBatch: () => void;
  onSelectPreset: (preset: ChallengePreset) => void;
  onSendToChristopher: (ciphertext: string, crib?: string) => void;
}

function formatGrouped(text: string, grouped: boolean): string {
  if (!text || !grouped) return text;
  const clean = text.replace(/\s+/g, '');
  const parts = clean.match(/.{1,5}/g);
  return parts ? parts.join(' ') : text;
}

export function InterceptDossier({
  batchInput,
  batchOutput,
  nonAlphaMode,
  groupByFive,
  onChangeBatchInput,
  onChangeNonAlphaMode,
  onToggleGroupByFive,
  onRunBatch,
  onSelectPreset,
  onSendToChristopher,
}: InterceptDossierProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!batchOutput) return;
    try {
      await navigator.clipboard.writeText(formatGrouped(batchOutput, groupByFive));
      setCopied(true);
      setTimeout(() => setCopied(false), 1400);
    } catch {
      setCopied(false);
    }
  };

  return (
    <aside className="lg:col-span-3 flex flex-col gap-gutter-md">
      <section className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-on-surface">Intercept Dossier</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Load a cipher &amp; crib to debug
            </p>
          </div>
          <span
            role="status"
            className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-primary/10 text-primary border border-outline-variant shrink-0"
          >
            <span className="font-label text-label-sm tabular-nums">
              {CHALLENGE_PRESETS.length} Cases
            </span>
          </span>
        </header>

        <div className="flex flex-col gap-gutter-sm">
          {CHALLENGE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onSelectPreset(preset)}
              className="w-full text-left bg-surface-container-lowest border border-outline-variant rounded p-gutter-md flex flex-col gap-gutter-xs hover:bg-surface-container cursor-pointer transition-colors duration-state-change ease-state-change"
            >
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="font-title text-title-md text-on-surface">{preset.title}</span>
                <span className="font-mono text-mono-sm text-primary">KEY: {preset.startKey}</span>
              </div>
              <p className="font-body text-body-md text-on-surface-variant">
                Crib:{' '}
                <span className="font-mono text-mono-sm text-on-surface">{preset.crib}</span>{' '}
                (offset {preset.offset})
              </p>
              <div className="flex items-center justify-between gap-gutter-xs">
                <span className="font-mono text-mono-sm text-on-surface-variant">
                  {preset.rotorOrder.join('-')} · {preset.plugboardPairs.length} plugs
                </span>
                <span className="px-gutter-xs py-0.5 rounded bg-surface-container text-on-surface-variant font-label text-label-sm">
                  {preset.difficulty}
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section
        data-tour="enigma-batch"
        className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm"
      >
        <h2 className="font-title text-title-md text-on-surface">Batch Encrypt / Decrypt</h2>
        <p className="font-body text-body-md text-on-surface-variant">
          Encrypt plaintext or decrypt ciphertext from the initial rotor key, then send to
          Christopher.
        </p>

        <textarea
          rows={3}
          value={batchInput}
          onChange={(e) => onChangeBatchInput(e.target.value)}
          placeholder="WETTERBERICHT NORDSEE"
          className="w-full px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:ring-1 focus:ring-primary uppercase"
        />

        <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
          <div className="inline-flex items-center rounded bg-surface-container border border-outline-variant p-0.5">
            <button
              type="button"
              onClick={() => onChangeNonAlphaMode('ignore')}
              className={
                nonAlphaMode === 'ignore'
                  ? 'px-gutter-sm py-0.5 rounded bg-primary text-on-primary font-label text-label-sm'
                  : 'px-gutter-sm py-0.5 rounded text-on-surface font-label text-label-sm'
              }
            >
              Strip A–Z
            </button>
            <button
              type="button"
              onClick={() => onChangeNonAlphaMode('passthrough')}
              className={
                nonAlphaMode === 'passthrough'
                  ? 'px-gutter-sm py-0.5 rounded bg-primary text-on-primary font-label text-label-sm'
                  : 'px-gutter-sm py-0.5 rounded text-on-surface font-label text-label-sm'
              }
            >
              Keep Non-Alpha
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleGroupByFive}
            className="px-gutter-sm py-0.5 rounded bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-on-surface hover:bg-surface-variant"
          >
            {groupByFive ? '5-Letter: On' : '5-Letter: Off'}
          </button>
        </div>

        <button
          type="button"
          data-tour="batch-encrypt-btn"
          onClick={onRunBatch}
          className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-container transition-colors duration-state-change ease-state-change font-label text-label-lg"
        >
          <span>Encrypt / Decrypt Batch</span>
        </button>

        {batchOutput && (
          <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-sm flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant">Output</span>
              <button
                type="button"
                onClick={handleCopy}
                className="font-label text-label-sm text-primary hover:underline"
              >
                {copied ? 'Copied' : 'Copy'}
              </button>
            </div>
            <p className="font-mono text-mono-sm text-secondary break-all">
              {formatGrouped(batchOutput, groupByFive)}
            </p>
            <button
              type="button"
              data-tour="send-to-christopher-btn"
              onClick={() =>
                onSendToChristopher(
                  batchOutput,
                  batchInput.toUpperCase().replace(/[^A-Z]/g, '').slice(0, 20),
                )
              }
              className="mt-1 w-full inline-flex items-center justify-center gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container border border-outline-variant hover:bg-surface-variant font-label text-label-sm text-on-surface transition-colors duration-state-change"
            >
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                hub
              </span>
              <span>Send Ciphertext to Christopher</span>
            </button>
          </div>
        )}
      </section>
    </aside>
  );
}
