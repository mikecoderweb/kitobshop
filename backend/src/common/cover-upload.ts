import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { join } from 'path';

export const UPLOADS_DIR = process.env.UPLOADS_DIR || join(process.cwd(), 'uploads');

/** Kengaytma foydalanuvchi bergan nomdan olinmaydi: aks holda "x.html" fayli /uploads orqali sahifa bo'lib ochiladi */
const EXT_BY_MIME: Record<string, string> = { 'image/png': '.png', 'image/webp': '.webp' };

/** Muqova rasmi: faqat jpg/png/webp, 5 MB gacha */
export const coverUpload = {
  storage: diskStorage({
    destination: (_req, _file, cb) => {
      const dir = join(UPLOADS_DIR, 'covers');
      mkdirSync(dir, { recursive: true });
      cb(null, dir);
    },
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${EXT_BY_MIME[file.mimetype] ?? '.jpg'}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) =>
    /^image\/(jpeg|png|webp)$/.test(file.mimetype)
      ? cb(null, true)
      : cb(new BadRequestException('Faqat jpg, png yoki webp rasm yuklang'), false),
};
