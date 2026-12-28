import type { Language } from '../../core/storage/types';
import { LATEST_RELEASE } from '../updates/changelogData';

export type WhatsappTemplateId = 'suggestion' | 'edit' | 'support' | 'contact';

export interface WhatsappTemplateDefinition {
  id: WhatsappTemplateId;
  shortLabelEn: string;
  shortLabelAr: string;
  headerEn: string;
  headerAr: string;
  titleLabelEn: string;
  titleLabelAr: string;
  titlePlaceholderEn: string;
  titlePlaceholderAr: string;
  detailsLabelEn: string;
  detailsLabelAr: string;
  detailsPlaceholderEn: string;
  detailsPlaceholderAr: string;
  defaultBodyEn: string;
  defaultBodyAr: string;
}

export interface WhatsappMessageContext {
  version: string;
  language: Language;
  screen: string;
}

export const WHATSAPP_TEMPLATES: readonly WhatsappTemplateDefinition[] = [
  {
    id: 'suggestion',
    shortLabelEn: 'Idea',
    shortLabelAr: 'اقتراح',
    headerEn: '[B-Side] Feature Suggestion',
    headerAr: '[B-Side] اقتراح ميزة جديدة',
    titleLabelEn: 'Idea summary',
    titleLabelAr: 'عنوان الاقتراح',
    titlePlaceholderEn: 'e.g. Folder grouping for prompts',
    titlePlaceholderAr: 'مثال: إضافة تصنيف فرعي للبرومبتات',
    detailsLabelEn: 'How would this help you?',
    detailsLabelAr: 'تفاصيل الفكرة',
    detailsPlaceholderEn: 'Describe the idea and how you would use it…',
    detailsPlaceholderAr: 'اشرح الفكرة وكيف ستساعدك في عملك…',
    defaultBodyEn: 'I would love to suggest a new feature for B-Side.',
    defaultBodyAr: 'أقترح إضافة ميزة جديدة تساعد في تحسين B-Side.',
  },
  {
    id: 'edit',
    shortLabelEn: 'Edit',
    shortLabelAr: 'تعديل',
    headerEn: '[B-Side] Edit / Improvement Request',
    headerAr: '[B-Side] طلب تعديل أو تحسين',
    titleLabelEn: 'Area or screen',
    titleLabelAr: 'الجزء المطلوب تعديله',
    titlePlaceholderEn: 'e.g. Disc shelf, Runner, Settings',
    titlePlaceholderAr: 'مثال: رف الأسطوانات، المحرر، الإعدادات',
    detailsLabelEn: 'Requested change',
    detailsLabelAr: 'وصف التعديل',
    detailsPlaceholderEn: 'Explain what you would like adjusted…',
    detailsPlaceholderAr: 'اشرح التعديل أو التحسين الذي تقترحه…',
    defaultBodyEn: 'I have a suggestion to refine an existing part of B-Side.',
    defaultBodyAr: 'لدي طلب تعديل بسيط لتحسين جزء موجود في B-Side.',
  },
  {
    id: 'support',
    shortLabelEn: 'Support',
    shortLabelAr: 'دعم فني',
    headerEn: '[B-Side] Technical Support / Issue',
    headerAr: '[B-Side] دعم فني / بلاغ مشكلة',
    titleLabelEn: 'Short issue title',
    titleLabelAr: 'ملخص المشكلة',
    titlePlaceholderEn: 'e.g. Export button not responding on mobile',
    titlePlaceholderAr: 'مثال: زر النسخ لا يستجيب على الجوال',
    detailsLabelEn: 'Steps to reproduce',
    detailsLabelAr: 'خطوات ظهور المشكلة',
    detailsPlaceholderEn: 'What happened, and what did you expect instead?',
    detailsPlaceholderAr: 'ماذا فعلت قبل ظهور المشكلة؟ وما المتوقع؟',
    defaultBodyEn: 'I ran into an issue while using B-Side and would appreciate help.',
    defaultBodyAr: 'واجهت مشكلة أثناء استخدام B-Side وأحتاج للمساعدة.',
  },
  {
    id: 'contact',
    shortLabelEn: 'Contact',
    shortLabelAr: 'تواصل',
    headerEn: '[B-Side] General Message',
    headerAr: '[B-Side] رسالة تواصل عامة',
    titleLabelEn: 'Topic',
    titleLabelAr: 'الموضوع',
    titlePlaceholderEn: 'e.g. Collaboration, question, feedback',
    titlePlaceholderAr: 'مثال: استفسار عام أو تعاون',
    detailsLabelEn: 'Your message',
    detailsLabelAr: 'نص الرسالة',
    detailsPlaceholderEn: 'Write your message here…',
    detailsPlaceholderAr: 'اكتب رسالتك هنا…',
    defaultBodyEn: 'Hello! I am reaching out regarding B-Side.',
    defaultBodyAr: 'مرحباً! أتواصل معك بخصوص B-Side.',
  },
];

