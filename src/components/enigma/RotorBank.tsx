import { ALPHABET, ROTORS, ROTOR_IDS, indexToChar, mod26 } from '../../crypto/constants';
import type { PositionTriple, RotorId, RotorTriple } from '../../crypto/types';

interface RotorBankProps {
  rotorOrder: RotorTriple;
  ringSettings: PositionTriple;
  positions: PositionTriple;
  initialPositions: PositionTriple;
  onChangeRotorType: (slotIndex: 0 | 1 | 2, rotorId: RotorId) => void;
  onChangeRingSetting: (slotIndex: 0 | 1 | 2, ring: number) => void;
  onStepRotor: (slotIndex: 0 | 1 | 2, delta: 1 | -1) => void;
  onResetToInitial: () => void;
}

const SLOT_LABELS: readonly string[] = ['Left', 'Middle', 'Right'];

export function RotorBank({
  rotorOrder,
  ringSettings,
  positions,
  initialPositions,
  onChangeRotorType,
  onChangeRingSetting,
  onStepRotor,
  onResetToInitial,
}: RotorBankProps) {
  const slots: readonly (0 | 1 | 2)[] = [0, 1, 2];

  return (
    <div data-tour="enigma-rotors" className="flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-gutter-xs">
        <span className="font-label text-label-sm text-on-surface-variant">
          Rotor Assembly (Left · Middle · Right)
        </span>
        <div className="flex items-center gap-gutter-sm">
          <span className="font-mono text-mono-sm text-on-surface-variant">
            Notches: {rotorOrder.map((id) => ROTORS[id].notch).join(' · ')}
          </span>
          <button
            type="button"
            onClick={onResetToInitial}
            className="px-gutter-sm py-0.5 rounded bg-surface-container-lowest border border-outline-variant font-label text-label-sm text-on-surface hover:bg-surface-variant transition-colors duration-state-change"
          >
            Reset to {initialPositions.map(indexToChar).join('')}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-gutter-md">
        {slots.map((slot) => {
          const rotorId = rotorOrder[slot];
          const pos = positions[slot];
          const ring = ringSettings[slot];
          const isAtNotch = pos === ROTORS[rotorId].notchIndex;

          return (
            <div
              key={slot}
              className="bg-surface-container border border-outline-variant rounded-lg p-gutter-sm flex flex-col items-center gap-gutter-xs"
            >
              <select
                aria-label={`${SLOT_LABELS[slot]} rotor type`}
                value={rotorId}
                onChange={(e) => onChangeRotorType(slot, e.target.value as RotorId)}
                className="w-full rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface py-gutter-xs px-gutter-sm"
              >
                {ROTOR_IDS.map((id) => (
                  <option key={id} value={id}>
                    Rotor {id}
                  </option>
                ))}
              </select>

              <button
                type="button"
                data-tour={`rotor-step-up-${slot}`}
                aria-label={`Step ${SLOT_LABELS[slot]} rotor forward`}
                onClick={() => onStepRotor(slot, 1)}
                className="w-full py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant hover:bg-surface-variant flex items-center justify-center text-on-surface transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  keyboard_arrow_up
                </span>
              </button>

              <div
                className={
                  isAtNotch
                    ? 'w-full py-gutter-sm rounded bg-inverse-surface text-inverse-on-surface flex flex-col items-center justify-center border border-secondary-container'
                    : 'w-full py-gutter-sm rounded bg-inverse-surface text-inverse-on-surface flex flex-col items-center justify-center border border-outline'
                }
              >
                <span className="font-mono text-mono-sm opacity-60">
                  {indexToChar(mod26(pos - 1))}
                </span>
                <span
                  className={
                    isAtNotch
                      ? 'font-mono text-mono-lg tabular-nums text-secondary-container'
                      : 'font-mono text-mono-lg tabular-nums'
                  }
                >
                  {indexToChar(pos)}
                </span>
                <span className="font-mono text-mono-sm opacity-60">
                  {indexToChar(mod26(pos + 1))}
                </span>
              </div>

              <button
                type="button"
                aria-label={`Step ${SLOT_LABELS[slot]} rotor backward`}
                onClick={() => onStepRotor(slot, -1)}
                className="w-full py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant hover:bg-surface-variant flex items-center justify-center text-on-surface transition-colors duration-state-change"
              >
                <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                  keyboard_arrow_down
                </span>
              </button>

              <label className="w-full flex items-center justify-between gap-gutter-xs pt-gutter-xs border-t border-outline-variant">
                <span className="font-label text-label-sm text-on-surface-variant">Ring</span>
                <select
                  aria-label={`${SLOT_LABELS[slot]} ring setting`}
                  value={ring}
                  onChange={(e) => onChangeRingSetting(slot, Number(e.target.value))}
                  className="rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-sm text-on-surface py-0.5 px-gutter-xs"
                >
                  {ALPHABET.split('').map((ch, idx) => (
                    <option key={ch} value={idx}>
                      {ch} ({String(idx + 1).padStart(2, '0')})
                    </option>
                  ))}
                </select>
              </label>
            </div>
          );
        })}
      </div>
    </div>
  );
}
