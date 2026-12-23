export type WorkbenchView = 'enigma' | 'bombe' | 'christopher3d';

interface WorkbenchHeaderProps {
  activeView: WorkbenchView;
  onSelectView: (view: WorkbenchView) => void;
  statusLabel: string;
  statusValue: string;
  resetLabel: string;
  onReset: () => void;
  onOpenGuide: () => void;
}

const VIEW_META: Record<
  WorkbenchView,
  { icon: string; title: string; subtitle: string }
> = {
  enigma: {
    icon: 'settings_suggest',
    title: 'Bletchley Cryptanalysis',
    subtitle: 'Interactive Enigma M3 cipher machine & key debugger',
  },
  bombe: {
    icon: 'hub',
    title: 'Christopher Bombe Machine',
    subtitle: 'Parallel drum-bank cryptanalysis & Welchman diagonal board',
  },
  christopher3d: {
    icon: 'deployed_code',
    title: 'Christopher 3D Bombe',
    subtitle: 'Interactive 3D drum-chassis visualizer & crib key debugger',
  },
};

const NAV_TABS: { id: WorkbenchView; label: string }[] = [
  { id: 'enigma', label: 'Enigma Machine' },
  { id: 'bombe', label: 'Christopher Bombe' },
  { id: 'christopher3d', label: '3D Christopher' },
];

export function WorkbenchHeader({
  activeView,
  onSelectView,
  statusLabel,
  statusValue,
  resetLabel,
  onReset,
  onOpenGuide,
}: WorkbenchHeaderProps) {
  const meta = VIEW_META[activeView];

  return (
    <header className="border-b border-outline-variant bg-surface-container-low px-gutter-lg py-gutter-md">
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <div className="w-10 h-10 rounded-lg bg-primary text-on-primary flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
              {meta.icon}
            </span>
          </div>
          <div>
            <h1 className="font-headline text-headline-lg text-on-surface">{meta.title}</h1>
            <p className="font-body text-body-md text-on-surface-variant">{meta.subtitle}</p>
          </div>
        </div>

        <nav
          aria-label="Workbench views"
          className="inline-flex items-center gap-gutter-xs p-gutter-xs rounded-lg bg-surface-container border border-outline-variant"
        >
          {NAV_TABS.map((tab) => {
            const isActive = activeView === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-tour={`nav-${tab.id}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => onSelectView(tab.id)}
                className={
                  isActive
                    ? 'px-gutter-md py-gutter-xs rounded bg-primary text-on-primary font-label text-label-sm transition-colors duration-state-change'
                    : 'px-gutter-md py-gutter-xs rounded text-on-surface hover:bg-surface-container-lowest font-label text-label-sm transition-colors duration-state-change'
                }
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <div className="flex flex-wrap items-center gap-gutter-sm">
          <div className="flex items-center gap-gutter-sm px-gutter-md py-gutter-sm rounded-lg bg-surface-container-lowest border border-outline-variant">
            <span className="font-label text-label-sm text-on-surface-variant">{statusLabel}</span>
            <span className="font-mono text-mono-md text-primary tabular-nums">{statusValue}</span>
          </div>

          <button
            type="button"
            onClick={onOpenGuide}
            className="inline-flex items-center justify-center gap-gutter-xs px-gutter-md py-gutter-sm rounded bg-secondary-container text-on-secondary-container border border-secondary hover:opacity-90 transition-opacity duration-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              help_outline
            </span>
            <span className="font-label text-label-lg">How to Use</span>
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md py-gutter-sm rounded bg-surface-container-lowest text-on-surface border border-outline-variant hover:bg-surface-container transition-colors duration-state-change ease-state-change"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              restart_alt
            </span>
            <span className="font-label text-label-lg">{resetLabel}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
