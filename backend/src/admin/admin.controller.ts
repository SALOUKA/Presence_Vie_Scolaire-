import { BadRequestException, Body, Controller, Get, Post } from '@nestjs/common';
import { ArrayMinSize, IsArray, IsDateString, IsEmail, IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import * as bcrypt from 'bcrypt';
import { Prisma } from '../../generated/prisma/client.js';
import { Roles } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

class CreateEtablissementDto {
  @IsString()
  @MinLength(1)
  nom!: string;

  @IsOptional()
  @IsString()
  adresse?: string;

  @IsString()
  @MinLength(1)
  anneeScolaireLibelle!: string;

  @IsDateString()
  anneeScolaireDateDebut!: string;

  @IsDateString()
  anneeScolaireDateFin!: string;

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  niveaux!: string[];

  @IsString()
  @MinLength(1)
  adminNomComplet!: string;

  @IsEmail()
  adminEmail!: string;

  @IsIn(['admin', 'vie_scolaire'])
  adminRole!: 'admin' | 'vie_scolaire';

  @IsString()
  @MinLength(6)
  adminPassword!: string;
}

@Controller('admin')
@Roles('super_admin')
export class AdminController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('etablissements')
  async findAll() {
    const etablissements = await this.prisma.etablissements.findMany({
      include: {
        annees_scolaires: true,
        niveaux: true,
        utilisateurs: { where: { role: { not: 'parent' } } },
      },
      orderBy: { date_creation: 'desc' },
    });

    return etablissements.map((e) => ({
      id: e.id,
      nom: e.nom,
      adresse: e.adresse,
      anneeScolaire: e.annees_scolaires?.libelle ?? null,
      nbNiveaux: e.niveaux.length,
      nbPersonnel: e.utilisateurs.length,
      dateCreation: e.date_creation,
    }));
  }

  @Post('etablissements')
  async create(@Body() dto: CreateEtablissementDto) {
    if (new Date(dto.anneeScolaireDateDebut) >= new Date(dto.anneeScolaireDateFin)) {
      throw new BadRequestException("La date de fin de l'année scolaire doit être après la date de début.");
    }

    try {
      const etablissement = await this.prisma.$transaction(async (tx) => {
        const etab = await tx.etablissements.create({
          data: { nom: dto.nom, adresse: dto.adresse },
        });

        await tx.annees_scolaires.create({
          data: {
            etablissement_id: etab.id,
            libelle: dto.anneeScolaireLibelle,
            date_debut: new Date(dto.anneeScolaireDateDebut),
            date_fin: new Date(dto.anneeScolaireDateFin),
            est_courante: true,
          },
        });

        await tx.niveaux.createMany({
          data: dto.niveaux.map((nom, index) => ({
            etablissement_id: etab.id,
            nom,
            ordre_affichage: index + 1,
          })),
        });

        const motDePasseHash = await bcrypt.hash(dto.adminPassword, 10);
        const premierCompte = await tx.utilisateurs.create({
          data: {
            etablissement_id: etab.id,
            role: dto.adminRole,
            nom_complet: dto.adminNomComplet,
            email: dto.adminEmail,
            mot_de_passe_hash: motDePasseHash,
          },
        });

        return { etab, premierCompte };
      });

      return {
        id: etablissement.etab.id,
        nom: etablissement.etab.nom,
        premierCompte: {
          nomComplet: etablissement.premierCompte.nom_complet,
          email: etablissement.premierCompte.email,
          role: etablissement.premierCompte.role,
        },
      };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new BadRequestException("Un compte avec cet email existe déjà, ou une année scolaire de même libellé existe déjà pour cet établissement.");
      }
      throw err;
    }
  }
}
