import { test, expect, APIRequestContext } from '@playwright/test';
import { loginEcole, dumpActionsEnAttente, ECOLE_ENSEIGNANT_EMAIL, ECOLE_EDUCATEUR_EMAIL, DEMO_PASSWORD } from './helpers';

const API = 'http://localhost:3000/api';
const NON_PRESENT_STATUSES = ['retard', 'absent', 'sortie'] as const;

async function loginApi(request: APIRequestContext, email: string): Promise<string> {
  const res = await request.post(`${API}/auth/login`, { data: { email, password: DEMO_PASSWORD } });
  expect(res.ok(), `login API a échoué pour ${email}`).toBeTruthy();
  const body = await res.json();
  return body.access_token as string;
}

test.describe('Mode hors-ligne (enseignant) — cahier des charges section 4', () => {
  test('saisie hors-ligne : mise en file, badge, synchronisation automatique, persistance serveur et notification parent', async ({
    page,
    context,
    request,
  }) => {
    await loginEcole(page, ECOLE_ENSEIGNANT_EMAIL);

    await page.locator('button[data-testid^="creneau-"]').first().click();
    await page.waitForURL(/\/enseignant\/appel\//);

    const row = page.locator('li[data-testid^="eleve-row-"]').first();
    await expect(row).toBeVisible();
    const rowTestId = await row.getAttribute('data-testid');
    const eleveId = rowTestId!.slice('eleve-row-'.length);

    const activeButton = row.locator('button[data-active="true"]');
    let currentStatus: string | null = null;
    if (await activeButton.count()) {
      const activeTestId = await activeButton.first().getAttribute('data-testid');
      currentStatus = activeTestId!.match(/^statut-([a-z]+)-/)![1];
    }
    const targetStatus = NON_PRESENT_STATUSES.find((s) => s !== currentStatus)!;

    // --- Passage hors-ligne ---
    await context.setOffline(true);
    await row.locator(`button[data-testid="statut-${targetStatus}-${eleveId}"]`).click();

    const syncStatus = page.locator('[data-testid="sync-status"]');
    await expect(syncStatus).toContainText('Hors ligne');
    await expect(syncStatus).toContainText('en attente');

    const queueWhileOffline = await dumpActionsEnAttente(page);
    expect(queueWhileOffline.length).toBeGreaterThanOrEqual(1);

    // --- Retour en ligne : la synchronisation doit se déclencher automatiquement ---
    await context.setOffline(false);
    await expect(syncStatus).toContainText('Synchronisé', { timeout: 15_000 });

    const queueAfterSync = await dumpActionsEnAttente(page);
    expect(queueAfterSync).toEqual([]);

    // --- Vérification côté serveur : la donnée a bien été persistée ---
    const staffToken = await loginApi(request, ECOLE_EDUCATEUR_EMAIL);
    const eleveRes = await request.get(`${API}/eleves/${eleveId}`, {
      headers: { Authorization: `Bearer ${staffToken}` },
    });
    expect(eleveRes.ok()).toBeTruthy();
    const eleve = await eleveRes.json();
    expect(eleve.historique[0].statut).toBe(targetStatus);

    // --- Vérification de la notification réelle envoyée au parent lié ---
    expect(eleve.parents.length).toBeGreaterThan(0);
    const parentToken = await loginApi(request, eleve.parents[0].email);
    const notifRes = await request.get(`${API}/parent/notifications`, {
      headers: { Authorization: `Bearer ${parentToken}` },
    });
    expect(notifRes.ok()).toBeTruthy();
    const notifications = await notifRes.json();
    const fresh = notifications.find((n: { eleveId: string; date: string }) => {
      return n.eleveId === eleveId && Date.now() - new Date(n.date).getTime() < 2 * 60_000;
    });
    expect(fresh, 'aucune notification récente trouvée pour le parent lié').toBeTruthy();
  });

  test("l'enseignant l'emporte sur la vie scolaire en cas de conflit, même avec un horodatage plus ancien", async ({ request }) => {
    // Ce scénario reproduit directement, via l'API, la règle de priorité du cahier des charges
    // (section 4.2) : la saisie d'un enseignant remplace celle de la vie scolaire même si elle
    // porte un horodatage plus ancien — cette partie de la logique n'est pas observable depuis
    // une seule session de navigateur (elle nécessite deux comptes agissant sur la même classe).
    const enseignantToken = await loginApi(request, ECOLE_ENSEIGNANT_EMAIL);
    const educateurToken = await loginApi(request, ECOLE_EDUCATEUR_EMAIL);

    const classesRes = await request.get(`${API}/classes`, { headers: { Authorization: `Bearer ${enseignantToken}` } });
    const classes = await classesRes.json();
    const classe = classes[0];

    const rosterRes = await request.get(`${API}/presences/classe/${classe.id}`, {
      headers: { Authorization: `Bearer ${enseignantToken}` },
    });
    const roster = await rosterRes.json();
    const eleve = roster[1] ?? roster[0];

    // La vie scolaire saisit en premier, avec un horodatage récent.
    await request.post(`${API}/presences/appel`, {
      headers: { Authorization: `Bearer ${educateurToken}` },
      data: {
        eleveId: eleve.eleveId,
        classeId: classe.id,
        statut: 'retard',
        horodatageSaisie: new Date().toISOString(),
      },
    });

    // L'enseignant saisit ensuite, avec un horodatage volontairement plus ancien.
    const ancien = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    const res = await request.post(`${API}/presences/appel`, {
      headers: { Authorization: `Bearer ${enseignantToken}` },
      data: {
        eleveId: eleve.eleveId,
        classeId: classe.id,
        statut: 'absent',
        horodatageSaisie: ancien,
      },
    });

    expect(res.ok()).toBeTruthy();
    const body = await res.json();
    expect(body.statut).toBe('absent'); // l'enseignant l'emporte malgré l'horodatage plus ancien
  });
});
