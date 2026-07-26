import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsDateString, IsString, MinLength } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { multerOptionsFor, publicUrlFor } from '../uploads/multer-storage';

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

class CreateJustificatifDto {
  @IsString()
  eleveId!: string;

  @IsDateString()
  date!: string;

  @IsString()
  @MinLength(1)
  motif!: string;
}

class CreateAutorisationSortieDto {
  @IsString()
  eleveId!: string;

  @IsDateString()
  date!: string;

  @IsString()
  heure!: string;

  @IsString()
  @MinLength(1)
  motif!: string;

  @IsString()
  @MinLength(1)
  personneRecuperation!: string;
}

@Controller('parent')
@Roles('parent')
export class ParentEspaceController {
  constructor(private readonly prisma: PrismaService) {}

  private async mesEleveIds(parentId: string): Promise<string[]> {
    const liens = await this.prisma.parents_eleves.findMany({ where: { parent_id: parentId } });
    return liens.map((l) => l.eleve_id);
  }

  private async assertEleveM(parentId: string, eleveId: string): Promise<void> {
    const lien = await this.prisma.parents_eleves.findUnique({
      where: { parent_id_eleve_id: { parent_id: parentId, eleve_id: eleveId } },
    });
    if (!lien) {
      throw new ForbiddenException("Vous n'avez pas accès à cet élève.");
    }
  }

  @Get('enfants')
  async mesEnfants(@CurrentUser() user: AuthenticatedUser) {
    const eleveIds = await this.mesEleveIds(user.userId);
    const eleves = await this.prisma.eleves.findMany({
      where: { id: { in: eleveIds } },
      include: { classes: { include: { utilisateurs: true, niveaux: true } } },
      orderBy: { prenom: 'asc' },
    });

    const today = new Date(todayIso());
    const result: Array<{
      id: string;
      prenom: string;
      nom: string;
      dateNaissance: Date;
      couleurAvatarIndex: number;
      classeNom: string;
      niveau: string;
      salle: string | null;
      enseignantPrincipal: string | null;
      statutDuJour: string | null;
      motifDuJour: string | null;
      tauxPresence: number;
    }> = [];
    for (const e of eleves) {
      const presenceDuJour = await this.prisma.presences.findFirst({ where: { eleve_id: e.id, date: today } });
      const toutes = await this.prisma.presences.findMany({ where: { eleve_id: e.id } });
      const tauxPresence = toutes.length
        ? Math.round((toutes.filter((p) => p.statut === 'present').length / toutes.length) * 100)
        : 0;

      result.push({
        id: e.id,
        prenom: e.prenom,
        nom: e.nom,
        dateNaissance: e.date_naissance,
        couleurAvatarIndex: e.couleur_avatar_index,
        classeNom: e.classes.nom,
        niveau: e.classes.niveaux.nom,
        salle: e.classes.salle,
        enseignantPrincipal: e.classes.utilisateurs?.nom_complet ?? null,
        statutDuJour: presenceDuJour?.statut ?? null,
        motifDuJour: presenceDuJour?.motif ?? null,
        tauxPresence,
      });
    }
    return result;
  }

  @Get('enfants/:id')
  async enfantDetail(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    await this.assertEleveM(user.userId, id);

    const eleve = await this.prisma.eleves.findUnique({
      where: { id },
      include: { classes: { include: { utilisateurs: true } } },
    });
    if (!eleve) {
      throw new NotFoundException('Élève introuvable.');
    }

    const today = new Date(todayIso());
    const presenceDuJour = await this.prisma.presences.findFirst({ where: { eleve_id: id, date: today } });
    const historique = await this.prisma.presences.findMany({
      where: { eleve_id: id },
      orderBy: { date: 'desc' },
      take: 15,
    });
    const justificatifDuJour = await this.prisma.justificatifs.findFirst({
      where: { eleve_id: id, date: today },
      orderBy: { date_creation: 'desc' },
    });

    const toutesPresences = await this.prisma.presences.findMany({ where: { eleve_id: id } });
    const tauxPresence = toutesPresences.length
      ? Math.round((toutesPresences.filter((p) => p.statut === 'present').length / toutesPresences.length) * 100)
      : 0;

    return {
      id: eleve.id,
      prenom: eleve.prenom,
      nom: eleve.nom,
      dateNaissance: eleve.date_naissance,
      couleurAvatarIndex: eleve.couleur_avatar_index,
      classeNom: eleve.classes.nom,
      salle: eleve.classes.salle,
      enseignantPrincipal: eleve.classes.utilisateurs?.nom_complet ?? null,
      statutDuJour: presenceDuJour?.statut ?? null,
      motifDuJour: presenceDuJour?.motif ?? null,
      tauxPresence,
      justificatifDuJour: justificatifDuJour
        ? {
            id: justificatifDuJour.id,
            motif: justificatifDuJour.motif,
            statut: justificatifDuJour.statut,
            pieceJointeNom: justificatifDuJour.piece_jointe_nom,
            pieceJointeUrl: justificatifDuJour.piece_jointe_url,
          }
        : null,
      historique: historique.map((h) => ({ id: h.id, date: h.date, statut: h.statut, motif: h.motif })),
    };
  }

