import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { IsIn } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

class UpdateAutorisationSortieDto {
  @IsIn(['valide', 'refuse'])
  statut!: 'valide' | 'refuse';
}

@Controller('autorisations-sortie')
export class AutorisationsSortieController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  @Get()
  @Roles('admin', 'vie_scolaire')
  async findAll() {
    const rows = await this.prisma.autorisations_sortie.findMany({
      include: {
        eleves: true,
        utilisateurs_autorisations_sortie_demande_parToutilisateurs: true,
      },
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
      demandePar: a.utilisateurs_autorisations_sortie_demande_parToutilisateurs.nom_complet,
      statut: a.statut,
    }));
  }

  @Patch(':id')
  @Roles('admin', 'vie_scolaire')
  async update(@Param('id') id: string, @Body() dto: UpdateAutorisationSortieDto, @CurrentUser() user: AuthenticatedUser) {
    const updated = await this.prisma.autorisations_sortie.update({
      where: { id },
      data: { statut: dto.statut, traite_par: user.userId, date_traitement: new Date() },
    });

    await this.notifications.notifierAutorisationSortie(updated.eleve_id, dto.statut, updated.date, updated.heure);

    return updated;
  }
}
