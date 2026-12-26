import { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Check, Disc3, Moon, Sun, X } from 'lucide-react';
import type { Language, ThemeMode } from '../../core/storage/types';
import {
  DEFAULT_ONBOARDING_CATEGORY_IDS,
  createSampleVaultSnapshot,
} from '../../core/sampleData';
import { CompactDisc } from '../../modules/discs/CompactDisc';
import { getDiscAmbientColors, getDiscPresetById } from '../../modules/discs/discCatalog';

interface BsideOnboardingProps {
  open: boolean;
  isReplay: boolean;
  language: Language;
  theme: ThemeMode;
  onToggleLanguage: () => void;
  onToggleTheme: () => void;
  onConfirmShelf: (selectedCategoryIds: string[]) => void;
  onStartEmpty: () => void;
  onCloseReplay: () => void;
}

const FAN_SPRING = {
  type: 'spring' as const,
  stiffness: 310,
  damping: 26,
  mass: 0.86,
};

const EASE_EDITORIAL = [0.22, 1, 0.36, 1] as const;

/**
 * First-time Welcome Experience for B-Side ("Frosted Fan-Out CD Sleeve").
 * - Displays a tactile frosted-glass archival sleeve holding the 5 sample CDs
 *   (Coding, Writing, Security, Learning, Design) with Coding, Writing & Design pre-selected.
 * - Opens smoothly into a fan arc on hover/click on desktop, and on tap with a
 *   narrower viewport-safe arc on 375px mobile.
 * - Front frosted glass flap tilts subtly in 3D space (`rotateX`) when opened.
 */
