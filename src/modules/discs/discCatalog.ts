export type DiscAppearanceMode = 'artwork' | 'metallic' | 'custom' | 'blank';

export interface DiscPreset {
  id: string;
  group: 'blank' | 'artwork' | 'metallic';
  /** 512x512 WebP (high-DPI & Canvas Studio) */
  src: string;
  /** 256x256 WebP (lightweight shelf/list/card thumbnail) */
  srcSmall: string;
  labelEn: string;
  labelAr: string;
  code: string;
  accentHex: string;
}

export const BLANK_DISC_PRESET: DiscPreset = {
  id: 'blank',
  group: 'blank',
  src: '/assets/discs/blank.webp',
  srcSmall: '/assets/discs/blank-256.webp',
  labelEn: 'Matte Blank',
  labelAr: 'سيدي فارغ مطفأ',
  code: 'BLANK',
  accentHex: '#A8A29E',
};

export const ARTWORK_DISC_PRESETS: DiscPreset[] = [
  {
    id: 'art-koi',
    group: 'artwork',
    src: '/assets/discs/art-koi.webp',
    srcSmall: '/assets/discs/art-koi-256.webp',
    labelEn: 'Koi Pond',
    labelAr: 'أسماك الكوي',
    code: 'KOI-001',
    accentHex: '#DC2626',
  },
  {
    id: 'art-floral',
    group: 'artwork',
    src: '/assets/discs/art-floral.webp',
    srcSmall: '/assets/discs/art-floral-256.webp',
    labelEn: 'Floral Suite',
    labelAr: 'أزهار الساكورا',
    code: 'SR-1024',
    accentHex: '#B91C1C',
  },
  {
    id: 'art-wave',
    group: 'artwork',
    src: '/assets/discs/art-wave.webp',
    srcSmall: '/assets/discs/art-wave-256.webp',
    labelEn: 'Great Wave',
    labelAr: 'الموجة الكبرى',
    code: 'NAMI-004',
    accentHex: '#1D4ED8',
  },
  {
    id: 'art-swans',
    group: 'artwork',
    src: '/assets/discs/art-swans.webp',
    srcSmall: '/assets/discs/art-swans-256.webp',
    labelEn: 'Swan Sessions',
    labelAr: 'البجعتان',
    code: 'SWN-002',
    accentHex: '#52525B',
  },
];

export const METALLIC_DISC_PRESETS: DiscPreset[] = [
  {
    id: 'cdr-cobalt',
    group: 'metallic',
    src: '/assets/discs/cdr-cobalt.webp',
    srcSmall: '/assets/discs/cdr-cobalt-256.webp',
    labelEn: 'Cobalt',
    labelAr: 'كوبالت',
    code: 'COBALT',
    accentHex: '#2563EB',
  },
  {
    id: 'cdr-magenta',
    group: 'metallic',
    src: '/assets/discs/cdr-magenta.webp',
    srcSmall: '/assets/discs/cdr-magenta-256.webp',
    labelEn: 'Magenta',
    labelAr: 'ماجنتا',
    code: 'MAGENTA',
    accentHex: '#E11D48',
  },
  {
    id: 'cdr-gold',
    group: 'metallic',
    src: '/assets/discs/cdr-gold.webp',
    srcSmall: '/assets/discs/cdr-gold-256.webp',
    labelEn: 'Amber Gold',
    labelAr: 'ذهبي عنبري',
    code: 'GOLD',
    accentHex: '#D97706',
  },
  {
    id: 'cdr-emerald',
    group: 'metallic',
    src: '/assets/discs/cdr-emerald.webp',
    srcSmall: '/assets/discs/cdr-emerald-256.webp',
    labelEn: 'Emerald',
    labelAr: 'زمردي',
    code: 'EMERALD',
    accentHex: '#10B981',
  },
  {
    id: 'cdr-violet',
    group: 'metallic',
    src: '/assets/discs/cdr-violet.webp',
    srcSmall: '/assets/discs/cdr-violet-256.webp',
    labelEn: 'Violet',
    labelAr: 'بنفسجي',
    code: 'VIOLET',
    accentHex: '#7C3AED',
  },
  {
    id: 'cdr-silver',
    group: 'metallic',
    src: '/assets/discs/cdr-silver.webp',
    srcSmall: '/assets/discs/cdr-silver-256.webp',
    labelEn: 'Silver Chrome',
    labelAr: 'فضي كروم',
    code: 'SILVER',
    accentHex: '#94A3B8',
  },
  {
    id: 'cdr-graphite',
    group: 'metallic',
    src: '/assets/discs/cdr-graphite.webp',
    srcSmall: '/assets/discs/cdr-graphite-256.webp',
    labelEn: 'Obsidian Prism',
    labelAr: 'أوبسيديان',
    code: 'OBSIDIAN',
    accentHex: '#3F3F46',
  },
];

