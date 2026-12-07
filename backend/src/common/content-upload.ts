import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { diskStorage } from 'multer';
import { extname, join } from 'path';

/**
 * Raqamli kitob fayllari (e-kitob PDF, audiokitob) — ochiq /uploads ichida EMAS,
 * alohida papkada saqlanadi va faqat ruxsat bilan beriladi.
 */
export const CONTENT_DIR = process.env.CONTENT_DIR || join(process.cwd(), 'content');

/** format bo'yicha ruxsat etilgan kengaytma va MIME turlari */
export const CONTENT_RULES: Record<'ebook' | 'audiobook' | 'interactive', { ext: string[]; mime: RegExp }> = {
  ebook: { ext: ['.pdf'], mime: /^application\/pdf$/ },
  audiobook: { ext: ['.mp3', '.m4a', '.ogg'], mime: /^(audio\/(mpeg|mp4|x-m4a|ogg)|application\/ogg)$/ },
  interactive: { ext: ['.html'], mime: /^text\/html$/ },
};

export const contentUpload = {
  storage: diskStorage({
    destination: (_req, _file, cb) => {
      mkdirSync(CONTENT_DIR, { recursive: true });
      cb(null, CONTENT_DIR);
    },
    filename: (_req, file, cb) => cb(null, `${randomUUID()}${extname(file.originalname).toLowerCase()}`),
  }),
  limits: { fileSize: 300 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = Object.values(CONTENT_RULES).some((r) => r.mime.test(file.mimetype) && r.ext.includes(extname(file.originalname).toLowerCase()));
    return ok
      ? cb(null, true)
      : cb(new BadRequestException('Faqat PDF (e-book), MP3/M4A/OGG (audiokitob) yoki HTML (interaktiv) fayl yuklang'), false);
  },
};
