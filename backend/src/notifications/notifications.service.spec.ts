import { NotificationsService } from './notifications.service';

describe('NotificationsService', () => {
  let prisma: {
    parents_eleves: { findMany: jest.Mock };
    notifications: { create: jest.Mock };
    eleves: { findUniqueOrThrow: jest.Mock };
  };
  let mail: { sendMail: jest.Mock };
  let service: NotificationsService;

  beforeEach(() => {
    prisma = {
      parents_eleves: { findMany: jest.fn() },
      notifications: { create: jest.fn().mockResolvedValue({}) },
      eleves: { findUniqueOrThrow: jest.fn() },
    };
    mail = { sendMail: jest.fn().mockResolvedValue(undefined) };
    service = new NotificationsService(prisma as any, mail as any);
  });

  describe('notifierPresence', () => {
    it("ne fait rien quand le statut est 'present' (pas de notification pour une présence normale)", async () => {
      await service.notifierPresence('eleve-1', 'present', null, '6ème A');

      expect(prisma.eleves.findUniqueOrThrow).not.toHaveBeenCalled();
      expect(prisma.parents_eleves.findMany).not.toHaveBeenCalled();
      expect(mail.sendMail).not.toHaveBeenCalled();
    });

    it('crée une notification et envoie un email à chaque parent lié pour une absence', async () => {
      prisma.eleves.findUniqueOrThrow.mockResolvedValue({ id: 'eleve-1', prenom: 'Adam', nom: 'Benali' });
      prisma.parents_eleves.findMany.mockResolvedValue([
        { utilisateurs: { id: 'parent-1', email: 'p1@mail.fr' } },
        { utilisateurs: { id: 'parent-2', email: 'p2@mail.fr' } },
      ]);

      await service.notifierPresence('eleve-1', 'absent', 'Grippe', '6ème A');

      expect(prisma.notifications.create).toHaveBeenCalledTimes(2);
      expect(prisma.notifications.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ destinataire_id: 'parent-1', eleve_id: 'eleve-1', type: 'absence' }),
      });
      expect(mail.sendMail).toHaveBeenCalledWith(
        'p1@mail.fr',
        expect.stringContaining('Adam'),
        expect.stringContaining('Grippe'),
      );
      expect(mail.sendMail).toHaveBeenCalledWith('p2@mail.fr', expect.any(String), expect.any(String));
    });

    it("continue d'envoyer aux autres parents même si l'email d'un parent échoue", async () => {
      prisma.eleves.findUniqueOrThrow.mockResolvedValue({ id: 'eleve-1', prenom: 'Léa', nom: 'Petit' });
      prisma.parents_eleves.findMany.mockResolvedValue([
        { utilisateurs: { id: 'parent-1', email: 'echoue@mail.fr' } },
        { utilisateurs: { id: 'parent-2', email: 'ok@mail.fr' } },
      ]);
      mail.sendMail.mockRejectedValueOnce(new Error('SMTP indisponible')).mockResolvedValueOnce(undefined);

      await expect(service.notifierPresence('eleve-1', 'retard', null, '6ème A')).resolves.toBeUndefined();

      expect(prisma.notifications.create).toHaveBeenCalledTimes(2);
      expect(mail.sendMail).toHaveBeenCalledTimes(2);
    });

    it('accorde le participe passé au féminin quand le prénom se termine par "e"', async () => {
      prisma.eleves.findUniqueOrThrow.mockResolvedValue({ id: 'eleve-2', prenom: 'Camille', nom: 'Petit' });
      prisma.parents_eleves.findMany.mockResolvedValue([{ utilisateurs: { id: 'parent-3', email: 'p3@mail.fr' } }]);

      await service.notifierPresence('eleve-2', 'absent', null, '6ème A');

      expect(prisma.notifications.create).toHaveBeenCalledWith({
        data: expect.objectContaining({ message: expect.stringContaining('marquée') }),
      });
    });
  });

  describe('notifierJustificatif', () => {
    it('notifie les parents du résultat de validation avec le motif', async () => {
      prisma.eleves.findUniqueOrThrow.mockResolvedValue({ id: 'eleve-1', prenom: 'Adam', nom: 'Benali' });
      prisma.parents_eleves.findMany.mockResolvedValue([{ utilisateurs: { id: 'parent-1', email: 'p1@mail.fr' } }]);

      await service.notifierJustificatif('eleve-1', 'valide', 'Certificat médical');

      expect(mail.sendMail).toHaveBeenCalledWith(
        'p1@mail.fr',
        expect.stringContaining('validé'),
        expect.stringContaining('Certificat médical'),
      );
    });
  });
});
