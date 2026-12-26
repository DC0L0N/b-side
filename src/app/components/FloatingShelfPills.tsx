import { AnimatePresence, motion } from 'framer-motion';
import { Copy, Download, HardDrive, X } from 'lucide-react';
import type { Category, Language, PromptItem } from '../../core/storage/types';
import type { BackupReminderReason } from '../../modules/backup/backupReminder';
import { CompactDisc } from '../../modules/discs/CompactDisc';
import { DIALOG_SPRING } from '../utils/vaultHelpers';

interface FloatingShelfPillsProps {
  backupReminderReason: BackupReminderReason | null;
  unbackedEdits: number;
  quickResumePrompt: PromptItem | null;
  quickResumeCategory: Category | undefined;
  language: Language;
  onSnoozeReminder: () => void;
  onExportNow: () => void;
  onOpenQuickResume: (prompt: PromptItem) => void;
  onCopyQuickResume: (prompt: PromptItem) => void;
  onDismissQuickResume: () => void;
}

/**
 * Viewport-fixed bottom shelf capsules mounted outside route motion wrappers
 * so CSS transforms never trap `position: fixed`.
 */
export function FloatingShelfPills({
  backupReminderReason,
  unbackedEdits,
  quickResumePrompt,
  quickResumeCategory,
  language,
  onSnoozeReminder,
  onExportNow,
  onOpenQuickResume,
  onCopyQuickResume,
  onDismissQuickResume,
}: FloatingShelfPillsProps) {
  const isAr = language === 'ar';
  const quickResumeVisible = Boolean(quickResumePrompt);

  return (
    <>
      {/* Hybrid Backup Reminder Capsule (7 days or 25 edits since the last JSON backup) */}
      <AnimatePresence>
        {backupReminderReason && (
          <div
            className={`pointer-events-none fixed inset-x-0 z-30 flex justify-center px-4 transition-[bottom] duration-300 ${
              quickResumeVisible ? 'bottom-[76px]' : 'bottom-5'
            }`}
          >
            <motion.div
              role="status"
              data-testid="backup-reminder"
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              transition={DIALOG_SPRING}
              className="pointer-events-auto flex max-w-md items-center gap-3 rounded-full border py-1.5 pe-1.5 ps-4 backdrop-blur-2xl"
              style={{
                backgroundColor: 'var(--pv-glass-strong)',
                borderColor: 'var(--pv-glass-border)',
                boxShadow: 'var(--pv-shadow-dock)',
              }}
            >
              <HardDrive size={15} className="shrink-0" style={{ color: 'var(--pv-text-muted)' }} />
              <p className="min-w-0 flex-1 text-xs leading-snug">
                {backupReminderReason === 'edits' ? (
                  isAr ? (
                    <>
                      <span className="tabular-nums">{unbackedEdits}</span> تعديلاً لم تُحفظ في نسخة احتياطية
                    </>
                  ) : (
                    <>
                      <span className="tabular-nums">{unbackedEdits}</span> edits not in a backup yet
                    </>
                  )
                ) : isAr ? (
                  'مرّ أسبوع على تعديلات لم تُحفظ في نسخة احتياطية'
                ) : (
                  'A week of edits without a backup'
                )}
              </p>
              <button
                type="button"
                onClick={onSnoozeReminder}
                className="h-8 shrink-0 rounded-full px-3 text-xs font-medium transition-colors hover:bg-black/[0.05] dark:hover:bg-white/[0.07]"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                {isAr ? 'لاحقاً' : 'Later'}
              </button>
              <button
                type="button"
                onClick={onExportNow}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full px-3.5 text-xs font-semibold"
                style={{ backgroundColor: 'var(--pv-ink)', color: 'var(--pv-ink-contrast)' }}
              >
                <Download size={12} />
                <span>{isAr ? 'تصدير الآن' : 'Export now'}</span>
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Dismissible On-Demand Frosted Quick-Resume Pill */}
      <AnimatePresence>
        {quickResumePrompt && (
          <div className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center px-4">
            <motion.div
              initial={{ opacity: 0, y: 20, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 14, scale: 0.97 }}
              transition={DIALOG_SPRING}
              className="pointer-events-auto flex max-w-md items-center gap-3 rounded-full border py-1.5 pe-2 ps-2 backdrop-blur-2xl"
              style={{
                backgroundColor: 'var(--pv-glass-strong)',
                borderColor: 'var(--pv-glass-border)',
                boxShadow: 'var(--pv-shadow-dock)',
              }}
            >
              <CompactDisc
                presetId={quickResumeCategory?.discConfig.presetId ?? 'blank'}
                customSrc={quickResumeCategory?.bakedDataUrl}
                size={34}
                alt={quickResumePrompt.title}
              />
              <button
                type="button"
                onClick={() => onOpenQuickResume(quickResumePrompt)}
                className="min-w-0 flex-1 text-start"
              >
                <div className="text-[10.5px]" style={{ color: 'var(--pv-text-muted)' }}>
                  {isAr ? 'آخر برومبت مستخدم' : 'Last used'}
                </div>
                <div className="truncate text-start text-xs font-semibold">
                  <bdi>{quickResumePrompt.title}</bdi>
                </div>
              </button>
              <button
                type="button"
                onClick={() => onCopyQuickResume(quickResumePrompt)}
                title={isAr ? 'نسخ مجدداً' : 'Copy again'}
                className="inline-flex h-8 items-center gap-1 rounded-full px-3 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: 'var(--pv-ink)',
                  color: 'var(--pv-ink-contrast)',
                }}
              >
                <Copy size={11.5} />
                <span>{isAr ? 'نسخ' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={onDismissQuickResume}
                aria-label={isAr ? 'إغلاق الشريط' : 'Dismiss'}
                className="flex h-7 w-7 items-center justify-center rounded-full opacity-60 transition-opacity hover:opacity-100"
              >
                <X size={13.5} />
              </button>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
