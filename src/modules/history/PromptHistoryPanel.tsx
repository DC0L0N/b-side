import { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { Clock3, RotateCcw, X } from 'lucide-react';
import type { Language, PromptRevision } from '../../core/storage/types';
import type { RevisionComparable } from './historyModel';
import { diffStats, diffWords } from './wordDiff';

interface PromptHistoryPanelProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  language: Language;
  /** Current editor state, used as the "after" side of every comparison. */
  current: RevisionComparable;
  loadRevisions: () => Promise<PromptRevision[]>;
  onRestore: (revision: PromptRevision) => void;
}

const SHEET_SPRING = { type: 'spring' as const, stiffness: 420, damping: 38, mass: 0.9 };

function formatRelative(iso: string, language: Language): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  const diffSec = Math.round((t - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(language === 'ar' ? 'ar' : 'en', { numeric: 'auto' });
  const abs = Math.abs(diffSec);
  if (abs < 60) return rtf.format(diffSec, 'second');
  if (abs < 3600) return rtf.format(Math.round(diffSec / 60), 'minute');
  if (abs < 86400) return rtf.format(Math.round(diffSec / 3600), 'hour');
  if (abs < 86400 * 30) return rtf.format(Math.round(diffSec / 86400), 'day');
  return rtf.format(Math.round(diffSec / (86400 * 30)), 'month');
}

function formatAbsolute(iso: string, language: Language): string {
  const t = Date.parse(iso);
  if (!Number.isFinite(t)) return '';
  return new Intl.DateTimeFormat(language === 'ar' ? 'ar' : 'en', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(t);
}

/**
 * Frosted side sheet listing up to 10 past saved states of a prompt.
 * Selecting one shows a word-level diff (removed = soft strike, added = warm sage tint)
 * against the current editor text, with a single "Restore" action.
 */
export function PromptHistoryPanel({
  open,
  onOpenChange,
  language,
  current,
  loadRevisions,
  onRestore,
}: PromptHistoryPanelProps) {
  const isAr = language === 'ar';
  const [revisions, setRevisions] = useState<PromptRevision[] | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    let active = true;
    setRevisions(null);
    void loadRevisions().then((list) => {
      if (!active) return;
      setRevisions(list);
      setSelectedId(list[0]?.id ?? null);
    });
    return () => {
      active = false;
    };
  }, [open, loadRevisions]);

  const selected = revisions?.find((r) => r.id === selectedId) ?? null;

  const contentDiff = useMemo(
    () => (selected ? diffWords(selected.content, current.content) : []),
    [selected, current.content],
  );
  const stats = useMemo(() => diffStats(contentDiff), [contentDiff]);
  const titleChanged = selected ? selected.title !== current.title : false;
  const variablesChanged = selected
    ? selected.variables.map((v) => v.name).join('|') !== current.variables.map((v) => v.name).join('|')
    : false;
  const identical =
    selected !== null &&
    !titleChanged &&
    stats.added === 0 &&
    stats.removed === 0 &&
    (selected.description ?? '') === (current.description ?? '');

  // The sheet slides in from the inline-end edge: right in LTR, left in RTL.
  const offscreenX = isAr ? '-104%' : '104%';

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            <Dialog.Overlay asChild forceMount>
              <motion.div
                className="fixed inset-0 z-50 bg-black/20 backdrop-blur-[2px]"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
              />
            </Dialog.Overlay>
            <Dialog.Content asChild forceMount aria-describedby={undefined}>
              <motion.aside
                dir={isAr ? 'rtl' : 'ltr'}
                initial={{ x: offscreenX }}
                animate={{ x: 0 }}
                exit={{ x: offscreenX }}
                transition={SHEET_SPRING}
                className="fixed inset-y-0 end-0 z-50 flex w-full max-w-[520px] flex-col border-s backdrop-blur-2xl sm:inset-y-3 sm:end-3 sm:rounded-3xl sm:border"
                style={{
                  backgroundColor: 'var(--pv-glass-strong)',
                  borderColor: 'var(--pv-glass-border)',
                  boxShadow: 'var(--pv-shadow-glass)',
                  color: 'var(--pv-text)',
                }}
              >
                {/* Header */}
                <div className="flex items-start justify-between gap-3 px-6 pb-4 pt-6">
                  <div>
                    <Dialog.Title className="font-editorial text-xl font-semibold tracking-tight">
                      {isAr ? 'السجل' : 'History'}
                    </Dialog.Title>
                    <p className="mt-1 text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                      {isAr
                        ? 'آخر 10 حالات محفوظة لهذا البرومبت، مقارنةً بما في المحرر الآن.'
                        : 'The last 10 saved states of this prompt, compared with the editor now.'}
                    </p>
                  </div>
                  <Dialog.Close
                    aria-label={isAr ? 'إغلاق' : 'Close'}
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-black/[0.05] dark:hover:bg-white/[0.07]"
                  >
                    <X size={16} />
                  </Dialog.Close>
                </div>

                {revisions === null ? (
                  <div className="px-6 py-10 text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                    {isAr ? 'جارٍ التحميل…' : 'Loading…'}
                  </div>
                ) : revisions.length === 0 ? (
                  <div className="mx-6 mt-2 rounded-2xl border px-5 py-8 text-center" style={{ borderColor: 'var(--pv-border)' }}>
                    <Clock3 size={20} className="mx-auto mb-3" style={{ color: 'var(--pv-text-muted)' }} />
                    <p className="text-sm font-medium">{isAr ? 'لا يوجد سجل بعد' : 'No history yet'}</p>
                    <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--pv-text-muted)' }}>
                      {isAr
                        ? 'كل حفظ يغيّر العنوان أو النص أو المتغيرات يُضيف الحالة السابقة هنا.'
                        : 'Every save that changes the title, text, or variables keeps the previous state here.'}
                    </p>
                  </div>
                ) : (
                  <div className="flex min-h-0 flex-1 flex-col">
                    {/* Timeline */}
                    <ol className="max-h-[38%] shrink-0 space-y-1 overflow-y-auto px-4 pb-3">
                      {revisions.map((rev, idx) => {
                        const active = rev.id === selectedId;
                        return (
                          <li key={rev.id}>
                            <button
                              type="button"
                              onClick={() => setSelectedId(rev.id)}
                              className="flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-start transition-colors"
                              style={{
                                backgroundColor: active ? 'var(--pv-capsule-active-bg)' : 'transparent',
                                boxShadow: active ? 'var(--pv-shadow-capsule)' : undefined,
                              }}
                            >
                              <span
                                className="h-2 w-2 shrink-0 rounded-full"
                                style={{
                                  backgroundColor: active ? 'var(--pv-ink)' : 'var(--pv-border-strong)',
                                }}
                              />
                              <span className="min-w-0 flex-1">
                                <span className="block truncate text-[13px] font-medium">
                                  <bdi>{rev.title}</bdi>
                                </span>
                                <span className="block text-[11px]" style={{ color: 'var(--pv-text-muted)' }}>
                                  {formatAbsolute(rev.savedAt, language)}
                                </span>
                              </span>
                              <span className="shrink-0 text-[11px]" style={{ color: 'var(--pv-text-muted)' }}>
                                {idx === 0 && isAr ? 'الأحدث · ' : idx === 0 ? 'Latest · ' : ''}
                                {formatRelative(rev.savedAt, language)}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>

                    {/* Diff */}
                    {selected && (
                      <div className="flex min-h-0 flex-1 flex-col border-t px-6 pt-4" style={{ borderColor: 'var(--pv-border)' }}>
                        <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px]">
                          {identical ? (
                            <span style={{ color: 'var(--pv-text-muted)' }}>
                              {isAr ? 'مطابقة لما في المحرر الآن' : 'Same as the editor now'}
                            </span>
                          ) : (
                            <>
                              <span
                                dir="ltr"
                                className="rounded-full px-2 py-0.5 font-mono tabular-nums [unicode-bidi:isolate]"
                                style={{ backgroundColor: 'var(--pv-status-bg)', color: 'var(--pv-status-text)' }}
                              >
                                +{stats.added}
                              </span>
                              <span
                                dir="ltr"
                                className="rounded-full px-2 py-0.5 font-mono tabular-nums [unicode-bidi:isolate]"
                                style={{ backgroundColor: 'var(--pv-surface-subtle)', color: 'var(--pv-text-secondary)' }}
                              >
                                −{stats.removed}
                              </span>
                              <span style={{ color: 'var(--pv-text-muted)' }}>
                                {isAr ? 'كلمة منذ هذه الحالة' : 'words since this state'}
                              </span>
                              {titleChanged && (
                                <span style={{ color: 'var(--pv-text-muted)' }}>
                                  · {isAr ? 'العنوان تغيّر' : 'title changed'}
                                </span>
                              )}
                              {variablesChanged && (
                                <span style={{ color: 'var(--pv-text-muted)' }}>
                                  · {isAr ? 'المتغيرات تغيّرت' : 'variables changed'}
                                </span>
                              )}
                            </>
                          )}
                        </div>

                        <pre
                          dir="auto"
                          data-testid="history-diff"
                          className="min-h-0 flex-1 overflow-y-auto whitespace-pre-wrap break-words rounded-2xl border p-4 font-mono text-[12.5px] leading-relaxed"
                          style={{
                            backgroundColor: 'var(--pv-surface)',
                            borderColor: 'var(--pv-border)',
                          }}
                        >
                          {contentDiff.map((seg, i) => {
                            const prevSeg = contentDiff[i - 1];
                            const gapBefore =
                              seg.type === 'add' && prevSeg?.type === 'del' ? 'ms-1 ' : '';
                            return seg.type === 'same' ? (
                              <span key={i}>{seg.text}</span>
                            ) : seg.type === 'del' ? (
                              <del
                                key={i}
                                className="rounded-[4px] px-1 line-through decoration-1"
                                style={{
                                  backgroundColor: 'var(--pv-surface-subtle)',
                                  color: 'var(--pv-text-muted)',
                                }}
                                title={isAr ? 'كان موجوداً في هذه الحالة' : 'In this state, not in the editor'}
                              >
                                {seg.text}
                              </del>
                            ) : (
                              <ins
                                key={i}
                                className={`${gapBefore}rounded-[4px] px-1 no-underline`}
                                style={{ backgroundColor: 'var(--pv-status-bg)', color: 'var(--pv-status-text)' }}
                                title={isAr ? 'أُضيف بعد هذه الحالة' : 'Added since this state'}
                              >
                                {seg.text}
                              </ins>
                            );
                          })}
                        </pre>

                        <div className="flex items-center justify-between gap-3 py-4">
                          <p className="text-[11px] leading-snug" style={{ color: 'var(--pv-text-muted)' }}>
                            {isAr
                              ? 'الاستعادة تملأ المحرر بهذه الحالة. احفظ لتثبيتها، والحالي يبقى في السجل.'
                              : 'Restoring fills the editor with this state. Save to keep it; the current one stays in history.'}
                          </p>
                          <button
                            type="button"
                            disabled={identical}
                            onClick={() => onRestore(selected)}
                            className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-full px-5 text-xs font-semibold transition-transform active:scale-[0.98] disabled:opacity-40"
                            style={{ backgroundColor: 'var(--pv-ink)', color: 'var(--pv-ink-contrast)' }}
                          >
                            <RotateCcw size={13} />
                            <span>{isAr ? 'استعادة' : 'Restore'}</span>
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </motion.aside>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
