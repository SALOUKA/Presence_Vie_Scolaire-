import { BadRequestException, Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { IsDateString, IsString, MinLength } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../../generated/prisma/client.js';

class CreateAnneeScolaireDto {
  @IsString()
  @MinLength(1)
  libelle!: string;

  @IsDateString()
  dateDebut!: string;

  @IsDateString()
  dateFin!: string;
}

@Controller('annees-scolaires')
export class AnneesScolairesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Roles('admin', 'vie_scolaire')
  async findAll(@CurrentUser() user: AuthenticatedUser) {
    const etablissementId = await this.etablissementId(user);
    const annees = await this.prisma.annees_scolaires.findMany({
      where: { etablissement_id: etablissementId },
      orderBy: { date_debut: 'desc' },
    });
    return annees.map((a) => this.toDto(a));
  }

  @Post()
  @Roles('admin', 'vie_scolaire')
  async create(@Body() dto: CreateAnneeScolaireDto, @CurrentUser() user: AuthenticatedUser) {
    const etablissementId = await this.etablissementId(user);
    if (new Date(dto.dateDebut) >= new Date(dto.dateFin)) {
      throw new BadRequestException('La date de fin doit être après la date de début.');
    }
    try {
      const annee = await this.prisma.annees_scolaires.create({
        data: {
          etablissement_id: etablissementId,
          libelle: dto.libelle,
          date_debut: new Date(dto.dateDebut),
          date_fin: new Date(dto.dateFin),
          est_courante: false,
        },
      });
      return this.toDto(annee);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new BadRequestException('Une année scolaire avec ce libellé existe déjà.');
      }
      throw err;
    }
  }

  @Patch(':id/activer')
  @Roles('admin', 'vie_scolaire')
  async activer(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const etablissementId = await this.etablissementId(user);
    const annee = await this.prisma.annees_scolaires.findUnique({ where: { id } });
    if (!annee || annee.etablissement_id !== etablissementId) {
      throw new BadRequestException('Année scolaire invalide.');
    }

    await this.prisma.$transaction([
      this.prisma.annees_scolaires.updateMany({
        where: { etablissement_id: etablissementId, est_courante: true },
        data: { est_courante: false },
      }),
      this.prisma.annees_scolaires.update({ where: { id }, data: { est_courante: true } }),
    ]);

    return { ok: true };
  }

  private toDto(a: { id: string; libelle: string; date_debut: Date; date_fin: Date; est_courante: boolean }) {
    return {
      id: a.id,
      libelle: a.libelle,
      dateDebut: a.date_debut,
      dateFin: a.date_fin,
      estCourante: a.est_courante,
    };
  }

  private async etablissementId(user: AuthenticatedUser): Promise<string> {
    const u = await this.prisma.utilisateurs.findUniqueOrThrow({ where: { id: user.userId } });
    return u.etablissement_id;
  }
}
