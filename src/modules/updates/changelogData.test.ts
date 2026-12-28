import { describe, expect, it } from 'vitest';
import {
  CHANGELOG_RELEASES,
  LATEST_RELEASE_ID,
  getChangeTagLabel,
  hasUnreadRelease,
} from './changelogData';

describe('changelogData', () => {
  it('defines non-empty unique releases ordered with latest first', () => {
    expect(CHANGELOG_RELEASES.length).toBeGreaterThanOrEqual(3);
    expect(LATEST_RELEASE_ID).toBe(CHANGELOG_RELEASES[0].id);

    const ids = new Set(CHANGELOG_RELEASES.map((r) => r.id));
    expect(ids.size).toBe(CHANGELOG_RELEASES.length);

    for (const release of CHANGELOG_RELEASES) {
      expect(release.version).toMatch(/^v\d+\.\d+\.\d+$/);
      expect(release.titleEn.trim().length).toBeGreaterThan(0);
      expect(release.titleAr.trim().length).toBeGreaterThan(0);
      expect(release.items.length).toBeGreaterThan(0);
    }
  });

  it('tracks unread state accurately against the latest release id', () => {
    expect(hasUnreadRelease(null)).toBe(true);
    expect(hasUnreadRelease(undefined)).toBe(true);
    expect(hasUnreadRelease('2026-12-26-v0.1.0')).toBe(true);
    expect(hasUnreadRelease(LATEST_RELEASE_ID)).toBe(false);
  });

  it('returns localized change tag labels in English and Arabic', () => {
    expect(getChangeTagLabel('new', 'en')).toBe('New');
    expect(getChangeTagLabel('new', 'ar')).toBe('جديد');
    expect(getChangeTagLabel('improved', 'ar')).toBe('تحسين');
    expect(getChangeTagLabel('fixed', 'en')).toBe('Fixed');
  });
});
