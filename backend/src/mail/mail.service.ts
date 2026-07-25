import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService implements OnModuleInit {
  private readonly logger = new Logger(MailService.name);
  private transporter!: nodemailer.Transporter;
  private fromAddress = 'no-reply@presence-vie-scolaire.fr';

  async onModuleInit() {
    if (process.env.SMTP_HOST) {
      this.transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT ?? 587),
        secure: process.env.SMTP_SECURE === 'true',
        auth: process.env.SMTP_USER
          ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
          : undefined,
      });
      this.fromAddress = process.env.SMTP_FROM ?? this.fromAddress;
      this.logger.log(`Mail transport configuré via SMTP_HOST=${process.env.SMTP_HOST}`);
      return;
    }

    // Pas de SMTP configuré : on utilise un compte de test Ethereal
    // (aucun email réel envoyé, mais on peut prévisualiser chaque envoi
    // via l'URL loggée). A remplacer par un vrai SMTP en production
    // (variables SMTP_HOST / SMTP_PORT / SMTP_USER / SMTP_PASS / SMTP_FROM).
    const testAccount = await nodemailer.createTestAccount();
    this.transporter = nodemailer.createTransport({
      host: testAccount.smtp.host,
      port: testAccount.smtp.port,
      secure: testAccount.smtp.secure,
      auth: { user: testAccount.user, pass: testAccount.pass },
    });
    this.fromAddress = testAccount.user;
    this.logger.warn(
      'Aucun SMTP_HOST configuré — utilisation d\'un compte de test Ethereal (emails non réellement délivrés, prévisualisables via le lien loggé pour chaque envoi).',
    );
  }

  async sendMail(to: string, subject: string, html: string): Promise<void> {
    const info = await this.transporter.sendMail({
      from: `"Présence & Vie Scolaire" <${this.fromAddress}>`,
      to,
      subject,
      html,
    });

    const previewUrl = nodemailer.getTestMessageUrl(info);
    if (previewUrl) {
      this.logger.log(`Email envoyé à ${to} — aperçu : ${previewUrl}`);
    } else {
      this.logger.log(`Email envoyé à ${to} (messageId=${info.messageId})`);
    }
  }
}
