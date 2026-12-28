import { describe, expect, it } from 'vitest';
import {
  WHATSAPP_TEMPLATES,
  buildWhatsappMessage,
  buildWhatsappUrl,
  sanitizeWhatsappNumber,
} from './whatsappTemplates';

describe('whatsappTemplates', () => {
  it('sanitizes international phone numbers and rejects invalid inputs', () => {
    expect(sanitizeWhatsappNumber('+249 91-234-5678')).toBe('249912345678');
    expect(sanitizeWhatsappNumber('00966 50 123 4567')).toBe('966501234567');
    expect(sanitizeWhatsappNumber('  ')).toBeNull();
    expect(sanitizeWhatsappNumber('12345')).toBeNull();
    expect(sanitizeWhatsappNumber(undefined)).toBeNull();
  });

  it('builds localized messages across all four templates with optional context only', () => {
    expect(WHATSAPP_TEMPLATES.map((t) => t.id)).toEqual([
      'suggestion',
      'edit',
      'support',
      'contact',
    ]);

    const withoutCtx = buildWhatsappMessage({
      templateId: 'suggestion',
      title: 'مجلدات فرعية',
      details: 'أرغب في تجميع الأسطوانات',
      language: 'ar',
      includeContext: false,
    });
    expect(withoutCtx).toContain('[B-Side] اقتراح ميزة جديدة');
    expect(withoutCtx).toContain('العنوان: مجلدات فرعية');
    expect(withoutCtx).toContain('أرغب في تجميع الأسطوانات');
    expect(withoutCtx).not.toContain('معلومات عامة');

    const withCtx = buildWhatsappMessage({
      templateId: 'support',
      title: 'Copy issue',
      details: 'Button did not copy on Safari',
      language: 'en',
      includeContext: true,
      context: { version: 'v0.4.0', language: 'en', screen: 'runner' },
    });
    expect(withCtx).toContain('[B-Side] Technical Support / Issue');
    expect(withCtx).toContain('Context: B-Side v0.4.0 · EN · runner');
  });

  it('falls back to a polite default message body when details are empty', () => {
    const msg = buildWhatsappMessage({
      templateId: 'contact',
      title: '',
      details: '   ',
      language: 'en',
      includeContext: false,
    });
    expect(msg).toContain('Hello! I am reaching out regarding B-Side.');
  });

  it('encodes Arabic text and newlines safely into a wa.me URL', () => {
    const message = '[B-Side] اقتراح\nسطر جديد';
    const url = buildWhatsappUrl('+249 91 234 5678', message);
    expect(url.startsWith('https://wa.me/249912345678?text=')).toBe(true);
    expect(url).toContain('%0A');
    expect(decodeURIComponent(url.split('?text=')[1])).toBe(message);
    expect(() => buildWhatsappUrl('bad', message)).toThrow();
  });
});
