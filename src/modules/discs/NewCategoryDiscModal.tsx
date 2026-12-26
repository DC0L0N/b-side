import { useEffect, useRef, useState } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Download,
  ImagePlus,
  Move,
  RotateCcw,
  Upload,
  X,
} from 'lucide-react';
import type { Language, ThemeMode } from '../../core/storage/types';
import {
  ARTWORK_DISC_PRESETS,
  BLANK_DISC_PRESET,
  DEFAULT_DISC_CONFIG,
  getDiscPresetById,
  METALLIC_DISC_PRESETS,
  type DiscAppearanceMode,
  type DiscRenderConfig,
} from './discCatalog';
import {
  bakeDiscDataUrl,
  exportDiscHighResPng,
  renderDiscToCanvas,
} from './discCanvasEngine';
import { CompactDisc } from './CompactDisc';
import { SlidingCapsule } from '../../components/ui/SlidingCapsule';

export interface ShelfCategoryItem {
  id: string;
  name: string;
  discConfig: DiscRenderConfig;
  bakedDataUrl?: string;
}

interface NewCategoryDiscModalProps {
  open: boolean;
  editingItem: ShelfCategoryItem | null;
  language: Language;
  theme: ThemeMode;
  nextIndexNumber: number;
  onClose: () => void;
  onSave: (payload: {
    id?: string;
    name: string;
    discConfig: DiscRenderConfig;
    bakedDataUrl: string;
  }) => void;
}

function createDemoArtworkDataUrl(): string {
  const c = document.createElement('canvas');
  c.width = 800;
  c.height = 800;
  const ctx = c.getContext('2d');
  if (!ctx) return '';

  const bg = ctx.createLinearGradient(0, 0, 800, 800);
  bg.addColorStop(0, '#13241c');
  bg.addColorStop(0.52, '#214d3a');
  bg.addColorStop(1, '#d97736');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 800, 800);

  const sun = ctx.createRadialGradient(250, 240, 20, 250, 240, 240);
  sun.addColorStop(0, '#fff7e6');
  sun.addColorStop(0.55, '#f4a261');
  sun.addColorStop(1, 'rgba(244, 162, 97, 0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, 800, 800);

  ctx.strokeStyle = 'rgba(255, 248, 236, 0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    ctx.beginPath();
    ctx.arc(400, 400, 120 + i * 28, -0.8, 2.3);
    ctx.stroke();
  }
  return c.toDataURL('image/png');
}

/**
 * Warm Frosted Glass Category Disc Studio Modal
 * - Editorial Serif heading + warm frosted translucent surface letting CD shelf bleed through
 * - Full HTML5 Canvas custom disc engine (Artworks, CD-R Metallics, Custom Cover pan/zoom/rotate, 2048px PNG export)
 */
