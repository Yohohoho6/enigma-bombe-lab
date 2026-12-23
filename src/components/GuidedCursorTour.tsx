import { useCallback, useEffect, useRef, useState } from 'react';
import type { WorkbenchView } from './WorkbenchHeader';

interface GuidedCursorTourProps {
  isOpen: boolean;
  activeView: WorkbenchView;
  onSelectView: (view: WorkbenchView) => void;
  onPrepareStep1: () => void;
  onPrepareStep2: () => void;
  onPrepareStep4: () => void;
  onClose: (dontShowAgain: boolean) => void;
}

interface TourStep {
  id: string;
  view: WorkbenchView;
  spotlightSelector: string;
  clickSelectors: string[];
  title: string;
  description: string;
  actionHint: string;
  prepare?: 'step1' | 'step2' | 'step4';
}

interface RectBox {
  top: number;
  left: number;
  width: number;
  height: number;
}

interface RippleEffect {
  id: number;
  x: number;
  y: number;
}

const TOUR_STEPS: readonly TourStep[] = [
  {
    id: 'set-key',
    view: 'enigma',
    spotlightSelector: '[data-tour="enigma-rotors"]',
    clickSelectors: ['[data-tour="rotor-step-up-2"]', '[data-tour="rotor-step-up-2"]'],
    title: '1. Pick a Secret Rotor Key on Enigma',
    description:
      'First, choose a secret starting key on the Enigma rotors. Watch the cursor step the Right Rotor twice from A·A·A to A·A·C.',
    actionHint: 'Cursor setting secret key to A · A · C',
    prepare: 'step1',
  },
  {
    id: 'encrypt-text',
    view: 'enigma',
    spotlightSelector: '[data-tour="enigma-batch"]',
    clickSelectors: ['[data-tour="batch-encrypt-btn"]'],
    title: '2. Encrypt Your Text on Enigma',
    description:
      'Enter your plaintext ("WETTERBERICHTNORDSEE") in the Batch box and click Encrypt. Enigma scrambles every letter using your secret key A·A·C.',
    actionHint: 'Cursor clicking Encrypt / Decrypt Batch',
    prepare: 'step2',
  },
  {
    id: 'handoff',
    view: 'enigma',
    spotlightSelector: '[data-tour="enigma-batch"]',
    clickSelectors: ['[data-tour="send-to-christopher-btn"]'],
    title: '3. Send Ciphertext to Christopher',
    description:
      'Now hand your encrypted ciphertext and known crib word directly over to Christopher (the Turing-Welchman Bombe) to crack the key.',
    actionHint: 'Cursor clicking Send Ciphertext to Christopher',
  },
  {
    id: 'crack-bombe',
    view: 'bombe',
    spotlightSelector: '[data-tour="bombe-rack"]',
    clickSelectors: ['[data-tour="bombe-run-btn"]'],
    title: '4. Crack & Decrypt on Christopher',
    description:
      'Click "Run Christopher" to sweep rotor positions in a background Web Worker. Christopher eliminates contradictions and locates your exact secret key A·A·C!',
    actionHint: 'Cursor clicking Run Christopher',
    prepare: 'step4',
  },
  {
    id: 'verify-enigma',
    view: 'bombe',
    spotlightSelector: '[data-tour="bombe-stops"]',
    clickSelectors: ['[data-tour="verify-first-stop"]'],
    title: '5. Verify Decrypted Secret in Enigma',
    description:
      'Your recovered key (AAC) and decrypted text appear in Bombe Stops Found. Clicking "Verify Stop in Enigma" loads the key back into Enigma to confirm the full plaintext.',
    actionHint: 'Cursor clicking Verify Stop in Enigma',
  },
];

