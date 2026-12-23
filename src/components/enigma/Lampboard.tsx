import { QWERTZ_ROWS } from '../../crypto/constants';

interface LampboardProps {
  activeLamp: string | null;
}

export function Lampboard({ activeLamp }: LampboardProps) {
  return (
    <div
      data-tour="enigma-lampboard"
      className="bg-inverse-surface rounded-lg p-gutter-md flex flex-col gap-gutter-sm border border-outline"
    >
      <div className="flex items-center justify-between">
        <span className="font-label text-label-sm text-inverse-on-surface">Lampboard Output</span>
        <span className="font-mono text-mono-sm text-inverse-primary">
          {activeLamp ? `LAMP: ${activeLamp}` : 'READY'}
        </span>
      </div>

      <div className="flex flex-col items-center gap-gutter-sm py-gutter-xs">
        {QWERTZ_ROWS.map((row, rowIdx) => (
          <div
            key={rowIdx}
            className="flex items-center justify-center gap-gutter-xs sm:gap-gutter-sm"
          >
            {row.map((letter) => {
              const lit = activeLamp === letter;
              return (
                <div
                  key={letter}
                  data-lamp={letter}
                  data-lit={lit ? 'true' : 'false'}
                  className={
                    lit
                      ? 'w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-secondary flex items-center justify-center font-mono text-mono-md bg-secondary-container text-on-secondary-container transition-colors duration-state-change'
                      : 'w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-outline flex items-center justify-center font-mono text-mono-md text-inverse-on-surface bg-surface-dim/10 transition-colors duration-state-change'
                  }
                >
                  {letter}
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