  @Post('justificatifs')
  @UseInterceptors(FileInterceptor('pieceJointe', multerOptionsFor('justificatifs')))
  async creerJustificatif(
    @Body() dto: CreateJustificatifDto,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() fichier?: Express.Multer.File,
  ) {
    await this.assertEleveM(user.userId, dto.eleveId);

    const presence = await this.prisma.presences.findFirst({
      where: { eleve_id: dto.eleveId, date: new Date(dto.date) },
    });

    return this.prisma.justificatifs.create({
      data: {
        eleve_id: dto.eleveId,
        presence_id: presence?.id,
        type: 'absence',
        date: new Date(dto.date),
        motif: dto.motif,
        soumis_par: user.userId,
        statut: 'en_attente',
        piece_jointe_url: fichier ? publicUrlFor('justificatifs', fichier.filename) : null,
        piece_jointe_nom: fichier?.originalname ?? null,
      },
    });
  }

  @Get('autorisations-sortie')
  async mesAutorisationsSortie(@CurrentUser() user: AuthenticatedUser) {
    const eleveIds = await this.mesEleveIds(user.userId);
    const rows = await this.prisma.autorisations_sortie.findMany({
      where: { eleve_id: { in: eleveIds } },
      include: { eleves: true },
      orderBy: { date: 'desc' },
    });

    return rows.map((a) => ({
      id: a.id,
      eleveId: a.eleve_id,
      eleveNom: `${a.eleves.prenom} ${a.eleves.nom}`,
      eleveCouleurAvatarIndex: a.eleves.couleur_avatar_index,
      date: a.date,
      heure: a.heure,
      motif: a.motif,
      personneRecuperation: a.personne_recuperation,
      pieceJointeNom: a.piece_jointe_nom,
      pieceJointeUrl: a.piece_jointe_url,
      statut: a.statut,
    }));
  }

  @Post('autorisations-sortie')
  @UseInterceptors(FileInterceptor('pieceJointe', multerOptionsFor('autorisations-sortie')))
  async creerAutorisationSortie(
    @Body() dto: CreateAutorisationSortieDto,
    @CurrentUser() user: AuthenticatedUser,
    @UploadedFile() fichier?: Express.Multer.File,
  ) {
    await this.assertEleveM(user.userId, dto.eleveId);

    return this.prisma.autorisations_sortie.create({
      data: {
        eleve_id: dto.eleveId,
        date: new Date(dto.date),
        heure: new Date(`1970-01-01T${dto.heure}:00.000Z`),
        motif: dto.motif,
        personne_recuperation: dto.personneRecuperation,
        demande_par: user.userId,
        statut: 'en_attente',
        piece_jointe_url: fichier ? publicUrlFor('autorisations-sortie', fichier.filename) : null,
        piece_jointe_nom: fichier?.originalname ?? null,
      },
    });
  }

  @Get('notifications')
  async mesNotifications(@CurrentUser() user: AuthenticatedUser) {
    const rows = await this.prisma.notifications.findMany({
      where: { destinataire_id: user.userId },
      include: { eleves: true },
      orderBy: { date_creation: 'desc' },
    });

    return rows.map((n) => ({
      id: n.id,
      eleveId: n.eleve_id,
      eleveNom: n.eleves ? `${n.eleves.prenom} ${n.eleves.nom}` : null,
      type: n.type,
      message: n.message,
      date: n.date_creation,
      lu: n.lu,
    }));
  }

  @Patch('notifications/:id')
  async marquerLue(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const notif = await this.prisma.notifications.findUnique({ where: { id } });
    if (!notif || notif.destinataire_id !== user.userId) {
      throw new ForbiddenException();
    }
    return this.prisma.notifications.update({ where: { id }, data: { lu: true } });
  }

  @Post('notifications/tout-lire')
  async toutMarquerLu(@CurrentUser() user: AuthenticatedUser) {
    await this.prisma.notifications.updateMany({
      where: { destinataire_id: user.userId, lu: false },
      data: { lu: true },
    });
    return { ok: true };
  }

  @Get('preferences-notification')
  async mesPreferences(@CurrentUser() user: AuthenticatedUser) {
    const prefs = await this.prisma.preferences_notification.findUnique({ where: { utilisateur_id: user.userId } });
    if (prefs) return prefs;
    return this.prisma.preferences_notification.create({ data: { utilisateur_id: user.userId } });
  }

  @Patch('preferences-notification')
  async majPreferences(
    @Body() dto: { emailActive?: boolean; pushActive?: boolean; smsActive?: boolean },
    @CurrentUser() user: AuthenticatedUser,
  ) {
    await this.mesPreferences(user);
    return this.prisma.preferences_notification.update({
      where: { utilisateur_id: user.userId },
      data: {
        email_active: dto.emailActive,
        push_active: dto.pushActive,
        sms_active: dto.smsActive,
      },
    });
  }
}
