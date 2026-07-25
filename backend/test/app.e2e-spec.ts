import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { PrismaService } from './../src/prisma/prisma.service';
import { MailService } from './../src/mail/mail.service';

/**
 * Test e2e câblé sur le vrai graphe de modules (AppModule) — guards globaux
 * (JwtAuthGuard, RolesGuard), stratégie JWT et routing HTTP réels compris —
 * mais avec PrismaService et MailService remplacés par des doublures en
 * mémoire. Le vrai client Prisma 7 nécessite son moteur WASM (dynamic
 * import), incompatible avec le runtime CJS de Jest ; le remplacer évite
 * ce problème tout en gardant le test honnête sur tout ce qui l'entoure
 * (auth, RBAC, validation, sérialisation JSON).
 */
describe('AppModule (e2e)', () => {
  let app: INestApplication<App>;

  const enseignant = {
    id: 'user-enseignant-1',
    etablissement_id: 'etab-1',
    role: 'enseignant',
    nom_complet: 'Sarah Dubois',
    email: 's.dubois@college-demo.fr',
    telephone: null,
    fonction: 'Professeure de Français',
    actif: true,
    deux_facteurs_active: false,
    mot_de_passe_hash: bcrypt.hashSync('demodemo', 4),
    deux_facteurs_secret: null,
  };

  const prismaStub = {
    utilisateurs: {
      findUnique: jest.fn(),
    },
    eleves: {
      findMany: jest.fn().mockResolvedValue([]),
    },
    presences: {
      findMany: jest.fn().mockResolvedValue([]),
    },
  };

  const mailStub = {
    sendMail: jest.fn().mockResolvedValue(undefined),
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaStub)
      .overrideProvider(MailService)
      .useValue(mailStub)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.setGlobalPrefix('api');
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /api est public et répond sans authentification', () => {
    return request(app.getHttpServer()).get('/api').expect(200).expect('Hello World!');
  });

  it('refuse une route protégée sans jeton JWT (401)', () => {
    return request(app.getHttpServer()).get('/api/presences/classe/classe-1').expect(401);
  });

  it('refuse un jeton invalide (401)', () => {
    return request(app.getHttpServer())
      .get('/api/presences/classe/classe-1')
      .set('Authorization', 'Bearer un-jeton-invalide')
      .expect(401);
  });

  describe("une fois connecté en tant qu'enseignant", () => {
    let token: string;

    beforeAll(async () => {
      prismaStub.utilisateurs.findUnique.mockResolvedValue(enseignant);

      const res = await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: enseignant.email, password: 'demodemo' })
        .expect(200);

      expect(res.body.access_token).toEqual(expect.any(String));
      token = res.body.access_token;
    });

    it('rejette une connexion avec un mauvais mot de passe (401)', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login')
        .send({ email: enseignant.email, password: 'mauvais-mot-de-passe' })
        .expect(401);
    });

    it('autorise l’accès à une route ouverte au rôle enseignant', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/presences/classe/classe-1')
        .set('Authorization', `Bearer ${token}`)
        .expect(200);

      expect(res.body).toEqual([]);
    });

    it("refuse l'accès à une route réservée à la vie scolaire / admin (403)", async () => {
      await request(app.getHttpServer())
        .get('/api/presences/resume')
        .set('Authorization', `Bearer ${token}`)
        .expect(403);
    });
  });
});
