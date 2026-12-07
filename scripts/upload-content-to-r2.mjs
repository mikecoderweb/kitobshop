// Raqamli kitob fayllarini Cloudflare R2 ga yuklaydi (bor fayllarni o'tkazib yuboradi — qayta ishga tushirsa bo'ladi).
// Ishlatish (backend papkasidan, kalitlar muhit o'zgaruvchisida, fayllarga yo'l argument):
//   cd backend && R2_ENDPOINT=... R2_BUCKET=... R2_ACCESS_KEY_ID=... R2_SECRET_ACCESS_KEY=... \
//     node ../scripts/upload-content-to-r2.mjs ../content-export
import { createRequire } from 'node:module';
import { createReadStream } from 'node:fs';
import { readdir, stat } from 'node:fs/promises';
import { extname, join } from 'node:path';

// Paket backend/node_modules da: joriy papkadan (cd backend) izlanadi
const { HeadObjectCommand, PutObjectCommand, S3Client } = createRequire(join(process.cwd(), 'package.json'))('@aws-sdk/client-s3');
const { R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY } = process.env;
const dir = process.argv[2];
if (!dir || !R2_ENDPOINT || !R2_BUCKET || !R2_ACCESS_KEY_ID || !R2_SECRET_ACCESS_KEY) {
  console.error('Kerak: papka yo\'li (argument) va R2_ENDPOINT, R2_BUCKET, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY');
  process.exit(1);
}
const MIME = { '.pdf': 'application/pdf', '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.html': 'text/html; charset=utf-8' };
const s3 = new S3Client({ region: process.env.R2_REGION || 'auto', requestChecksumCalculation: 'WHEN_REQUIRED', responseChecksumValidation: 'WHEN_REQUIRED', endpoint: R2_ENDPOINT, credentials: { accessKeyId: R2_ACCESS_KEY_ID, secretAccessKey: R2_SECRET_ACCESS_KEY } });

const exists = async (Key, size) => {
  try { return (await s3.send(new HeadObjectCommand({ Bucket: R2_BUCKET, Key }))).ContentLength === size; } catch { return false; }
};

const files = (await readdir(dir)).filter((f) => MIME[extname(f).toLowerCase()]);
let up = 0, skip = 0, fail = 0;
for (const [i, f] of files.entries()) {
  const path = join(dir, f);
  const { size } = await stat(path);
  if (await exists(f, size)) { skip++; continue; }
  try {
    await s3.send(new PutObjectCommand({ Bucket: R2_BUCKET, Key: f, Body: createReadStream(path), ContentLength: size, ContentType: MIME[extname(f).toLowerCase()] }));
    up++;
    console.log(`[${i + 1}/${files.length}] yuklandi: ${f} (${(size / 1048576).toFixed(1)} MB)`);
  } catch (e) { fail++; console.error(`XATO ${f}: ${e.message}`); }
}
console.log(`Tayyor: ${up} yuklandi, ${skip} allaqachon bor, ${fail} xato (jami ${files.length})`);
process.exit(fail ? 1 : 0);
