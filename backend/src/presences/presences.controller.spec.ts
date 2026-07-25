import { PresencesController } from './presences.controller';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';

function makeUser(overrides: Partial<AuthenticatedUser> = {}): AuthenticatedUser {
  return { userId: 'user-enseignant', role: 'enseignant', email: 'ens@ecole.fr', ...overrides } as AuthenticatedUser;
}

describe('PresencesController.appel — résolution de conflits (cahier des charges 4.2)', () => {
  let prisma: {
    presences: { findUnique: jest.Mock; update: jest.Mock; create: jest.Mock };
    classes: { findUniqueOrThrow: jest.Mock };
  };
  let notifications: { notifierPresence: jest.Mock };
  let controller: PresencesController;

  const classe = { id: 'classe-1', nom: '6ème A' };

  beforeEach(() => {
    prisma = {
      presences: {
        findUnique: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
      },
      classes: {
        findUniqueOrThrow: jest.fn().mockResolvedValue(classe),
      },
    };
    notifications = { notifierPresence: jest.fn().mockResolvedValue(undefined) };
    controller = new PresencesController(prisma as any, notifications as any);
  });

  it("crée une nouvelle présence quand aucune saisie n'existe pour ce jour et notifie si le statut n'est pas 'present'", async () => {
    prisma.presences.findUnique.mockResolvedValue(null);
    prisma.presences.create.mockResolvedValue({
      id: 'p1',
      statut: 'absent',
      motif: 'Grippe',
      eleve_id: 'eleve-1',
    });

    const result = await controller.appel(
      { eleveId: 'eleve-1', classeId: 'classe-1', statut: 'absent', motif: 'Grippe' } as any,
      makeUser(),
    );

    expect(prisma.presences.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ statut: 'absent', etat_synchro: 'synchronise' }) }),
    );
    expect(notifications.notifierPresence).toHaveBeenCalledWith('eleve-1', 'absent', 'Grippe', '6ème A');
    expect(result).toEqual(expect.objectContaining({ id: 'p1', conflict: false }));
  });

  it('ne notifie pas quand la saisie répète un statut déjà enregistré (évite le spam de notifications)', async () => {
    prisma.presences.findUnique.mockResolvedValue({
      id: 'p1',
      statut: 'absent',
      motif: 'Déjà noté',
      saisi_par: 'user-enseignant',
      horodatage_saisie: new Date('2026-07-13T08:00:00Z'),
      utilisateurs: { role: 'enseignant', nom_complet: 'Sarah Dubois' },
    });
    prisma.presences.update.mockResolvedValue({ id: 'p1', statut: 'absent', motif: 'Déjà noté' });

    const result = await controller.appel(
      { eleveId: 'eleve-1', classeId: 'classe-1', statut: 'absent' } as any,
      makeUser({ userId: 'user-enseignant' }),
    );

    expect(notifications.notifierPresence).not.toHaveBeenCalled();
    expect(result.conflict).toBe(false);
  });

  it("priorité enseignant : l'enseignant l'emporte sur la vie scolaire même avec un horodatage plus ancien", async () => {
    prisma.presences.findUnique.mockResolvedValue({
      id: 'p1',
      statut: 'present',
      motif: null,
      saisi_par: 'user-vie-scolaire',
      horodatage_saisie: new Date('2026-07-13T10:00:00Z'),
      utilisateurs: { role: 'vie_scolaire', nom_complet: 'Karim Ferreira' },
    });
    prisma.presences.update.mockResolvedValue({ id: 'p1', statut: 'absent', motif: null });

    const result = await controller.appel(
      {
        eleveId: 'eleve-1',
        classeId: 'classe-1',
        statut: 'absent',
        horodatageSaisie: '2026-07-13T09:00:00Z', // plus ancien que la saisie existante
      } as any,
      makeUser({ userId: 'user-enseignant', role: 'enseignant' }),
    );

    expect(prisma.presences.update).toHaveBeenCalled();
    expect(notifications.notifierPresence).toHaveBeenCalledWith('eleve-1', 'absent', null, '6ème A');
    expect(result.conflict).toBe(true);
  });

  it("rejette une saisie plus ancienne d'un même rôle : la donnée existante est renvoyée inchangée avec conflict=true", async () => {
    const existant = {
      id: 'p1',
      statut: 'retard',
      motif: 'Bus en retard',
      saisi_par: 'user-enseignant-2',
      horodatage_saisie: new Date('2026-07-13T10:00:00Z'),
      utilisateurs: { role: 'enseignant', nom_complet: 'Camille Laurent' },
    };
    prisma.presences.findUnique.mockResolvedValue(existant);

    const result = await controller.appel(
      {
        eleveId: 'eleve-1',
        classeId: 'classe-1',
        statut: 'absent',
        horodatageSaisie: '2026-07-13T09:00:00Z', // plus ancien
      } as any,
      makeUser({ userId: 'user-enseignant-1', role: 'enseignant' }),
    );

    expect(prisma.presences.update).not.toHaveBeenCalled();
    expect(notifications.notifierPresence).not.toHaveBeenCalled();
    expect(result).toEqual(
      expect.objectContaining({ id: 'p1', statut: 'retard', conflict: true, conflictReason: expect.stringContaining('Conflit non appliqué') }),
    );
  });

  it("applique une saisie plus récente d'un même rôle et signale le conflit sans le rejeter", async () => {
    prisma.presences.findUnique.mockResolvedValue({
      id: 'p1',
      statut: 'present',
      motif: null,
      saisi_par: 'user-enseignant-2',
      horodatage_saisie: new Date('2026-07-13T08:00:00Z'),
      utilisateurs: { role: 'enseignant', nom_complet: 'Camille Laurent' },
    });
    prisma.presences.update.mockResolvedValue({ id: 'p1', statut: 'retard', motif: null });

    const result = await controller.appel(
      {
        eleveId: 'eleve-1',
        classeId: 'classe-1',
        statut: 'retard',
        horodatageSaisie: '2026-07-13T09:00:00Z', // plus récent
      } as any,
      makeUser({ userId: 'user-enseignant-1', role: 'enseignant' }),
    );

    expect(prisma.presences.update).toHaveBeenCalled();
    expect(result.conflict).toBe(true);
    expect(result.conflictReason).toContain('Remplace la saisie de Camille Laurent');
    expect(notifications.notifierPresence).toHaveBeenCalledWith('eleve-1', 'retard', null, '6ème A');
  });
});
