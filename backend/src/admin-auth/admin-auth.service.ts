import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminAuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async validateSuperAdmin(email: string, password: string) {
    const superAdmin = await this.prisma.super_admins.findUnique({ where: { email } });
    if (!superAdmin || !superAdmin.actif) {
      return null;
    }
    const passwordMatches = await bcrypt.compare(password, superAdmin.mot_de_passe_hash);
    if (!passwordMatches) {
      return null;
    }
    const { mot_de_passe_hash: _hash, ...safe } = superAdmin;
    return safe;
  }

  async login(superAdmin: { id: string; email: string }) {
    const payload = { sub: superAdmin.id, role: 'super_admin', email: superAdmin.email };
    return {
      access_token: await this.jwt.signAsync(payload),
      superAdmin: await this.prisma.super_admins.findUnique({
        where: { id: superAdmin.id },
        select: { id: true, nom_complet: true, email: true, actif: true },
      }),
    };
  }

  async me(superAdminId: string) {
    return this.prisma.super_admins.findUnique({
      where: { id: superAdminId },
      select: { id: true, nom_complet: true, email: true, actif: true },
    });
  }
}
