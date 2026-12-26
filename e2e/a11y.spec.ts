import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function auditAxe(page: Page, label: string) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  const summary = results.violations.map((v) => ({
    id: v.id,
    impact: v.impact,
    nodes: v.nodes.length,
    sample: v.nodes.slice(0, 3).map((n) => ({ target: n.target, summary: n.failureSummary })),
  }));
  if (summary.length > 0) {
    console.log(`[axe:${label}]`, JSON.stringify(summary, null, 2));
  }

  const blocking = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(
    blocking,
    `Critical/serious axe violations on ${label}: ${JSON.stringify(
      blocking.map((v) => ({ id: v.id, impact: v.impact, targets: v.nodes.map((n) => n.target) })),
      null,
      2,
    )}`,
  ).toEqual([]);
}

test.describe('B-Side — WCAG 2 AA Accessibility (axe-core)', () => {
  test('EN Light & Dark shelves pass axe', async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('pv_splash_seen_v1', '1');
      localStorage.setItem('pv_onboarding_done_v1', '1');
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();
    await page.waitForTimeout(300);
    await auditAxe(page, 'en-light-shelf');

    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(350);
    await auditAxe(page, 'en-dark-shelf');
  });

  test('AR RTL Light shelf & Dark Settings/Editor/Runner pass axe', async ({ page }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('pv_splash_seen_v1', '1');
      localStorage.setItem('pv_onboarding_done_v1', '1');
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'عربي', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await page.waitForTimeout(300);
    await auditAxe(page, 'ar-light-shelf');

    // Dark mode views
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.locator('header nav').getByRole('button', { name: 'الإعدادات' }).click();
    await expect(page.getByRole('heading', { name: /الإعدادات/ })).toBeVisible();
    await page.waitForTimeout(300);
    await auditAxe(page, 'ar-dark-settings');

    await page.locator('header nav').getByRole('button', { name: 'المكتبة' }).click();
    await page.locator('article').first().click();
    await expect(page.getByRole('button', { name: /تعديل القالب/ })).toBeVisible();
    await page.waitForTimeout(300);
    await auditAxe(page, 'ar-dark-runner');

    await page.getByRole('button', { name: /تعديل القالب/ }).click();
    await expect(page.getByRole('heading', { name: 'تعديل البرومبت' })).toBeVisible();
    await page.waitForTimeout(300);
    await auditAxe(page, 'ar-dark-editor');
  });
});
