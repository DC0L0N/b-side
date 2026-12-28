import { useEffect, useMemo, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import { Copy, ExternalLink, Info, MessageCircle, X } from 'lucide-react';
import { toast } from 'sonner';
import type { Language, ThemeMode } from '../../core/storage/types';
import { SlidingCapsule } from '../../components/ui/SlidingCapsule';
import { DIALOG_SPRING, writeClipboard } from '../../app/utils/vaultHelpers';
import { LATEST_RELEASE } from '../updates/changelogData';
import {
  WHATSAPP_TEMPLATES,
  buildWhatsappMessage,
  buildWhatsappUrl,
  getConfiguredWhatsappNumber,
  getWhatsappTemplate,
  type WhatsappTemplateId,
} from './whatsappTemplates';

interface WhatsappFeedbackDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialTemplateId?: WhatsappTemplateId;
  language: Language;
  theme: ThemeMode;
  currentScreen: string;
}

/**
 * Tactile Frosted Dialog for pre-filled WhatsApp Click-to-Chat message templates.
 * - Reads phone digits strictly from `VITE_WHATSAPP_NUMBER` (never hardcoded in public Git).
 * - Gracefully supports full live preview + Copy when no number is configured yet.
 * - Never attaches private prompts from IndexedDB; only optional non-sensitive context.
 */
