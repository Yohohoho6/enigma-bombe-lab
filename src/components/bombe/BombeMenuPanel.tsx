import { ALPHABET, ALL_ROTOR_ORDERS, REFLECTOR_IDS, ROTOR_IDS } from '../../crypto/constants';
import { CHALLENGE_PRESETS } from '../../crypto/presets';
import type { ChallengePreset, PositionTriple, ReflectorId, RotorId, RotorTriple } from '../../crypto/types';
import type { BombeOrderMode } from '../../hooks/useBombe';

interface BombeMenuPanelProps {
  ciphertext: string;
  crib: string;
  offset: number;
  validOffsets: { offset: number }[];
  orderMode: BombeOrderMode;
  singleRotorOrder: RotorTriple;
  selectedOrderKeys: string[];
  ringSettings: PositionTriple;
  reflector: ReflectorId;
  onChangeCiphertext: (value: string) => void;
  onChangeCrib: (value: string) => void;
  onChangeOffset: (value: number) => void;
  onChangeOrderMode: (mode: BombeOrderMode) => void;
  onChangeSingleRotor: (slot: 0 | 1 | 2, rotor: RotorId) => void;
  onToggleMultiOrder: (key: string) => void;
  onSelectSubsetOrders: () => void;
  onSelectAllOrders: () => void;
  onChangeRingSetting: (slot: 0 | 1 | 2, value: number) => void;
  onChangeReflector: (reflector: ReflectorId) => void;
  onLoadPreset: (preset: ChallengePreset) => void;
}