export const ALL_DISC_PRESETS: DiscPreset[] = [
  BLANK_DISC_PRESET,
  ...ARTWORK_DISC_PRESETS,
  ...METALLIC_DISC_PRESETS,
];

export function getDiscPresetById(id?: string): DiscPreset {
  return ALL_DISC_PRESETS.find((d) => d.id === id) ?? BLANK_DISC_PRESET;
}

/**
 * Returns soft organic ambient watercolor light-bleed hues derived from a CD preset,
 * allowing frosted glass cards to carry gentle atmospheric depth (Fin + Dandin).
 */
export function getDiscAmbientColors(presetId?: string): {
  primary: string;
  secondary: string;
} {
  switch (presetId) {
    case 'art-koi':
      return { primary: '#E89B82', secondary: '#9BB9AB' };
    case 'art-floral':
      return { primary: '#E6A6A1', secondary: '#E9DBBE' };
    case 'art-wave':
      return { primary: '#83A8D4', secondary: '#E5CFA8' };
    case 'art-swans':
      return { primary: '#C4B9AB', secondary: '#D7CEC2' };
    case 'cdr-cobalt':
      return { primary: '#7FA9E4', secondary: '#BFD4F2' };
    case 'cdr-magenta':
      return { primary: '#E68EA8', secondary: '#F0BC96' };
    case 'cdr-gold':
      return { primary: '#E8BC76', secondary: '#F2DCAA' };
    case 'cdr-emerald':
      return { primary: '#7BC4A6', secondary: '#BEE2CC' };
    case 'cdr-violet':
      return { primary: '#B39CE0', secondary: '#D8C7EE' };
    case 'cdr-silver':
      return { primary: '#C8CED6', secondary: '#E6DFD3' };
    case 'cdr-graphite':
      return { primary: '#A8A29A', secondary: '#D8CFC4' };
    default:
      return { primary: '#ECD9BE', secondary: '#E8CFC9' };
  }
}

export interface DiscRenderConfig {
  mode: DiscAppearanceMode;
  presetId: string;
  customImageUrl?: string;
  /** Zoom factor for custom cover artwork (1.0 .. 2.8) */
  zoom: number;
  /** Rotation in degrees (-180 .. 180) */
  rotation: number;
  /** Normalized pan offset (-1 .. 1 relative to outer radius) */
  panX: number;
  panY: number;
  /** Surface micro-scratches & wear intensity (0 .. 100) */
  scratches: number;
  /** Silkscreen matte paper/ink grain intensity (0 .. 100) */
  silkscreenMatte: number;
  /** Optical polycarbonate sheen intensity (0 .. 100) */
  sheen: number;
  /** Show retro COMPACT DISC metadata & rim typography on custom cover */
  showRetroMetadata: boolean;
  /** Printed album/category title on custom disc */
  catalogTitle: string;
  /** Printed catalog serial e.g. PV-001 */
  catalogNo: string;
}

export const DEFAULT_DISC_CONFIG: DiscRenderConfig = {
  mode: 'metallic',
  presetId: 'cdr-magenta',
  zoom: 1.08,
  rotation: 0,
  panX: 0,
  panY: 0,
  scratches: 35,
  silkscreenMatte: 50,
  sheen: 55,
  showRetroMetadata: true,
  catalogTitle: 'MARKETING & COPY',
  catalogNo: 'BS-001',
};
