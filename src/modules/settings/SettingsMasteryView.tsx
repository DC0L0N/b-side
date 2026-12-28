import { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import {
  AlertTriangle,
  Bell,
  Check,
  Database,
  Disc3,
  Download,
  FileCode2,
  FileText,
  HardDrive,
  LayoutGrid,
  List,
  MessageCircle,
  Monitor,
  Moon,
  Palette,
  Plus,
  Puzzle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Sun,
  Tag,
  Target,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  PromptHistoryMap,
  ThemeMode,
  ThemePreference,
  VaultSnapshot,
  ViewMode,
} from '../../core/storage/types';
import {
  parseAndValidateBackupJson,
  type ImportParseSuccess,
} from '../../core/export/vaultExporter';
import {
  MILESTONE_DEFINITIONS,
  computeMasterySummary,
} from '../gamification/engine';
import { SlidingCapsule } from '../../components/ui/SlidingCapsule';
import {
  getPersistState,
  requestPersistentStorage,
  type PersistState,
} from '../../core/storage/persistence';
import { daysSince } from '../backup/backupReminder';

interface SettingsMasteryViewProps {
  snapshot: VaultSnapshot;
  adapterName: string;
  resolvedTheme: ThemeMode;
  onUpdateThemePreference: (pref: ThemePreference) => void;
  onUpdateViewMode: (mode: ViewMode) => void;
  onToggleModelEnabled: (modelId: string) => void;
  onAddCustomModel: (
    name: string,
    url: string,
  ) => { ok: true } | { ok: false; error: string };
  onDeleteCustomModel: (modelId: string) => void;
  onExportJson: () => void;
  onExportMarkdown: () => void;
  onApplyImport: (
    incoming: VaultSnapshot,
    mode: 'merge' | 'replace',
    history?: PromptHistoryMap,
  ) => void;
  onResetToSample: () => void;
  onClearAll: () => void;
  onReplayWelcome: () => void;
  onOpenUpdates: () => void;
  onOpenWhatsapp: () => void;
  hasUnreadUpdates: boolean;
}

/**
 * Warm Frosted Editorial Settings & Vault Mastery
 * - Frosted translucent glass panels with Editorial Serif headings & natural human copy
 * - Soft sage offline status chip, Zod-validated JSON import with Merge/Replace dialog,
 *   custom AI models manager, and quiet 6-milestone Vault Mastery tracking.
 */
export function SettingsMasteryView({
  snapshot,
  adapterName,
  onUpdateThemePreference,
  onUpdateViewMode,
  onToggleModelEnabled,
  onAddCustomModel,
  onDeleteCustomModel,
  onExportJson,
  onExportMarkdown,
  onApplyImport,
  onResetToSample,
  onClearAll,
  onReplayWelcome,
  onOpenUpdates,
  onOpenWhatsapp,
  hasUnreadUpdates,
}: SettingsMasteryViewProps) {
  const isAr = snapshot.settings.language === 'ar';
  const summary = computeMasterySummary(snapshot);

  const [addingModel, setAddingModel] = useState(false);
  const [customModelName, setCustomModelName] = useState('');
  const [customModelUrl, setCustomModelUrl] = useState('');
  const [modelFormError, setModelFormError] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [importErrors, setImportErrors] = useState<string[] | null>(null);
  const [pendingImport, setPendingImport] = useState<{
    fileName: string;
    parsed: ImportParseSuccess;
  } | null>(null);

  const [confirmResetAction, setConfirmResetAction] = useState<'sample' | 'empty' | null>(null);

  const [extConnected, setExtConnected] = useState(
    () =>
      typeof document !== 'undefined' &&
      document.documentElement.getAttribute('data-pv-extension') === 'connected',
  );
  const [extSyncState, setExtSyncState] = useState<'idle' | 'syncing' | 'ok' | 'err'>('idle');
  const [extSyncNote, setExtSyncNote] = useState<string>('');

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const data = event.data as { type?: string; ok?: boolean; promptCount?: number; error?: string } | null;
      if (!data) return;
      if (data.type === 'pv-extension-ready') {
        setExtConnected(true);
      } else if (data.type === 'pv-sync-ack') {
        if (data.ok) {
          setExtSyncState('ok');
          setExtSyncNote(
            isAr
              ? `تمت مزامنة ${data.promptCount ?? snapshot.prompts.length} برومبت`
              : `Synced ${data.promptCount ?? snapshot.prompts.length} prompts`,
          );
        } else {
          setExtSyncState('err');
          setExtSyncNote(data.error ?? (isAr ? 'تعذّرت المزامنة' : 'Sync failed'));
        }
        window.setTimeout(() => setExtSyncState('idle'), 3500);
      }
    };
    window.addEventListener('message', onMessage);
    window.postMessage({ type: 'pv-extension-ping' }, window.location.origin);
    return () => window.removeEventListener('message', onMessage);
  }, [isAr, snapshot.prompts.length]);

  const handleSyncToExtension = () => {
    setExtSyncState('syncing');
    setExtSyncNote('');
    window.postMessage({ type: 'pv-sync-vault', snapshot }, window.location.origin);
  };

  const [persistState, setPersistState] = useState<PersistState | null>(null);
  const [persistRetrying, setPersistRetrying] = useState(false);
  useEffect(() => {
    let active = true;
    void getPersistState().then((s) => {
      if (active) setPersistState(s);
    });
    return () => {
      active = false;
    };
  }, []);
  const handleRetryPersist = async () => {
    setPersistRetrying(true);
    const next = await requestPersistentStorage();
    setPersistState(next);
    setPersistRetrying(false);
  };
  const backupAgeDays = daysSince(snapshot.settings.lastBackupAt);

  const handleSaveCustomModel = () => {
    const res = onAddCustomModel(customModelName, customModelUrl);
    if (!res.ok) {
      setModelFormError(res.error);
      return;
    }
    setCustomModelName('');
    setCustomModelUrl('');
    setModelFormError(null);
    setAddingModel(false);
  };

  const processBackupFile = (file: File) => {
    setImportErrors(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const result = parseAndValidateBackupJson(text, snapshot);
      if (!result.ok) {
        setImportErrors(result.errors);
        return;
      }
      setPendingImport({ fileName: file.name, parsed: result });
    };
    reader.onerror = () => {
      setImportErrors([
        isAr ? 'تعذّرت قراءة الملف المحدد.' : 'Could not read the selected file.',
      ]);
    };
    reader.readAsText(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processBackupFile(file);
    e.target.value = '';
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processBackupFile(file);
  };

  const themeOptions: Array<{
    id: ThemePreference;
    labelEn: string;
    labelAr: string;
    Icon: typeof Sun;
  }> = [
    { id: 'light', labelEn: 'Light', labelAr: 'نهاري', Icon: Sun },
    { id: 'dark', labelEn: 'Dark', labelAr: 'داكن', Icon: Moon },
    { id: 'system', labelEn: 'System', labelAr: 'النظام', Icon: Monitor },
  ];

  const viewOptions: Array<{
    id: ViewMode;
    labelEn: string;
    labelAr: string;
    Icon: typeof LayoutGrid;
  }> = [
    { id: 'cards', labelEn: 'Cards', labelAr: 'بطاقات', Icon: LayoutGrid },
    { id: 'list', labelEn: 'List', labelAr: 'قائمة', Icon: List },
  ];

  const toTitleCase = (raw: string) =>
    raw
      .toLowerCase()
      .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <motion.main
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      className="mx-auto max-w-[1280px] px-4 pb-20 pt-8 md:px-8"
    >
      {/* Editorial Header */}
      <header className="mb-8">
        <h1 className="font-editorial text-3xl font-semibold tracking-tight sm:text-[34px]">
          {isAr ? 'الإعدادات ونضج الخزنة' : 'Settings & Vault Mastery'}
        </h1>
        <p className="mt-1.5 text-sm" style={{ color: 'var(--pv-text-secondary)' }}>
          {isAr
            ? 'تخزين محلي خاص في متصفحك، نسخ احتياطية قابلة للنقل، ومتابعة تطور مكتبتك.'
            : 'Private local IndexedDB storage, portable backups, and quiet library progress.'}
        </p>
      </header>

      {/* Main 2-Column Frosted Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN: Appearance & System + Local Data & Backups */}
        <div className="space-y-6 lg:col-span-6">
          {/* Card 1: Appearance & System */}
          <section className="pv-glass-card rounded-3xl p-6">
            <div className="mb-6 flex items-center justify-between gap-2">
              <h2 className="font-editorial text-lg font-semibold">
                {isAr ? 'المظهر والنظام' : 'Appearance & System'}
              </h2>
              <Palette size={16} style={{ color: 'var(--pv-text-muted)' }} />
            </div>

            {/* Theme Mode Sliding Capsule */}
            <div className="mb-5">
              <label
                className="mb-2 block text-xs font-medium"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                {isAr ? 'وضع المظهر' : 'Theme mode'}
              </label>
              <SlidingCapsule
                layoutId="pv-settings-theme"
                role="radiogroup"
                ariaLabel={isAr ? 'وضع المظهر' : 'Theme mode'}
                surface="subtrack"
                indicatorTone="ink"
                layout="equal"
                size="md"
                className="w-full"
                value={snapshot.settings.themePreference}
                onChange={onUpdateThemePreference}
                options={themeOptions.map(({ id, labelEn, labelAr, Icon }) => ({
                  id,
                  label: (
                    <>
                      <Icon size={13.5} />
                      <span>{isAr ? labelAr : labelEn}</span>
                    </>
                  ),
                }))}
              />
            </div>

            {/* Default View Sliding Capsule */}
            <div className="mb-6">
              <label
                className="mb-2 block text-xs font-medium"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                {isAr ? 'طريقة العرض الافتراضية' : 'Default library view'}
              </label>
              <SlidingCapsule
                layoutId="pv-settings-view"
                role="radiogroup"
                ariaLabel={isAr ? 'طريقة العرض الافتراضية' : 'Default library view'}
                surface="subtrack"
                indicatorTone="ink"
                layout="equal"
                size="md"
                className="w-full"
                value={snapshot.settings.viewMode}
                onChange={onUpdateViewMode}
                options={viewOptions.map(({ id, labelEn, labelAr, Icon }) => ({
                  id,
                  label: (
                    <>
                      <Icon size={13.5} />
                      <span>{isAr ? labelAr : labelEn}</span>
                    </>
                  ),
                }))}
              />
            </div>

            {/* Replay Welcome Onboarding Row */}
            <div
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3"
              style={{
                backgroundColor: 'var(--pv-surface-subtle)',
                borderColor: 'var(--pv-border)',
              }}
            >
              <div className="min-w-0">
                <div className="text-xs font-medium" style={{ color: 'var(--pv-text)' }}>
                  {isAr ? 'جولة الترحيب التفاعلية' : 'Welcome sleeve intro'}
                </div>
                <div className="mt-0.5 text-[11px]" style={{ color: 'var(--pv-text-muted)' }}>
                  {isAr
                    ? 'افتح حافظة الأسطوانات الترحيبية من جديد دون مسح بياناتك'
                    : 'Re-open the frosted disc sleeve welcome anytime without losing data'}
                </div>
              </div>
              <button
                type="button"
                data-testid="replay-welcome-btn"
                onClick={onReplayWelcome}
                className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors hover:border-current"
                style={{
                  backgroundColor: 'var(--pv-surface-solid)',
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text)',
                }}
              >
                <Sparkles size={12.5} aria-hidden="true" />
                <span>{isAr ? 'إعادة عرض الترحيب' : 'Replay welcome'}</span>
              </button>
            </div>

            {/* Updates & WhatsApp Feedback Row */}
            <div
              className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3"
              style={{
                backgroundColor: 'var(--pv-surface-subtle)',
                borderColor: 'var(--pv-border)',
              }}
            >
              <div className="min-w-0">
                <div className="text-xs font-medium" style={{ color: 'var(--pv-text)' }}>
                  {isAr ? 'التحديثات والتواصل' : 'Updates & feedback'}
                </div>
                <div className="mt-0.5 text-[11px]" style={{ color: 'var(--pv-text-muted)' }}>
                  {isAr
                    ? 'اطّلع على سجل الإصدارات أو أرسل اقتراحاً ودعماً عبر واتساب'
                    : 'Browse release notes or send suggestions and support via WhatsApp'}
                </div>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  data-testid="settings-updates-btn"
                  onClick={onOpenUpdates}
                  className="relative inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors hover:border-current"
                  style={{
                    backgroundColor: 'var(--pv-surface-solid)',
                    borderColor: 'var(--pv-border-strong)',
                    color: 'var(--pv-text)',
                  }}
                >
                  <Bell size={12.5} aria-hidden="true" />
                  <span>{isAr ? 'التحديثات' : 'Updates'}</span>
                  {hasUnreadUpdates && (
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: 'var(--pv-status-text)' }}
                    />
                  )}
                </button>
                <button
                  type="button"
                  data-testid="settings-whatsapp-btn"
                  onClick={onOpenWhatsapp}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors hover:border-current"
                  style={{
                    backgroundColor: 'var(--pv-surface-solid)',
                    borderColor: 'var(--pv-border-strong)',
                    color: 'var(--pv-text)',
                  }}
                >
                  <MessageCircle size={12.5} aria-hidden="true" />
                  <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                </button>
              </div>
            </div>

            {/* Connected AI Models */}
            <div>
              <div className="mb-2.5">
                <div className="text-xs font-medium" style={{ color: 'var(--pv-text-secondary)' }}>
                  {isAr ? 'نماذج الذكاء الاصطناعي المتصلة' : 'Connected AI models'}
                </div>
                <div className="mt-0.5 text-[11.5px]" style={{ color: 'var(--pv-text-muted)' }}>
                  {isAr
                    ? 'اضغط على أي نموذج لتفعيله أو إخفائه من القوالب'
                    : 'Click any model to toggle availability in your editor and filters'}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {snapshot.models.map((model) => (
                  <div
                    key={model.id}
                    className="inline-flex items-center rounded-full border transition-opacity"
                    style={{
                      backgroundColor: model.enabled
                        ? 'var(--pv-surface-solid)'
                        : 'transparent',
                      borderColor: model.enabled
                        ? 'var(--pv-border-strong)'
                        : 'var(--pv-border)',
                      opacity: model.enabled ? 1 : 0.48,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleModelEnabled(model.id)}
                      title={model.url}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium"
                      style={{ color: 'var(--pv-text)' }}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{
                          backgroundColor: model.enabled ? '#168055' : 'var(--pv-text-muted)',
                        }}
                      />
                      <span>{model.name}</span>
                    </button>
                    {model.isCustom && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomModel(model.id)}
                        aria-label={`Remove ${model.name}`}
                        className="pe-2.5 ps-0.5 opacity-60 transition-opacity hover:opacity-100"
                        style={{ color: 'var(--pv-text-muted)' }}
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>
                ))}

                <button
                  type="button"
                  onClick={() => {
                    setAddingModel((prev) => !prev);
                    setModelFormError(null);
                  }}
                  className="inline-flex items-center gap-1 rounded-full border border-dashed px-3 py-1.5 text-xs font-medium transition-colors hover:border-current"
                  style={{
                    borderColor: 'var(--pv-border-strong)',
                    color: 'var(--pv-text-secondary)',
                  }}
                >
                  <Plus size={12} />
                  <span>{isAr ? 'إضافة نموذج' : 'Add custom'}</span>
                </button>
              </div>

              {/* Inline Zod-Validated Custom Model Form */}
              {addingModel && (
                <div
                  className="mt-3.5 rounded-2xl border p-4"
                  style={{
                    backgroundColor: 'var(--pv-bg-elevated)',
                    borderColor: 'var(--pv-border-strong)',
                  }}
                >
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <input
                      type="text"
                      dir={customModelName.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                      value={customModelName}
                      onChange={(e) => setCustomModelName(e.target.value)}
                      placeholder={isAr ? 'اسم النموذج (مثل Mistral)' : 'Model name (e.g. Mistral)'}
                      className="rounded-xl border px-3 py-2 text-start text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--pv-surface-solid)',
                        borderColor: 'var(--pv-border)',
                        color: 'var(--pv-text)',
                      }}
                    />
                    <input
                      type="url"
                      dir="ltr"
                      value={customModelUrl}
                      onChange={(e) => setCustomModelUrl(e.target.value)}
                      placeholder="https://chat.mistral.ai/"
                      className="font-mono-code rounded-xl border px-3 py-2 text-xs outline-none"
                      style={{
                        backgroundColor: 'var(--pv-surface-solid)',
                        borderColor: 'var(--pv-border)',
                        color: 'var(--pv-text)',
                      }}
                    />
                  </div>
                  {modelFormError && (
                    <p className="mt-2 text-xs font-medium text-rose-600 dark:text-rose-400">
                      {modelFormError}
                    </p>
                  )}
                  <div className="mt-3 flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setAddingModel(false);
                        setModelFormError(null);
                      }}
                      className="rounded-full border px-3.5 py-1.5 text-xs font-medium"
                      style={{
                        borderColor: 'var(--pv-border)',
                        color: 'var(--pv-text-secondary)',
                      }}
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveCustomModel}
                      className="rounded-full px-4 py-1.5 text-xs font-semibold"
                      style={{
                        backgroundColor: 'var(--pv-ink)',
                        color: 'var(--pv-ink-contrast)',
                      }}
                    >
                      {isAr ? 'حفظ النموذج' : 'Save model'}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Card 2: Local Data & Portable Backups */}
          <section className="pv-glass-card rounded-3xl p-6">
            <div className="mb-4 flex items-center justify-between gap-2">
              <h2 className="font-editorial text-lg font-semibold">
                {isAr ? 'البيانات المحلية والنسخ الاحتياطي' : 'Local Data & Backups'}
              </h2>
              <HardDrive size={16} style={{ color: 'var(--pv-text-muted)' }} />
            </div>

            {/* Warm Organic Sage Local Status Pill (Zero harsh terminal black!) */}
            <div
              className="mb-5 flex flex-wrap items-center gap-2 rounded-2xl border px-4 py-3 text-xs font-medium"
              style={{
                backgroundColor: 'var(--pv-status-bg)',
                borderColor: 'var(--pv-status-border)',
                color: 'var(--pv-status-text)',
              }}
            >
              <Database size={14} className="shrink-0" />
              {isAr ? (
                <span>
                  محفوظ محلياً في <span dir="ltr">{adapterName}</span> ·{' '}
                  <span className="tabular-nums">{snapshot.prompts.length}</span> برومبت ·{' '}
                  <span className="tabular-nums">{snapshot.categories.length}</span> أسطوانات · يعمل دون إنترنت
                </span>
              ) : (
                <span>
                  Stored locally in {adapterName} ·{' '}
                  <span className="tabular-nums">{snapshot.prompts.length}</span> prompts ·{' '}
                  <span className="tabular-nums">{snapshot.categories.length}</span> discs · Offline ready
                </span>
              )}
            </div>

            {/* Durable storage + last backup status */}
            <div
              data-testid="persist-status"
              className="-mt-3 mb-5 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border px-4 py-3 text-xs"
              style={{
                backgroundColor: 'var(--pv-surface-subtle)',
                borderColor: 'var(--pv-border)',
                color: 'var(--pv-text-secondary)',
              }}
            >
              {persistState === 'persisted' ? (
                <ShieldCheck size={14} className="shrink-0" style={{ color: 'var(--pv-status-text)' }} />
              ) : (
                <ShieldAlert size={14} className="shrink-0" style={{ color: 'var(--pv-text-muted)' }} />
              )}
              <span className="min-w-0 flex-1 leading-snug">
                {persistState === null
                  ? isAr
                    ? 'جارٍ فحص حماية التخزين…'
                    : 'Checking storage protection…'
                  : persistState === 'persisted'
                    ? isAr
                      ? 'محمي: المتصفح لن يحذف بياناتك تلقائياً'
                      : 'Protected: the browser won’t clear your data on its own'
                    : persistState === 'best-effort'
                      ? isAr
                        ? 'غير محمي: قد يحذف المتصفح البيانات إذا امتلأت المساحة'
                        : 'Not protected: the browser may clear data when space runs low'
                      : isAr
                        ? 'هذا المتصفح لا يدعم التخزين الدائم — اعتمد على النسخ الاحتياطي'
                        : 'Durable storage isn’t supported here — rely on backups'}
                <span className="block" style={{ color: 'var(--pv-text-muted)' }}>
                  {backupAgeDays === null
                    ? isAr
                      ? 'لم تُصدِّر نسخة JSON بعد'
                      : 'No JSON backup yet'
                    : backupAgeDays === 0
                      ? isAr
                        ? 'آخر نسخة احتياطية: اليوم'
                        : 'Last backup: today'
                      : isAr
                        ? `آخر نسخة احتياطية: قبل ${
                            backupAgeDays === 1
                              ? 'يوم'
                              : backupAgeDays === 2
                                ? 'يومين'
                                : backupAgeDays <= 10
                                  ? `${backupAgeDays} أيام`
                                  : `${backupAgeDays} يوماً`
                          }`
                        : `Last backup: ${backupAgeDays} day${backupAgeDays === 1 ? '' : 's'} ago`}
                  {(snapshot.settings.editsSinceBackup ?? 0) > 0 && (() => {
                    const n = snapshot.settings.editsSinceBackup ?? 0;
                    const suffix = backupAgeDays === null ? (isAr ? ' غير محفوظة' : ' unsaved') : (isAr ? ' بعدها' : ' since');
                    return (
                      <>
                        {' · '}
                        {isAr ? (
                          n === 1 ? (
                            `تعديل واحد${backupAgeDays === null ? ' غير محفوظ' : ' بعدها'}`
                          ) : n === 2 ? (
                            `تعديلان${backupAgeDays === null ? ' غير محفوظين' : ' بعدها'}`
                          ) : (
                            <>
                              <span className="tabular-nums">{n}</span>
                              {n <= 10 ? ` تعديلات${suffix}` : ` تعديلاً${suffix}`}
                            </>
                          )
                        ) : (
                          <>
                            <span className="tabular-nums">{n}</span>
                            {` edit${n === 1 ? '' : 's'}${suffix}`}
                          </>
                        )}
                      </>
                    );
                  })()}
                </span>
              </span>
              {persistState === 'best-effort' && (
                <button
                  type="button"
                  onClick={() => void handleRetryPersist()}
                  disabled={persistRetrying}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors hover:border-current disabled:opacity-50"
                  style={{ borderColor: 'var(--pv-border-strong)', color: 'var(--pv-text)' }}
                >
                  <RotateCcw size={12} />
                  <span>{isAr ? 'إعادة المحاولة' : 'Try again'}</span>
                </button>
              )}
            </div>

            {/* Chrome Extension Local Sync Row */}
            <div
              className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-xs"
              style={{
                backgroundColor: 'var(--pv-surface-subtle)',
                borderColor: 'var(--pv-border)',
                color: 'var(--pv-text-secondary)',
              }}
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Puzzle
                  size={15}
                  className="shrink-0"
                  style={{ color: extConnected ? 'var(--pv-status-text)' : 'var(--pv-text-muted)' }}
                />
                <div className="min-w-0">
                  <div className="font-medium" style={{ color: 'var(--pv-text)' }}>
                    {isAr ? 'إضافة Chrome (MV3)' : 'Chrome Extension (MV3)'}
                  </div>
                  <div className="text-[11px]" style={{ color: 'var(--pv-text-muted)' }}>
                    {extSyncNote
                      ? extSyncNote
                      : extConnected
                        ? isAr
                          ? 'متصلة — جاهزة للمزامنة المحلية مع ChatGPT وClaude وGemini'
                          : 'Connected — ready to sync locally to ChatGPT, Claude & Gemini'
                        : isAr
                          ? 'حمّل مجلد dist-extension/ في Chrome أو صدّر JSON للاستيراد'
                          : 'Load dist-extension/ in Chrome, or export JSON to import'}
                  </div>
                </div>
              </div>
              {extConnected && (
                <button
                  type="button"
                  onClick={handleSyncToExtension}
                  disabled={extSyncState === 'syncing'}
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-transform active:scale-[0.98] disabled:opacity-50"
                  style={{
                    backgroundColor: 'var(--pv-ink)',
                    color: 'var(--pv-ink-contrast)',
                  }}
                >
                  {extSyncState === 'ok' ? <Check size={12} /> : <RotateCcw size={12} />}
                  <span>
                    {extSyncState === 'syncing'
                      ? isAr
                        ? 'جارٍ…'
                        : 'Syncing…'
                      : isAr
                        ? 'مزامنة الآن'
                        : 'Sync now'}
                  </span>
                </button>
              )}
            </div>

            {/* Export Buttons */}
            <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={onExportJson}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full px-5 text-xs font-semibold transition-transform active:scale-[0.98]"
                style={{
                  backgroundColor: 'var(--pv-ink)',
                  color: 'var(--pv-ink-contrast)',
                }}
              >
                <Download size={14} />
                <span>{isAr ? 'تصدير نسخة JSON' : 'Export JSON backup'}</span>
              </button>

              <button
                type="button"
                onClick={onExportMarkdown}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-full border px-5 text-xs font-medium transition-colors hover:border-current"
                style={{
                  backgroundColor: 'var(--pv-surface-solid)',
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text)',
                }}
              >
                <FileCode2 size={14} />
                <span>{isAr ? 'تصدير Markdown' : 'Export Markdown'}</span>
              </button>
            </div>

            {/* Drag & Drop Zod-Validated JSON Import Zone */}
            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragOver(true);
              }}
              onDragLeave={() => setIsDragOver(false)}
              onDrop={handleDrop}
              className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-6 text-center transition-colors"
              style={{
                backgroundColor: isDragOver
                  ? 'var(--pv-surface-solid)'
                  : 'var(--pv-bg-elevated)',
                borderColor: isDragOver ? 'var(--pv-ink)' : 'var(--pv-border-strong)',
              }}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="hidden"
              />
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Upload size={14} />
                <span>
                  {isAr
                    ? 'استيراد نسخة احتياطية JSON (مفحوصة عبر Zod)'
                    : 'Import JSON backup (Zod validated)'}
                </span>
              </div>
              <p className="mt-1 text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                {isAr
                  ? 'اسحب وأفلت ملف .json هنا أو اضغط للاختيار — مع خيار الدمج الآمن'
                  : 'Drag & drop a .json backup file or click to browse'}
              </p>
            </div>

            {/* Zod Validation Errors */}
            {importErrors && importErrors.length > 0 && (
              <div className="mt-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-xs">
                <div className="flex items-center justify-between gap-2 font-semibold text-rose-600 dark:text-rose-400">
                  <span className="inline-flex items-center gap-1.5">
                    <AlertTriangle size={14} />
                    <span>
                      {isAr
                        ? 'فشل التحقق من بنية الملف (Zod):'
                        : 'Backup validation failed (Zod):'}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setImportErrors(null)}
                    aria-label="Dismiss error"
                    className="opacity-70 hover:opacity-100"
                  >
                    <X size={13} />
                  </button>
                </div>
                <ul
                  dir="ltr"
                  className="font-mono-code mt-2 list-disc space-y-1 ps-5 text-[11px] text-rose-600 dark:text-rose-300"
                >
                  {importErrors.map((err, idx) => (
                    <li key={idx}>{err}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Discreet Vault Reset Utilities */}
            <div
              className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4"
              style={{ borderColor: 'var(--pv-border)' }}
            >
              {confirmResetAction ? (
                <div className="flex w-full flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-medium text-amber-700 dark:text-amber-400">
                    {confirmResetAction === 'sample'
                      ? isAr
                        ? 'سيُعاد تحميل المكتبة التجريبية — هل أنت متأكد؟'
                        : 'Reload the sample library? Unexported local edits will be replaced.'
                      : isAr
                        ? 'سيتم إفراغ الخزنة للبدء من الصفر — هل أنت متأكد؟'
                        : 'Clear all prompts and discs to start fresh?'}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmResetAction(null)}
                      className="rounded-full border px-3 py-1 text-xs font-medium"
                      style={{
                        borderColor: 'var(--pv-border)',
                        color: 'var(--pv-text-secondary)',
                      }}
                    >
                      {isAr ? 'إلغاء' : 'Cancel'}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (confirmResetAction === 'sample') onResetToSample();
                        else onClearAll();
                        setConfirmResetAction(null);
                      }}
                      className="rounded-full bg-rose-600 px-3.5 py-1 text-xs font-semibold text-white hover:bg-rose-700"
                    >
                      {isAr ? 'تأكيد' : 'Confirm'}
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setConfirmResetAction('sample')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium transition-opacity hover:opacity-80"
                    style={{ color: 'var(--pv-text-muted)' }}
                  >
                    <RotateCcw size={12.5} />
                    <span>{isAr ? 'استعادة المكتبة النموذجية' : 'Reload sample vault'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmResetAction('empty')}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-600/80 transition-opacity hover:opacity-100 dark:text-rose-400"
                  >
                    <Trash2 size={12.5} />
                    <span>{isAr ? 'بدء خزنة فارغة' : 'Start empty vault'}</span>
                  </button>
                </>
              )}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN: Vault Mastery */}
        <section className="pv-glass-card flex flex-col rounded-3xl p-6 lg:col-span-6">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-baseline gap-2.5">
              <h2 className="font-editorial text-lg font-semibold">
                {isAr ? 'نضج الخزنة' : 'Vault Mastery'}
              </h2>
              <span
                dir="ltr"
                className="font-mono-code tabular-nums rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--pv-status-bg)',
                  color: 'var(--pv-status-text)',
                }}
              >
                {summary.masteryPercent}%
              </span>
            </div>
            <Target size={16} style={{ color: 'var(--pv-text-muted)' }} />
          </div>

          {/* Progress Count & Smooth 6-Segment Bar */}
          <div className="mb-6">
            <div className="mb-2.5 text-xs font-medium" style={{ color: 'var(--pv-text-secondary)' }}>
              {isAr ? (
                <span>
                  <span className="tabular-nums font-semibold" style={{ color: 'var(--pv-text)' }}>
                    {summary.unlockedCount}
                  </span>{' '}
                  من{' '}
                  <span className="tabular-nums font-semibold" style={{ color: 'var(--pv-text)' }}>
                    {summary.totalMilestones}
                  </span>{' '}
                  إنجازات مكتملة
                </span>
              ) : (
                <span>
                  <span className="tabular-nums font-semibold" style={{ color: 'var(--pv-text)' }}>
                    {summary.unlockedCount}
                  </span>{' '}
                  of{' '}
                  <span className="tabular-nums font-semibold" style={{ color: 'var(--pv-text)' }}>
                    {summary.totalMilestones}
                  </span>{' '}
                  milestones unlocked
                </span>
              )}
            </div>

            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={summary.totalMilestones}
              aria-valuenow={summary.unlockedCount}
              aria-label={
                isAr
                  ? `اكتمل ${summary.unlockedCount} من ${summary.totalMilestones} إنجازات`
                  : `${summary.unlockedCount} of ${summary.totalMilestones} milestones unlocked`
              }
              className="grid h-3 grid-cols-6 gap-1.5 rounded-full p-0.5"
              style={{ backgroundColor: 'var(--pv-subtrack-bg)' }}
            >
              {MILESTONE_DEFINITIONS.map((m, idx) => {
                const isFilled = idx < summary.unlockedCount;
                return (
                  <div
                    key={m.id}
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      backgroundColor: isFilled ? 'var(--pv-ink)' : 'transparent',
                    }}
                  />
                );
              })}
            </div>
          </div>

          {/* 3 Frosted Telemetry Tiles */}
          <div className="mb-6 grid grid-cols-3 gap-3">
            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--pv-surface-solid)',
                borderColor: 'var(--pv-border)',
              }}
            >
              <div className="flex items-start justify-between gap-1">
                <span className="font-editorial tabular-nums text-2xl font-semibold">
                  {summary.totalTemplates}
                </span>
                <FileText size={15} style={{ color: 'var(--pv-text-muted)' }} />
              </div>
              <div className="mt-1.5 text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                {isAr ? 'القوالب' : 'Templates'}
              </div>
            </div>

            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--pv-surface-solid)',
                borderColor: 'var(--pv-border)',
              }}
            >
              <div className="flex items-start justify-between gap-1">
                <span dir="ltr" className="font-editorial tabular-nums text-2xl font-semibold">
                  {summary.taggedPercent}%
                </span>
                <Tag size={15} style={{ color: 'var(--pv-text-muted)' }} />
              </div>
              <div className="mt-1.5 text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                {isAr ? 'موسومة' : 'Tagged'}
              </div>
            </div>

            <div
              className="rounded-2xl border p-4"
              style={{
                backgroundColor: 'var(--pv-surface-solid)',
                borderColor: 'var(--pv-border)',
              }}
            >
              <div className="flex items-start justify-between gap-1">
                <span className="font-editorial tabular-nums text-2xl font-semibold">
                  {summary.totalDiscs}
                </span>
                <Disc3 size={15} style={{ color: 'var(--pv-text-muted)' }} />
              </div>
              <div className="mt-1.5 text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                {isAr ? 'الأسطوانات' : 'Discs'}
              </div>
            </div>
          </div>

          {/* Achievements List */}
          <div className="flex-1">
            <div
              className="mb-3 text-xs font-medium"
              style={{ color: 'var(--pv-text-muted)' }}
            >
              {isAr ? 'مسار التقدّم' : 'Milestones'}
            </div>

            <div className="divide-y" style={{ borderColor: 'var(--pv-border)' }}>
              {MILESTONE_DEFINITIONS.map((m) => {
                const unlocked = Boolean(snapshot.unlockedMilestones[m.id]);
                return (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-0"
                    style={{ borderColor: 'var(--pv-border)' }}
                  >
                    <div className="min-w-0">
                      <div className="text-[13.5px] font-medium" style={{ color: 'var(--pv-text)' }}>
                        {isAr ? m.titleAr : toTitleCase(m.titleEn)}
                      </div>
                      <p className="mt-0.5 text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                        {isAr ? m.descAr : m.descEn}
                      </p>
                    </div>

                    {unlocked ? (
                      <span
                        className="inline-flex shrink-0 items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium"
                        style={{
                          backgroundColor: 'var(--pv-status-bg)',
                          borderColor: 'var(--pv-status-border)',
                          color: 'var(--pv-status-text)',
                        }}
                      >
                        <Check size={11} strokeWidth={2.5} />
                        <span>{isAr ? 'مكتمل' : 'Unlocked'}</span>
                      </span>
                    ) : (
                      <span
                        className="inline-flex shrink-0 items-center rounded-full border px-2.5 py-1 text-[11px] font-medium"
                        style={{
                          backgroundColor: 'var(--pv-bg-elevated)',
                          borderColor: 'var(--pv-border)',
                          color: 'var(--pv-text-muted)',
                        }}
                      >
                        {isAr ? 'قيد الإنجاز' : 'In progress'}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* SAFE IMPORT CONFLICT RESOLUTION MODAL (Radix Dialog + Framer Motion) */}
      <Dialog.Root
        open={Boolean(pendingImport)}
        onOpenChange={(next) => {
          if (!next) setPendingImport(null);
        }}
      >
        <AnimatePresence>
          {pendingImport && (
            <Dialog.Portal forceMount>
              <Dialog.Overlay asChild>
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.16 }}
                  className="fixed inset-0 z-50 bg-black/35 backdrop-blur-md"
                />
              </Dialog.Overlay>
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
                <Dialog.Content asChild aria-describedby={undefined}>
                  <motion.div
                    dir={isAr ? 'rtl' : 'ltr'}
                    initial={{ opacity: 0, scale: 0.96, y: 10 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.97, y: 6 }}
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="w-full max-w-md rounded-3xl border p-6 backdrop-blur-2xl outline-none"
                    style={{
                      backgroundColor: 'var(--pv-glass-strong)',
                      borderColor: 'var(--pv-glass-border)',
                      boxShadow: 'var(--pv-shadow-glass)',
                      color: 'var(--pv-text)',
                    }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <span
                          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full"
                          style={{
                            backgroundColor: 'var(--pv-status-bg)',
                            color: 'var(--pv-status-text)',
                          }}
                        >
                          <Sparkles size={17} />
                        </span>
                        <div>
                          <Dialog.Title className="font-editorial text-lg font-semibold">
                            {isAr ? 'نسخة احتياطية صالحة' : 'Valid backup verified'}
                          </Dialog.Title>
                          <p
                            dir="ltr"
                            className="font-mono-code mt-0.5 text-[11px]"
                            style={{ color: 'var(--pv-text-muted)' }}
                          >
                            {pendingImport.fileName}
                          </p>
                        </div>
                      </div>
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          aria-label="Close modal"
                          className="rounded-full p-1 opacity-60 hover:opacity-100"
                        >
                          <X size={16} />
                        </button>
                      </Dialog.Close>
                    </div>

                    <div
                      className={`mt-4 grid gap-2.5 rounded-2xl border p-3.5 text-center ${
                        pendingImport.parsed.stats.revisions > 0 ? 'grid-cols-3' : 'grid-cols-2'
                      }`}
                      style={{
                        backgroundColor: 'var(--pv-surface-solid)',
                        borderColor: 'var(--pv-border)',
                      }}
                    >
                      <div>
                        <div className="font-editorial tabular-nums text-xl font-semibold">
                          {pendingImport.parsed.stats.categories}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                          {isAr ? 'أسطوانة تصنيف' : 'Category discs'}
                        </div>
                      </div>
                      <div>
                        <div className="font-editorial tabular-nums text-xl font-semibold">
                          {pendingImport.parsed.stats.prompts}
                        </div>
                        <div className="text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                          {isAr ? 'قالب برومبت' : 'Prompt templates'}
                        </div>
                      </div>
                      {pendingImport.parsed.stats.revisions > 0 && (
                        <div>
                          <div className="font-editorial tabular-nums text-xl font-semibold">
                            {pendingImport.parsed.stats.revisions}
                          </div>
                          <div className="text-xs" style={{ color: 'var(--pv-text-muted)' }}>
                            {isAr ? 'حالة في السجل' : 'History entries'}
                          </div>
                        </div>
                      )}
                    </div>

                    {(pendingImport.parsed.stats.conflictingPromptIds > 0 ||
                      pendingImport.parsed.stats.conflictingCategoryIds > 0) && (
                      <p className="mt-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs leading-relaxed text-amber-700 dark:text-amber-400">
                        {isAr
                          ? `تم اكتشاف ${pendingImport.parsed.stats.conflictingPromptIds} برومبت و ${pendingImport.parsed.stats.conflictingCategoryIds} أسطوانة بنفس المعرّفات الحالية. اختر «دمج آمن» للحفاظ على بياناتك المحلية.`
                          : `Found ${pendingImport.parsed.stats.conflictingPromptIds} matching prompt(s) and ${pendingImport.parsed.stats.conflictingCategoryIds} matching disc(s). Choose Merge to preserve local additions.`}
                      </p>
                    )}

                    <div className="mt-5 space-y-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          onApplyImport(pendingImport.parsed.snapshot, 'merge', pendingImport.parsed.history);
                          setPendingImport(null);
                        }}
                        className="flex w-full items-center justify-between rounded-2xl px-4 py-3 text-start transition-transform active:scale-[0.99]"
                        style={{
                          backgroundColor: 'var(--pv-ink)',
                          color: 'var(--pv-ink-contrast)',
                        }}
                      >
                        <div>
                          <div className="text-xs font-semibold">
                            {isAr ? 'دمج آمن (موصى به)' : 'Merge safely (Recommended)'}
                          </div>
                          <div className="mt-0.5 text-[11px] opacity-75">
                            {isAr
                              ? 'يُبقي عناصرك الحالية ويضيف الجديد ويُحدّث الأحدث فقط.'
                              : 'Keeps existing items, adds new ones, updates newer versions.'}
                          </div>
                        </div>
                        <Check size={16} />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onApplyImport(pendingImport.parsed.snapshot, 'replace', pendingImport.parsed.history);
                          setPendingImport(null);
                        }}
                        className="flex w-full items-center justify-between rounded-2xl border px-4 py-3 text-start transition-colors hover:border-rose-500/50"
                        style={{
                          borderColor: 'var(--pv-border-strong)',
                          color: 'var(--pv-text)',
                        }}
                      >
                        <div>
                          <div className="text-xs font-semibold text-rose-600 dark:text-rose-400">
                            {isAr ? 'استبدال الخزنة بالكامل' : 'Replace entire vault'}
                          </div>
                          <div className="mt-0.5 text-[11px]" style={{ color: 'var(--pv-text-muted)' }}>
                            {isAr
                              ? 'يستبدل كل الأسطوانات والبرومبتات الحالية بمحتوى النسخة.'
                              : 'Replaces all current discs and prompts with this backup.'}
                          </div>
                        </div>
                        <AlertTriangle size={15} className="text-rose-500" />
                      </button>
                    </div>

                    <div className="mt-4 flex justify-end">
                      <Dialog.Close asChild>
                        <button
                          type="button"
                          className="rounded-full px-4 py-1.5 text-xs font-medium"
                          style={{ color: 'var(--pv-text-secondary)' }}
                        >
                          {isAr ? 'إلغاء' : 'Cancel'}
                        </button>
                      </Dialog.Close>
                    </div>
                  </motion.div>
                </Dialog.Content>
              </div>
            </Dialog.Portal>
          )}
        </AnimatePresence>
      </Dialog.Root>
    </motion.main>
  );
}
