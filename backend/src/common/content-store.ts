import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { Response } from 'express';
import { existsSync } from 'fs';
import { extname } from 'path';
import { Readable } from 'stream';

/**
 * Raqamli kitob fayllarini bulutdan (Cloudflare R2, S3-mos) berish.
 * Faqat R2_* o'zgaruvchilari berilganda va fayl diskda YO'Q bo'lsa ishlaydi;
 * aks holda eski usul (diskdan sendFile) o'zgarmaydi.
 */
const MIME: Record<string, string> = { '.pdf': 'application/pdf', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.html': 'text/html; charset=utf-8' };

export function r2Configured(env: NodeJS.ProcessEnv = process.env): boolean {
  return !!(env.R2_ENDPOINT && env.R2_BUCKET && env.R2_ACCESS_KEY_ID && env.R2_SECRET_ACCESS_KEY);
}

/** Fayl nomi faqat UUID + kengaytma bo'lishi kerak (yo'l almashtirish hujumlariga qarshi) */
export function safeKey(name: string): boolean {
  return /^[A-Za-z0-9][A-Za-z0-9._-]{0,150}$/.test(name) && !name.includes('..');
}

let client: S3Client | null = null;
function s3(): S3Client {
  return (client ??= new S3Client({
    region: process.env.R2_REGION || 'auto', // R2: 'auto'; Backblaze B2: masalan 'us-east-005'
    endpoint: process.env.R2_ENDPOINT,
    // Yangi SDK default'da qo'shimcha checksum yuboradi — B2/R2 ba'zan rad etadi
    requestChecksumCalculation: 'WHEN_REQUIRED',
    responseChecksumValidation: 'WHEN_REQUIRED',
    credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID!, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY! },
  }));
}

/** Diskda bor bo'lsa 'disk', aks holda R2 sozlangan bo'lsa 'r2', bo'lmasa 'missing' */
export function whereIs(path: string, key: string, env: NodeJS.ProcessEnv = process.env): 'disk' | 'r2' | 'missing' {
  if (existsSync(path)) return 'disk';
  return r2Configured(env) && safeKey(key) ? 'r2' : 'missing';
}

/** R2'dagi faylni brauzerga oqim qiladi (Range — audio/PDF'ni surish uchun) */
export async function streamFromR2(key: string, range: string | undefined, res: Response): Promise<void> {
  const validRange = range && /^bytes=\d*-\d*$/.test(range) ? range : undefined;
  try {
    const out = await s3().send(new GetObjectCommand({ Bucket: process.env.R2_BUCKET!, Key: key, Range: validRange }));
    res.status(validRange && out.ContentRange ? 206 : 200);
    res.setHeader('Content-Type', MIME[extname(key).toLowerCase()] ?? 'application/octet-stream');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('Content-Disposition', 'inline');
    if (out.ContentLength != null) res.setHeader('Content-Length', String(out.ContentLength));
    if (out.ContentRange) res.setHeader('Content-Range', out.ContentRange);
    (out.Body as Readable).on('error', () => res.destroy()).pipe(res);
  } catch (e: any) {
    const missing = e?.name === 'NoSuchKey' || e?.$metadata?.httpStatusCode === 404;
    res.status(missing ? 404 : 502).json({ statusCode: missing ? 404 : 502, message: missing ? 'Fayl topilmadi' : 'Fayl omboriga ulanib bo\'lmadi' });
  }
}
