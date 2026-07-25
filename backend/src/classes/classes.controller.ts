import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Patch, Post } from '@nestjs/common';
import { IsOptional, IsString, MinLength } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../../generated/prisma/client.js';

class CreateClasseDto {
  @IsString()
  @MinLength(1)
  nom!: string;

  @IsString()
  niveauId!: string;

  @IsOptional()
  @IsString()
  salle?: string;

  @IsOptional()
  @IsString()
  enseignantId?: string;
}

class UpdateClasseDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  nom?: string;

  @IsOptional()
  @IsString()
  niveauId?: string;

  @IsOptional()
  @IsString()
  salle?: string | null;

  @IsOptional()
  @IsString()
  enseignantId?: string | null;
}

@Controller('classes')
export class ClassesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Roles('admin', 'vie_scolaire', 'enseignant')
  async findAll(@CurrentUser() user: AuthenticatedUser) {
    const classes = await this.prisma.classes.findMany({
      where: { annees_scolaires: { etablissement_id: await this.etablissementId(user) } },
      include: {
        niveaux: true,
        utilisateurs: true,
        eleves: { select: { id: true } },
      },
      orderBy: { nom: 'asc' },
    });

    return classes.map((c) => this.toDto(c));
  }

  @Get('niveaux')
  @Roles('admin', 'vie_scolaire')
  async niveaux(@CurrentUser() user: AuthenticatedUser) {
    const niveaux = await this.prisma.niveaux.findMany({
      where: { etablissement_id: await this.etablissementId(user) },
      orderBy: { ordre_affichage: 'asc' },
    });
    return niveaux.map((n) => ({ id: n.id, nom: n.nom }));
  }

  @Post()
  @Roles('admin', 'vie_scolaire')
  async create(@Body() dto: CreateClasseDto, @CurrentUser() user: AuthenticatedUser) {
    const etablissementId = await this.etablissementId(user);

    const anneeScolaire = await this.prisma.annees_scolaires.findFirst({
      where: { etablissement_id: etablissementId, est_courante: true },
    });
    if (!anneeScolaire) {
      throw new BadRequestException("Aucune année scolaire courante n'est configurée pour cet établissement.");
    }

    const niveau = await this.prisma.niveaux.findUnique({ where: { id: dto.niveauId } });
    if (!niveau || niveau.etablissement_id !== etablissementId) {
      throw new BadRequestException('Niveau invalide.');
    }

    try {
      const classe = await this.prisma.classes.create({
        data: {
          annee_scolaire_id: anneeScolaire.id,
          niveau_id: dto.niveauId,
          nom: dto.nom,
          salle: dto.salle,
          enseignant_id: dto.enseignantId,
        },
        include: { niveaux: true, utilisateurs: true, eleves: { select: { id: true } } },
      });
      return this.toDto(classe);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new BadRequestException('Une classe avec ce nom existe déjà pour cette année scolaire.');
      }
      throw err;
    }
  }

  @Patch(':id')
  @Roles('admin', 'vie_scolaire')
  async update(@Param('id') id: string, @Body() dto: UpdateClasseDto, @CurrentUser() user: AuthenticatedUser) {
    const etablissementId = await this.etablissementId(user);

    const existante = await this.prisma.classes.findUnique({ where: { id }, include: { annees_scolaires: true } });
    if (!existante || existante.annees_scolaires.etablissement_id !== etablissementId) {
      throw new NotFoundException('Classe introuvable.');
    }

    if (dto.niveauId) {
      const niveau = await this.prisma.niveaux.findUnique({ where: { id: dto.niveauId } });
      if (!niveau || niveau.etablissement_id !== etablissementId) {
        throw new BadRequestException('Niveau invalide.');
      }
    }

    if (dto.enseignantId) {
      const enseignant = await this.prisma.utilisateurs.findUnique({ where: { id: dto.enseignantId } });
      if (!enseignant || enseignant.etablissement_id !== etablissementId || enseignant.role !== 'enseignant') {
        throw new BadRequestException('Enseignant invalide.');
      }
    }

    try {
      const classe = await this.prisma.classes.update({
        where: { id },
        data: {
          nom: dto.nom,
          niveau_id: dto.niveauId,
          salle: dto.salle,
          enseignant_id: dto.enseignantId,
        },
        include: { niveaux: true, utilisateurs: true, eleves: { select: { id: true } } },
      });
      return this.toDto(classe);
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new BadRequestException('Une classe avec ce nom existe déjà pour cette année scolaire.');
      }
      throw err;
    }
  }

  private toDto(c: {
    id: string;
    nom: string;
    salle: string | null;
    niveaux: { nom: string };
    utilisateurs: { id: string; nom_complet: string } | null;
    eleves: { id: string }[];
  }) {
    return {
      id: c.id,
      nom: c.nom,
      niveau: c.niveaux.nom,
      salle: c.salle,
      enseignant: c.utilisateurs ? { id: c.utilisateurs.id, nomComplet: c.utilisateurs.nom_complet } : null,
      nbEleves: c.eleves.length,
    };
  }

  private async etablissementId(user: AuthenticatedUser): Promise<string> {
    const u = await this.prisma.utilisateurs.findUniqueOrThrow({ where: { id: user.userId } });
    return u.etablissement_id;
  }
}
