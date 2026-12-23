import type { CribAlignment, MenuGraph } from '../../crypto/types';

interface DiagonalBoardPanelProps {
  alignment: CribAlignment;
  menu: MenuGraph | null;
  eliminatedCount: number;
}

export function DiagonalBoardPanel({
  alignment,
  menu,
  eliminatedCount,
}: DiagonalBoardPanelProps) {
  const loopEdgeSet = new Set<number>();
  if (menu) {
    for (const loop of menu.loops) {
      for (const edgeIdx of loop.edgeIndices) {
        loopEdgeSet.add(edgeIdx);
      }
    }
  }

  const nodeCoords = new Map<number, { x: number; y: number }>();
  if (menu && menu.nodes.length > 0) {
    const cx = 140;
    const cy = 84;
    const rx = 108;
    const ry = 62;
    menu.nodes.forEach((node, idx) => {
      const angle = (idx / menu.nodes.length) * Math.PI * 2 - Math.PI / 2;
      nodeCoords.set(node, {
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry,
      });
    });
  }

  return (
    <article className="bg-surface-container-low border border-outline-variant rounded-lg p-gutter-md flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between gap-gutter-sm">
        <h2 className="font-title text-title-lg text-on-surface">
          Diagonal Board &amp; Menu Loops
        </h2>
        <span
          className={
            alignment.valid
              ? 'font-label text-label-sm text-primary'
              : 'font-label text-label-sm text-error'
          }
        >
          {alignment.pairs.length === 0
            ? 'Invalid offset'
            : alignment.valid
              ? `${menu?.loops.length ?? 0} Loops · Reg ${menu?.testRegisterLetter ?? '—'}`
              : `${alignment.clashes.length} Clash`}
        </span>
      </div>

      <p className="font-body text-body-md text-on-surface-variant">
        Welchman symmetry links crib pairs across the 26×26 matrix. Contradictions eliminated:{' '}
        <strong className="font-mono text-on-surface tabular-nums">
          {eliminatedCount.toLocaleString()}
        </strong>
        .
      </p>

      {menu && menu.nodes.length > 0 && (
        <div className="bg-surface-container-lowest border border-outline-variant rounded p-gutter-xs">
          <svg
            viewBox="0 0 280 168"
            className="w-full h-40 block"
            role="img"
            aria-label="Bombe crib menu letter-loop graph"
          >
            {menu.edges.map((edge, idx) => {
              const p1 = nodeCoords.get(edge.from);
              const p2 = nodeCoords.get(edge.to);
              if (!p1 || !p2) return null;
              const inLoop = loopEdgeSet.has(idx);
              return (
                <line
                  key={`${edge.cribIndex}-${edge.from}-${edge.to}`}
                  x1={p1.x}
                  y1={p1.y}
                  x2={p2.x}
                  y2={p2.y}
                  stroke={inLoop ? '#825500' : '#C5C8BC'}
                  strokeWidth={inLoop ? 2 : 1.2}
                />
              );
            })}

            {menu.nodes.map((node) => {
              const pt = nodeCoords.get(node);
              if (!pt) return null;
              const isRegister = node === menu.testRegister;
              const letter = menu.nodeLetters[menu.nodes.indexOf(node)] ?? '';
              return (
                <g key={node}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={isRegister ? 12 : 9.5}
                    fill={isRegister ? '#FEBA54' : '#293719'}
                    stroke={isRegister ? '#825500' : '#FFFFFF'}
                    strokeWidth={1.5}
                  />
                  <text
                    x={pt.x}
                    y={pt.y + 0.5}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fill={isRegister ? '#724A00' : '#FFFFFF'}
                    fontSize={isRegister ? 11 : 9.5}
                    fontFamily="Courier Prime, monospace"
                    fontWeight="700"
                  >
                    {letter}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      )}

      <div className="grid grid-cols-3 gap-gutter-xs max-h-28 overflow-y-auto">
        {alignment.pairs.map((p) => (
          <div
            key={p.index}
            className={
              p.clash
                ? 'rounded border border-error bg-error-container text-on-error-container px-gutter-xs py-gutter-xs flex items-center justify-between font-mono text-mono-sm'
                : 'rounded border border-outline-variant bg-surface-container-lowest text-on-surface px-gutter-xs py-gutter-xs flex items-center justify-between font-mono text-mono-sm'
            }
          >
            <span>#{p.index + 1}</span>
            <span>
              {p.cipherChar}↔{p.cribChar}
            </span>
          </div>
        ))}
      </div>
    </article>
  );
}
