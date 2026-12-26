import type { ReactNode } from 'react';
import { LayoutGroup, motion } from 'framer-motion';

export interface SlidingCapsuleOption<T extends string = string> {
  id: T;
  label: ReactNode;
  ariaLabel?: string;
}

interface SlidingCapsuleProps<T extends string = string> {
  /** Unique Framer Motion layoutId namespace for this capsule bar */
  layoutId: string;
  options: Array<SlidingCapsuleOption<T>>;
  value: T;
  onChange: (id: T) => void;
  /** 'glass' = frosted Figma navbar capsule; 'subtrack' = soft inner track */
  surface?: 'glass' | 'subtrack';
  /** 'light' = white pill (default); 'ink' = solid high-contrast ink pill */
  indicatorTone?: 'light' | 'ink';
  /** 'inline' = hugs content (flex); 'equal' = equal-width grid columns */
  layout?: 'inline' | 'equal';
  size?: 'sm' | 'md';
  className?: string;
  itemClassName?: string;
  ariaLabel?: string;
  role?: 'radiogroup' | 'tablist' | 'group';
  /** Extra trailing slot inside the same outer capsule (e.g., Search & + New Prompt CTA) */
  trailingSlot?: ReactNode;
}

const CAPSULE_SPRING = {
  type: 'spring' as const,
  stiffness: 460,
  damping: 34,
  mass: 0.82,
};

/**
 * Framer Motion Shared-Layout (`layoutId`) Spring Sliding Capsule
 * - Native RTL & LTR support with zero manual DOM/ResizeObserver measurement
 * - Respects parent `<MotionConfig reducedMotion="user">` automatically
 */
export function SlidingCapsule<T extends string = string>({
  layoutId,
  options,
  value,
  onChange,
  surface = 'subtrack',
  indicatorTone = 'light',
  layout = 'inline',
  size = 'md',
  className = '',
  itemClassName = '',
  ariaLabel,
  role = 'group',
  trailingSlot,
}: SlidingCapsuleProps<T>) {
  const heightCls = size === 'sm' ? 'h-[40px]' : 'h-[44px]';
  const itemHeightCls = size === 'sm' ? 'h-[32px]' : 'h-[36px]';

  const surfaceClass =
    surface === 'glass' ? 'pv-glass-capsule' : 'backdrop-blur-md';

  const indicatorBg =
    indicatorTone === 'ink'
      ? 'var(--pv-ink)'
      : surface === 'glass'
        ? 'var(--pv-capsule-active-bg)'
        : 'var(--pv-subtrack-active-bg)';

  const activeTextColor =
    indicatorTone === 'ink'
      ? 'var(--pv-ink-contrast)'
      : surface === 'glass'
        ? 'var(--pv-capsule-active-text)'
        : 'var(--pv-subtrack-active-text)';

  const inactiveTextColor =
    surface === 'glass'
      ? 'var(--pv-capsule-item-text)'
      : 'var(--pv-text-secondary)';

  return (
    <LayoutGroup id={layoutId}>
      <div
        role={role}
        aria-label={ariaLabel}
        className={`relative items-center gap-1 rounded-full p-1 ${heightCls} ${
          layout === 'equal' ? 'grid' : 'inline-flex'
        } ${surfaceClass} ${className}`}
        style={{
          backgroundColor: surface === 'subtrack' ? 'var(--pv-subtrack-bg)' : undefined,
          gridTemplateColumns:
            layout === 'equal' ? `repeat(${options.length}, minmax(0, 1fr))` : undefined,
        }}
      >
        {options.map((opt) => {
          const active = opt.id === value;
          return (
            <button
              key={opt.id}
              type="button"
              role={role === 'radiogroup' ? 'radio' : role === 'tablist' ? 'tab' : undefined}
              aria-checked={role === 'radiogroup' ? active : undefined}
              aria-selected={role === 'tablist' ? active : undefined}
              aria-label={opt.ariaLabel}
              onClick={() => onChange(opt.id)}
              className={`relative inline-flex ${itemHeightCls} shrink-0 items-center justify-center whitespace-nowrap rounded-full px-3.5 text-xs font-medium leading-none transition-colors duration-200 ${itemClassName}`}
              style={{
                color: active ? activeTextColor : inactiveTextColor,
              }}
            >
              {active && (
                <motion.span
                  layoutId="pv-active-pill"
                  layoutDependency={value}
                  initial={false}
                  aria-hidden="true"
                  transition={CAPSULE_SPRING}
                  className="pointer-events-none absolute inset-0 rounded-full"
                  style={{
                    backgroundColor: indicatorBg,
                    boxShadow:
                      indicatorTone === 'light'
                        ? '0 2px 8px -2px rgba(28, 25, 21, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.85)'
                        : '0 2px 8px -2px rgba(28, 25, 21, 0.22)',
                  }}
                />
              )}
              <span className="relative z-10 inline-flex items-center justify-center gap-1.5">
                {opt.label}
              </span>
            </button>
          );
        })}

        {trailingSlot}
      </div>
    </LayoutGroup>
  );
}
