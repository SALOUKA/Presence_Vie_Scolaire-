import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { IsDateString, IsIn, IsOptional, IsString } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

class AppelDto {
  @IsString()
  eleveId!: string;

  @IsString()
  classeId!: string;

  @IsOptional()
  @IsString()
  creneauId?: string;

  @IsIn(['present', 'absent', 'retard', 'sortie'])
  statut!: 'present' | 'absent' | 'retard' | 'sortie';

  @IsOptional()
  @IsString()
  motif?: string;

  // Horodatage réel de la saisie côté client (mode hors-ligne). Si absent,
  // on utilise l'heure de réception côté serveur (saisie en ligne classique).
  @IsOptional()
  @IsDateString()
  horodatageSaisie?: string;
}

class SynchroniserDto {
  @IsString()
  classeId!: string;
}

@Controller('presences')
export class PresencesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  @Get()
  @Roles('admin', 'vie_scolaire', 'enseignant')
  async findAll(
    @Query('date') date?: string,
    @Query('classeId') classeId?: string,
    @Query('statut') statut?: 'present' | 'absent' | 'retard' | 'sortie',
  ) {
    const targetDate = date ?? todayIso();

    const presences = await this.prisma.presences.findMany({
      where: {
        date: new Date(targetDate),
        classe_id: classeId ?? undefined,
        statut: statut ?? undefined,
      },
      include: {
        eleves: true,
        classes: true,
        utilisateurs: true,
      },
      orderBy: [{ classes: { nom: 'asc' } }, { eleves: { nom: 'asc' } }],
    });

    return presences.map((p) => ({
      id: p.id,
      date: p.date,
      statut: p.statut,
      motif: p.motif,
      etatSynchro: p.etat_synchro,
      eleve: { id: p.eleves.id, prenom: p.eleves.prenom, nom: p.eleves.nom, couleurAvatarIndex: p.eleves.couleur_avatar_index },
      classe: { id: p.classes.id, nom: p.classes.nom },
      saisiPar: p.utilisateurs.nom_complet,
    }));
  }

  @Get('resume')
  @Roles('admin', 'vie_scolaire')
  async resume(@Query('date') date?: string) {
    const targetDate = date ?? todayIso();
    const presences = await this.prisma.presences.findMany({ where: { date: new Date(targetDate) } });

    const total = presences.length;
    const present = presences.filter((p) => p.statut === 'present').length;
    const absentsNonJustifies = presences.filter(
      (p) => p.statut === 'absent' && (!p.motif || p.motif.toLowerCase().includes('non justifié')),
    ).length;
    const retards = presences.filter((p) => p.statut === 'retard').length;

    return {
      totalEleves: total,
      absentsNonJustifies,
      retards,
      tauxPresence: total ? Math.round((present / total) * 100) : 0,
    };
  }

  @Get('classe/:classeId')
  @Roles('enseignant', 'vie_scolaire', 'admin')
  async rosterClasse(@Param('classeId') classeId: string) {
    const eleves = await this.prisma.eleves.findMany({ where: { classe_id: classeId }, orderBy: { nom: 'asc' } });
    const presencesDuJour = await this.prisma.presences.findMany({
      where: { classe_id: classeId, date: new Date(todayIso()) },
    });
    const parEleve = new Map(presencesDuJour.map((p) => [p.eleve_id, p]));

    return eleves.map((e) => {
      const p = parEleve.get(e.id);
      return {
        eleveId: e.id,
        prenom: e.prenom,
        nom: e.nom,
        couleurAvatarIndex: e.couleur_avatar_index,
        statut: p?.statut ?? null,
        motif: p?.motif ?? null,
        etatSynchro: p?.etat_synchro ?? null,
      };
    });
  }

  /**
   * Enregistre un pointage d'appel. Appelé aussi bien pour une saisie en
   * ligne classique que pour le rejeu (sync) d'une action mise en file
   * d'attente hors-ligne côté client — dans les deux cas, le fait que la
   * requête aboutisse ici signifie que la donnée est bien parvenue au
   * serveur : etat_synchro passe donc à 'synchronise'.
   *
   * Règle de conflit (cahier des charges 4.2) : si une saisie existe déjà
   * pour cet élève/classe/jour, la saisie de l'enseignant prévaut sur celle
   * de la vie scolaire ; à égalité de rôle, l'horodatage le plus récent
   * gagne. Une saisie plus ancienne perdante est rejetée (la donnée
   * existante est renvoyée telle quelle, avec conflict=true).
   */
  @Post('appel')
  @Roles('enseignant', 'vie_scolaire', 'admin')
  async appel(@Body() dto: AppelDto, @CurrentUser() user: AuthenticatedUser) {
    const today = new Date(todayIso());
    const horodatage = dto.horodatageSaisie ? new Date(dto.horodatageSaisie) : new Date();

    const existant = await this.prisma.presences.findUnique({
      where: { eleve_id_classe_id_date: { eleve_id: dto.eleveId, classe_id: dto.classeId, date: today } },
      include: { utilisateurs: true },
    });

    const classe = await this.prisma.classes.findUniqueOrThrow({ where: { id: dto.classeId } });

    if (existant) {
      const enseignantPrioritaire = user.role === 'enseignant' && existant.utilisateurs.role === 'vie_scolaire';
      const horodatagePlusRecent = horodatage >= existant.horodatage_saisie;
      const incomingGagne = enseignantPrioritaire || horodatagePlusRecent;

      if (!incomingGagne) {
        return {
          ...existant,
          conflict: true,
          conflictReason: `Conflit non appliqué : une saisie plus récente de ${existant.utilisateurs.nom_complet} existe déjà (${existant.statut}).`,
        };
      }

      const conflict = existant.saisi_par !== user.userId && existant.statut !== dto.statut;
      const conflictReason = conflict
        ? `Remplace la saisie de ${existant.utilisateurs.nom_complet} (${existant.statut} → ${dto.statut}).`
        : undefined;

      const updated = await this.prisma.presences.update({
        where: { id: existant.id },
        data: {
          statut: dto.statut,
          motif: dto.motif ?? existant.motif,
          creneau_id: dto.creneauId ?? existant.creneau_id,
          saisi_par: user.userId,
          etat_synchro: 'synchronise',
          horodatage_saisie: horodatage,
        },
      });

      if (existant.statut !== dto.statut) {
        await this.notifications.notifierPresence(dto.eleveId, dto.statut, updated.motif, classe.nom);
      }

      return { ...updated, conflict, conflictReason };
    }

    const created = await this.prisma.presences.create({
      data: {
        eleve_id: dto.eleveId,
        classe_id: dto.classeId,
        creneau_id: dto.creneauId,
        date: today,
        statut: dto.statut,
        motif: dto.motif,
        saisi_par: user.userId,
        etat_synchro: 'synchronise',
        horodatage_saisie: horodatage,
      },
    });

    await this.notifications.notifierPresence(dto.eleveId, dto.statut, created.motif, classe.nom);

    return { ...created, conflict: false };
  }

  @Post('synchroniser')
  @Roles('enseignant', 'vie_scolaire', 'admin')
  async synchroniser(@Body() dto: SynchroniserDto) {
    const today = new Date(todayIso());
    await this.prisma.presences.updateMany({
      where: { classe_id: dto.classeId, date: today },
      data: { etat_synchro: 'synchronise' },
    });
    return { ok: true };
  }

  @Get('mon-historique')
  @Roles('enseignant')
  async monHistorique(@CurrentUser() user: AuthenticatedUser) {
    const today = new Date(todayIso());
    const presences = await this.prisma.presences.findMany({
      where: { classes: { enseignant_id: user.userId }, date: { lt: today } },
      include: { classes: true },
      orderBy: { date: 'desc' },
    });

    const parJourEtClasse = new Map<string, { date: Date; classeId: string; classeNom: string; present: number; absent: number; retard: number; sortie: number; total: number }>();
    for (const p of presences) {
      const key = `${p.date.toISOString()}__${p.classe_id}`;
      if (!parJourEtClasse.has(key)) {
        parJourEtClasse.set(key, {
          date: p.date,
          classeId: p.classe_id,
          classeNom: p.classes.nom,
          present: 0,
          absent: 0,
          retard: 0,
          sortie: 0,
          total: 0,
        });
      }
      const row = parJourEtClasse.get(key)!;
      row.total += 1;
      if (p.statut === 'present') row.present += 1;
      if (p.statut === 'absent') row.absent += 1;
      if (p.statut === 'retard') row.retard += 1;
      if (p.statut === 'sortie') row.sortie += 1;
    }

    return Array.from(parJourEtClasse.values()).sort((a, b) => (a.date < b.date ? 1 : -1));
  }
}
