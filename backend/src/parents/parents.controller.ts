import { Controller, Get } from '@nestjs/common';
import { Roles } from '../common/decorators/roles.decorator';
import { PrismaService } from '../prisma/prisma.service';

@Controller('parents')
export class ParentsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @Roles('admin', 'vie_scolaire')
  async findAll() {
    const parents = await this.prisma.utilisateurs.findMany({
      where: { role: 'parent' },
      include: { parents_eleves: { include: { eleves: true } } },
      orderBy: { nom_complet: 'asc' },
    });

    return parents.map((p) => ({
      id: p.id,
      nomComplet: p.nom_complet,
      email: p.email,
      telephone: p.telephone,
      enfants: p.parents_eleves.map((pe) => ({
        id: pe.eleves.id,
        nomComplet: `${pe.eleves.prenom} ${pe.eleves.nom}`,
        typeGarde: pe.type_garde,
      })),
    }));
  }
}
