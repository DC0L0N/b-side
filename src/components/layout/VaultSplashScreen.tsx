import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

const SPLASH_SESSION_KEY = 'pv_splash_seen_v1';
const FULL_SPLASH_MS = 1320;
const REDUCED_SPLASH_MS = 380;
const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

interface VaultSplashScreenProps {
  /** True once IndexedDB has hydrated the vault snapshot. */
  ready: boolean;
}

function wasSeenThisSession(): boolean {
  try {
    return window.sessionStorage.getItem(SPLASH_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markSeenThisSession(): void {
  try {
    window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
  } catch {
    // Ignore storage restriction (e.g., private browsing)
  }
}

/**
 * Serene Tactile Brand Splash Screen ("Vault Lock Seat")
 * - Uses the finalized #04 Vault Keyhole Disc mark with an animated SVG cutout mask.
 * - Plays once per browser tab session (~1.3s); repeat reloads in the same tab
 *   dismiss immediately once IndexedDB hydrates.
 * - Click or press Escape anytime to skip instantly; respects prefers-reduced-motion.
 */
export function VaultSplashScreen({ ready }: VaultSplashScreenProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const [playFull] = useState(() => !wasSeenThisSession());
  const [minElapsed, setMinElapsed] = useState(() => !playFull);
  const [skipped, setSkipped] = useState(false);

  // Sync theme color for the inline mark immediately (zero-flash dark mode hint already applied in index.html)
  const [isDark] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.classList.contains('dark'),
  );

  useEffect(() => {
    if (!playFull) return;
    const timer = window.setTimeout(() => {
      markSeenThisSession();
      setMinElapsed(true);
    }, prefersReduced ? REDUCED_SPLASH_MS : FULL_SPLASH_MS);
    return () => window.clearTimeout(timer);
  }, [playFull, prefersReduced]);

  const dismiss = () => {
    markSeenThisSession();
    setSkipped(true);
  };

  const visible = !skipped && (!ready || !minElapsed);

  useEffect(() => {
    if (!visible) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        markSeenThisSession();
        setSkipped(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [visible]);

  const markFill = isDark ? '#3a8c6e' : '#184234';
  const showWordmarkShift = playFull && !prefersReduced;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-live="polite"
          aria-label="Loading Prompt Vault"
          data-testid="vault-splash"
          onClick={dismiss}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: prefersReduced ? 1 : 1.018 }}
          transition={{ duration: prefersReduced ? 0.16 : 0.36, ease: EASE_EDITORIAL }}
          className="fixed inset-0 z-[100] flex cursor-pointer select-none items-center justify-center"
          style={{
            backgroundColor: 'var(--pv-bg)',
            color: 'var(--pv-text)',
          }}
        >
          {/* Always LTR lockup so the #04 mark stays to the left of the English brand name */}
          <div dir="ltr" className="relative flex items-center gap-3.5">
            {/* Mark glides gently from optical center to lockup start as wordmark enters */}
            <motion.div
              initial={
                showWordmarkShift
                  ? { opacity: 0, scale: 0.88, x: 84 }
                  : { opacity: 1, scale: 1, x: 0 }
              }
              animate={{
                opacity: 1,
                scale: 1,
                x: 0,
              }}
              transition={{
                opacity: { duration: 0.34, ease: EASE_EDITORIAL },
                scale: { duration: 0.44, ease: EASE_EDITORIAL },
                x: { duration: 0.56, delay: 0.62, ease: EASE_EDITORIAL },
              }}
              className="flex shrink-0 items-center justify-center will-change-transform"
            >
              <svg
                width="42"
                height="42"
                viewBox="0 0 64 64"
                aria-hidden="true"
                className="overflow-visible"
              >
                <defs>
                  <mask id="pv-splash-keyhole-mask">
                    <rect x="0" y="0" width="64" height="64" fill="#fff" />
                    {/* Keyhole slit rises smoothly from the bottom rim */}
                    <motion.rect
                      x="29"
                      width="6"
                      fill="#000"
                      initial={
                        showWordmarkShift ? { y: 62, height: 2 } : { y: 31, height: 33 }
                      }
                      animate={{ y: 31, height: 33 }}
                      transition={{
                        duration: 0.46,
                        delay: 0.16,
                        ease: EASE_EDITORIAL,
                      }}
                    />
                    {/* CD circular aperture expands and seats cleanly upward to (32, 31) */}
                    <motion.circle
                      cx="32"
                      fill="#000"
                      initial={
                        showWordmarkShift ? { cy: 39, r: 7 } : { cy: 31, r: 18 }
                      }
                      animate={{ cy: 31, r: 18 }}
                      transition={{
                        duration: 0.54,
                        delay: 0.18,
                        ease: EASE_EDITORIAL,
                      }}
                    />
                  </mask>
                </defs>

                {/* Deep pine rounded square tile with animated negative-space cutout */}
                <rect
                  x="2"
                  y="2"
                  width="60"
                  height="60"
                  rx="11"
                  fill={markFill}
                  mask="url(#pv-splash-keyhole-mask)"
                />

                {/* Center spindle dot glides smoothly into dead center (32, 31) */}
                <motion.circle
                  cx="32"
                  r="6"
                  fill={markFill}
                  initial={
                    showWordmarkShift
                      ? { cy: 40, opacity: 0, scale: 0.68 }
                      : { cy: 31, opacity: 1, scale: 1 }
                  }
                  animate={{ cy: 31, opacity: 1, scale: 1 }}
                  transition={{
                    duration: 0.5,
                    delay: 0.28,
                    ease: EASE_EDITORIAL,
                  }}
                  style={{ transformOrigin: '32px 31px' }}
                />
              </svg>
            </motion.div>

            {/* Editorial Serif Wordmark Reveal */}
            <motion.span
              initial={
                showWordmarkShift
                  ? { opacity: 0, x: -10 }
                  : { opacity: 1, x: 0 }
              }
              animate={{ opacity: 1, x: 0 }}
              transition={{
                duration: 0.48,
                delay: showWordmarkShift ? 0.68 : 0,
                ease: EASE_EDITORIAL,
              }}
              className="font-editorial text-[26px] font-semibold tracking-tight will-change-transform"
              style={{ color: 'var(--pv-text)' }}
            >
              Prompt Vault
            </motion.span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
