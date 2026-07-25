import { BadRequestException, Body, Controller, Delete, Get, NotFoundException, Param, Patch, Post } from '@nestjs/common';
import { IsIn, IsOptional, IsString, Matches, MinLength } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '../../generated/prisma/client.js';

function jourSemaineDuJour(): number {
  // JS: 0 = dimanche ... 6 = samedi -> on veut 1 = lundi ... 7 = dimanche
  return ((new Date().getDay() + 6) % 7) + 1;
}

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

const HEURE_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function heureDate(hhmm: string): Date {
  return new Date(`1970-01-01T${hhmm}:00.000Z`);
}

class CreateCreneauDto {
  @IsString()
  classeId!: string;

  @IsString()
  enseignantId!: string;

  @IsString()
  @MinLength(1)
  matiere!: string;

  @IsString()
  @MinLength(1)
  libelle!: string;

  @IsIn([1, 2, 3, 4, 5, 6, 7])
  jourSemaine!: number;

  @Matches(HEURE_REGEX, { message: 'heureDebut doit être au format HH:MM' })
  heureDebut!: string;

  @Matches(HEURE_REGEX, { message: 'heureFin doit être au format HH:MM' })
  heureFin!: string;
}

class UpdateCreneauDto {
  @IsOptional()
  @IsString()
  enseignantId?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  matiere?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  libelle?: string;

  @IsOptional()
  @IsIn([1, 2, 3, 4, 5, 6, 7])
  jourSemaine?: number;

  @IsOptional()
  @Matches(HEURE_REGEX, { message: 'heureDebut doit être au format HH:MM' })
  heureDebut?: string;

  @IsOptional()
  @Matches(HEURE_REGEX, { message: 'heureFin doit être au format HH:MM' })
  heureFin?: string;
}

