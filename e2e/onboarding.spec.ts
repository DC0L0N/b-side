import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

async function expectZeroAxeViolations(page: Page, label: string) {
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

test.describe('B-Side — Frosted Sleeve Welcome Onboarding (EN/AR & 375px + axe)', () => {
  test('first-time fan-out sleeve selects Coding/Writing/Design, passes axe in EN & AR, and replays from Settings', async ({
    page,
  }) => {
    await page.addInitScript(() => sessionStorage.setItem('pv_splash_seen_v1', '1'));
    await page.goto('/');

    const dialog = page.getByTestId('bside-onboarding');
    await expect(dialog).toBeVisible();
    await expect(page).toHaveTitle(/B-Side/);

    // Exact English copy
    await expect(
      dialog.getByRole('heading', { name: "Don't rewrite that prompt. Again." }),
    ).toBeVisible();
    await expect(dialog.getByText('Press it once. Run it anywhere.')).toBeVisible();
    await expect(dialog.getByTestId('onboarding-confirm')).toHaveText('Open your shelf');
    await expect(dialog.getByTestId('onboarding-empty')).toHaveText('Start empty');

    // Default 3 discs pre-selected (Coding, Writing, Design)
    await expect(dialog.getByTestId('onboarding-chip-cat-coding')).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog.getByTestId('onboarding-chip-cat-writing')).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog.getByTestId('onboarding-chip-cat-design')).toHaveAttribute('aria-pressed', 'true');
    await expect(dialog.getByTestId('onboarding-chip-cat-security')).toHaveAttribute('aria-pressed', 'false');
    await expect(dialog.getByTestId('onboarding-chip-cat-learning')).toHaveAttribute('aria-pressed', 'false');

    // Fan open the frosted sleeve on desktop
    const flap = dialog.getByTestId('bside-sleeve-flap');
    await flap.click();
    await expect(dialog.getByTestId('bside-sleeve')).toHaveAttribute('data-open', 'true');
    await page.waitForTimeout(350);
    await expectZeroAxeViolations(page, 'onboarding-en-light-open');

    // Switch to Arabic RTL inside onboarding and verify exact AR copy + axe
    await dialog.getByRole('button', { name: 'عربي', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(
      dialog.getByRole('heading', { name: 'لا تكتب نفس البرومبت. مرتين.' }),
    ).toBeVisible();
    await expect(dialog.getByText('احفظه مرة. وأطلقه في أي نموذج.')).toBeVisible();
    await expect(dialog.getByTestId('onboarding-confirm')).toHaveText('افتح رفّك');
    await expect(dialog.getByTestId('onboarding-empty')).toHaveText('ابدأ فارغاً');
    await page.waitForTimeout(300);
    await expectZeroAxeViolations(page, 'onboarding-ar-light');

    // Switch back to EN and confirm shelf -> only the 3 selected discs appear
    await dialog.getByRole('button', { name: 'EN', exact: true }).click();
    await dialog.getByTestId('onboarding-confirm').click();
    await expect(dialog).toHaveCount(0);
    expect(await page.evaluate(() => localStorage.getItem('pv_onboarding_done_v1'))).toBe('1');

    const shelfSection = page.locator('section[aria-label="Category disc shelf"]');
    await expect(shelfSection.getByText('Coding')).toBeVisible();
    await expect(shelfSection.getByText('Writing')).toBeVisible();
    await expect(shelfSection.getByText('Design')).toBeVisible();
    await expect(shelfSection.getByText('Security')).toHaveCount(0);
    await expect(shelfSection.getByText('Learning')).toHaveCount(0);

    // Reloading does NOT re-open onboarding
    await page.reload();
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();
    await expect(page.getByTestId('bside-onboarding')).toHaveCount(0);

    // Replay welcome from Settings and close safely via Escape
    await page.locator('header nav').getByRole('button', { name: 'Settings' }).click();
    const replayBtn = page.getByTestId('replay-welcome-btn');
    await expect(replayBtn).toContainText('Replay welcome');
    await replayBtn.click();
    await expect(page.getByTestId('bside-onboarding')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(page.getByTestId('bside-onboarding')).toHaveCount(0);
  });

  test('375px mobile fan-out sleeve stays 100% within viewport in AR RTL and Start empty seeds clean shelf', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript(() => sessionStorage.setItem('pv_splash_seen_v1', '1'));
    await page.goto('/');

    const dialog = page.getByTestId('bside-onboarding');
    await expect(dialog).toBeVisible();

    await dialog.getByRole('button', { name: 'عربي', exact: true }).click();
    await dialog.getByTestId('bside-sleeve-flap').click();
    await expect(dialog.getByTestId('bside-sleeve')).toHaveAttribute('data-open', 'true');
    await page.waitForTimeout(400);

    const metrics = await page.evaluate(() => {
      const discs = Array.from(document.querySelectorAll('[data-disc-id]')).map((el) => {
        const r = el.getBoundingClientRect();
        return { left: r.left, right: r.right };
      });
      return {
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
        minLeft: Math.min(...discs.map((d) => d.left)),
        maxRight: Math.max(...discs.map((d) => d.right)),
      };
    });

    expect(metrics.scrollW).toBeLessThanOrEqual(metrics.clientW + 1);
    expect(metrics.minLeft).toBeGreaterThanOrEqual(0);
    expect(metrics.maxRight).toBeLessThanOrEqual(376);

    await expectZeroAxeViolations(page, 'onboarding-375-ar-open');

    // Start empty ("ابدأ فارغاً") yields an empty vault
    await dialog.getByTestId('onboarding-empty').click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByText('لا توجد برومبتات هنا بعد')).toBeVisible();
  });
});