export function GuidedCursorTour({
  isOpen,
  activeView,
  onSelectView,
  onPrepareStep1,
  onPrepareStep2,
  onPrepareStep4,
  onClose,
}: GuidedCursorTourProps) {
  const [stepIndex, setStepIndex] = useState(0);
  const [dontShowAgain, setDontShowAgain] = useState(true);

  useEffect(() => {
    if (isOpen) {
      setStepIndex(0);
    }
  }, [isOpen]);
  const [spotlight, setSpotlight] = useState<RectBox | null>(null);
  const [cursorPos, setCursorPos] = useState<{ x: number; y: number }>({ x: 180, y: 180 });
  const [cursorPressed, setCursorPressed] = useState(false);
  const [ripples, setRipples] = useState<RippleEffect[]>([]);
  const [replayNonce, setReplayNonce] = useState(0);

  const timersRef = useRef<number[]>([]);
  const rippleIdRef = useRef(1);
  const callbacksRef = useRef({
    activeView,
    onSelectView,
    onPrepareStep1,
    onPrepareStep2,
    onPrepareStep4,
  });
  callbacksRef.current = {
    activeView,
    onSelectView,
    onPrepareStep1,
    onPrepareStep2,
    onPrepareStep4,
  };

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timersRef.current.push(id);
  }, []);

  const measureSpotlight = useCallback((selector: string): RectBox | null => {
    const el = document.querySelector(selector);
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const pad = 8;
    return {
      top: Math.max(8, rect.top - pad),
      left: Math.max(8, rect.left - pad),
      width: rect.width + pad * 2,
      height: rect.height + pad * 2,
    };
  }, []);

  const triggerRipple = useCallback(
    (x: number, y: number) => {
      const id = rippleIdRef.current++;
      setRipples((prev) => [...prev, { id, x, y }]);
      schedule(() => {
        setRipples((prev) => prev.filter((r) => r.id !== id));
      }, 560);
    },
    [schedule],
  );

  useEffect(() => {
    if (!isOpen) {
      clearTimers();
      return;
    }

    const step = TOUR_STEPS[stepIndex] as TourStep;
    clearTimers();

    if (step.prepare === 'step1') {
      callbacksRef.current.onPrepareStep1();
    } else if (step.prepare === 'step2') {
      callbacksRef.current.onPrepareStep2();
    } else if (step.prepare === 'step4') {
      callbacksRef.current.onPrepareStep4();
    }

    if (callbacksRef.current.activeView !== step.view) {
      callbacksRef.current.onSelectView(step.view);
    }

    schedule(() => {
      const targetEl = document.querySelector(step.spotlightSelector);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }

      schedule(() => {
        const box = measureSpotlight(step.spotlightSelector);
        setSpotlight(box);

        let delay = 240;
        step.clickSelectors.forEach((selector) => {
          schedule(() => {
            const updatedBox = measureSpotlight(step.spotlightSelector);
            if (updatedBox) setSpotlight(updatedBox);

            const clickEl = document.querySelector(selector) as HTMLElement | null;
            if (!clickEl) return;
            const rect = clickEl.getBoundingClientRect();
            const cx = rect.left + rect.width / 2;
            const cy = rect.top + rect.height / 2;
            setCursorPos({ x: cx, y: cy });

            schedule(() => {
              setCursorPressed(true);
              triggerRipple(cx, cy);
              if (clickEl.tagName === 'BUTTON') {
                clickEl.click();
              }

              schedule(() => {
                setCursorPressed(false);
              }, 180);
            }, 560);
          }, delay);

          delay += 920;
        });
      }, 280);
    }, 140);

    return clearTimers;
  }, [
    clearTimers,
    isOpen,
    measureSpotlight,
    replayNonce,
    schedule,
    stepIndex,
    triggerRipple,
  ]);

  useEffect(() => {
    if (!isOpen) return;
    const step = TOUR_STEPS[stepIndex] as TourStep;
    const updatePosition = () => {
      const box = measureSpotlight(step.spotlightSelector);
      if (box) setSpotlight(box);
    };

    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition, true);
    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition, true);
    };
  }, [isOpen, measureSpotlight, stepIndex]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose(dontShowAgain);
      } else if (e.key === 'ArrowRight') {
        setStepIndex((prev) => Math.min(TOUR_STEPS.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [dontShowAgain, isOpen, onClose]);

  if (!isOpen) return null;

  const step = TOUR_STEPS[stepIndex] as TourStep;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TOUR_STEPS.length - 1;

  const computeCardPosition = (): { top: number; left: number } => {
    const cardWidth = 360;
    const cardHeight = 235;
    const margin = 16;
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1280;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 800;

    if (!spotlight) {
      return {
        top: Math.max(margin, vh - cardHeight - margin),
        left: Math.max(margin, vw - cardWidth - margin),
      };
    }

    const spaceRight = vw - (spotlight.left + spotlight.width);
    const spaceLeft = spotlight.left;
    const spaceBelow = vh - (spotlight.top + spotlight.height);

    let left = spotlight.left;
    let top = spotlight.top + spotlight.height + 14;

    if (spaceRight >= cardWidth + margin) {
      left = spotlight.left + spotlight.width + 14;
      top = Math.min(vh - cardHeight - margin, Math.max(margin, spotlight.top));
    } else if (spaceLeft >= cardWidth + margin) {
      left = spotlight.left - cardWidth - 14;
      top = Math.min(vh - cardHeight - margin, Math.max(margin, spotlight.top));
    } else if (spaceBelow >= cardHeight + margin) {
      left = Math.min(vw - cardWidth - margin, Math.max(margin, spotlight.left));
      top = spotlight.top + spotlight.height + 14;
    } else {
      left = Math.min(vw - cardWidth - margin, Math.max(margin, spotlight.left));
      top = Math.max(margin, spotlight.top - cardHeight - 14);
    }

    return { top, left };
  };

  const cardPos = computeCardPosition();

  return (
    <div className="fixed inset-0 z-50 pointer-events-none">
      {spotlight && (
        <div
          aria-hidden="true"
          className="fixed rounded-lg border-2 border-secondary-container transition-all duration-300 ease-out pointer-events-none"
          style={{
            top: spotlight.top,
            left: spotlight.left,
            width: spotlight.width,
            height: spotlight.height,
            boxShadow: '0 0 0 9999px rgba(27, 28, 24, 0.56)',
          }}
        />
      )}

      {ripples.map((r) => (
        <span
          key={r.id}
          aria-hidden="true"
          className="fixed w-10 h-10 rounded-full border-2 border-secondary-container bg-secondary-container/35 animate-tour-ripple pointer-events-none z-50"
          style={{ top: r.y, left: r.x }}
        />
      ))}

      <div
        aria-hidden="true"
        className="fixed z-50 pointer-events-none transition-transform duration-500 ease-out"
        style={{
          top: 0,
          left: 0,
          transform: `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0) scale(${cursorPressed ? 0.82 : 1})`,
        }}
      >
        <svg
          width="30"
          height="30"
          viewBox="0 0 28 28"
          fill="none"
          className="-translate-x-1 -translate-y-1 drop-shadow-md"
        >
          <path
            d="M4 3L22 12.5L13.8 14.8L10.5 23L4 3Z"
            fill="#FEBA54"
            stroke="#293719"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <aside
        role="dialog"
        aria-label="Interactive walkthrough"
        className="fixed z-50 w-[min(360px,calc(100vw-32px))] bg-surface border border-outline-variant rounded-xl shadow-lg p-gutter-md flex flex-col gap-gutter-sm pointer-events-auto transition-all duration-300 ease-out"
        style={{ top: cardPos.top, left: cardPos.left }}
      >
        <div className="flex items-start justify-between gap-gutter-sm">
          <div>
            <span className="font-mono text-mono-sm text-secondary">
              STEP {stepIndex + 1} / {TOUR_STEPS.length}
            </span>
            <h2 className="font-headline text-title-lg text-on-surface">{step.title}</h2>
          </div>

          <button
            type="button"
            aria-label="Close walkthrough"
            onClick={() => onClose(dontShowAgain)}
            className="w-7 h-7 rounded bg-surface-container-low border border-outline-variant hover:bg-surface-container flex items-center justify-center text-on-surface shrink-0"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-md text-on-surface-variant">{step.description}</p>

        <div className="flex items-center justify-between gap-gutter-xs px-gutter-sm py-gutter-xs rounded bg-surface-container-low border border-outline-variant">
          <span className="font-mono text-mono-sm text-primary truncate">{step.actionHint}</span>
          <button
            type="button"
            onClick={() => setReplayNonce((n) => n + 1)}
            className="inline-flex items-center gap-1 px-gutter-xs py-0.5 rounded bg-secondary-container text-on-secondary-container font-label text-label-sm shrink-0 hover:opacity-90"
          >
            <span className="material-symbols-outlined text-body-md" aria-hidden="true">
              replay
            </span>
            <span>Replay</span>
          </button>
        </div>

        <div className="flex items-center justify-between gap-gutter-sm pt-gutter-xs border-t border-outline-variant">
          <label className="inline-flex items-center gap-gutter-xs cursor-pointer">
            <input
              type="checkbox"
              checked={dontShowAgain}
              onChange={(e) => setDontShowAgain(e.target.checked)}
              className="rounded border-outline-variant text-primary focus:ring-primary"
            />
            <span className="font-body text-label-sm text-on-surface-variant">Hide on open</span>
          </label>

          <div className="flex items-center gap-gutter-xs">
            <button
              type="button"
              disabled={isFirst}
              onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
              className="px-gutter-sm py-gutter-xs rounded bg-surface-container-lowest border border-outline-variant text-on-surface hover:bg-surface-container disabled:opacity-40 font-label text-label-sm"
            >
              Back
            </button>
            {isLast ? (
              <button
                type="button"
                onClick={() => onClose(dontShowAgain)}
                className="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-sm"
              >
                Done
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIndex((prev) => Math.min(TOUR_STEPS.length - 1, prev + 1))}
                className="px-gutter-md py-gutter-xs rounded bg-primary text-on-primary hover:bg-primary-container font-label text-label-sm"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </aside>
    </div>
  );
}
