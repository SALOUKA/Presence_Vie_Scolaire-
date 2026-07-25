import { Page } from '@playwright/test';

export const DEMO_PASSWORD = 'demodemo';

export const ECOLE_ENSEIGNANT_EMAIL = 's.dubois@college-demo.fr';
export const ECOLE_EDUCATEUR_EMAIL = 'k.ferreira@college-demo.fr';

export async function loginEcole(page: Page, email: string): Promise<void> {
  await page.goto('http://localhost:4200/login', { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', DEMO_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/(enseignant|educateur)/, { timeout: 15_000 });
}

export async function loginParent(page: Page, email: string): Promise<void> {
  await page.goto('http://localhost:4201/login', { waitUntil: 'networkidle' });
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', DEMO_PASSWORD);
  await page.click('button[type="submit"]');
  await page.waitForURL(/\/app/, { timeout: 15_000 });
}

export async function dumpActionsEnAttente(page: Page): Promise<unknown[]> {
  return page.evaluate(
    () =>
      new Promise((resolve, reject) => {
        const req = indexedDB.open('pvs-offline');
        req.onsuccess = () => {
          const db = req.result;
          const tx = db.transaction('actionsEnAttente', 'readonly');
          const all = tx.objectStore('actionsEnAttente').getAll();
          all.onsuccess = () => resolve(all.result);
          all.onerror = () => reject(all.error);
        };
        req.onerror = () => reject(req.error);
      }),
  );
}
