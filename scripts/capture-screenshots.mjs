/**
 * Captures README screenshots for B-Side (web app only).
 * Usage: start `npx vite preview --port 4173`, then `node scripts/capture-screenshots.mjs`.
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const BASE = process.env.BASE_URL ?? 'http://127.0.0.1:4173';
const OUT = 'docs/screenshots';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: process.env.CI ? undefined : 'chrome' });

async function newPage(opts, init, arg) {
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 1.5, ...opts });
  const page = await ctx.newPage();
  await page.addInitScript(init, arg);
  return { ctx, page };
}

// 1) Onboarding with the frosted sleeve fanned open
{
  const { ctx, page } = await newPage({}, () => sessionStorage.setItem('pv_splash_seen_v1', '1'));
  await page.goto(BASE);
  await page.getByTestId('bside-onboarding').waitFor();
  await page.getByTestId('bside-sleeve-flap').click();
  await page.waitForTimeout(1200);
  await page.mouse.move(5, 5);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${OUT}/bside-onboarding-open.png` });
  await ctx.close();
}

// 2) Main shelf: Arabic light & dark
for (const theme of ['light', 'dark']) {
  const { ctx, page } = await newPage({}, (t) => {
    sessionStorage.setItem('pv_splash_seen_v1', '1');
    localStorage.setItem('pv_onboarding_done_v1', '1');
    localStorage.setItem('pv_theme_hint', t);
  }, theme);
  await page.goto(BASE);
  await page.waitForTimeout(800);
  // Switch to Arabic via the header language toggle
  const langBtn = page.getByRole('button', { name: /^(عربي|AR)$/ }).first();
  if (await langBtn.count()) await langBtn.click();
  if (theme === 'dark') {
    const themeBtn = page.getByRole('button', { name: /dark mode|الوضع الداكن/i }).first();
    if (await themeBtn.count()) await themeBtn.click();
  }
  await page.waitForTimeout(1200);
  await page.screenshot({ path: `${OUT}/vault-${theme}-ar.png` });
  await ctx.close();
}

await browser.close();
console.log('Screenshots written to', OUT);
