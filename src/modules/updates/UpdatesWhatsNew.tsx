import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { MessageCircle, Sparkles, X } from 'lucide-react';
import type { Language, ThemeMode } from '../../core/storage/types';
import { DIALOG_SPRING } from '../../app/utils/vaultHelpers';
import {
  CHANGELOG_RELEASES,
  LATEST_RELEASE,
  getChangeTagLabel,
  type ChangeTag,
} from './changelogData';

interface UpdatesFloatingPillProps {
  visible: boolean;
  language: Language;
  onOpenChangelog: () => void;
  onDismiss: () => void;
}

/**
 * Calm, non-overlapping bottom-start floating alert capsule for unread releases.
 * Positioned opposite the Sonner Toaster (bottom-right in EN / bottom-left in AR)
 * so it never collides with centered shelf pills or multi-select dock.
 */
export function UpdatesFloatingPill({
  visible,
  language,
  onOpenChangelog,
  onDismiss,
}: UpdatesFloatingPillProps) {
  const isAr = language === 'ar';

  return (
    <AnimatePresence>
      {visible && (
        <div className="pointer-events-none fixed bottom-5 start-4 z-30 max-w-[calc(100vw-2rem)] sm:start-5">
          <motion.div
            role="status"
            data-testid="updates-floating-pill"
            initial={{ opacity: 0, y: 18, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={DIALOG_SPRING}
            className="pointer-events-auto flex items-center gap-2.5 rounded-full border py-1.5 pe-1.5 ps-3 backdrop-blur-2xl"
            style={{
              backgroundColor: 'var(--pv-glass-strong)',
              borderColor: 'var(--pv-glass-border)',
              boxShadow: 'var(--pv-shadow-dock)',
              color: 'var(--pv-text)',
            }}
          >
            <span
              aria-hidden="true"
              className="h-2 w-2 shrink-0 rounded-full"
              style={{ backgroundColor: 'var(--pv-status-text)' }}
            />

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span
                  dir="ltr"
                  className="font-mono-code shrink-0 text-[10.5px] font-semibold"
                  style={{ color: 'var(--pv-status-text)' }}
                >
                  {LATEST_RELEASE.version}
                </span>
                <span
                  className="truncate text-xs font-medium"
                  style={{ color: 'var(--pv-text)' }}
                >
                  {isAr ? LATEST_RELEASE.titleAr : LATEST_RELEASE.titleEn}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenChangelog}
              className="inline-flex h-8 shrink-0 items-center rounded-full px-3 text-xs font-semibold transition-transform active:scale-[0.98]"
              style={{
                backgroundColor: 'var(--pv-ink)',
                color: 'var(--pv-ink-contrast)',
              }}
            >
              {isAr ? 'التفاصيل' : 'Details'}
            </button>

            <button
              type="button"
              onClick={onDismiss}
              aria-label={isAr ? 'إغلاق تنبيه التحديثات' : 'Dismiss update notice'}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full opacity-65 transition-opacity hover:opacity-100"
              style={{ color: 'var(--pv-text-secondary)' }}
            >
              <X size={13.5} />
            </button>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface UpdatesDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  language: Language;
  theme: ThemeMode;
  onMarkSeen: () => void;
  onSuggestViaWhatsapp: () => void;
}

function getTagStyle(tag: ChangeTag): React.CSSProperties {
  if (tag === 'new') {
    return {
      backgroundColor: 'var(--pv-status-bg)',
      borderColor: 'var(--pv-status-border)',
      color: 'var(--pv-status-text)',
    };
  }
  return {
    backgroundColor: 'var(--pv-surface-subtle)',
    borderColor: 'var(--pv-border-strong)',
    color: 'var(--pv-text-secondary)',
  };
}

/**
 * Warm Editorial Frosted Changelog Modal powered by Radix Dialog + Framer Motion.
 */
export function UpdatesDialog({
  open,
  onOpenChange,
  language,
  theme,
  onMarkSeen,
  onSuggestViaWhatsapp,
}: UpdatesDialogProps) {
  const isAr = language === 'ar';

  const handleCloseAndAcknowledge = () => {
    onMarkSeen();
    onOpenChange(false);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onMarkSeen();
        onOpenChange(next);
      }}
    >
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild>
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="fixed inset-0 z-50 backdrop-blur-md"
                style={{
                  backgroundColor:
                    theme === 'dark' ? 'rgba(10, 9, 8, 0.56)' : 'rgba(28, 25, 21, 0.24)',
                }}
              />
            </Dialog.Overlay>

            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
              <Dialog.Content asChild>
                <motion.div
                  data-testid="updates-dialog"
                  dir={isAr ? 'rtl' : 'ltr'}
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 8 }}
                  transition={DIALOG_SPRING}
                  className="flex max-h-[84dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-3xl border backdrop-blur-2xl outline-none"
                  style={{
                    backgroundColor: 'var(--pv-glass-strong)',
                    borderColor: 'var(--pv-glass-border)',
                    boxShadow: 'var(--pv-shadow-glass)',
                    color: 'var(--pv-text)',
                  }}
                >
                  {/* Header */}
                  <div
                    className="flex items-start justify-between gap-3 border-b px-5 py-4 sm:px-6"
                    style={{ borderColor: 'var(--pv-border)' }}
                  >
                    <div className="min-w-0">
                      <Dialog.Title className="font-editorial flex items-center gap-2 text-xl font-semibold tracking-tight">
                        <Sparkles
                          size={16}
                          aria-hidden="true"
                          style={{ color: 'var(--pv-status-text)' }}
                        />
                        <span>{isAr ? 'سجل التحديثات' : "What's New"}</span>
                      </Dialog.Title>
                      <Dialog.Description
                        className="mt-1 text-xs"
                        style={{ color: 'var(--pv-text-secondary)' }}
                      >
                        {isAr
                          ? 'آخر التحسينات والميزات المضافة إلى الاستوديو المحلي.'
                          : 'Recent improvements and new capabilities shipped to B-Side.'}
                      </Dialog.Description>
                    </div>

                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label={isAr ? 'إغلاق سجل التحديثات' : 'Close updates'}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.06]"
                        style={{
                          borderColor: 'var(--pv-border)',
                          color: 'var(--pv-text-secondary)',
                        }}
                      >
                        <X size={15} />
                      </button>
                    </Dialog.Close>
                  </div>

                  {/* Chronological Release Timeline */}
                  <div
                    role="region"
                    tabIndex={0}
                    aria-label={isAr ? 'قائمة الإصدارات' : 'Release notes'}
                    className="no-scrollbar flex-1 divide-y overflow-y-auto px-5 py-2 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-black/15 sm:px-6 dark:focus-visible:ring-white/20"
                    style={{ borderColor: 'var(--pv-border)' }}
                  >
                    {CHANGELOG_RELEASES.map((release, idx) => (
                      <article
                        key={release.id}
                        className="py-4"
                        style={{ borderColor: 'var(--pv-border)' }}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            dir="ltr"
                            className="font-mono-code rounded-full border px-2 py-0.5 text-[11px] font-semibold"
                            style={
                              idx === 0
                                ? {
                                    backgroundColor: 'var(--pv-status-bg)',
                                    borderColor: 'var(--pv-status-border)',
                                    color: 'var(--pv-status-text)',
                                  }
                                : {
                                    backgroundColor: 'var(--pv-surface-subtle)',
                                    borderColor: 'var(--pv-border)',
                                    color: 'var(--pv-text-secondary)',
                                  }
                            }
                          >
                            {release.version}
                          </span>
                          <span
                            dir="ltr"
                            className="font-mono-code text-[11px]"
                            style={{ color: 'var(--pv-text-muted)' }}
                          >
                            {release.date}
                          </span>
                        </div>

                        <h3 className="font-editorial mt-2 text-[16px] font-semibold">
                          {isAr ? release.titleAr : release.titleEn}
                        </h3>
                        <p
                          className="mt-1 text-xs leading-relaxed"
                          style={{ color: 'var(--pv-text-secondary)' }}
                        >
                          {isAr ? release.summaryAr : release.summaryEn}
                        </p>

                        <ul className="mt-2.5 space-y-1.5">
                          {release.items.map((item, itemIdx) => (
                            <li
                              key={itemIdx}
                              className="flex items-start gap-2 text-xs leading-relaxed"
                              style={{ color: 'var(--pv-text-secondary)' }}
                            >
                              <span
                                className="mt-0.5 shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none"
                                style={getTagStyle(item.tag)}
                              >
                                {getChangeTagLabel(item.tag, language)}
                              </span>
                              <span className="min-w-0 flex-1">
                                {isAr ? item.textAr : item.textEn}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </article>
                    ))}
                  </div>

                  {/* Footer */}
                  <div
                    className="flex flex-wrap items-center justify-between gap-2.5 border-t px-5 py-3.5 sm:px-6"
                    style={{ borderColor: 'var(--pv-border)' }}
                  >
                    <button
                      type="button"
                      data-testid="updates-open-whatsapp"
                      onClick={() => {
                        onMarkSeen();
                        onOpenChange(false);
                        onSuggestViaWhatsapp();
                      }}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors hover:border-current"
                      style={{
                        backgroundColor: 'var(--pv-surface-solid)',
                        borderColor: 'var(--pv-border-strong)',
                        color: 'var(--pv-text)',
                      }}
                    >
                      <MessageCircle size={13.5} aria-hidden="true" />
                      <span>
                        {isAr ? 'اقتراح تعديل عبر واتساب' : 'Suggest via WhatsApp'}
                      </span>
                    </button>

                    <button
                      type="button"
                      data-testid="updates-ack-btn"
                      onClick={handleCloseAndAcknowledge}
                      className="inline-flex h-9 items-center rounded-full px-5 text-xs font-semibold transition-transform active:scale-[0.98]"
                      style={{
                        backgroundColor: 'var(--pv-ink)',
                        color: 'var(--pv-ink-contrast)',
                      }}
                    >
                      {isAr ? 'فهمت' : 'Got it'}
                    </button>
                  </div>
                </motion.div>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
