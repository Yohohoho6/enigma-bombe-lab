import { useCallback, useState } from 'react';
import { indexToChar } from './crypto/constants';
import type { BombeStop } from './crypto/types';
import { useBombe } from './hooks/useBombe';
import { useEnigma } from './hooks/useEnigma';
import { WorkbenchHeader, type WorkbenchView } from './components/WorkbenchHeader';
import { GuidedCursorTour } from './components/GuidedCursorTour';
import { EnigmaWorkbench } from './components/enigma/EnigmaWorkbench';
import { ChristopherWorkbench } from './components/bombe/ChristopherWorkbench';
import { Christopher3DWorkbench } from './components/christopher3d/Christopher3DWorkbench';

const GUIDE_STORAGE_KEY = 'bletchley-guide-dismissed';

function shouldOpenGuideOnLoad(): boolean {
  try {
    return window.localStorage.getItem(GUIDE_STORAGE_KEY) !== 'true';
  } catch {
    return true;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<WorkbenchView>('enigma');
  const [isGuideOpen, setIsGuideOpen] = useState<boolean>(shouldOpenGuideOnLoad);
  const enigma = useEnigma(activeView === 'enigma' && !isGuideOpen);
  const bombe = useBombe();

  const handleCloseGuide = useCallback((dontShowAgain: boolean) => {
    setIsGuideOpen(false);
    try {
      if (dontShowAgain) {
        window.localStorage.setItem(GUIDE_STORAGE_KEY, 'true');
      } else {
        window.localStorage.removeItem(GUIDE_STORAGE_KEY);
      }
    } catch {
      return;
    }
  }, []);

  const resetEnigmaMachine = enigma.resetMachine;
  const setBatchInput = enigma.setBatchInput;
  const setBombeOrderMode = bombe.setOrderMode;
  const setBombeSpeed = bombe.setSpeed;

  const handlePrepareStep1 = useCallback(() => {
    resetEnigmaMachine();
  }, [resetEnigmaMachine]);

  const handlePrepareStep2 = useCallback(() => {
    setBatchInput('WETTERBERICHTNORDSEE');
  }, [setBatchInput]);

  const handlePrepareStep4 = useCallback(() => {
    setBombeOrderMode('single');
    setBombeSpeed('max');
  }, [setBombeOrderMode, setBombeSpeed]);

  const handleSendToChristopher = (
    ciphertext: string,
    crib?: string,
    offset?: number,
  ) => {
    bombe.receiveCiphertextFromEnigma(ciphertext, crib);
    if (offset !== undefined) {
      bombe.setOffset(offset);
    }
    setActiveView('bombe');
  };

  const handleVerifyStopInEnigma = (stop: BombeStop, ciphertext: string) => {
    enigma.applyStopFromBombe(stop, ciphertext);
    setActiveView('enigma');
  };

  const headerProps =
    activeView === 'enigma'
      ? {
          statusLabel: 'Active Rotor Key',
          statusValue: enigma.positions.map(indexToChar).join(' · '),
          resetLabel: 'Reset Machine',
          onReset: enigma.resetMachine,
        }
      : activeView === 'bombe'
        ? {
            statusLabel: 'Sweep Progress',
            statusValue: `${String(bombe.progress.tested).padStart(5, '0')} / ${bombe.progress.total}`,
            resetLabel: 'Reset Drums',
            onReset: bombe.resetDrums,
          }
        : {
            statusLabel: 'Active Key',
            statusValue: (
              bombe.status !== 'running' && bombe.selectedStop
                ? bombe.selectedStop.startPositions
                : bombe.progress.currentPositions
            )
              .map(indexToChar)
              .join(' · '),
            resetLabel: 'Reset Machine',
            onReset: bombe.resetDrums,
          };

  return (
    <div className="min-h-screen flex flex-col bg-surface">
      <WorkbenchHeader
        activeView={activeView}
        onSelectView={setActiveView}
        statusLabel={headerProps.statusLabel}
        statusValue={headerProps.statusValue}
        resetLabel={headerProps.resetLabel}
        onReset={headerProps.onReset}
        onOpenGuide={() => setIsGuideOpen(true)}
      />

      {activeView === 'enigma' && (
        <EnigmaWorkbench
          enigma={enigma}
          onSendToChristopher={handleSendToChristopher}
        />
      )}

      {activeView === 'bombe' && (
        <ChristopherWorkbench
          bombe={bombe}
          onVerifyStopInEnigma={handleVerifyStopInEnigma}
        />
      )}

      {activeView === 'christopher3d' && (
        <Christopher3DWorkbench
          bombe={bombe}
          onVerifyStopInEnigma={handleVerifyStopInEnigma}
        />
      )}

      <GuidedCursorTour
        isOpen={isGuideOpen}
        activeView={activeView}
        onSelectView={setActiveView}
        onPrepareStep1={handlePrepareStep1}
        onPrepareStep2={handlePrepareStep2}
        onPrepareStep4={handlePrepareStep4}
        onClose={handleCloseGuide}
      />
    </div>
  );
}
