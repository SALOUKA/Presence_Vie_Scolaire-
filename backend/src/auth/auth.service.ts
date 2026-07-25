import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { RegisterWithCodeDto } from './dto/register-with-code.dto';

const RESET_PASSWORD_PURPOSE = 'password-reset';
const RESET_PASSWORD_EXPIRES_IN = '30m';

const SAFE_USER_SELECT = {
  id: true,
  etablissement_id: true,
  role: true,
  nom_complet: true,
  email: true,
  telephone: true,
  fonction: true,
  actif: true,
  deux_facteurs_active: true,
} as const;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

  async validateUser(email: string, password: string) {
    const user = await this.prisma.utilisateurs.findUnique({ where: { email } });
    if (!user || !user.actif) {
      return null;
    }
    const passwordMatches = await bcrypt.compare(password, user.mot_de_passe_hash);
    if (!passwordMatches) {
      return null;
    }
    const { mot_de_passe_hash: _hash, deux_facteurs_secret: _secret, ...safeUser } = user;
    return safeUser;
  }

  async login(user: { id: string; role: string; email: string }) {
    const payload = { sub: user.id, role: user.role, email: user.email };
    return {
      access_token: await this.jwt.signAsync(payload),
      user: await this.prisma.utilisateurs.findUnique({ where: { id: user.id }, select: SAFE_USER_SELECT }),
    };
  }

  async me(userId: string) {
    return this.prisma.utilisateurs.findUnique({ where: { id: userId }, select: SAFE_USER_SELECT });
  }

  async registerWithCode(dto: RegisterWithCodeDto) {
    const invitation = await this.prisma.codes_invitation.findUnique({ where: { code: dto.code } });
    if (!invitation) {
      throw new BadRequestException("Code d'invitation invalide.");
    }
    if (invitation.utilise_par) {
      throw new BadRequestException("Ce code d'invitation a déjà été utilisé.");
    }
    if (invitation.date_expiration && invitation.date_expiration < new Date()) {
      throw new BadRequestException("Ce code d'invitation a expiré.");
    }

    const eleve = await this.prisma.eleves.findUnique({
      where: { id: invitation.eleve_id },
      include: { classes: { include: { annees_scolaires: true } } },
    });
    if (!eleve) {
      throw new BadRequestException('Élève introuvable pour ce code.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.utilisateurs.create({
      data: {
        etablissement_id: eleve.classes.annees_scolaires.etablissement_id,
        role: 'parent',
        nom_complet: dto.nomComplet,
        email: dto.email,
        telephone: dto.telephone,
        mot_de_passe_hash: passwordHash,
      },
    });

    await this.prisma.parents_eleves.create({
      data: { parent_id: user.id, eleve_id: eleve.id, type_garde: 'unique' },
    });

    await this.prisma.codes_invitation.update({
      where: { id: invitation.id },
      data: { utilise_par: user.id, date_utilisation: new Date() },
    });

    return this.login({ id: user.id, role: user.role, email: user.email });
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.utilisateurs.findUnique({ where: { email } });
    // On ne révèle jamais si l'email existe ou non : réponse identique dans tous les cas.
    if (!user || !user.actif) {
      return;
    }

    const token = await this.jwt.signAsync(
      { sub: user.id, purpose: RESET_PASSWORD_PURPOSE },
      { expiresIn: RESET_PASSWORD_EXPIRES_IN },
    );

    const baseUrl = user.role === 'parent' ? (process.env.PARENT_FRONTEND_URL ?? 'http://localhost:4201') : (process.env.FRONTEND_URL ?? 'http://localhost:4200');
    const lien = `${baseUrl}/reinitialiser-mot-de-passe?token=${token}`;

    await this.mail.sendMail(
      user.email,
      'Présence & Vie Scolaire — Réinitialisation de votre mot de passe',
      `<p>Bonjour ${user.nom_complet},</p>
       <p>Une demande de réinitialisation de mot de passe a été effectuée pour votre compte.</p>
       <p><a href="${lien}">Cliquez ici pour choisir un nouveau mot de passe</a> (lien valable 30 minutes).</p>
       <p>Si vous n'êtes pas à l'origine de cette demande, vous pouvez ignorer cet email.</p>`,
    );
  }

  async resetPassword(token: string, nouveauMotDePasse: string): Promise<void> {
    let payload: { sub: string; purpose: string };
    try {
      payload = await this.jwt.verifyAsync(token);
    } catch {
      throw new BadRequestException('Ce lien de réinitialisation est invalide ou a expiré.');
    }
    if (payload.purpose !== RESET_PASSWORD_PURPOSE) {
      throw new BadRequestException('Ce lien de réinitialisation est invalide ou a expiré.');
    }

    const passwordHash = await bcrypt.hash(nouveauMotDePasse, 10);
    await this.prisma.utilisateurs.update({
      where: { id: payload.sub },
      data: { mot_de_passe_hash: passwordHash },
    });
  }
}