export function WhatsappFeedbackDialog({
  open,
  onOpenChange,
  initialTemplateId = 'suggestion',
  language,
  theme,
  currentScreen,
}: WhatsappFeedbackDialogProps) {
  const isAr = language === 'ar';
  const configuredPhone = getConfiguredWhatsappNumber();

  const [templateId, setTemplateId] = useState<WhatsappTemplateId>(initialTemplateId);
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [includeContext, setIncludeContext] = useState(true);

  useEffect(() => {
    if (open) {
      setTemplateId(initialTemplateId);
    }
  }, [open, initialTemplateId]);

  const activeTemplate = getWhatsappTemplate(templateId);

  const composedMessage = useMemo(
    () =>
      buildWhatsappMessage({
        templateId,
        title,
        details,
        language,
        includeContext,
        context: {
          version: LATEST_RELEASE.version,
          language,
          screen: currentScreen,
        },
      }),
    [templateId, title, details, language, includeContext, currentScreen],
  );

  const whatsappUrl = useMemo(
    () => (configuredPhone ? buildWhatsappUrl(configuredPhone, composedMessage) : null),
    [configuredPhone, composedMessage],
  );

  const handleCopy = async () => {
    await writeClipboard(composedMessage);
    toast.success(isAr ? 'تم نسخ نص الرسالة' : 'Message copied to clipboard');
  };

  const handleOpenWhatsapp = () => {
    if (!whatsappUrl) return;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  const templateOptions = WHATSAPP_TEMPLATES.map((t) => ({
    id: t.id,
    label: isAr ? t.shortLabelAr : t.shortLabelEn,
  }));

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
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
                  data-testid="whatsapp-feedback-dialog"
                  dir={isAr ? 'rtl' : 'ltr'}
                  initial={{ opacity: 0, scale: 0.96, y: 12 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 8 }}
                  transition={DIALOG_SPRING}
                  className="flex max-h-[88dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-3xl border backdrop-blur-2xl outline-none"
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
                        <MessageCircle
                          size={17}
                          aria-hidden="true"
                          style={{ color: 'var(--pv-status-text)' }}
                        />
                        <span>
                          {isAr ? 'اقتراحات وتواصل عبر واتساب' : 'Feedback via WhatsApp'}
                        </span>
                      </Dialog.Title>
                      <Dialog.Description
                        className="mt-1 text-xs"
                        style={{ color: 'var(--pv-text-secondary)' }}
                      >
                        {isAr
                          ? 'اختر قالباً جاهزاً وأضف رسالتك ثم عاينها قبل الإرسال.'
                          : 'Pick a template, add your note, and preview the exact message before sending.'}
                      </Dialog.Description>
                    </div>

                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label={isAr ? 'إغلاق نافذة التواصل' : 'Close feedback dialog'}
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

                  {/* Body */}
                  <div className="no-scrollbar flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
                    {/* Template Switcher Capsule */}
                    <div>
                      <span
                        className="mb-2 block text-xs font-medium"
                        style={{ color: 'var(--pv-text-secondary)' }}
                      >
                        {isAr ? 'نوع الرسالة' : 'Message template'}
                      </span>
                      <SlidingCapsule
                        layoutId="pv-whatsapp-template"
                        role="radiogroup"
                        ariaLabel={isAr ? 'نوع رسالة واتساب' : 'WhatsApp message template'}
                        surface="subtrack"
                        indicatorTone="ink"
                        layout="equal"
                        size="sm"
                        className="w-full"
                        itemClassName="px-2 text-xs"
                        value={templateId}
                        onChange={(next) => setTemplateId(next as WhatsappTemplateId)}
                        options={templateOptions}
                      />
                    </div>

                    {/* Title Input */}
                    <div>
                      <label
                        htmlFor="wa-template-title"
                        className="mb-1.5 block text-xs font-medium"
                        style={{ color: 'var(--pv-text-secondary)' }}
                      >
                        {isAr ? activeTemplate.titleLabelAr : activeTemplate.titleLabelEn}
                      </label>
                      <input
                        id="wa-template-title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        dir={title.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                        placeholder={
                          isAr
                            ? activeTemplate.titlePlaceholderAr
                            : activeTemplate.titlePlaceholderEn
                        }
                        className="h-10 w-full rounded-2xl border px-3.5 text-start text-xs outline-none transition-colors focus:border-current"
                        style={{
                          backgroundColor: 'var(--pv-surface-solid)',
                          borderColor: 'var(--pv-border-strong)',
                          color: 'var(--pv-text)',
                        }}
                      />
                    </div>

                    {/* Details Textarea */}
                    <div>
                      <label
                        htmlFor="wa-template-details"
                        className="mb-1.5 block text-xs font-medium"
                        style={{ color: 'var(--pv-text-secondary)' }}
                      >
                        {isAr ? activeTemplate.detailsLabelAr : activeTemplate.detailsLabelEn}
                      </label>
                      <textarea
                        id="wa-template-details"
                        rows={3}
                        value={details}
                        onChange={(e) => setDetails(e.target.value)}
                        dir={details.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                        placeholder={
                          isAr
                            ? activeTemplate.detailsPlaceholderAr
                            : activeTemplate.detailsPlaceholderEn
                        }
                        className="w-full resize-none rounded-2xl border px-3.5 py-2.5 text-start text-xs leading-relaxed outline-none transition-colors focus:border-current"
                        style={{
                          backgroundColor: 'var(--pv-surface-solid)',
                          borderColor: 'var(--pv-border-strong)',
                          color: 'var(--pv-text)',
                        }}
                      />
                    </div>

                    {/* Safe Context Toggle */}
                    <label className="flex cursor-pointer items-start gap-2.5 text-xs">
                      <input
                        type="checkbox"
                        checked={includeContext}
                        onChange={(e) => setIncludeContext(e.target.checked)}
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-[#184234] dark:accent-[#3a8c6e]"
                      />
                      <span
                        className="leading-snug"
                        style={{ color: 'var(--pv-text-secondary)' }}
                      >
                        {isAr
                          ? 'إرفاق معلومات تقنية عامة (الإصدار، اللغة، الشاشة) — لا تُرفق أي برومبتات خاصة أبداً.'
                          : 'Include safe context (version, language, screen) — your private prompts are never attached.'}
                      </span>
                    </label>

                    {/* Live WhatsApp Message Preview */}
                    <div>
                      <div
                        className="mb-1.5 text-[11px] font-medium"
                        style={{ color: 'var(--pv-text-muted)' }}
                      >
                        {isAr ? 'معاينة الرسالة التي ستُفتح في واتساب' : 'Message preview'}
                      </div>
                      <pre
                        data-testid="whatsapp-preview"
                        dir={isAr ? 'rtl' : 'ltr'}
                        className="whitespace-pre-wrap break-words rounded-2xl border px-4 py-3 font-sans text-xs leading-relaxed"
                        style={{
                          backgroundColor: 'var(--pv-status-bg)',
                          borderColor: 'var(--pv-status-border)',
                          color: 'var(--pv-text)',
                        }}
                      >
                        {composedMessage}
                      </pre>
                    </div>

                    {/* Unconfigured env var gentle note */}
                    {!configuredPhone && (
                      <div
                        data-testid="whatsapp-unconfigured-note"
                        className="flex items-start gap-2 rounded-2xl border px-3.5 py-2.5 text-[11.5px] leading-relaxed"
                        style={{
                          backgroundColor: 'var(--pv-surface-subtle)',
                          borderColor: 'var(--pv-border)',
                          color: 'var(--pv-text-secondary)',
                        }}
                      >
                        <Info size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
                        <span>
                          {isAr ? (
                            <>
                              رقم واتساب غير مضاف في إعدادات الاستضافة حالياً. يمكنك نسخ الرسالة الآن، وسيعمل زر الفتح المباشر فور ضبط المتغير{' '}
                              <code
                                dir="ltr"
                                className="font-mono-code text-[11px] font-medium [unicode-bidi:isolate]"
                              >
                                VITE_WHATSAPP_NUMBER
                              </code>
                              .
                            </>
                          ) : (
                            <>
                              Direct WhatsApp launch is inactive until{' '}
                              <code className="font-mono-code text-[11px] font-medium">
                                VITE_WHATSAPP_NUMBER
                              </code>{' '}
                              is set in your environment. You can still compose and copy any template.
                            </>
                          )}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Footer Actions */}
                  <div
                    className="flex flex-wrap items-center justify-end gap-2 border-t px-5 py-3.5 sm:px-6"
                    style={{ borderColor: 'var(--pv-border)' }}
                  >
                    <button
                      type="button"
                      data-testid="whatsapp-copy-btn"
                      onClick={() => void handleCopy()}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full border px-4 text-xs font-medium transition-colors hover:border-current"
                      style={{
                        backgroundColor: 'var(--pv-surface-solid)',
                        borderColor: 'var(--pv-border-strong)',
                        color: 'var(--pv-text)',
                      }}
                    >
                      <Copy size={13} aria-hidden="true" />
                      <span>{isAr ? 'نسخ الرسالة' : 'Copy message'}</span>
                    </button>

                    <button
                      type="button"
                      data-testid="whatsapp-open-btn"
                      disabled={!whatsappUrl}
                      onClick={handleOpenWhatsapp}
                      className="inline-flex h-9 items-center gap-1.5 rounded-full px-5 text-xs font-semibold transition-transform active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
                      style={{
                        backgroundColor: 'var(--pv-ink)',
                        color: 'var(--pv-ink-contrast)',
                      }}
                    >
                      <ExternalLink size={13} aria-hidden="true" />
                      <span>{isAr ? 'فتح واتساب' : 'Open WhatsApp'}</span>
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
