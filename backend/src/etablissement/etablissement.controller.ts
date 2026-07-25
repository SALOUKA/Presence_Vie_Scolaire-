import { BadRequestException, Body, Controller, Get, Param, Patch, Post, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsBoolean, IsIn, IsOptional, IsString, MinLength } from 'class-validator';
import * as bcrypt from 'bcrypt';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { multerOptionsFor, publicUrlFor } from '../uploads/multer-storage';
import { Prisma } from '../../generated/prisma/client.js';

class UpdateEtablissementDto {
  @IsOptional()
  @IsString()
  nom?: string;

  @IsOptional()
  @IsString()
  adresse?: string;
}

class CreateStaffDto {
  @IsString()
  @MinLength(1)
  nomComplet!: string;

  @IsString()
  email!: string;

  @IsIn(['enseignant', 'vie_scolaire'])
  role!: 'enseignant' | 'vie_scolaire';

  @IsOptional()
  @IsString()
  fonction?: string;

  @IsString()
  @MinLength(6)
  password!: string;
}

class UpdateStaffDto {
  @IsBoolean()
  actif!: boolean;
}

@Controller('etablissement')
export class EtablissementController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Roles('admin', 'vie_scolaire', 'enseignant')
  async get(@CurrentUser() user: AuthenticatedUser) {
    const utilisateur = await this.prisma.utilisateurs.findUniqueOrThrow({ where: { id: user.userId } });
    const etablissement = await this.prisma.etablissements.findUniqueOrThrow({
      where: { id: utilisateur.etablissement_id },
      include: { annees_scolaires: true, niveaux: { orderBy: { ordre_affichage: 'asc' } } },
    });

    return {
      id: etablissement.id,
      nom: etablissement.nom,
      adresse: etablissement.adresse,
      logoUrl: etablissement.logo_url,
      anneeScolaire: etablissement.annees_scolaires?.libelle ?? null,
      niveaux: etablissement.niveaux.map((n) => n.nom),
    };
  }

  @Patch()
  @Roles('admin')
  async update(@Body() dto: UpdateEtablissementDto, @CurrentUser() user: AuthenticatedUser) {
    const utilisateur = await this.prisma.utilisateurs.findUniqueOrThrow({ where: { id: user.userId } });
    return this.prisma.etablissements.update({
      where: { id: utilisateur.etablissement_id },
      data: { nom: dto.nom, adresse: dto.adresse },
    });
  }

  @Post('logo')
  @Roles('admin')
  @UseInterceptors(FileInterceptor('logo', multerOptionsFor('logos')))
  async uploadLogo(@CurrentUser() user: AuthenticatedUser, @UploadedFile() fichier?: Express.Multer.File) {
    if (!fichier) {
      throw new BadRequestException('Aucun fichier reçu.');
    }
    const utilisateur = await this.prisma.utilisateurs.findUniqueOrThrow({ where: { id: user.userId } });
    const logoUrl = publicUrlFor('logos', fichier.filename);
    await this.prisma.etablissements.update({
      where: { id: utilisateur.etablissement_id },
      data: { logo_url: logoUrl },
    });
    return { logoUrl };
  }

  @Get('utilisateurs')
  @Roles('admin', 'vie_scolaire')
  async utilisateurs(@CurrentUser() user: AuthenticatedUser) {
    const current = await this.prisma.utilisateurs.findUniqueOrThrow({ where: { id: user.userId } });
    const staff = await this.prisma.utilisateurs.findMany({
      where: { etablissement_id: current.etablissement_id, role: { not: 'parent' } },
      orderBy: { nom_complet: 'asc' },
    });

    return staff.map((u) => ({
      id: u.id,
      nomComplet: u.nom_complet,
      email: u.email,
      role: u.role,
      actif: u.actif,
      deuxFacteursActive: u.deux_facteurs_active,
    }));
  }

  @Post('utilisateurs')
  @Roles('admin', 'vie_scolaire')
  async creerUtilisateur(@Body() dto: CreateStaffDto, @CurrentUser() user: AuthenticatedUser) {
    const etablissementId = await this.etablissementIdOf(user);
    const motDePasseHash = await bcrypt.hash(dto.password, 10);

    try {
      const utilisateur = await this.prisma.utilisateurs.create({
        data: {
          etablissement_id: etablissementId,
          role: dto.role,
          nom_complet: dto.nomComplet,
          email: dto.email,
          fonction: dto.fonction,
          mot_de_passe_hash: motDePasseHash,
        },
      });
      return {
        id: utilisateur.id,
        nomComplet: utilisateur.nom_complet,
        email: utilisateur.email,
        role: utilisateur.role,
        actif: utilisateur.actif,
        deuxFacteursActive: utilisateur.deux_facteurs_active,
      };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new BadRequestException('Un compte avec cet email existe déjà.');
      }
      throw err;
    }
  }

  @Patch('utilisateurs/:id')
  @Roles('admin', 'vie_scolaire')
  async modifierUtilisateur(@Param('id') id: string, @Body() dto: UpdateStaffDto, @CurrentUser() user: AuthenticatedUser) {
    const etablissementId = await this.etablissementIdOf(user);
    const cible = await this.prisma.utilisateurs.findUnique({ where: { id } });
    if (!cible || cible.etablissement_id !== etablissementId || cible.role === 'parent') {
      throw new BadRequestException('Utilisateur invalide.');
    }

    const updated = await this.prisma.utilisateurs.update({ where: { id }, data: { actif: dto.actif } });
    return {
      id: updated.id,
      nomComplet: updated.nom_complet,
      email: updated.email,
      role: updated.role,
      actif: updated.actif,
      deuxFacteursActive: updated.deux_facteurs_active,
    };
  }

  private async etablissementIdOf(user: AuthenticatedUser): Promise<string> {
    const u = await this.prisma.utilisateurs.findUniqueOrThrow({ where: { id: user.userId } });
    return u.etablissement_id;
  }
}
