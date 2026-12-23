import type { SignalTrace } from '../../crypto/types';

interface SignalPathTraceProps {
  trace: SignalTrace | null;
}

export function SignalPathTrace({ trace }: SignalPathTraceProps) {
  const stages: { stage: string; val: string; role: 'endpoint' | 'reflector' | 'output' | 'normal' }[] =
    trace
      ? [
          { stage: 'IN', val: trace.input, role: 'endpoint' },
          { stage: 'PLUG', val: trace.plugboardIn, role: 'normal' },
          { stage: 'R3', val: trace.rightForward, role: 'normal' },
          { stage: 'R2', val: trace.middleForward, role: 'normal' },
          { stage: 'R1', val: trace.leftForward, role: 'normal' },
          { stage: 'UKW', val: trace.reflector, role: 'reflector' },
          { stage: "R1'", val: trace.leftReverse, role: 'normal' },
          { stage: "R2'", val: trace.middleReverse, role: 'normal' },
          { stage: "R3'", val: trace.rightReverse, role: 'normal' },
          { stage: "PLG'", val: trace.plugboardOut, role: 'normal' },
          { stage: 'OUT', val: trace.output, role: 'output' },
        ]
      : [
          { stage: 'IN', val: '·', role: 'endpoint' },
          { stage: 'PLUG', val: '·', role: 'normal' },
          { stage: 'R3', val: '·', role: 'normal' },
          { stage: 'R2', val: '·', role: 'normal' },
          { stage: 'R1', val: '·', role: 'normal' },
          { stage: 'UKW', val: '·', role: 'normal' },
          { stage: "R1'", val: '·', role: 'normal' },
          { stage: "R2'", val: '·', role: 'normal' },
          { stage: "R3'", val: '·', role: 'normal' },
          { stage: "PLG'", val: '·', role: 'normal' },
          { stage: 'OUT', val: '·', role: 'endpoint' },
        ];

  return (
    <article
      data-tour="enigma-signal"
      className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm"
    >
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-lg text-on-surface">Live Signal Path Trace</h2>
        <span className="font-mono text-mono-sm text-on-surface-variant">
          {trace ? `${trace.input} → ${trace.output}` : 'Press a key'}
        </span>
      </div>

      <div className="grid grid-cols-6 gap-gutter-xs">
        {stages.map((s) => (
          <div
            key={s.stage}
            className={
              s.role === 'output'
                ? 'rounded border p-gutter-xs flex flex-col items-center justify-center bg-secondary-container text-on-secondary-container border-secondary'
                : s.role === 'reflector'
                  ? 'rounded border p-gutter-xs flex flex-col items-center justify-center bg-primary text-on-primary border-primary'
                  : s.role === 'endpoint'
                    ? 'rounded border p-gutter-xs flex flex-col items-center justify-center bg-surface-container text-on-surface border-outline-variant'
                    : 'rounded border p-gutter-xs flex flex-col items-center justify-center bg-surface-container-lowest text-on-surface border-outline-variant'
            }
          >
            <span className="font-label text-label-sm opacity-75">{s.stage}</span>
            <span className="font-mono text-mono-md">{s.val}</span>
          </div>
        ))}
      </div>

      {trace && (
        <div className="flex items-center justify-between text-on-surface-variant pt-gutter-xs border-t border-outline-variant">
          <span className="font-label text-label-sm">Active Core Offsets (L·M·R)</span>
          <span className="font-mono text-mono-sm tabular-nums">
            +{trace.activeOffsets[0]} · +{trace.activeOffsets[1]} · +{trace.activeOffsets[2]}
          </span>
        </div>
      )}
    </article>
  );
}
