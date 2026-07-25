import { diskStorage, memoryStorage } from 'multer';
import { randomBytes } from 'node:crypto';
import { extname, join } from 'node:path';
import type { MulterOptions } from '@nestjs/platform-express/multer/interfaces/multer-options.interface';

const UPLOADS_ROOT = join(__dirname, '..', '..', 'uploads');

export function multerOptionsFor(subdir: string): MulterOptions {
  return {
    storage: diskStorage({
      destination: join(UPLOADS_ROOT, subdir),
      filename: (_req, file, cb) => {
        const unique = randomBytes(8).toString('hex');
        cb(null, `${unique}${extname(file.originalname)}`);
      },
    }),
    limits: { fileSize: 10 * 1024 * 1024 }, // 10 Mo
  };
}

// Pour les fichiers traités en mémoire (parsés puis jetés), sans jamais toucher le disque.
export function memoryMulterOptions(): MulterOptions {
  return {
    storage: memoryStorage(),
    limits: { fileSize: 5 * 1024 * 1024 }, // 5 Mo
  };
}

export function publicUrlFor(subdir: string, filename: string): string {
  return `/uploads/${subdir}/${filename}`;
}
