import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { join } from 'path';
import { UPLOADS_DIR } from './cover-upload';

/** Ruxsat etilgan MIME turi → fayl kengaytmasi. Kengaytma foydalanuvchi nomidan emas, MIME'dan olinadi. */
const EXT_BY_MIME: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

/** Faqat jpg/png/webp, standart 5 MB; fayl nomi UUID, papka UPLOADS_DIR/<subdir> */
export function imageUpload(subdir: string, maxBytes = 5 * 1024 * 1024) {
  return {
    storage: diskStorage({
      destination: (_req, _file, cb) => {
        const dir = join(UPLOADS_DIR, subdir);
        mkdirSync(dir, { recursive: true });
        cb(null, dir);
      },
      filename: (_req, file, cb) => cb(null, `${randomUUID()}${EXT_BY_MIME[file.mimetype]}`),
    }),
    limits: { fileSize: maxBytes },
    fileFilter: (_req, file, cb) =>
      EXT_BY_MIME[file.mimetype]
        ? cb(null, true)
        : cb(new BadRequestException('Faqat jpg, png yoki webp rasm yuklang'), false),
  };
}
