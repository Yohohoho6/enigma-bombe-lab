import { REFLECTOR_IDS } from '../../crypto/constants';
import { CHALLENGE_PRESETS } from '../../crypto/presets';
import type { ChallengePreset, ReflectorId } from '../../crypto/types';
import type { useEnigma } from '../../hooks/useEnigma';
import { CipherTape } from './CipherTape';
import { InterceptDossier } from './InterceptDossier';
import { Keyboard } from './Keyboard';
import { Lampboard } from './Lampboard';
import { Plugboard } from './Plugboard';
import { QuickCribDebugger } from './QuickCribDebugger';
import { RotorBank } from './RotorBank';
import { SignalPathTrace } from './SignalPathTrace';

interface EnigmaWorkbenchProps {
  enigma: ReturnType<typeof useEnigma>;
  onSendToChristopher: (ciphertext: string, crib?: string, offset?: number) => void;
}

export function EnigmaWorkbench({ enigma, onSendToChristopher }: EnigmaWorkbenchProps) {
  const defaultPreset = CHALLENGE_PRESETS[0] as ChallengePreset;

  return (
    <main className="flex-1 w-full max-w-[1440px] mx-auto px-gutter-lg py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      <InterceptDossier
        batchInput={enigma.batchInput}
        batchOutput={enigma.batchOutput}
        nonAlphaMode={enigma.nonAlphaMode}
        groupByFive={enigma.groupByFive}
        onChangeBatchInput={enigma.setBatchInput}
        onChangeNonAlphaMode={enigma.setNonAlphaMode}
        onToggleGroupByFive={() => enigma.setGroupByFive((prev) => !prev)}
        onRunBatch={() => enigma.runBatchEncrypt()}
        onSelectPreset={enigma.applyPreset}
        onSendToChristopher={(cipher, crib) => onSendToChristopher(cipher, crib)}
      />

      <section className="lg:col-span-5 flex flex-col gap-gutter-md">
        <article className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-lg flex flex-col gap-gutter-lg">
          <header className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-md">
            <div>
              <h2 className="font-headline text-headline-md text-on-surface">
                Enigma M3 Visual Machine
              </h2>
              <p className="font-body text-body-md text-on-surface-variant">
                Click keys or type A–Z on your keyboard
              </p>
            </div>

            <div className="inline-flex items-center rounded bg-surface-container border border-outline-variant p-0.5">
              {REFLECTOR_IDS.map((refId: ReflectorId) => (
                <button
                  key={refId}
                  type="button"
                  onClick={() => enigma.setReflector(refId)}
                  className={
                    enigma.reflector === refId
                      ? 'px-gutter-sm py-gutter-xs rounded bg-primary text-on-primary font-mono text-mono-sm transition-colors duration-state-change'
                      : 'px-gutter-sm py-gutter-xs rounded text-on-surface hover:bg-surface-container-lowest font-mono text-mono-sm transition-colors duration-state-change'
                  }
                >
                  {refId}
                </button>
              ))}
            </div>
          </header>

          <RotorBank
            rotorOrder={enigma.rotorOrder}
            ringSettings={enigma.ringSettings}
            positions={enigma.positions}
            initialPositions={enigma.initialPositions}
            onChangeRotorType={enigma.setRotorType}
            onChangeRingSetting={enigma.setRingSetting}
            onStepRotor={enigma.stepRotorManual}
            onResetToInitial={enigma.resetToInitial}
          />

          <Lampboard activeLamp={enigma.activeLamp} />

          <Keyboard onPressKey={enigma.pressKey} />

          <Plugboard
            pairs={enigma.plugboardPairs}
            pendingPlug={enigma.pendingPlug}
            error={enigma.plugError}
            onToggleLetter={enigma.togglePlugLetter}
            onRemovePair={enigma.removePlugPair}
            onClear={enigma.clearPlugboard}
          />
        </article>
      </section>

      <section className="lg:col-span-4 flex flex-col gap-gutter-md">
        {enigma.verifiedStopBanner && (
          <div
            role="status"
            className="bg-secondary-container text-on-secondary-container border border-secondary rounded-lg p-gutter-md flex flex-col gap-gutter-xs"
          >
            <div className="flex items-center justify-between gap-gutter-sm">
              <span className="font-title text-title-md">Bombe Stop Loaded</span>
              <span className="font-mono text-mono-sm">
                {enigma.verifiedStopBanner.rotorOrder.join('-')} ·{' '}
                {enigma.verifiedStopBanner.startKey}
              </span>
            </div>
            <p className="font-body text-body-md">
              Loaded {enigma.verifiedStopBanner.deducedCount} deduced plugboard pair
              {enigma.verifiedStopBanner.deducedCount === 1 ? '' : 's'} (rings{' '}
              <span className="font-mono">{enigma.verifiedStopBanner.ringKey}</span>
              {enigma.verifiedStopBanner.nonDefaultRings
                ? `, effective core ${enigma.verifiedStopBanner.effectiveCoreKey}`
                : ''}
              ). Inspect the Cipher Tape or add any remaining Stecker pairs below.
            </p>
          </div>
        )}

        <SignalPathTrace trace={enigma.lastTrace} />

        <CipherTape
          tapeIn={enigma.tapeIn}
          tapeOut={enigma.tapeOut}
          groupByFive={enigma.groupByFive}
          history={enigma.history}
          onToggleGroupByFive={() => enigma.setGroupByFive((prev) => !prev)}
          onClearTape={enigma.clearTape}
          onSendToChristopher={(cipher, crib) => onSendToChristopher(cipher, crib)}
        />

        <QuickCribDebugger
          defaultCiphertext={defaultPreset.ciphertext}
          defaultCrib={defaultPreset.crib}
          defaultOffset={defaultPreset.offset}
          onStepMachine={enigma.stepMachineOnce}
          onLaunchChristopher={(cipher, crib, offset) =>
            onSendToChristopher(cipher, crib, offset)
          }
        />
      </section>
    </main>
  );
}
