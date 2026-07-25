import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { OfflineStoreService } from './offline-store.service';
import { CreneauDto, RosterEleveDto } from '../services/api.service';

async function deleteTestDatabase(): Promise<void> {
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase('pvs-offline');
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

const creneau: CreneauDto = {
  id: 'creneau-1',
  matiere: 'Français',
  libelle: 'Français',
  heureDebut: '2026-07-13T08:00:00.000Z',
  heureFin: '2026-07-13T09:00:00.000Z',
  classe: { id: 'classe-1', nom: '6ème A', salle: 'Salle 12' },
  nbEleves: 2,
  appelFait: false,
};

const roster: RosterEleveDto[] = [
  { eleveId: 'eleve-1', prenom: 'Lina', nom: 'Belhadj', couleurAvatarIndex: 0, statut: 'present', motif: null, etatSynchro: 'synchronise' },
];

describe('OfflineStoreService', () => {
  let service: OfflineStoreService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(OfflineStoreService);
  });

  afterEach(async () => {
    const db = await (service as unknown as { dbPromise: Promise<{ close(): void }> }).dbPromise;
    db.close();
    await deleteTestDatabase();
  });

  it('met en cache le planning puis le restitue intégralement', async () => {
    await service.cachePlanning([creneau]);
    const cached = await service.getCachedPlanning();
    expect(cached).toEqual([creneau]);
  });

  it('récupère un créneau individuel du cache par id', async () => {
    await service.cachePlanning([creneau]);
    const found = await service.getCachedCreneau('creneau-1');
    expect(found?.classe.nom).toBe('6ème A');
    expect(await service.getCachedCreneau('inconnu')).toBeUndefined();
  });

  it("remplace le planning en cache à chaque appel (pas d'accumulation de créneaux périmés)", async () => {
    await service.cachePlanning([creneau]);
    await service.cachePlanning([{ ...creneau, id: 'creneau-2' }]);
    const cached = await service.getCachedPlanning();
    expect(cached).toHaveLength(1);
    expect(cached[0].id).toBe('creneau-2');
  });

  it('met en cache et restitue le roster d’une classe', async () => {
    await service.cacheRoster('classe-1', roster);
    expect(await service.getCachedRoster('classe-1')).toEqual(roster);
    expect(await service.getCachedRoster('classe-inconnue')).toEqual([]);
  });

  describe("file d'actions en attente", () => {
    it('ajoute une action et lui attribue un id unique', async () => {
      await service.ajouterActionEnAttente({
        eleveId: 'eleve-1',
        classeId: 'classe-1',
        statut: 'absent',
        horodatageSaisie: '2026-07-13T10:00:00.000Z',
      });

      const actions = await service.getActionsEnAttente();
      expect(actions).toHaveLength(1);
      expect(actions[0].id).toEqual(expect.any(String));
      expect(actions[0].statut).toBe('absent');
    });

    it('trie les actions en attente par horodatage de saisie croissant', async () => {
      await service.ajouterActionEnAttente({ eleveId: 'e1', classeId: 'c1', statut: 'absent', horodatageSaisie: '2026-07-13T10:00:00.000Z' });
      await service.ajouterActionEnAttente({ eleveId: 'e2', classeId: 'c1', statut: 'retard', horodatageSaisie: '2026-07-13T09:00:00.000Z' });
      await service.ajouterActionEnAttente({ eleveId: 'e3', classeId: 'c1', statut: 'sortie', horodatageSaisie: '2026-07-13T11:00:00.000Z' });

      const actions = await service.getActionsEnAttente();
      expect(actions.map((a) => a.eleveId)).toEqual(['e2', 'e1', 'e3']);
    });

    it('compte les actions en attente pour une classe donnée uniquement', async () => {
      await service.ajouterActionEnAttente({ eleveId: 'e1', classeId: 'classe-1', statut: 'absent', horodatageSaisie: '2026-07-13T10:00:00.000Z' });
      await service.ajouterActionEnAttente({ eleveId: 'e2', classeId: 'classe-1', statut: 'retard', horodatageSaisie: '2026-07-13T10:01:00.000Z' });
      await service.ajouterActionEnAttente({ eleveId: 'e3', classeId: 'classe-2', statut: 'sortie', horodatageSaisie: '2026-07-13T10:02:00.000Z' });

      expect(await service.getNombreActionsEnAttentePourClasse('classe-1')).toBe(2);
      expect(await service.getNombreActionsEnAttentePourClasse('classe-2')).toBe(1);
      expect(await service.getNombreActionsEnAttentePourClasse('classe-inconnue')).toBe(0);
    });

    it('supprime une action en attente par id une fois synchronisée', async () => {
      await service.ajouterActionEnAttente({ eleveId: 'e1', classeId: 'classe-1', statut: 'absent', horodatageSaisie: '2026-07-13T10:00:00.000Z' });
      const [action] = await service.getActionsEnAttente();

      await service.supprimerActionEnAttente(action.id);

      expect(await service.getActionsEnAttente()).toEqual([]);
    });
  });
});
