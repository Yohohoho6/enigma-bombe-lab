import { QWERTZ_ROWS } from '../../crypto/constants';

interface KeyboardProps {
  onPressKey: (letter: string) => void;
}

export function Keyboard({ onPressKey }: KeyboardProps) {
  return (
    <div
      data-tour="enigma-keyboard"
      className="bg-surface-container rounded-lg p-gutter-md border border-outline-variant flex flex-col gap-gutter-sm"
    >
      <span className="font-label text-label-sm text-on-surface-variant">Keyboard Input</span>
      <div className="flex flex-col items-center gap-gutter-sm">
        {QWERTZ_ROWS.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className="flex items-center justify-center gap-gutter-xs sm:gap-gutter-sm"
          >
            {row.map((letter) => (
              <button
                key={letter}
                type="button"
                data-key={letter}
                onClick={() => onPressKey(letter)}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded bg-surface-container-lowest border border-outline-variant font-mono text-mono-md text-on-surface hover:bg-surface-variant active:bg-primary active:text-on-primary transition-colors duration-state-change flex items-center justify-center"
              >
                {letter}
              </button>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
