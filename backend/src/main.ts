import 'dotenv/config';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'node:path';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Autorise n'importe quel port en localhost/127.0.0.1 (les ports des apps front peuvent
  // varier selon ce qui est déjà occupé), plus les origines explicitement listées dans
  // CORS_ORIGINS (utile pour un domaine de production par exemple).
  const corsOriginsSupplementaires = (process.env.CORS_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean);
  const LOCALHOST_REGEX = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
  app.enableCors({
    origin: (origin, callback) => {
      if (!origin || LOCALHOST_REGEX.test(origin) || corsOriginsSupplementaires.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`Origine non autorisée par CORS : ${origin}`), false);
    },
    credentials: true,
  });

  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
  app.useStaticAssets(join(__dirname, '..', 'uploads'), { prefix: '/uploads' });
  app.setGlobalPrefix('api');

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
