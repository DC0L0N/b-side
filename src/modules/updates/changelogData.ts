import type { Language } from '../../core/storage/types';

export type ChangeTag = 'new' | 'improved' | 'fixed';

export interface ChangelogItem {
  tag: ChangeTag;
  textEn: string;
  textAr: string;
}

export interface ChangelogRelease {
  id: string;
  version: string;
  date: string;
  titleEn: string;
  titleAr: string;
  summaryEn: string;
  summaryAr: string;
  items: ChangelogItem[];
}

export const SEEN_RELEASE_KEY = 'bside_seen_release_id_v1';

/**
 * Single source of truth for B-Side's floating "What's New" updates alert
 * and full chronological changelog dialog (newest release first).
 */
export const CHANGELOG_RELEASES: readonly ChangelogRelease[] = [
  {
    id: '2026-12-28-v0.5.0',
    version: 'v0.5.0',
    date: '2026-12-28',
    titleEn: 'Persistent shelf sorting',
    titleAr: 'فرز البطاقات على الرف',
    summaryEn: 'Order your prompt cards by recent edits, usage frequency, last use, or alphabetically — saved automatically.',
    summaryAr: 'رتّب بطاقات البرومبت حسب آخر تعديل أو الأكثر استخداماً أو آخر استخدام أو أبجدياً مع حفظ اختيارك تلقائياً.',
    items: [
      {
        tag: 'new',
        textEn: 'Added a compact Sort menu beside Select on the single-row toolbar (Recently updated, Most used, Last used, Title A–Z).',
        textAr: 'إضافة قائمة فرز مدمجة وهادئة بجانب زر التحديد على نفس السطر (آخر تعديل، الأكثر استخداماً، آخر استخدام، أبجدياً).',
      },
      {
        tag: 'improved',
        textEn: 'Your chosen sort order persists automatically across reloads in both English (LTR) and Arabic (RTL).',
        textAr: 'حفظ ترتيب الفرز تلقائياً في المتصفح مع دعم الفرز الأبجدي السليم للعربية والإنجليزية.',
      },
    ],
  },
  {
    id: '2026-12-28-v0.4.0',
    version: 'v0.4.0',
    date: '2026-12-28',
    titleEn: 'Updates alert & WhatsApp templates',
    titleAr: 'تنبيه التحديثات وقوالب واتساب',
    summaryEn: 'Stay informed about new releases and send structured suggestions or support requests in one tap.',
    summaryAr: 'اطّلع على التحديثات الجديدة بهدوء وأرسل اقتراحاتك أو طلبات التعديل والدعم عبر قوالب واتساب جاهزة.',
    items: [
      {
        tag: 'new',
        textEn: 'Calm floating "What’s New" capsule for returning visitors, plus a bell icon in the header and a changelog drawer.',
        textAr: 'كبسولة تنبيه عائمة وهادئة بالتحديثات للمستخدمين العائدين مع أيقونة جرس في الشريط العلوي وسجل كامل للإصدارات.',
      },
      {
        tag: 'new',
        textEn: 'Pre-filled WhatsApp message templates for suggestions, edits, technical support, and general contact with live preview and copy fallback.',
        textAr: 'قوالب رسائل واتساب جاهزة للاقتراحات والتعديلات والدعم الفني والتواصل العام مع معاينة حية وخيار النسخ.',
      },
    ],
  },
  {
    id: '2026-12-26-v0.3.0',
    version: 'v0.3.0',
    date: '2026-12-26',
    titleEn: 'Cleaner disc rail & heading count',
    titleAr: 'رف أسطوانات أنظف وعدد أوضح',
    summaryEn: 'Category disc labels are now completely symmetrical with prompt counts moved beside the main heading.',
    summaryAr: 'أصبح الشريط السفلي للأسطوانات يعرض اسم التصنيف فقط بتماثل كامل، وانتقل عدد البرومبتات بجانب العنوان الرئيسي.',
    items: [
      {
        tag: 'improved',
        textEn: 'Removed inline dot separators and numbers from the disc shelf rail so reordering never causes visual confusion.',
        textAr: 'إزالة الأرقام والفاصل النقطي من شريط الأسطوانات لتفادي التباسها مع أرقام الترتيب أثناء السحب.',
      },
      {
        tag: 'improved',
        textEn: 'Added a quiet, properly pluralized prompt count beside the section title in both English and Arabic.',
        textAr: 'إظهار عدد البرومبتات بصيغة عربية وإنجليزية سليمة وهادئة بجانب عنوان القسم.',
      },
    ],
  },
  {
    id: '2026-12-26-v0.2.0',
    version: 'v0.2.0',
    date: '2026-12-26',
    titleEn: 'Drag-and-drop disc reordering',
    titleAr: 'إعادة ترتيب الأسطوانات بالماوس',
    summaryEn: 'Rearrange category discs smoothly on the shelf with live preview, Undo, and keyboard support.',
    summaryAr: 'أعد ترتيب أسطوانات التصنيفات بسلاسة عبر السحب والإفلات مع معاينة فورية وخيار تراجع ودعم لوحة المفاتيح.',
    items: [
      {
        tag: 'new',
        textEn: 'Direct mouse drag (plus hover grip handle) with a floating unclipped disc, dashed drop slot, and edge auto-scrolling in LTR and RTL.',
        textAr: 'سحب مباشر بالماوس (مع مقبض يظهر عند التمرير) وظل عائم وموضع إسقاط منقط وتمرير تلقائي عند الحواف بالعربية والإنجليزية.',
      },
      {
        tag: 'new',
        textEn: 'Long-press reordering on touch screens, Alt + Arrow keyboard shortcuts, and automatic IndexedDB persistence with Undo toast.',
        textAr: 'دعم الضغط المطوّل على الجوال واختصار Alt + الأسهم للوحة المفاتيح وحفظ تلقائي مع إشعار تراجع.',
      },
    ],
  },
  {
    id: '2026-12-26-v0.1.0',
    version: 'v0.1.0',
    date: '2026-12-26',
    titleEn: 'B-Side launch & frosted sleeve intro',
    titleAr: 'إطلاق B-Side وحافظة الترحيب الزجاجية',
    summaryEn: 'Rebranded local-first prompt studio paired with a tactile fan-out CD sleeve welcome experience.',
    summaryAr: 'انطلاق الاستوديو المحلي بهوية B-Side مع حافظة أسطوانات زجاجية مصنفرة تتفتّح كمروحة في الزيارة الأولى.',
    items: [
      {
        tag: 'new',
        textEn: 'Interactive frosted 3D-flap welcome sleeve letting first-time visitors pick starter discs or start empty.',
        textAr: 'حافظة ترحيب زجاجية تفاعلية تتيح للزائر الجديد اختيار أسطوانات البداية أو البدء برف فارغ.',
      },
    ],
  },
];

export const LATEST_RELEASE = CHANGELOG_RELEASES[0];
export const LATEST_RELEASE_ID = LATEST_RELEASE.id;

export function getChangeTagLabel(tag: ChangeTag, language: Language): string {
  const isAr = language === 'ar';
  switch (tag) {
    case 'new':
      return isAr ? 'جديد' : 'New';
    case 'improved':
      return isAr ? 'تحسين' : 'Improved';
    case 'fixed':
      return isAr ? 'إصلاح' : 'Fixed';
  }
}

export function getSeenReleaseId(): string | null {
  try {
    if (typeof window === 'undefined') return null;
    return window.localStorage.getItem(SEEN_RELEASE_KEY);
  } catch {
    return null;
  }
}

export function markReleaseSeen(releaseId: string = LATEST_RELEASE_ID): void {
  try {
    if (typeof window === 'undefined') return;
    window.localStorage.setItem(SEEN_RELEASE_KEY, releaseId);
  } catch {
    // Ignore storage restrictions
  }
}

export function hasUnreadRelease(seenId: string | null | undefined): boolean {
  return seenId !== LATEST_RELEASE_ID;
}