export function BombeMenuPanel({
  ciphertext,
  crib,
  offset,
  validOffsets,
  orderMode,
  singleRotorOrder,
  selectedOrderKeys,
  ringSettings,
  reflector,
  onChangeCiphertext,
  onChangeCrib,
  onChangeOffset,
  onChangeOrderMode,
  onChangeSingleRotor,
  onToggleMultiOrder,
  onSelectSubsetOrders,
  onSelectAllOrders,
  onChangeRingSetting,
  onChangeReflector,
  onLoadPreset,
}: BombeMenuPanelProps) {
  const slots: readonly (0 | 1 | 2)[] = [0, 1, 2];
  const slotPrefix = ['L', 'M', 'R'] as const;

  return (
    <aside className="lg:col-span-3 flex flex-col gap-gutter-md">
      <section className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-md">
        <header className="flex items-center justify-between gap-gutter-sm">
          <div>
            <h2 className="font-title text-title-lg text-on-surface">Intercept Menu</h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Load a preset or custom cipher
            </p>
          </div>
          <span
            role="status"
            className="inline-flex items-center px-gutter-sm py-gutter-xs rounded-full bg-primary/10 text-primary border border-outline-variant shrink-0"
          >
            <span className="font-label text-label-sm tabular-nums">
              {CHALLENGE_PRESETS.length} Menus
            </span>
          </span>
        </header>

        <div className="flex flex-col gap-gutter-sm">
          {CHALLENGE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onLoadPreset(preset)}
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
              <div className="flex items-center justify-between text-on-surface-variant font-mono text-mono-sm">
                <span>
                  {preset.rotorOrder.join('-')} · {preset.plugboardPairs.length} plugs
                </span>
                <span className="font-label text-label-sm">{preset.difficulty}</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
        <h2 className="font-title text-title-md text-on-surface">Menu Parameters</h2>

        <label className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-on-surface">Ciphertext Intercept</span>
          <input
            type="text"
            value={ciphertext}
            onChange={(e) => onChangeCiphertext(e.target.value)}
            placeholder="CIPHERTEXT"
            className="w-full px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface uppercase focus:border-primary focus:ring-1 focus:ring-primary"
          />
        </label>

        <div className="grid grid-cols-3 gap-gutter-sm">
          <label className="col-span-2 flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface">Known Crib</span>
            <input
              type="text"
              value={crib}
              onChange={(e) => onChangeCrib(e.target.value)}
              placeholder="WETTERBERICHT"
              className="w-full px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface uppercase focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-on-surface">Offset</span>
            <input
              type="number"
              min={0}
              value={offset}
              onChange={(e) => onChangeOffset(Math.max(0, Number(e.target.value) || 0))}
              className="w-full px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface tabular-nums focus:border-primary focus:ring-1 focus:ring-primary"
            />
          </label>
        </div>

        <div className="flex flex-col gap-gutter-xs">
          <span className="font-label text-label-sm text-on-surface-variant">
            Valid Surviving Offsets ({validOffsets.length})
          </span>
          <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto">
            {validOffsets.length === 0 ? (
              <span className="font-body text-body-md text-error">
                No clash-free offsets found
              </span>
            ) : (
              validOffsets.slice(0, 20).map((item) => (
                <button
                  key={item.offset}
                  type="button"
                  onClick={() => onChangeOffset(item.offset)}
                  className={
                    item.offset === offset
                      ? 'px-gutter-xs py-0.5 rounded bg-primary text-on-primary font-mono text-mono-sm tabular-nums'
                      : 'px-gutter-xs py-0.5 rounded bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container font-mono text-mono-sm tabular-nums'
                  }
                >
                  +{item.offset}
                </button>
              ))
            )}
          </div>
        </div>

        <div className="flex flex-col gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
          <span className="font-label text-label-sm text-on-surface">Rotor Search Mode</span>
          <div className="grid grid-cols-2 gap-gutter-xs">
            <button
              type="button"
              onClick={() => onChangeOrderMode('single')}
              className={
                orderMode === 'single'
                  ? 'py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm'
                  : 'py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container'
              }
            >
              Known Order (1)
            </button>
            <button
              type="button"
              onClick={() => onChangeOrderMode('multi')}
              className={
                orderMode === 'multi'
                  ? 'py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm'
                  : 'py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-label-sm hover:bg-surface-container'
              }
            >
              Multi-Order ({selectedOrderKeys.length})
            </button>
          </div>
        </div>

        {orderMode === 'single' ? (
          <div className="grid grid-cols-3 gap-gutter-xs">
            {slots.map((slot) => (
              <select
                key={slot}
                aria-label={`${slotPrefix[slot]} drum rotor`}
                value={singleRotorOrder[slot]}
                onChange={(e) => onChangeSingleRotor(slot, e.target.value as RotorId)}
                className="rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface py-gutter-xs px-gutter-xs"
              >
                {ROTOR_IDS.map((id) => (
                  <option key={id} value={id}>
                    {slotPrefix[slot]}: {id}
                  </option>
                ))}
              </select>
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between gap-gutter-xs">
              <span className="font-label text-label-sm text-on-surface-variant">
                Permutations ({selectedOrderKeys.length}/60)
              </span>
              <div className="flex items-center gap-gutter-xs">
                <button
                  type="button"
                  onClick={onSelectSubsetOrders}
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  Top 6
                </button>
                <button
                  type="button"
                  onClick={onSelectAllOrders}
                  className="font-label text-label-sm text-primary hover:underline"
                >
                  All 60
                </button>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-1 max-h-28 overflow-y-auto p-1 rounded bg-surface-container border border-outline-variant">
              {ALL_ROTOR_ORDERS.map((order) => {
                const key = order.join('-');
                const selected = selectedOrderKeys.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => onToggleMultiOrder(key)}
                    className={
                      selected
                        ? 'px-1 py-0.5 rounded bg-primary text-on-primary font-mono text-mono-sm'
                        : 'px-1 py-0.5 rounded bg-surface-container-lowest text-on-surface hover:bg-surface-variant font-mono text-mono-sm'
                    }
                  >
                    {key}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="grid grid-cols-4 gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
          {slots.map((slot) => (
            <label key={slot} className="flex flex-col gap-0.5">
              <span className="font-label text-label-sm text-on-surface-variant">
                Ring {slotPrefix[slot]}
              </span>
              <select
                value={ringSettings[slot]}
                onChange={(e) => onChangeRingSetting(slot, Number(e.target.value))}
                className="rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface py-0.5 px-1"
              >
                {ALPHABET.split('').map((ch, idx) => (
                  <option key={ch} value={idx}>
                    {ch}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label className="flex flex-col gap-0.5">
            <span className="font-label text-label-sm text-on-surface-variant">Refl.</span>
            <select
              value={reflector}
              onChange={(e) => onChangeReflector(e.target.value as ReflectorId)}
              className="rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface py-0.5 px-1"
            >
              {REFLECTOR_IDS.map((refId) => (
                <option key={refId} value={refId}>
                  {refId.replace('UKW-', '')}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
    </aside>
  );
}
