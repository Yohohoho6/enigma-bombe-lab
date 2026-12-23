import type { BombeStop } from '../../crypto/types';
import type { useBombe } from '../../hooks/useBombe';
import { BombeMenuPanel } from './BombeMenuPanel';
import { BombeStopsPanel } from './BombeStopsPanel';
import { DiagonalBoardPanel } from './DiagonalBoardPanel';
import { DrumRack } from './DrumRack';

interface ChristopherWorkbenchProps {
  bombe: ReturnType<typeof useBombe>;
  onVerifyStopInEnigma: (stop: BombeStop, ciphertext: string) => void;
}

export function ChristopherWorkbench({
  bombe,
  onVerifyStopInEnigma,
}: ChristopherWorkbenchProps) {
  return (
    <main className="flex-1 w-full max-w-[1440px] mx-auto px-gutter-lg py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      <BombeMenuPanel
        ciphertext={bombe.ciphertext}
        crib={bombe.crib}
        offset={bombe.offset}
        validOffsets={bombe.validOffsets}
        orderMode={bombe.orderMode}
        singleRotorOrder={bombe.singleRotorOrder}
        selectedOrderKeys={bombe.selectedOrderKeys}
        ringSettings={bombe.ringSettings}
        reflector={bombe.reflector}
        onChangeCiphertext={bombe.setCiphertext}
        onChangeCrib={bombe.setCrib}
        onChangeOffset={bombe.setOffset}
        onChangeOrderMode={bombe.setOrderMode}
        onChangeSingleRotor={bombe.setSingleRotorSlot}
        onToggleMultiOrder={bombe.toggleMultiOrderKey}
        onSelectSubsetOrders={bombe.selectPresetSubsetOrders}
        onSelectAllOrders={bombe.selectAllOrders}
        onChangeRingSetting={bombe.setRingSetting}
        onChangeReflector={bombe.setReflector}
        onLoadPreset={bombe.loadPreset}
      />

      <DrumRack
        progress={bombe.progress}
        status={bombe.status}
        speed={bombe.speed}
        selectedStop={bombe.selectedStop}
        errorMessage={bombe.errorMessage}
        onChangeSpeed={bombe.setSpeed}
        onStart={bombe.startSweep}
        onPause={bombe.pauseSweep}
        onResume={bombe.resumeSweep}
        onStep={bombe.stepOnce}
        onCancel={bombe.cancelSweep}
      />

      <section className="lg:col-span-4 flex flex-col gap-gutter-md">
        <DiagonalBoardPanel
          alignment={bombe.currentAlignment}
          menu={bombe.menu}
          eliminatedCount={bombe.progress.eliminated}
        />

        <BombeStopsPanel
          stops={bombe.stops}
          selectedStopIndex={bombe.selectedStopIndex}
          onSelectStop={bombe.setSelectedStopIndex}
          onVerifyStopInEnigma={(stop) => onVerifyStopInEnigma(stop, bombe.cleanCiphertext)}
        />
      </section>
    </main>
  );
}
