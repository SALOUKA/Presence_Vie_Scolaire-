import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './common/guards/roles.guard';
import { ClassesModule } from './classes/classes.module';
import { ElevesModule } from './eleves/eleves.module';
import { PresencesModule } from './presences/presences.module';
import { JustificatifsModule } from './justificatifs/justificatifs.module';
import { AutorisationsSortieModule } from './autorisations-sortie/autorisations-sortie.module';
import { ParentsModule } from './parents/parents.module';
import { RapportsModule } from './rapports/rapports.module';
import { EtablissementModule } from './etablissement/etablissement.module';
import { CreneauxModule } from './creneaux/creneaux.module';
import { ParentEspaceModule } from './parent-espace/parent-espace.module';
import { MailModule } from './mail/mail.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AnneesScolairesModule } from './annees-scolaires/annees-scolaires.module';
import { AdminAuthModule } from './admin-auth/admin-auth.module';
import { AdminModule } from './admin/admin.module';

@Module({
  imports: [
    PrismaModule,
    MailModule,
    NotificationsModule,
    AuthModule,
    ClassesModule,
    ElevesModule,
    PresencesModule,
    JustificatifsModule,
    AutorisationsSortieModule,
    ParentsModule,
    RapportsModule,
    EtablissementModule,
    CreneauxModule,
    ParentEspaceModule,
    AnneesScolairesModule,
    AdminAuthModule,
    AdminModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
