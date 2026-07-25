import { Body, Controller, Get, Param, Patch } from '@nestjs/common';
import { IsIn, IsOptional, IsString } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { NotificationsService } from '../notifications/notifications.service';

class UpdateJustificatifDto {
  @IsIn(['valide', 'rejete'])
  statut!: 'valide' | 'rejete';

  @IsOptional()
  @IsString()
  motif?: string;
}

@Controller('justificatifs')
export class JustificatifsController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  @Get()
  @Roles('admin', 'vie_scolaire')
  async findAll() {
    const rows = await this.prisma.justificatifs.findMany({
      include: {
        eleves: { include: { classes: true } },
        utilisateurs_justificatifs_soumis_parToutilisateurs: true,
      },
      orderBy: { date_creation: 'desc' },
    });

    return rows.map((j) => ({
      id: j.id,
      eleveId: j.eleve_id,
      eleveNom: `${j.eleves.prenom} ${j.eleves.nom}`,
      eleveCouleurAvatarIndex: j.eleves.couleur_avatar_index,
      classeNom: j.eleves.classes.nom,
      type: j.type,
      date: j.date,
      motif: j.motif,
      pieceJointeNom: j.piece_jointe_nom,
      pieceJointeUrl: j.piece_jointe_url,
      soumisPar: j.utilisateurs_justificatifs_soumis_parToutilisateurs.nom_complet,
      statut: j.statut,
    }));
  }

  @Patch(':id')
  @Roles('admin', 'vie_scolaire')
  async update(@Param('id') id: string, @Body() dto: UpdateJustificatifDto, @CurrentUser() user: AuthenticatedUser) {
    const updated = await this.prisma.justificatifs.update({
      where: { id },
      data: {
        statut: dto.statut,
        motif: dto.motif ?? undefined,
        traite_par: user.userId,
        date_traitement: new Date(),
      },
    });

    await this.notifications.notifierJustificatif(updated.eleve_id, dto.statut, updated.motif);

    return updated;
  }
}
