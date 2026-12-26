import { Plus } from 'lucide-react';
import { getDiscPresetById } from './discCatalog';

interface CompactDiscProps {
  /** Preset ID ('blank', 'art-wave', 'cdr-magenta', ...) */
  presetId?: string;
  /** Optional baked custom disc data URL (overrides preset image) */
  customSrc?: string;
  /** Diameter in pixels */
  size?: number;
  /** Shows a crisp '+' inside the transparent center spindle hole (for ADD CATEGORY) */
  isAddTrigger?: boolean;
  /** Highlights as active/selected */
  active?: boolean;
  /** Slow subtle turntable rotation */
  spinning?: boolean;
  alt?: string;
  className?: string;
}

/**
 * Reusable physical Compact Disc component.
 * Renders real photographic transparent-edge, punched-spindle-hole PNG discs
 * with true alpha drop-shadow and zero black boxes on both Light and Dark surfaces.
 */
export function CompactDisc({
  presetId = 'blank',
  customSrc,
  size = 148,
  isAddTrigger = false,
  active = false,
  spinning = false,
  alt = 'Category disc',
  className = '',
}: CompactDiscProps) {
  const preset = getDiscPresetById(presetId);
  const hasCustom = Boolean(customSrc);
  const src = hasCustom ? customSrc! : size <= 128 ? preset.srcSmall : preset.src;
  const srcSet = hasCustom ? undefined : `${preset.srcSmall} 256w, ${preset.src} 512w`;
  const sizes = hasCustom ? undefined : `${size}px`;

  return (
    <div
      className={`relative inline-flex shrink-0 select-none items-center justify-center rounded-full transition-transform duration-200 ease-out ${className}`}
      style={{
        width: size,
        height: size,
      }}
    >
      {/* Subtle precision outer ring when active */}
      {active && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1.5 rounded-full border transition-opacity"
          style={{ borderColor: 'var(--pv-ink)' }}
        />
      )}

      {/* Real transparent-edge + punched-hole WebP disc bitmap */}
      <img
        src={src}
        srcSet={srcSet}
        sizes={sizes}
        width={size}
        height={size}
        decoding="async"
        alt={alt}
        draggable={false}
        className={`h-full w-full object-contain ${spinning ? 'pv-spin-slow' : ''}`}
        style={{
          filter:
            size >= 96
              ? 'drop-shadow(0 12px 20px rgba(0, 0, 0, 0.28)) drop-shadow(0 2px 5px rgba(0, 0, 0, 0.16))'
              : 'drop-shadow(0 4px 8px rgba(0, 0, 0, 0.24))',
        }}
      />

      {/* Crisp '+' mark floating inside the hollow spindle hole for ADD CATEGORY */}
      {isAddTrigger && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute flex items-center justify-center rounded-full"
          style={{
            width: Math.max(20, Math.round(size * 0.24)),
            height: Math.max(20, Math.round(size * 0.24)),
            color: 'var(--pv-text)',
          }}
        >
          <Plus size={Math.max(14, Math.round(size * 0.15))} strokeWidth={2} />
        </span>
      )}
    </div>
  );
}