@Controller('creneaux')
export class CreneauxController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('mon-planning')
  @Roles('enseignant')
  async monPlanning(@CurrentUser() user: AuthenticatedUser) {
    const jour = jourSemaineDuJour();
    const creneaux = await this.prisma.creneaux.findMany({
      where: { enseignant_id: user.userId, jour_semaine: jour },
      include: { classes: { include: { eleves: { select: { id: true } } } } },
      orderBy: { heure_debut: 'asc' },
    });

    const today = new Date(todayIso());
    const results: Array<{
      id: string;
      matiere: string;
      libelle: string;
      heureDebut: Date;
      heureFin: Date;
      classe: { id: string; nom: string; salle: string | null };
      nbEleves: number;
      appelFait: boolean;
    }> = [];
    for (const c of creneaux) {
      const nbPresencesAujourdhui = await this.prisma.presences.count({
        where: { classe_id: c.classe_id, date: today },
      });
      results.push({
        id: c.id,
        matiere: c.matiere,
        libelle: c.libelle,
        heureDebut: c.heure_debut,
        heureFin: c.heure_fin,
        classe: { id: c.classes.id, nom: c.classes.nom, salle: c.classes.salle },
        nbEleves: c.classes.eleves.length,
        appelFait: nbPresencesAujourdhui > 0,
      });
    }
    return results;
  }

  @Get('classe/:classeId')
  @Roles('admin', 'vie_scolaire')
  async parClasse(@Param('classeId') classeId: string, @CurrentUser() user: AuthenticatedUser) {
    await this.assertClasseDeEtablissement(classeId, user);

    const creneaux = await this.prisma.creneaux.findMany({
      where: { classe_id: classeId },
      include: { utilisateurs: true },
      orderBy: [{ jour_semaine: 'asc' }, { heure_debut: 'asc' }],
    });

    return creneaux.map((c) => this.toDto(c));
  }

  @Post()
  @Roles('admin', 'vie_scolaire')
  async create(@Body() dto: CreateCreneauDto, @CurrentUser() user: AuthenticatedUser) {
    await this.assertClasseDeEtablissement(dto.classeId, user);
    await this.assertEnseignantDeEtablissement(dto.enseignantId, user);
    this.assertPlageHoraireValide(dto.heureDebut, dto.heureFin);

    const creneau = await this.prisma.creneaux.create({
      data: {
        classe_id: dto.classeId,
        enseignant_id: dto.enseignantId,
        matiere: dto.matiere,
        libelle: dto.libelle,
        jour_semaine: dto.jourSemaine,
        heure_debut: heureDate(dto.heureDebut),
        heure_fin: heureDate(dto.heureFin),
      },
      include: { utilisateurs: true },
    });
    return this.toDto(creneau);
  }

  @Patch(':id')
  @Roles('admin', 'vie_scolaire')
  async update(@Param('id') id: string, @Body() dto: UpdateCreneauDto, @CurrentUser() user: AuthenticatedUser) {
    const existant = await this.prisma.creneaux.findUnique({ where: { id }, include: { classes: true } });
    if (!existant) {
      throw new NotFoundException('Créneau introuvable.');
    }
    await this.assertClasseDeEtablissement(existant.classe_id, user);
    if (dto.enseignantId) {
      await this.assertEnseignantDeEtablissement(dto.enseignantId, user);
    }
    const heureDebut = dto.heureDebut ?? this.heureToHHMM(existant.heure_debut);
    const heureFin = dto.heureFin ?? this.heureToHHMM(existant.heure_fin);
    this.assertPlageHoraireValide(heureDebut, heureFin);

    const creneau = await this.prisma.creneaux.update({
      where: { id },
      data: {
        enseignant_id: dto.enseignantId,
        matiere: dto.matiere,
        libelle: dto.libelle,
        jour_semaine: dto.jourSemaine,
        heure_debut: dto.heureDebut ? heureDate(dto.heureDebut) : undefined,
        heure_fin: dto.heureFin ? heureDate(dto.heureFin) : undefined,
      },
      include: { utilisateurs: true },
    });
    return this.toDto(creneau);
  }

  @Delete(':id')
  @Roles('admin', 'vie_scolaire')
  async remove(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const existant = await this.prisma.creneaux.findUnique({ where: { id } });
    if (!existant) {
      throw new NotFoundException('Créneau introuvable.');
    }
    await this.assertClasseDeEtablissement(existant.classe_id, user);
    await this.prisma.creneaux.delete({ where: { id } });
    return { ok: true };
  }

  @Get(':id')
  @Roles('enseignant')
  async findOne(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const creneau = await this.prisma.creneaux.findUnique({
      where: { id },
      include: { classes: true },
    });
    if (!creneau || creneau.enseignant_id !== user.userId) {
      throw new NotFoundException('Créneau introuvable.');
    }

    const nbPresencesAujourdhui = await this.prisma.presences.count({
      where: { classe_id: creneau.classe_id, date: new Date(todayIso()) },
    });

    return {
      id: creneau.id,
      matiere: creneau.matiere,
      libelle: creneau.libelle,
      heureDebut: creneau.heure_debut,
      heureFin: creneau.heure_fin,
      classe: { id: creneau.classes.id, nom: creneau.classes.nom, salle: creneau.classes.salle },
      appelFait: nbPresencesAujourdhui > 0,
    };
  }

  private toDto(c: {
    id: string;
    matiere: string;
    libelle: string;
    jour_semaine: number;
    heure_debut: Date;
    heure_fin: Date;
    utilisateurs: { id: string; nom_complet: string };
  }) {
    return {
      id: c.id,
      matiere: c.matiere,
      libelle: c.libelle,
      jourSemaine: c.jour_semaine,
      heureDebut: c.heure_debut,
      heureFin: c.heure_fin,
      enseignant: { id: c.utilisateurs.id, nomComplet: c.utilisateurs.nom_complet },
    };
  }

  private heureToHHMM(d: Date): string {
    return d.toISOString().slice(11, 16);
  }

  private assertPlageHoraireValide(heureDebut: string, heureFin: string): void {
    if (heureDate(heureDebut) >= heureDate(heureFin)) {
      throw new BadRequestException("L'heure de fin doit être après l'heure de début.");
    }
  }

  private async etablissementId(user: AuthenticatedUser): Promise<string> {
    const u = await this.prisma.utilisateurs.findUniqueOrThrow({ where: { id: user.userId } });
    return u.etablissement_id;
  }

  private async assertClasseDeEtablissement(classeId: string, user: AuthenticatedUser): Promise<void> {
    const etablissementId = await this.etablissementId(user);
    const classe = await this.prisma.classes.findUnique({
      where: { id: classeId },
      include: { annees_scolaires: true },
    });
    if (!classe || classe.annees_scolaires.etablissement_id !== etablissementId) {
      throw new BadRequestException('Classe invalide.');
    }
  }

  private async assertEnseignantDeEtablissement(enseignantId: string, user: AuthenticatedUser): Promise<void> {
    const etablissementId = await this.etablissementId(user);
    const enseignant = await this.prisma.utilisateurs.findUnique({ where: { id: enseignantId } });
    if (!enseignant || enseignant.etablissement_id !== etablissementId || enseignant.role !== 'enseignant') {
      throw new BadRequestException('Enseignant invalide.');
    }
  }
}
