import { BadRequestException, Body, Controller, Get, NotFoundException, Param, Post, Query, UploadedFile, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IsDateString, IsOptional, IsString, MinLength } from 'class-validator';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { Prisma } from '../../generated/prisma/client.js';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { AuthenticatedUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { memoryMulterOptions } from '../uploads/multer-storage';

class CreateEleveDto {
  @IsString()
  @MinLength(1)
  prenom!: string;

  @IsString()
  @MinLength(1)
  nom!: string;

  @IsString()
  classeId!: string;

  @IsDateString()
  dateNaissance!: string;

  @IsOptional()
  @IsString()
  parentNom?: string;
}

const ALPHABET_CODE = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans caractères ambigus (0/O, 1/I/L)
const DUREE_VALIDITE_CODE_MS = 7 * 24 * 60 * 60 * 1000;

function genererCode(): string {
  let code = '';
  for (let i = 0; i < 8; i++) {
    code += ALPHABET_CODE[randomBytes(1)[0] % ALPHABET_CODE.length];
  }
  return code;
}

@Controller('eleves')
export class ElevesController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Roles('admin', 'vie_scolaire', 'enseignant')
  async findAll(@Query('classeId') classeId?: string, @Query('recherche') recherche?: string) {
    const eleves = await this.prisma.eleves.findMany({
      where: {
        classe_id: classeId ?? undefined,
        ...(recherche
          ? {
              OR: [
                { prenom: { contains: recherche, mode: 'insensitive' } },
                { nom: { contains: recherche, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        classes: true,
        parents_eleves: { include: { utilisateurs: true } },
      },
      orderBy: [{ nom: 'asc' }, { prenom: 'asc' }],
    });

    return eleves.map((e) => this.toListDto(e));
  }

  @Post()
  @Roles('admin', 'vie_scolaire')
  async create(@Body() dto: CreateEleveDto, @CurrentUser() user: AuthenticatedUser) {
    const eleve = await this.prisma.eleves.create({
      data: {
        classe_id: dto.classeId,
        prenom: dto.prenom,
        nom: dto.nom,
        date_naissance: new Date(dto.dateNaissance),
        couleur_avatar_index: await this.prisma.eleves.count(),
      },
    });

    if (dto.parentNom) {
      const utilisateur = await this.prisma.utilisateurs.findUniqueOrThrow({ where: { id: user.userId } });
      const slug = dto.parentNom
        .toLowerCase()
        .replace(/[^a-z\s]/g, '')
        .trim()
        .replace(/\s+/g, '.');
      const email = `${slug}.${randomBytes(3).toString('hex')}@famille-mail.fr`;
      const passwordHash = await bcrypt.hash(randomBytes(16).toString('hex'), 10);

      const parent = await this.prisma.utilisateurs.create({
        data: {
          etablissement_id: utilisateur.etablissement_id,
          role: 'parent',
          nom_complet: dto.parentNom,
          email,
          mot_de_passe_hash: passwordHash,
        },
      });

      await this.prisma.parents_eleves.create({
        data: { parent_id: parent.id, eleve_id: eleve.id, type_garde: 'unique' },
      });
    }

    return this.findOne(eleve.id);
  }

  @Post('import')
  @Roles('admin', 'vie_scolaire')
  @UseInterceptors(FileInterceptor('fichier', memoryMulterOptions()))
  async importer(@UploadedFile() fichier: Express.Multer.File | undefined, @CurrentUser() user: AuthenticatedUser) {
    if (!fichier) {
      throw new BadRequestException('Aucun fichier reçu.');
    }

    const utilisateur = await this.prisma.utilisateurs.findUniqueOrThrow({ where: { id: user.userId } });
    const classes = await this.prisma.classes.findMany({
      where: { annees_scolaires: { etablissement_id: utilisateur.etablissement_id } },
    });
    const classeParNom = new Map(classes.map((c) => [c.nom.trim().toLowerCase(), c]));

    const lignes = fichier.buffer
      .toString('utf-8')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length > 0);
    const lignesDeDonnees = lignes.slice(1); // la première ligne est toujours traitée comme un en-tête

    let crees = 0;
    const erreurs: string[] = [];
    let compteurCouleur = await this.prisma.eleves.count();

    for (let i = 0; i < lignesDeDonnees.length; i++) {
      const numeroLigne = i + 2; // +1 pour l'en-tête, +1 pour l'indexation à partir de 1
      const colonnes = lignesDeDonnees[i].split(/[,;]/).map((c) => c.trim());
      const [prenom, nom, dateNaissance, nomClasse] = colonnes;

      if (!prenom || !nom || !dateNaissance || !nomClasse) {
        erreurs.push(`Ligne ${numeroLigne} : colonnes manquantes (attendu : prénom, nom, date de naissance, classe).`);
        continue;
      }
      const classe = classeParNom.get(nomClasse.trim().toLowerCase());
      if (!classe) {
        erreurs.push(`Ligne ${numeroLigne} : classe "${nomClasse}" introuvable.`);
        continue;
      }
      if (Number.isNaN(new Date(dateNaissance).getTime())) {
        erreurs.push(`Ligne ${numeroLigne} : date de naissance "${dateNaissance}" invalide (format attendu : AAAA-MM-JJ).`);
        continue;
      }

      await this.prisma.eleves.create({
        data: {
          classe_id: classe.id,
          prenom,
          nom,
          date_naissance: new Date(dateNaissance),
          couleur_avatar_index: compteurCouleur++,
        },
      });
      crees++;
    }

    return { crees, erreurs };
  }

  @Post(':id/code-invitation')
  @Roles('admin', 'vie_scolaire')
  async creerCodeInvitation(@Param('id') id: string, @CurrentUser() user: AuthenticatedUser) {
    const eleve = await this.prisma.eleves.findUnique({ where: { id } });
    if (!eleve) {
      throw new NotFoundException('Élève introuvable.');
    }

    const dateExpiration = new Date(Date.now() + DUREE_VALIDITE_CODE_MS);

    // Très faible probabilité de collision (8 caractères, alphabet de 32) ;
    // on retente avec un nouveau code au cas où plutôt que d'échouer.
    for (let tentative = 0; tentative < 5; tentative++) {
      try {
        const invitation = await this.prisma.codes_invitation.create({
          data: {
            code: genererCode(),
            eleve_id: id,
            cree_par: user.userId,
            date_expiration: dateExpiration,
          },
        });
        return {
          code: invitation.code,
          dateExpiration: invitation.date_expiration,
          eleve: { id: eleve.id, prenom: eleve.prenom, nom: eleve.nom },
        };
      } catch (err) {
        if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
          continue;
        }
        throw err;
      }
    }
    throw new Error("Impossible de générer un code d'invitation unique, réessayez.");
  }

  @Get(':id')
  @Roles('admin', 'vie_scolaire', 'enseignant')
  async findOne(@Param('id') id: string) {
    const eleve = await this.prisma.eleves.findUnique({
      where: { id },
      include: {
        classes: { include: { utilisateurs: true } },
        parents_eleves: { include: { utilisateurs: true } },
      },
    });
    if (!eleve) {
      throw new NotFoundException('Élève introuvable.');
    }

    const historique = await this.prisma.presences.findMany({
      where: { eleve_id: id },
      orderBy: { date: 'desc' },
      take: 15,
    });

    const tousPresences = await this.prisma.presences.findMany({ where: { eleve_id: id } });
    const tauxPresence = tousPresences.length
      ? Math.round((tousPresences.filter((p) => p.statut === 'present').length / tousPresences.length) * 100)
      : 0;

    return {
      ...this.toListDto(eleve),
      enseignantPrincipal: eleve.classes.utilisateurs?.nom_complet ?? null,
      salle: eleve.classes.salle,
      tauxPresence,
      historique: historique.map((h) => ({
        id: h.id,
        date: h.date,
        statut: h.statut,
        motif: h.motif,
      })),
    };
  }

  private toListDto(e: any) {
    return {
      id: e.id,
      prenom: e.prenom,
      nom: e.nom,
      dateNaissance: e.date_naissance,
      couleurAvatarIndex: e.couleur_avatar_index,
      classe: { id: e.classes.id, nom: e.classes.nom },
      parents: e.parents_eleves.map((pe: any) => ({
        id: pe.utilisateurs.id,
        nomComplet: pe.utilisateurs.nom_complet,
        email: pe.utilisateurs.email,
        telephone: pe.utilisateurs.telephone,
        typeGarde: pe.type_garde,
      })),
    };
  }
}