export function NewCategoryDiscModal({
  open,
  editingItem,
  language,
  theme,
  nextIndexNumber,
  onClose,
  onSave,
}: NewCategoryDiscModalProps) {
  const [name, setName] = useState('');
  const [config, setConfig] = useState<DiscRenderConfig>(DEFAULT_DISC_CONFIG);
  const [saving, setSaving] = useState(false);
  const [exporting, setExporting] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef({
    active: false,
    startX: 0,
    startY: 0,
    origPanX: 0,
    origPanY: 0,
  });

  const isAr = language === 'ar';

  useEffect(() => {
    if (!open) return;
    if (editingItem) {
      setName(editingItem.name);
      setConfig({ ...editingItem.discConfig });
    } else {
      setName('');
      const serial = `PV-${String(nextIndexNumber).padStart(3, '0')}`;
      setConfig({
        ...DEFAULT_DISC_CONFIG,
        mode: 'metallic',
        presetId: METALLIC_DISC_PRESETS[nextIndexNumber % METALLIC_DISC_PRESETS.length].id,
        catalogNo: serial,
        catalogTitle: 'PROMPT VAULT',
      });
    }
  }, [open, editingItem, nextIndexNumber]);

  useEffect(() => {
    if (!open) return;
    setConfig((prev) => ({
      ...prev,
      catalogTitle: name.trim() || 'PROMPT VAULT',
    }));
  }, [name, open]);

  useEffect(() => {
    if (!open) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    void renderDiscToCanvas(canvas, config, 512);
  }, [config, open]);

  const activePreset = getDiscPresetById(config.mode === 'blank' ? 'blank' : config.presetId);
  const statusLabel =
    config.mode === 'custom'
      ? isAr
        ? `${config.customImageUrl ? 'غلاف مخصّص' : 'بانتظار رفع صورة'} · خدوش ${config.scratches}%`
        : `${config.customImageUrl ? 'Custom cover' : 'Upload an image'} · ${config.scratches}% wear`
      : isAr
        ? `${activePreset.labelAr} · خدوش ${config.scratches}%`
        : `${activePreset.labelEn} · ${config.scratches}% wear`;

  const handleFileSelected = (file?: File) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setConfig((prev) => ({
          ...prev,
          mode: 'custom',
          customImageUrl: reader.result as string,
          zoom: 1.08,
          rotation: 0,
          panX: 0,
          panY: 0,
        }));
      }
    };
    reader.readAsDataURL(file);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (config.mode !== 'custom' || !config.customImageUrl) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: config.panX,
      origPanY: config.panY,
    };
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!dragRef.current.active) return;
    const dx = (e.clientX - dragRef.current.startX) / 140;
    const dy = (e.clientY - dragRef.current.startY) / 140;
    setConfig((prev) => ({
      ...prev,
      panX: Math.max(-1, Math.min(1, dragRef.current.origPanX + dx)),
      panY: Math.max(-1, Math.min(1, dragRef.current.origPanY + dy)),
    }));
  };

  const onPointerUp = () => {
    dragRef.current.active = false;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    if (!cleanName) return;
    setSaving(true);
    try {
      const bakedDataUrl = await bakeDiscDataUrl(config);
      onSave({
        id: editingItem?.id,
        name: cleanName,
        discConfig: { ...config, catalogTitle: cleanName },
        bakedDataUrl,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const slug = (name.trim() || 'disc')
        .toLowerCase()
        .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-');
      await exportDiscHighResPng(config, `prompt-vault-${slug}-2048.png`);
    } finally {
      setExporting(false);
    }
  };

  const modeTabs: Array<{ id: DiscAppearanceMode; labelAr: string; labelEn: string }> = [
    { id: 'artwork', labelAr: 'الرسومات (4)', labelEn: 'Artworks' },
    { id: 'metallic', labelAr: 'ألوان CD-R', labelEn: 'Metallic finish' },
    { id: 'custom', labelAr: 'صورة مخصصة', labelEn: 'Custom cover' },
  ];

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next) onClose();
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
                    theme === 'dark' ? 'rgba(10, 9, 8, 0.58)' : 'rgba(28, 25, 21, 0.22)',
                }}
              />
            </Dialog.Overlay>

            <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5">
              <Dialog.Content asChild>
                <motion.form
                  dir={isAr ? 'rtl' : 'ltr'}
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97, y: 6 }}
                  transition={{ type: 'spring', stiffness: 440, damping: 32, mass: 0.85 }}
                  onSubmit={handleSubmit}
                  className="max-h-[92dvh] w-full max-w-[820px] overflow-y-auto rounded-3xl border p-6 backdrop-blur-2xl outline-none md:p-8"
                  style={{
                    backgroundColor: 'var(--pv-glass-strong)',
                    borderColor: 'var(--pv-glass-border)',
                    boxShadow: 'var(--pv-shadow-glass)',
                    color: 'var(--pv-text)',
                  }}
                >
                  {/* Header */}
                  <div className="mb-6 flex items-center justify-between gap-3">
                    <div>
                      <Dialog.Title className="font-editorial text-2xl font-semibold tracking-tight">
                        {editingItem
                          ? isAr
                            ? 'تخصيص أسطوانة التصنيف'
                            : 'Customize Category Disc'
                          : isAr
                            ? 'أسطوانة تصنيف جديدة'
                            : 'New Category Disc'}
                      </Dialog.Title>
                      <Dialog.Description
                        className="mt-0.5 text-xs"
                        style={{ color: 'var(--pv-text-muted)' }}
                      >
                        {isAr
                          ? 'اختر تصميماً جاهزاً أو ارفع غلافك الخاص وتحكّم بملمس السطح.'
                          : 'Choose a curated edition, metallic disc, or press your own custom artwork.'}
                      </Dialog.Description>
                    </div>

                    <Dialog.Close asChild>
                      <button
                        type="button"
                        aria-label={isAr ? 'إغلاق' : 'Close'}
                        className="flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:border-current"
                        style={{
                          backgroundColor: 'var(--pv-surface-solid)',
                          borderColor: 'var(--pv-border)',
                          color: 'var(--pv-text-secondary)',
                        }}
                      >
                        <X size={15} />
                      </button>
                    </Dialog.Close>
                  </div>

        {/* 2-Column Body */}
        <div className="grid grid-cols-1 items-center gap-7 md:grid-cols-12">
          {/* Start: Live Canvas Disc Preview + Soft Sage Status Chip */}
          <div className="flex flex-col items-center md:col-span-5">
            <div
              className="relative flex items-center justify-center rounded-full border p-3.5"
              style={{
                borderColor: 'var(--pv-border)',
                backgroundColor:
                  theme === 'dark' ? 'rgba(255,248,238,0.03)' : 'rgba(255,255,255,0.55)',
              }}
            >
              <canvas
                ref={canvasRef}
                width={512}
                height={512}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                onPointerCancel={onPointerUp}
                className={`h-[236px] w-[236px] touch-none select-none sm:h-[256px] sm:w-[256px] ${
                  config.mode === 'custom' && config.customImageUrl
                    ? 'cursor-grab active:cursor-grabbing'
                    : ''
                }`}
                style={{
                  filter:
                    'drop-shadow(0 18px 28px rgba(28, 25, 21, 0.24)) drop-shadow(0 2px 6px rgba(28, 25, 21, 0.12))',
                }}
              />
            </div>

            {config.mode === 'custom' && config.customImageUrl && (
              <p
                className="mt-2.5 inline-flex items-center gap-1.5 text-[11.5px]"
                style={{ color: 'var(--pv-text-muted)' }}
              >
                <Move size={12} />
                <span>
                  {isAr ? 'اسحب الصورة مباشرة فوق الأسطوانة' : 'Drag directly on the disc to pan'}
                </span>
              </p>
            )}

            <div
              className="mt-5 rounded-full border px-4 py-1.5 text-center text-xs font-medium"
              style={{
                backgroundColor: 'var(--pv-status-bg)',
                borderColor: 'var(--pv-status-border)',
                color: 'var(--pv-status-text)',
              }}
            >
              {statusLabel}
            </div>
          </div>

          {/* End: Controls */}
          <div className="space-y-4 md:col-span-7">
            {/* Category Name */}
            <div>
              <label
                htmlFor="modal-disc-name"
                className="mb-1.5 block text-xs font-medium"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                {isAr ? 'اسم التصنيف' : 'Category name'}
              </label>
              <input
                id="modal-disc-name"
                type="text"
                dir={name.trim() ? 'auto' : isAr ? 'rtl' : 'ltr'}
                autoFocus
                maxLength={28}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={isAr ? 'مثال: التسويق، البرمجة، الكتابة…' : 'e.g. Marketing & Copy'}
                className="w-full rounded-2xl border px-4 py-2.5 text-start text-sm font-medium outline-none focus:border-current"
                style={{
                  backgroundColor: 'var(--pv-surface-solid)',
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text)',
                }}
              />
            </div>

            {/* Appearance Style Sliding Capsule */}
            <div>
              <span
                className="mb-1.5 block text-xs font-medium"
                style={{ color: 'var(--pv-text-secondary)' }}
              >
                {isAr ? 'نمط المظهر' : 'Appearance style'}
              </span>
              <SlidingCapsule
                layoutId="pv-disc-modal-mode"
                surface="subtrack"
                indicatorTone="ink"
                layout="equal"
                size="sm"
                className="w-full"
                value={config.mode === 'blank' ? 'metallic' : config.mode}
                onChange={(tabId) =>
                  setConfig((prev) => ({
                    ...prev,
                    mode: tabId,
                    presetId:
                      tabId === 'artwork' && !prev.presetId.startsWith('art-')
                        ? ARTWORK_DISC_PRESETS[0].id
                        : tabId === 'metallic' && !prev.presetId.startsWith('cdr-')
                          ? METALLIC_DISC_PRESETS[1].id
                          : prev.presetId,
                  }))
                }
                options={modeTabs.map((tab) => ({
                  id: tab.id,
                  label: isAr ? tab.labelAr : tab.labelEn,
                }))}
              />
            </div>

            {/* Preset or Upload Picker */}
            {config.mode === 'artwork' && (
              <div>
                <span
                  className="mb-2 block text-xs font-medium"
                  style={{ color: 'var(--pv-text-secondary)' }}
                >
                  {isAr ? 'اختر من الأسطوانات الفنية' : 'Artwork editions'}
                </span>
                <div className="flex flex-wrap items-center gap-3">
                  {ARTWORK_DISC_PRESETS.map((disc) => (
                    <button
                      key={disc.id}
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({ ...p, mode: 'artwork', presetId: disc.id }))
                      }
                      className="flex flex-col items-center gap-1 transition-transform hover:scale-105"
                    >
                      <CompactDisc
                        presetId={disc.id}
                        size={48}
                        active={config.presetId === disc.id}
                        alt={disc.labelEn}
                      />
                      <span
                        className="text-[11px] font-medium"
                        style={{ color: 'var(--pv-text-muted)' }}
                      >
                        {isAr ? disc.labelAr : disc.labelEn}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {(config.mode === 'metallic' || config.mode === 'blank') && (
              <div>
                <span
                  className="mb-2 block text-xs font-medium"
                  style={{ color: 'var(--pv-text-secondary)' }}
                >
                  {isAr ? 'اختر لون القرص العاكس' : 'Iridescent palette'}
                </span>
                <div className="flex flex-wrap items-center gap-2.5">
                  {METALLIC_DISC_PRESETS.map((disc) => (
                    <button
                      key={disc.id}
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({ ...p, mode: 'metallic', presetId: disc.id }))
                      }
                      title={isAr ? disc.labelAr : disc.labelEn}
                      className="transition-transform hover:scale-110"
                    >
                      <CompactDisc
                        presetId={disc.id}
                        size={40}
                        active={config.mode === 'metallic' && config.presetId === disc.id}
                        alt={disc.labelEn}
                      />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((p) => ({ ...p, mode: 'blank', presetId: 'blank' }))
                    }
                    title={isAr ? BLANK_DISC_PRESET.labelAr : BLANK_DISC_PRESET.labelEn}
                    className="transition-transform hover:scale-110"
                  >
                    <CompactDisc
                      presetId="blank"
                      size={40}
                      active={config.mode === 'blank'}
                      alt={BLANK_DISC_PRESET.labelEn}
                    />
                  </button>
                </div>
              </div>
            )}

            {config.mode === 'custom' && (
              <div
                className="space-y-3 rounded-2xl border p-4"
                style={{
                  backgroundColor: 'var(--pv-bg-elevated)',
                  borderColor: 'var(--pv-border)',
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={(e) => handleFileSelected(e.target.files?.[0])}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold"
                    style={{
                      backgroundColor: 'var(--pv-ink)',
                      color: 'var(--pv-ink-contrast)',
                    }}
                  >
                    <Upload size={13} />
                    <span>
                      {config.customImageUrl
                        ? isAr
                          ? 'تغيير الصورة'
                          : 'Replace image'
                        : isAr
                          ? 'رفع صورة'
                          : 'Upload image'}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig((prev) => ({
                        ...prev,
                        mode: 'custom',
                        customImageUrl: createDemoArtworkDataUrl(),
                        zoom: 1.12,
                        rotation: 0,
                        panX: 0,
                        panY: 0,
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium"
                    style={{
                      backgroundColor: 'var(--pv-surface-solid)',
                      borderColor: 'var(--pv-border-strong)',
                    }}
                  >
                    <ImagePlus size={13} />
                    <span>{isAr ? 'صورة تجريبية' : 'Demo art'}</span>
                  </button>
                  {config.customImageUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((p) => ({ ...p, zoom: 1.08, rotation: 0, panX: 0, panY: 0 }))
                      }
                      className="rounded-full border p-1.5"
                      style={{
                        backgroundColor: 'var(--pv-surface-solid)',
                        borderColor: 'var(--pv-border)',
                        color: 'var(--pv-text-secondary)',
                      }}
                      title={isAr ? 'إعادة ضبط' : 'Reset'}
                    >
                      <RotateCcw size={13} />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span style={{ color: 'var(--pv-text-muted)' }}>
                        {isAr ? 'التكبير' : 'Zoom'}
                      </span>
                      <span dir="ltr" className="font-mono-code tabular-nums text-[11px]">
                        {Math.round(config.zoom * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.8}
                      max={2.6}
                      step={0.02}
                      value={config.zoom}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, zoom: Number(e.target.value) }))
                      }
                      className="pv-slider"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex justify-between text-xs">
                      <span style={{ color: 'var(--pv-text-muted)' }}>
                        {isAr ? 'التدوير' : 'Rotate'}
                      </span>
                      <span dir="ltr" className="font-mono-code tabular-nums text-[11px]">
                        {config.rotation}°
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-180}
                      max={180}
                      step={1}
                      value={config.rotation}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, rotation: Number(e.target.value) }))
                      }
                      className="pv-slider"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs">
                    <input
                      type="checkbox"
                      checked={config.showRetroMetadata}
                      onChange={(e) =>
                        setConfig((p) => ({ ...p, showRetroMetadata: e.target.checked }))
                      }
                      className="h-3.5 w-3.5 accent-emerald-700"
                    />
                    <span style={{ color: 'var(--pv-text-secondary)' }}>
                      {isAr ? 'نصوص القرص الكلاسيكية' : 'Classic CD markings'}
                    </span>
                  </label>
                  <button
                    type="button"
                    disabled={exporting}
                    onClick={handleExport}
                    className="inline-flex items-center gap-1 text-xs font-medium underline underline-offset-4 opacity-80 hover:opacity-100"
                  >
                    <Download size={12} />
                    <span>{isAr ? 'تصدير 2048px PNG' : 'Export 2048px PNG'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* Physical Surface Sliders */}
            <div className="space-y-3 pt-1">
              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span style={{ color: 'var(--pv-text-secondary)' }}>
                    {isAr ? 'خدوش السطح الدقيقة' : 'Surface scratches'}
                  </span>
                  <span dir="ltr" className="font-mono-code tabular-nums text-[11px] font-medium">
                    {config.scratches}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={config.scratches}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, scratches: Number(e.target.value) }))
                  }
                  className="pv-slider"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between text-xs">
                  <span style={{ color: 'var(--pv-text-secondary)' }}>
                    {isAr ? 'ملمس الطباعة المطفي' : 'Silkscreen matte'}
                  </span>
                  <span dir="ltr" className="font-mono-code tabular-nums text-[11px] font-medium">
                    {config.silkscreenMatte}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={config.silkscreenMatte}
                  onChange={(e) =>
                    setConfig((p) => ({ ...p, silkscreenMatte: Number(e.target.value) }))
                  }
                  className="pv-slider"
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border px-5 py-2 text-xs font-medium transition-colors hover:border-current"
                style={{
                  borderColor: 'var(--pv-border-strong)',
                  color: 'var(--pv-text-secondary)',
                }}
              >
                {isAr ? 'إلغاء' : 'Cancel'}
              </button>
              <button
                type="submit"
                disabled={!name.trim() || saving}
                className="rounded-full px-6 py-2 text-xs font-semibold transition-opacity disabled:opacity-40"
                style={{
                  backgroundColor: 'var(--pv-ink)',
                  color: 'var(--pv-ink-contrast)',
                }}
              >
                {saving
                  ? isAr
                    ? 'جارٍ الحفظ…'
                    : 'Pressing…'
                  : editingItem
                    ? isAr
                      ? 'حفظ التعديلات'
                      : 'Update disc'
                    : isAr
                      ? 'إضافة إلى الرف'
                      : 'Press to vault'}
              </button>
            </div>
          </div>
        </div>
                </motion.form>
              </Dialog.Content>
            </div>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
