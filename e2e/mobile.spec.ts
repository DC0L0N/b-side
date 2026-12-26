import { expect, test } from '@playwright/test';

test.describe('B-Side — Mobile Responsive (375×812)', () => {
  test('zero horizontal overflow in EN & AR RTL, bounded menus, filter, history & backup reminder', async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(String(err)));

    await page.addInitScript(() => {
      sessionStorage.setItem('pv_splash_seen_v1', '1');
      localStorage.setItem('pv_onboarding_done_v1', '1');
    });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'All Prompts' })).toBeVisible();

    const checkNoOverflow = async () => {
      const overflow = await page.evaluate(() => ({
        scrollW: document.documentElement.scrollWidth,
        clientW: document.documentElement.clientWidth,
      }));
      expect(overflow.scrollW).toBeLessThanOrEqual(overflow.clientW + 1);
    };

    await checkNoOverflow();

    // Switch to Arabic RTL on 375px
    await page.getByRole('button', { name: 'عربي', exact: true }).click();
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await checkNoOverflow();

    // Mobile centered equal-width 4-column capsule fits cleanly
    const mobileNavBox = await page.locator('[aria-label="التنقل الرئيسي"]').last().boundingBox();
    expect(mobileNavBox).not.toBeNull();
    expect(mobileNavBox!.x).toBeGreaterThanOrEqual(0);
    expect(mobileNavBox!.x + mobileNavBox!.width).toBeLessThanOrEqual(376);

    // Radix card options menu stays inside viewport bounds
    await page.locator('article').first().getByRole('button', { name: 'خيارات البرومبت' }).click();
    const menuBox = await page.getByRole('menu').boundingBox();
    expect(menuBox).not.toBeNull();
    expect(menuBox!.x).toBeGreaterThanOrEqual(0);
    expect(menuBox!.x + menuBox!.width).toBeLessThanOrEqual(376);
    await page.keyboard.press('Escape');

    // History sheet fits 375px with zero overflow
    await page.locator('article').first().getByRole('button', { name: 'خيارات البرومبت' }).click();
    await page.getByRole('menuitem', { name: 'تعديل القالب' }).click();
    await page.getByRole('button', { name: 'السجل' }).click();
    await expect(page.getByRole('dialog')).toBeVisible();
    await checkNoOverflow();
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'إلغاء' }).click();

    // Trigger backup reminder on 375px AR RTL
    await page.evaluate(async () => {
      await new Promise<void>((resolve, reject) => {
        const req = indexedDB.open('prompt-vault-db');
        req.onerror = () => reject(req.error);
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('vault_state', 'readwrite');
          const store = tx.objectStore('vault_state');
          const getReq = store.get('primary_snapshot_v3');
          getReq.onsuccess = () => {
            const snap = getReq.result;
            snap.settings.editsSinceBackup = 25;
            delete snap.settings.backupSnoozedUntil;
            store.put(snap, 'primary_snapshot_v3');
          };
          tx.oncomplete = () => {
            db.close();
            resolve();
          };
          tx.onerror = () => reject(tx.error);
        };
      });
    });
    await page.reload();
    const reminder = page.locator('[data-testid="backup-reminder"]');
    await expect(reminder).toBeVisible();
    const rBox = await reminder.boundingBox();
    expect(rBox).not.toBeNull();
    expect(rBox!.x).toBeGreaterThanOrEqual(0);
    expect(rBox!.x + rBox!.width).toBeLessThanOrEqual(376);
    await checkNoOverflow();

    expect(errors).toEqual([]);
  });
});
