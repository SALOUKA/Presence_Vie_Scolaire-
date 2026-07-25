import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';

const STATUS_LABELS: Record<string, string> = {
  absent: 'absent',
  retard: 'en retard',
  sortie: 'en sortie autorisée',
};

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mail: MailService,
  ) {}

  private async parentsDe(eleveId: string) {
    const liens = await this.prisma.parents_eleves.findMany({
      where: { eleve_id: eleveId },
      include: { utilisateurs: true },
    });
    return liens.map((l) => l.utilisateurs);
  }

  private async envoyerEtEnregistrer(params: {
    eleveId: string;
    type: 'absence' | 'retard' | 'sortie' | 'info';
    message: string;
    emailSubject: string;
    emailHtml: string;
  }): Promise<void> {
    const parents = await this.parentsDe(params.eleveId);

    for (const parent of parents) {
      await this.prisma.notifications.create({
        data: {
          destinataire_id: parent.id,
          eleve_id: params.eleveId,
          type: params.type,
          message: params.message,
        },
      });

      try {
        await this.mail.sendMail(parent.email, params.emailSubject, params.emailHtml);
      } catch (err) {
        this.logger.error(`Échec d'envoi d'email à ${parent.email}: ${(err as Error).message}`);
      }
    }
  }

  async notifierPresence(eleveId: string, statut: 'present' | 'absent' | 'retard' | 'sortie', motif: string | null, classeNom: string): Promise<void> {
    if (statut === 'present') return; // uniquement les cas notables

    const eleve = await this.prisma.eleves.findUniqueOrThrow({ where: { id: eleveId } });
    const label = STATUS_LABELS[statut] ?? statut;
    const heure = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Paris' }).format(new Date());

    const message = `${eleve.prenom} a été marqué${eleve.prenom.endsWith('e') ? 'e' : ''} ${label} aujourd'hui à ${heure} (${classeNom}).${motif ? ` Motif : ${motif}.` : ''}`;

    await this.envoyerEtEnregistrer({
      eleveId,
      type: statut === 'absent' ? 'absence' : statut,
      message,
      emailSubject: `Présence & Vie Scolaire — ${eleve.prenom} ${label}`,
      emailHtml: `<p>Bonjour,</p><p>${message}</p><p>Vous pouvez consulter le détail depuis votre espace parent.</p>`,
    });
  }

  async notifierJustificatif(eleveId: string, statut: 'valide' | 'rejete', motif: string): Promise<void> {
    const eleve = await this.prisma.eleves.findUniqueOrThrow({ where: { id: eleveId } });
    const label = statut === 'valide' ? 'validé' : 'rejeté';
    const message = `Le justificatif de ${eleve.prenom} ${eleve.nom} a été ${label} par la vie scolaire.`;

    await this.envoyerEtEnregistrer({
      eleveId,
      type: 'info',
      message,
      emailSubject: `Présence & Vie Scolaire — Justificatif ${label}`,
      emailHtml: `<p>Bonjour,</p><p>${message}</p><p>Motif : ${motif}</p>`,
    });
  }

  async notifierAutorisationSortie(eleveId: string, statut: 'valide' | 'refuse', date: Date, heure: Date): Promise<void> {
    const eleve = await this.prisma.eleves.findUniqueOrThrow({ where: { id: eleveId } });
    const label = statut === 'valide' ? 'validée' : 'refusée';
    const dateStr = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(date);
    const heureStr = new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(heure);
    const message = `La demande de sortie de ${eleve.prenom} pour le ${dateStr} à ${heureStr} a été ${label}.`;

    await this.envoyerEtEnregistrer({
      eleveId,
      type: 'sortie',
      message,
      emailSubject: `Présence & Vie Scolaire — Autorisation de sortie ${label}`,
      emailHtml: `<p>Bonjour,</p><p>${message}</p>`,
    });
  }
}
