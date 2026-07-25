import { test, expect } from '@playwright/test';
import { loginEcole, ECOLE_ENSEIGNANT_EMAIL, ECOLE_EDUCATEUR_EMAIL } from './helpers';

test.describe('Espace École — authentification', () => {
  test("un enseignant se connecte et atterrit sur ses classes du jour", async ({ page }) => {
    await loginEcole(page, ECOLE_ENSEIGNANT_EMAIL);

    await expect(page).toHaveURL(/\/enseignant/);
    await expect(page.getByText('Mes classes du jour')).toBeVisible();
  });

  test("un éducateur (vie scolaire) se connecte et atterrit sur son tableau de bord", async ({ page }) => {
    await loginEcole(page, ECOLE_EDUCATEUR_EMAIL);

    await expect(page).toHaveURL(/\/educateur/);
  });

  test('un mot de passe incorrect affiche un message d’erreur et ne connecte pas', async ({ page }) => {
    await page.goto('http://localhost:4200/login', { waitUntil: 'networkidle' });
    await page.fill('input[type="email"]', ECOLE_ENSEIGNANT_EMAIL);
    await page.fill('input[type="password"]', 'mauvais-mot-de-passe');
    await page.click('button[type="submit"]');

    await expect(page.getByText(/incorrect/i)).toBeVisible();
    await expect(page).toHaveURL(/\/login/);
  });

  test('se déconnecter renvoie vers la page de connexion', async ({ page }) => {
    await loginEcole(page, ECOLE_ENSEIGNANT_EMAIL);
    await page.click('button[title="Se déconnecter"]');

    await expect(page).toHaveURL(/\/login/);
  });
});