export function getWhatsappTemplate(id: WhatsappTemplateId): WhatsappTemplateDefinition {
  return WHATSAPP_TEMPLATES.find((t) => t.id === id) ?? WHATSAPP_TEMPLATES[0];
}

/**
 * Normalizes a phone string into WhatsApp's strict Click-to-Chat format:
 * international digits only (no +, spaces, dashes, or leading 00).
 * Returns `null` when missing or outside valid E.164 digit bounds (7..15).
 */
export function sanitizeWhatsappNumber(raw: string | undefined): string | null {
  if (!raw) return null;
  let digits = raw.replace(/\D/g, '');
  if (digits.startsWith('00')) digits = digits.slice(2);
  if (!/^\d{7,15}$/.test(digits)) return null;
  return digits;
}

/**
 * Reads the optional WhatsApp Business number from Vite build-time env (`VITE_WHATSAPP_NUMBER`).
 * Keeping it in environment variables keeps personal/business numbers out of public Git source.
 */
export function getConfiguredWhatsappNumber(): string | null {
  return sanitizeWhatsappNumber(import.meta.env.VITE_WHATSAPP_NUMBER);
}

/**
 * Composes a clean, human-readable message from a selected template.
 * NEVER reads or attaches any private user prompts from IndexedDB.
 */
export function buildWhatsappMessage(params: {
  templateId: WhatsappTemplateId;
  title: string;
  details: string;
  language: Language;
  includeContext: boolean;
  context?: Partial<WhatsappMessageContext>;
}): string {
  const { templateId, title, details, language, includeContext, context } = params;
  const tpl = getWhatsappTemplate(templateId);
  const isAr = language === 'ar';

  const lines: string[] = [isAr ? tpl.headerAr : tpl.headerEn];
  const cleanTitle = title.trim();
  const cleanDetails = details.trim();

  if (cleanTitle) {
    lines.push(`${isAr ? 'العنوان' : 'Title'}: ${cleanTitle}`);
  }

  lines.push('');
  lines.push(cleanDetails || (isAr ? tpl.defaultBodyAr : tpl.defaultBodyEn));

  if (includeContext) {
    const version = context?.version ?? LATEST_RELEASE.version;
    const langLabel = language.toUpperCase();
    const screen = context?.screen ?? 'shelf';
    lines.push('');
    lines.push(`— ${isAr ? 'معلومات عامة' : 'Context'}: B-Side ${version} · ${langLabel} · ${screen}`);
  }

  return lines.join('\n');
}

/**
 * Encodes a Click-to-Chat URL using `encodeURIComponent` so Arabic text,
 * punctuation, emojis, and line breaks (`%0A`) remain intact in WhatsApp.
 */
export function buildWhatsappUrl(phoneDigits: string, message: string): string {
  const cleanPhone = sanitizeWhatsappNumber(phoneDigits);
  if (!cleanPhone) {
    throw new Error('Invalid WhatsApp phone number');
  }
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
