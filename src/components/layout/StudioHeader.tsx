import { motion } from 'framer-motion';
import { Bell, Moon, Plus, Search, Sun } from 'lucide-react';
import type { Language, NavSection, ThemeMode } from '../../core/storage/types';
import { SlidingCapsule } from '../ui/SlidingCapsule';

interface StudioHeaderProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  onOpenCommandPalette: () => void;
  onOpenUpdates: () => void;
  hasUnreadUpdates: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  language: Language;
  onToggleLanguage: () => void;
  masteryPercent: number;
  onNewPrompt: () => void;
  onLogoClick: () => void;
}

/**
 * Responsive Frosted Figma Frame 12 Capsule Navbar
 * - Powered by Framer Motion `layoutId` spring pills (zero manual resize observers!)
 * - Search trigger launches our Raycast-style Frosted `cmdk` Command Palette (`Ctrl+K`)
 * - Below `lg` (< 1024px): centered equal-width 4-column sliding capsule (zero stretched gaps!)
 */
export function StudioHeader({
  activeNav,
  onSelectNav,
  onOpenCommandPalette,
  onOpenUpdates,
  hasUnreadUpdates,
  theme,
  onToggleTheme,
  language,
  onToggleLanguage,
  masteryPercent,
  onNewPrompt,
  onLogoClick,
}: StudioHeaderProps) {
  const isAr = language === 'ar';

  const navOptions: Array<{ id: NavSection; label: string }> = [
    { id: 'vault', label: isAr ? 'المكتبة' : 'Vault' },
    { id: 'favorites', label: isAr ? 'المفضلة' : 'Favorites' },
    { id: 'recent', label: isAr ? 'الأخيرة' : 'Recent' },
    { id: 'settings', label: isAr ? 'الإعدادات' : 'Settings' },
  ];

  return (
    <motion.header
      layoutRoot
      className="sticky top-0 z-30 w-full border-b backdrop-blur-xl transition-colors"
      style={{
        backgroundColor:
          theme === 'dark' ? 'rgba(21, 20, 18, 0.76)' : 'rgba(250, 249, 247, 0.8)',
        borderColor: 'var(--pv-border)',
      }}
    >
      {/* Top Row */}
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-3 px-4 py-3 md:px-8 lg:py-3.5">
        {/* Start: Calm Editorial Brand Mark */}
        <button
          type="button"
          onClick={onLogoClick}
          className="group flex shrink-0 items-center gap-2.5 text-start transition-opacity hover:opacity-80"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 64 64"
            aria-hidden="true"
            className="shrink-0 transition-transform duration-200 group-hover:scale-[1.04]"
          >
            <g fill={theme === 'dark' ? '#3a8c6e' : '#184234'}>
              <path d="M13 2H51A11 11 0 0 1 62 13V51A11 11 0 0 1 51 62H35V48.748A18 18 0 1 0 29 48.748V62H13A11 11 0 0 1 2 51V13A11 11 0 0 1 13 2Z" />
              <circle cx="32" cy="31" r="6" />
            </g>
          </svg>
          <span
            dir="ltr"
            className="font-editorial text-[18px] font-semibold tracking-tight sm:text-[19px]"
          >
            B-Side
          </span>
        </button>

        {/* Center (Desktop lg+): Framer Motion Sliding Frosted Figma Capsule */}
        <nav
          aria-label={isAr ? 'التنقل الرئيسي' : 'Primary navigation'}
          className="hidden lg:block"
        >
          <SlidingCapsule
            layoutId="pv-nav-desktop"
            surface="glass"
            indicatorTone="light"
            size="md"
            options={navOptions}
            value={activeNav}
            onChange={onSelectNav}
            itemClassName="px-4 text-[13.5px]"
            trailingSlot={
              <>
                <button
                  type="button"
                  onClick={onOpenCommandPalette}
                  title={isAr ? 'بحث وأوامر سريعة (Ctrl+K)' : 'Search & Commands (Ctrl+K)'}
                  className="relative z-10 inline-flex h-[36px] items-center gap-1.5 rounded-full px-3.5 text-[13.5px] font-medium leading-none transition-opacity hover:opacity-80"
                  style={{ color: 'var(--pv-capsule-item-text)' }}
                >
                  <Search size={13.5} aria-hidden="true" />
                  <span className="sr-only xl:not-sr-only">{isAr ? 'بحث' : 'Search'}</span>
                  <kbd
                    dir="ltr"
                    aria-hidden="true"
                    className="font-mono-code hidden rounded-md border px-1.5 py-0.5 text-[10px] font-medium xl:inline-block"
                    style={{
                      borderColor: 'var(--pv-border-strong)',
                      color: 'var(--pv-text-muted)',
                    }}
                  >
                    ⌘K
                  </kbd>
                </button>

                <button
                  type="button"
                  onClick={onNewPrompt}
                  className="relative z-10 inline-flex h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[13.5px] font-medium leading-none transition-transform active:scale-[0.97]"
                  style={{
                    backgroundColor: 'var(--pv-capsule-cta-bg)',
                    color: 'var(--pv-capsule-cta-text)',
                  }}
                >
                  <Plus size={14} strokeWidth={2.2} />
                  <span>{isAr ? 'برومبت جديد' : 'New Prompt'}</span>
                </button>
              </>
            }
          />
        </nav>

        {/* End: Calm Utility Controls (+ Search & New Prompt below lg) */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {/* Quick Command Palette Trigger for Mobile & Tablet (< lg) */}
          <button
            type="button"
            onClick={onOpenCommandPalette}
            aria-label={isAr ? 'بحث سريع' : 'Quick search'}
            title="Ctrl+K"
            className="flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-black/[0.04] lg:hidden dark:hover:bg-white/[0.06]"
            style={{ color: 'var(--pv-text-secondary)' }}
          >
            <Search size={15.5} />
          </button>

          <button
            type="button"
            onClick={() => onSelectNav('settings')}
            title={isAr ? 'نضج المكتبة' : 'Vault Mastery'}
            className="tabular-nums hidden h-9 items-center rounded-full px-2.5 text-xs font-medium transition-colors hover:bg-black/[0.04] sm:inline-flex dark:hover:bg-white/[0.06]"
            style={{ color: 'var(--pv-text-muted)' }}
          >
            <span dir="ltr" className="font-mono-code text-[11.5px]">
              {masteryPercent}%
            </span>
          </button>

          <button
            type="button"
            data-testid="updates-header-btn"
            onClick={onOpenUpdates}
            title={isAr ? 'سجل التحديثات' : "What's New"}
            aria-label={
              hasUnreadUpdates
                ? isAr
                  ? 'سجل التحديثات (تحديث جديد)'
                  : "What's New (unread update)"
                : isAr
                  ? 'سجل التحديثات'
                  : "What's New"
            }
            className="relative flex h-9 w-9 items-center justify-center rounded-full transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
            style={{ color: 'var(--pv-text-secondary)' }}
          >
            <Bell size={15.5} />
            {hasUnreadUpdates && (
              <span
                aria-hidden="true"
                className="absolute end-2 top-2 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: 'var(--pv-status-text)' }}
              />
            )}
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={
              theme === 'dark'
                ? isAr
                  ? 'الوضع النهاري'
                  : 'Light mode'
                : isAr
                  ? 'الوضع الداكن'
                  : 'Dark mode'
            }
            aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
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

          <button
            type="button"
            onClick={onNewPrompt}
            aria-label={isAr ? 'برومبت جديد' : 'New Prompt'}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-transform active:scale-[0.97] sm:px-3.5 lg:hidden"
            style={{
              backgroundColor: 'var(--pv-capsule-cta-bg)',
              color: 'var(--pv-capsule-cta-text)',
            }}
          >
            <Plus size={14} strokeWidth={2.2} />
            <span className="hidden sm:inline">{isAr ? 'برومبت جديد' : 'New Prompt'}</span>
          </button>
        </div>
      </div>

      {/* Tablet & Mobile Centered Equal-Width Sliding Capsule (< lg) */}
      <div className="px-4 pb-3 md:px-8 lg:hidden">
        <div className="mx-auto w-full max-w-[440px]">
          <SlidingCapsule
            layoutId="pv-nav-mobile"
            surface="glass"
            indicatorTone="light"
            layout="equal"
            size="sm"
            options={navOptions}
            value={activeNav}
            onChange={onSelectNav}
            className="w-full"
            itemClassName="px-2 text-xs sm:text-[13px]"
            ariaLabel={isAr ? 'التنقل الرئيسي' : 'Primary navigation'}
          />
        </div>
      </div>
    </motion.header>
  );
}