export function BsideOnboarding({
  open,
  isReplay,
  language,
  theme,
  onToggleLanguage,
  onToggleTheme,
  onConfirmShelf,
  onStartEmpty,
  onCloseReplay,
}: BsideOnboardingProps) {
  const prefersReduced = useReducedMotion() ?? false;
  const isAr = language === 'ar';

  const sampleBundle = useMemo(() => createSampleVaultSnapshot('en', 'light'), []);
  const sampleCategories = sampleBundle.categories;
  const promptCountByCat = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const p of sampleBundle.prompts) {
      if (p.categoryId) counts[p.categoryId] = (counts[p.categoryId] ?? 0) + 1;
    }
    return counts;
  }, [sampleBundle]);

  const [selectedIds, setSelectedIds] = useState<Set<string>>(
    () => new Set(DEFAULT_ONBOARDING_CATEGORY_IDS),
  );
  const [fanOpen, setFanOpen] = useState(false);
  // True when the fan was opened by a mouse hover: the next click pins it open
  // instead of immediately closing it (hover-open + click would otherwise cancel out).
  const openedByHoverRef = useRef(false);
  const [hoveredCatId, setHoveredCatId] = useState<string | null>(null);
  const [isCompact, setIsCompact] = useState(() =>
    typeof window !== 'undefined' ? window.innerWidth < 640 : false,
  );

  // Reset default selection cleanly whenever opened
  useEffect(() => {
    if (!open) return;
    setSelectedIds(new Set(DEFAULT_ONBOARDING_CATEGORY_IDS));
    setFanOpen(false);
    openedByHoverRef.current = false;
  }, [open]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onResize = () => setIsCompact(window.innerWidth < 640);
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    if (!open || !isReplay) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onCloseReplay();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, isReplay, onCloseReplay]);

  const toggleCategory = (catId: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(catId)) next.delete(catId);
      else next.add(catId);
      return next;
    });
  };

  const activeAmbientPresetId = useMemo(() => {
    if (hoveredCatId) {
      return sampleCategories.find((c) => c.id === hoveredCatId)?.discConfig.presetId;
    }
    const firstSelected = sampleCategories.find((c) => selectedIds.has(c.id));
    return firstSelected?.discConfig.presetId ?? 'art-koi';
  }, [hoveredCatId, sampleCategories, selectedIds]);

  const ambient = getDiscAmbientColors(activeAmbientPresetId);
  const markFill = theme === 'dark' ? '#3a8c6e' : '#184234';
  const discSize = isCompact ? 92 : 124;
  const dirFactor = isAr ? -1 : 1;

  const handleConfirm = () => {
    const orderedIds = sampleCategories
      .filter((c) => selectedIds.has(c.id))
      .map((c) => c.id);
    onConfirmShelf(orderedIds);
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-labelledby="bside-onboarding-title"
          data-testid="bside-onboarding"
          dir={isAr ? 'rtl' : 'ltr'}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: prefersReduced ? 1 : 0.99 }}
          transition={{ duration: prefersReduced ? 0.14 : 0.28, ease: EASE_EDITORIAL }}
          className="fixed inset-0 z-[90] flex flex-col overflow-x-clip overflow-y-auto"
          style={{
            backgroundColor: 'var(--pv-bg)',
            color: 'var(--pv-text)',
          }}
        >
          {/* Ambient Watercolor Light-Bleed synced to hovered/selected CD */}
          <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
            <div
              className="absolute left-1/2 top-[18%] h-[360px] w-[440px] -translate-x-1/2 rounded-full transition-colors duration-700"
              style={{
                backgroundColor: ambient.primary,
                opacity: theme === 'dark' ? 0.16 : 0.32,
                filter: 'blur(115px)',
              }}
            />
            <div
              className="absolute bottom-[12%] end-[12%] h-[280px] w-[360px] rounded-full transition-colors duration-700"
              style={{
                backgroundColor: ambient.secondary,
                opacity: theme === 'dark' ? 0.12 : 0.25,
                filter: 'blur(120px)',
              }}
            />
          </div>

          {/* Minimal Top Bar */}
          <header className="relative z-10 mx-auto flex w-full max-w-[1120px] items-center justify-between px-4 py-4 sm:px-8 sm:py-5">
            <div dir="ltr" className="flex items-center gap-2.5">
              <svg width="22" height="22" viewBox="0 0 64 64" aria-hidden="true">
                <g fill={markFill}>
                  <path d="M13 2H51A11 11 0 0 1 62 13V51A11 11 0 0 1 51 62H35V48.748A18 18 0 1 0 29 48.748V62H13A11 11 0 0 1 2 51V13A11 11 0 0 1 13 2Z" />
                  <circle cx="32" cy="31" r="6" />
                </g>
              </svg>
              <span className="font-editorial text-[19px] font-semibold tracking-tight">
                B-Side
              </span>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={
                  theme === 'dark'
                    ? isAr
                      ? 'التبديل للوضع النهاري'
                      : 'Switch to light mode'
                    : isAr
                      ? 'التبديل للوضع الداكن'
                      : 'Switch to dark mode'
                }
                className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
              </button>

              <button
                type="button"
                onClick={onToggleLanguage}
                className="flex h-9 items-center rounded-full border px-3 text-xs font-medium transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.05]"
                style={{
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text)',
                }}
              >
                {isAr ? 'EN' : 'عربي'}
              </button>

              {isReplay && (
                <button
                  type="button"
                  onClick={onCloseReplay}
                  aria-label={isAr ? 'إغلاق الترحيب' : 'Close welcome'}
                  className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                  style={{
                    borderColor: 'var(--pv-border)',
                    color: 'var(--pv-text-secondary)',
                  }}
                >
                  <X size={15} />
                </button>
              )}
            </div>
          </header>

          {/* Main Centered Editorial Stage */}
          <div className="relative z-10 mx-auto flex w-full max-w-[760px] flex-1 flex-col items-center justify-center px-4 pb-10 pt-2 text-center sm:px-6">
            <motion.div
              initial={prefersReduced ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, ease: EASE_EDITORIAL }}
            >
              <h1
                id="bside-onboarding-title"
                className="font-editorial text-[28px] font-semibold leading-[1.18] tracking-tight sm:text-[42px]"
              >
                {isAr
                  ? 'لا تكتب نفس البرومبت. مرتين.'
                  : "Don't rewrite that prompt. Again."}
              </h1>
              <p
                className="mx-auto mt-2.5 max-w-md text-sm sm:text-[16px]"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                {isAr
                  ? 'احفظه مرة. وأطلقه في أي نموذج.'
                  : 'Press it once. Run it anywhere.'}
              </p>
            </motion.div>

            {/* FROSTED GLASS FAN-OUT CD SLEEVE STAGE */}
            <div
              data-testid="bside-sleeve"
              data-open={fanOpen ? 'true' : 'false'}
              onPointerEnter={(e) => {
                if (e.pointerType === 'mouse' && !fanOpen) {
                  openedByHoverRef.current = true;
                  setFanOpen(true);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === 'mouse') {
                  setHoveredCatId(null);
                }
              }}
              className="relative mt-5 flex w-full max-w-[440px] flex-col items-center pt-24 sm:mt-7 sm:pt-40 [perspective:1100px]"
            >
              {/* Sleeve Envelope Dimensions */}
              <div className="relative h-[176px] w-[208px] sm:h-[214px] sm:w-[258px] [transform-style:preserve-3d]">
                {/* 1. Back Archival Sleeve Board */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-[28px] border"
                  style={{
                    backgroundColor:
                      theme === 'dark'
                        ? 'rgba(38, 35, 31, 0.88)'
                        : 'rgba(238, 233, 224, 0.86)',
                    borderColor: 'var(--pv-border-strong)',
                    boxShadow:
                      theme === 'dark'
                        ? '0 26px 54px -20px rgba(0, 0, 0, 0.72), inset 0 1px 0 rgba(255,248,238,0.08)'
                        : '0 24px 50px -20px rgba(34, 28, 20, 0.2), inset 0 1px 0 rgba(255,255,255,0.85)',
                  }}
                />

                {/* 2. The 5 Sample Compact Discs Fanning Out as an Arc */}
                <div className="absolute inset-x-0 top-3 flex items-center justify-center sm:top-3.5">
                  {sampleCategories.map((cat, idx) => {
                    const offset = idx - 2; // -2, -1, 0, 1, 2
                    const isSelected = selectedIds.has(cat.id);

                    const closedX = dirFactor * offset * (isCompact ? 5 : 7);
                    const closedY = Math.abs(offset) * 3 + (isCompact ? 6 : 8);
                    const closedRotate = dirFactor * offset * 2.4;

                    const openSpread = isCompact ? 29 : 66;
                    const openAngle = isCompact ? 10.5 : 16;
                    const openLift = isCompact ? -64 : -86;
                    const selectedBoost = isSelected ? (isCompact ? -8 : -12) : 0;

                    const targetX = fanOpen ? dirFactor * offset * openSpread : closedX;
                    const targetY = fanOpen
                      ? openLift + Math.abs(offset) * (isCompact ? 10 : 14) + selectedBoost
                      : closedY;
                    const targetRotate = fanOpen ? dirFactor * offset * openAngle : closedRotate;
                    const targetScale = fanOpen ? (isSelected ? 1.03 : 0.96) : 0.94;

                    return (
                      <motion.button
                        key={cat.id}
                        type="button"
                        tabIndex={-1}
                        aria-hidden="true"
                        data-disc-id={cat.id}
                        onPointerEnter={() => setHoveredCatId(cat.id)}
                        onClick={(e) => {
                          e.stopPropagation();
                          openedByHoverRef.current = false;
                          if (!fanOpen) {
                            setFanOpen(true);
                            return;
                          }
                          toggleCategory(cat.id);
                        }}
                        animate={{
                          x: targetX,
                          y: targetY,
                          rotate: targetRotate,
                          scale: targetScale,
                          opacity: fanOpen && !isSelected ? 0.68 : 1,
                        }}
                        transition={prefersReduced ? { duration: 0.15 } : FAN_SPRING}
                        style={{
                          zIndex: 10 + idx + (hoveredCatId === cat.id ? 10 : 0),
                        }}
                        className="absolute flex cursor-pointer items-center justify-center rounded-full focus:outline-none"
                      >
                        <CompactDisc
                          presetId={cat.discConfig.presetId}
                          size={discSize}
                          alt=""
                        />
                        {fanOpen && isSelected && (
                          <span
                            className="pointer-events-none absolute -top-1 end-1 flex h-5 w-5 items-center justify-center rounded-full shadow-sm"
                            style={{
                              backgroundColor: 'var(--pv-ink)',
                              color: 'var(--pv-ink-contrast)',
                              // Counter-rotate so the check stays upright on the tilted disc
                              transform: `rotate(${-targetRotate}deg)`,
                            }}
                          >
                            <Check size={11} strokeWidth={2.8} />
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>

                {/* 3. Front Frosted Glass Pocket Flap with Subtle 3D Tilt */}
                <motion.button
                  type="button"
                  data-testid="bside-sleeve-flap"
                  aria-expanded={fanOpen}
                  onClick={() => {
                    if (openedByHoverRef.current) {
                      // First click after a hover-open pins the fan open.
                      openedByHoverRef.current = false;
                      setFanOpen(true);
                      return;
                    }
                    setFanOpen((prev) => !prev);
                  }}
                  animate={{
                    rotateX: prefersReduced ? 0 : fanOpen ? -16 : 0,
                    y: fanOpen ? 4 : 0,
                  }}
                  transition={prefersReduced ? { duration: 0.15 } : FAN_SPRING}
                  style={{
                    transformOrigin: 'bottom center',
                    zIndex: 30,
                    backgroundColor:
                      theme === 'dark'
                        ? 'rgba(34, 31, 27, 0.64)'
                        : 'rgba(255, 255, 255, 0.62)',
                    borderColor: 'var(--pv-glass-border)',
                    boxShadow: fanOpen
                      ? 'var(--pv-shadow-glass)'
                      : 'var(--pv-shadow-card)',
                  }}
                  className="absolute inset-x-0 bottom-0 flex h-[142px] w-full cursor-pointer flex-col justify-between rounded-[26px] border p-4 text-start backdrop-blur-xl sm:h-[172px] sm:p-5"
                >
                  {/* Top Specular Thumb Cutout Line + Brand Stamp */}
                  <div className="flex w-full items-center justify-between gap-2">
                    <span
                      dir="ltr"
                      className="font-mono-code text-[10.5px] font-semibold tracking-wider"
                      style={{ color: 'var(--pv-text-secondary)' }}
                    >
                      B-SIDE · 01
                    </span>
                    <span
                      className="inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium tabular-nums"
                      style={{
                        backgroundColor: 'var(--pv-glass-strong)',
                        borderColor: 'var(--pv-border)',
                        color: 'var(--pv-text)',
                      }}
                    >
                      <Disc3 size={10.5} aria-hidden="true" />
                      <span dir="ltr">
                        {selectedIds.size}/{sampleCategories.length}
                      </span>
                    </span>
                  </div>

                  {/* Sleeve Editorial Hint */}
                  <div>
                    <div
                      className="font-editorial text-sm font-semibold sm:text-[15.5px]"
                      style={{ color: 'var(--pv-text)' }}
                    >
                      {isAr ? 'مجموعة البداية' : 'Starter Pressings'}
                    </div>
                    <div
                      className="mt-0.5 text-[11px] sm:text-xs"
                      style={{ color: 'var(--pv-text-secondary)' }}
                    >
                      {fanOpen
                        ? isAr
                          ? 'اختر الأسطوانات التي تودّ البدء بها'
                          : 'Pick the discs you want on your shelf'
                        : isAr
                          ? 'المس الحافظة لفتح الأسطوانات'
                          : 'Hover or tap sleeve to fan discs'}
                    </div>
                  </div>
                </motion.button>
              </div>
            </div>

            {/* Accessible Tactile Disc Selection Chips (Keyboard + Screen-Reader + 375px Thumb Friendly) */}
            <div
              role="group"
              aria-label={isAr ? 'اختيار أسطوانات البداية' : 'Select starter category discs'}
              className="mt-5 flex max-w-lg flex-wrap items-center justify-center gap-1.5 sm:mt-6 sm:gap-2"
            >
              {sampleCategories.map((cat) => {
                const selected = selectedIds.has(cat.id);
                const preset = getDiscPresetById(cat.discConfig.presetId);
                const count = promptCountByCat[cat.id] ?? 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    aria-pressed={selected}
                    data-testid={`onboarding-chip-${cat.id}`}
                    onPointerEnter={() => setHoveredCatId(cat.id)}
                    onPointerLeave={() => setHoveredCatId(null)}
                    onClick={() => {
                      if (!fanOpen) setFanOpen(true);
                      toggleCategory(cat.id);
                    }}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-all active:scale-[0.97]"
                    style={{
                      backgroundColor: selected ? 'var(--pv-ink)' : 'var(--pv-glass)',
                      borderColor: selected ? 'var(--pv-ink)' : 'var(--pv-border-strong)',
                      color: selected ? 'var(--pv-ink-contrast)' : 'var(--pv-text-secondary)',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      className="h-2 w-2 shrink-0 rounded-full"
                      style={{
                        backgroundColor: selected ? preset.accentHex : preset.accentHex,
                        boxShadow: selected ? '0 0 0 1.5px rgba(255,255,255,0.65)' : undefined,
                      }}
                    />
                    <bdi>{cat.name}</bdi>
                    <span
                      dir="ltr"
                      className="font-mono-code text-[10.5px] tabular-nums opacity-75"
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Primary & Secondary CTAs */}
            <div className="mt-6 flex flex-col items-center gap-2.5 sm:mt-7">
              <button
                type="button"
                data-testid="onboarding-confirm"
                onClick={handleConfirm}
                className="inline-flex h-11 min-w-[200px] items-center justify-center rounded-full px-7 text-sm font-semibold transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--pv-ink)',
                  color: 'var(--pv-ink-contrast)',
                  boxShadow: 'var(--pv-shadow-capsule)',
                }}
              >
                {isAr ? 'افتح رفّك' : 'Open your shelf'}
              </button>

              <button
                type="button"
                data-testid="onboarding-empty"
                onClick={onStartEmpty}
                className="inline-flex h-9 items-center justify-center rounded-full px-4 text-xs font-medium transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                {isAr ? 'ابدأ فارغاً' : 'Start empty'}
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
