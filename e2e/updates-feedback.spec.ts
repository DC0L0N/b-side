import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function expectZeroAxeViolations(page: Page, label: string) {
  // Wait for Framer Motion entrance/exit opacity springs to settle so axe-core
  // never computes contrast on a mid-fade (opacity < 1) frame on slower CI runners.
  await page.waitForFunction(() => {
    if (
      document.querySelector(
        '[role="dialog"][data-state="closed"], .fixed.inset-0[data-state="closed"]',
      )
    ) {
      return false;
    }
    const targets = Array.from(
      document.querySelectorAll(
        '[role="dialog"][data-state="open"], .fixed.inset-0[data-state="open"], [data-testid="updates-floating-pill"]',
      ),
    );
    return targets.every((el) => Number.parseFloat(getComputedStyle(el).opacity) >= 0.99);
  });

  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  const blocking = results.violations.filter(
    (v) => v.impact === 'critical' || v.impact === 'serious',
  );
  expect(
    blocking,
    `Critical/serious axe violations on ${label}: ${JSON.stringify(blocking, null, 2)}`,
  ).toEqual([]);
}

test.describe('B-Side — Floating Updates Alert & WhatsApp Templates (EN/AR + 375px + axe)', () => {
  test('first-time user after onboarding is NOT interrupted by floating updates pill', async ({
    page,
  }) => {
    await page.addInitScript(() => sessionStorage.setItem('pv_splash_seen_v1', '1'));
    await page.goto('/');
    await expect(page.getByTestId('bside-onboarding')).toBeVisible();
    await page.getByTestId('onboarding-confirm').click();
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();
    await expect(page.getByTestId('updates-floating-pill')).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('bside_seen_release_id_v1'))).toBe(
      '2026-12-28-v0.4.0',
    );
  });

  test('returning user sees floating pill, opens changelog & WhatsApp templates (EN/AR + Dark + axe)', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      sessionStorage.setItem('pv_splash_seen_v1', '1');
      localStorage.setItem('pv_onboarding_done_v1', '1');
      localStorage.setItem('bside_seen_release_id_v1', '2026-12-26-v0.2.0');
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();

    const pill = page.getByTestId('updates-floating-pill');
    await expect(pill).toBeVisible();
    await expect(pill).toContainText('v0.4.0');
    await expectZeroAxeViolations(page, 'updates-pill-en-light');

    // Open changelog from floating pill
    await pill.getByRole('button', { name: 'Details' }).click();
    const updatesDialog = page.getByTestId('updates-dialog');
    await expect(updatesDialog).toBeVisible();
    await expect(updatesDialog).toContainText('v0.3.0');
    await expectZeroAxeViolations(page, 'updates-dialog-en-light');

    // Jump straight into WhatsApp dialog on the "Edit" template
    await updatesDialog.getByTestId('updates-open-whatsapp').click();
    await expect(updatesDialog).toHaveCount(0);
    await expect(pill).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('bside_seen_release_id_v1'))).toBe(
      '2026-12-28-v0.4.0',
    );

    const waDialog = page.getByTestId('whatsapp-feedback-dialog');
    await expect(waDialog).toBeVisible();
    const preview = waDialog.getByTestId('whatsapp-preview');
    await expect(preview).toContainText('Edit / Improvement Request');

    // Switch template -> fill fields -> toggle context off/on
    await waDialog.getByRole('radio', { name: 'Idea' }).click();
    await waDialog.locator('#wa-template-title').fill('Nested folders');
    await waDialog.locator('#wa-template-details').fill('Group large disc libraries');
    await expect(preview).toContainText('[B-Side] Feature Suggestion');
    await expect(preview).toContainText('Title: Nested folders');
    await expect(preview).toContainText('Group large disc libraries');
    await expect(preview).toContainText('Context: B-Side v0.4.0');

    await waDialog.locator('input[type="checkbox"]').uncheck();
    await expect(preview).not.toContainText('Context:');
    await waDialog.locator('input[type="checkbox"]').check();

    // Unconfigured env var gracefully enters preview-and-copy mode
    await expect(waDialog.getByTestId('whatsapp-unconfigured-note')).toBeVisible();
    await expect(waDialog.getByTestId('whatsapp-open-btn')).toBeDisabled();
    await expectZeroAxeViolations(page, 'whatsapp-dialog-en-light');

    // Switch to Arabic RTL + Dark mode and verify both dialogs pass axe
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'عربي', exact: true }).click();
    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.waitForTimeout(350);

    await page.getByTestId('updates-header-btn').click();
    await expect(page.getByTestId('updates-dialog')).toContainText('سجل التحديثات');
    await expectZeroAxeViolations(page, 'updates-dialog-ar-dark');
    await page.getByTestId('updates-open-whatsapp').click();
    await expect(page.getByTestId('whatsapp-feedback-dialog')).toContainText(
      'اقتراحات وتواصل عبر واتساب',
    );
    await expectZeroAxeViolations(page, 'whatsapp-dialog-ar-dark');

    // Verify Settings row triggers exist too
    await page.keyboard.press('Escape');
    await page.locator('header nav').getByRole('button', { name: 'الإعدادات' }).click();
    await expect(page.getByTestId('settings-updates-btn')).toBeVisible();
    await expect(page.getByTestId('settings-whatsapp-btn')).toBeVisible();
  });

  test('375px mobile AR RTL shows pill, header bell, and both dialogs with zero overflow', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript(() => {
      sessionStorage.setItem('pv_splash_seen_v1', '1');
      localStorage.setItem('pv_onboarding_done_v1', '1');
      localStorage.setItem('bside_seen_release_id_v1', '2026-12-26-v0.1.0');
    });
    await page.goto('/');
    await page.getByRole('button', { name: 'عربي', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.getByTestId('updates-floating-pill')).toBeVisible();
    await page.waitForTimeout(250);

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBeLessThanOrEqual(1);

    await page.getByTestId('updates-floating-pill').getByRole('button', { name: 'التفاصيل' }).click();
    await expect(page.getByTestId('updates-dialog')).toBeVisible();
    await page.getByTestId('updates-open-whatsapp').click();
    await expect(page.getByTestId('whatsapp-feedback-dialog')).toBeVisible();
    await expectZeroAxeViolations(page, 'whatsapp-dialog-375-ar');
  });
});
