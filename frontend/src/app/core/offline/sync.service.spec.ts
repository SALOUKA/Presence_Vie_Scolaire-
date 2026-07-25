import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { of, throwError, Subject } from 'rxjs';
import { SyncService } from './sync.service';
import { ApiService } from '../services/api.service';
import { ConnectivityService } from './connectivity.service';
import { OfflineStoreService } from './offline-store.service';
import type { ActionEnAttente } from './offline-store.service';

function action(overrides: Partial<ActionEnAttente> = {}): ActionEnAttente {
  return {
    id: 'action-1',
    eleveId: 'eleve-1',
    classeId: 'classe-1',
    statut: 'absent',
    horodatageSaisie: '2026-07-13T10:00:00.000Z',
    ...overrides,
  };
}

describe('SyncService', () => {
  let api: { faireAppel: ReturnType<typeof vi.fn> };
  let store: {
    getActionsEnAttente: ReturnType<typeof vi.fn>;
    supprimerActionEnAttente: ReturnType<typeof vi.fn>;
    getNombreActionsEnAttentePourClasse: ReturnType<typeof vi.fn>;
  };
  let connectivity: { isOnline: ReturnType<typeof vi.fn>; reportNetworkFailure: ReturnType<typeof vi.fn> };
  let service: SyncService;

  beforeEach(() => {
    api = { faireAppel: vi.fn() };
    store = {
      getActionsEnAttente: vi.fn().mockResolvedValue([]),
      supprimerActionEnAttente: vi.fn().mockResolvedValue(undefined),
      getNombreActionsEnAttentePourClasse: vi.fn().mockResolvedValue(0),
    };
    connectivity = { isOnline: vi.fn(() => false), reportNetworkFailure: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        { provide: ApiService, useValue: api },
        { provide: OfflineStoreService, useValue: store },
        { provide: ConnectivityService, useValue: connectivity },
      ],
    });
    service = TestBed.inject(SyncService);
  });

  it("ne tente rien tant qu'il n'y a aucune action en attente", async () => {
    const result = await service.flush();
    expect(result).toEqual({ reussies: 0, conflits: [] });
    expect(api.faireAppel).not.toHaveBeenCalled();
  });

  it('rejoue les actions en attente dans l’ordre et vide la file en cas de succès', async () => {
    const a1 = action({ id: 'a1', horodatageSaisie: '2026-07-13T09:00:00.000Z' });
    const a2 = action({ id: 'a2', horodatageSaisie: '2026-07-13T10:00:00.000Z' });
    let pending: ActionEnAttente[] = [a1, a2];
    store.getActionsEnAttente.mockImplementation(async () => pending);
    store.supprimerActionEnAttente.mockImplementation(async (id: string) => {
      pending = pending.filter((a) => a.id !== id);
    });
    api.faireAppel.mockReturnValue(of({ id: 'p1', conflict: false }));

    const result = await service.flush();

    expect(api.faireAppel).toHaveBeenCalledTimes(2);
    expect(store.supprimerActionEnAttente).toHaveBeenCalledWith('a1');
    expect(store.supprimerActionEnAttente).toHaveBeenCalledWith('a2');
    expect(result.reussies).toBe(2);
    expect(result.conflits).toEqual([]);
    expect(service.pendingCount()).toBe(0);
  });

  it('collecte les messages de conflit renvoyés par le serveur sans bloquer la synchronisation', async () => {
    store.getActionsEnAttente.mockResolvedValue([action()]);
    api.faireAppel.mockReturnValue(of({ id: 'p1', conflict: true, conflictReason: 'Remplace la saisie de Karim (absent → retard).' }));

    const result = await service.flush();

    expect(result.reussies).toBe(1);
    expect(result.conflits).toEqual(['Remplace la saisie de Karim (absent → retard).']);
    expect(store.supprimerActionEnAttente).toHaveBeenCalled();
  });

  it('arrête la synchronisation dès la première erreur réseau et garde les actions restantes en file', async () => {
    const a1 = action({ id: 'a1' });
    const a2 = action({ id: 'a2' });
    store.getActionsEnAttente.mockResolvedValue([a1, a2]);
    api.faireAppel.mockReturnValue(throwError(() => new Error('network down')));

    const result = await service.flush();

    expect(result.reussies).toBe(0);
    expect(store.supprimerActionEnAttente).not.toHaveBeenCalled();
    expect(connectivity.reportNetworkFailure).toHaveBeenCalled();
  });

  it('ignore un appel concurrent pendant qu’une synchronisation est déjà en cours', async () => {
    store.getActionsEnAttente.mockResolvedValue([action()]);
    const slow$ = new Subject<{ id: string; conflict: boolean }>();
    api.faireAppel.mockReturnValue(slow$);

    const firstFlush = service.flush();
    const secondFlush = await service.flush(); // devrait retourner immédiatement, sync déjà en cours

    expect(secondFlush).toEqual({ reussies: 0, conflits: [] });

    slow$.next({ id: 'p1', conflict: false });
    slow$.complete();
    await firstFlush;
  });

  it("refreshPendingCount() reflète la taille réelle de la file d'attente", async () => {
    store.getActionsEnAttente.mockResolvedValue([action({ id: 'a1' }), action({ id: 'a2' })]);
    await service.refreshPendingCount();
    expect(service.pendingCount()).toBe(2);
  });

  it('pendingCountForClasse délègue au store', async () => {
    store.getNombreActionsEnAttentePourClasse.mockResolvedValue(3);
    await expect(service.pendingCountForClasse('classe-1')).resolves.toBe(3);
    expect(store.getNombreActionsEnAttentePourClasse).toHaveBeenCalledWith('classe-1');
  });
});
