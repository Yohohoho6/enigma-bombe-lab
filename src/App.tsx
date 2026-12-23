import { useState } from 'react';
import { indexToChar } from './crypto/constants';
import type { BombeStop } from './crypto/types';
import { useBombe } from './hooks/useBombe';
import { useEnigma } from './hooks/useEnigma';
import { WorkbenchHeader, type WorkbenchView } from './components/WorkbenchHeader';
import { EnigmaWorkbench } from './components/enigma/EnigmaWorkbench';
import { ChristopherWorkbench } from './components/bombe/ChristopherWorkbench';
import { Christopher3DWorkbench } from './components/christopher3d/Christopher3DWorkbench';

export default function App() {
  const [activeView, setActiveView] = useState<WorkbenchView>('enigma');
  const enigma = useEnigma(activeView === 'enigma');
  const bombe = useBombe();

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
    </div>
  );
}
