import { test, expect } from '@playwright/test';
import { loginParent } from './helpers';

// Karim Belhadj est le parent de Lina Belhadj dans le jeu de données de démonstration
// (voir prisma/seed.ts côté backend).
const PARENT_EMAIL = 'karim.belhadj@famille-mail.fr';

test.describe('Espace Parent', () => {
  test('un parent se connecte et voit la liste de ses enfants avec leur statut du jour', async ({ page }) => {
    await loginParent(page, PARENT_EMAIL);

    await expect(page).toHaveURL(/\/app/);
    await expect(page.getByText('Mes enfants')).toBeVisible();
    await expect(page.getByText('Belhadj')).toBeVisible();
  });

  test("cliquer sur un enfant ouvre sa fiche détaillée avec son historique de présence", async ({ page }) => {
    await loginParent(page, PARENT_EMAIL);

    await page.locator('a[routerLink^="/app/enfant"], a[href^="/app/enfant"]').first().click();
    await page.waitForURL(/\/app\/enfant\//);

    await expect(page.getByText(/Présence|Historique|Taux de présence/i).first()).toBeVisible();
  });

  test('un mot de passe incorrect empêche la connexion', async ({ page }) => {
    await page.goto('http://localhost:4201/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', PARENT_EMAIL);
    await page.fill('input[type="password"]', 'mauvais-mot-de-passe');
    await page.click('button[type="submit"]');

    await expect(page).toHaveURL(/\/login/);
  });
});
