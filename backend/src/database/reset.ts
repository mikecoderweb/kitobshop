/**
 * Dev bazani TOZALAYDI (barcha jadval va ma'lumotlar o'chadi), keyin `npm run start:dev` jadvallarni
 * noldan yaratadi va 116 ta kitobni qayta yozadi. Faqat rivojlanish uchun!
 *   npm run db:reset
 */
import { Client } from 'pg';

async function main() {
  const c = new Client({
    host: process.env.DB_HOST || 'localhost',
    port: +(process.env.DB_PORT || 5432),
    user: process.env.DB_USER || 'kitob',
    password: process.env.DB_PASSWORD || 'kitob123',
    database: process.env.DB_NAME || 'kitobshop',
  });
  await c.connect();
  await c.query('DROP SCHEMA public CASCADE');
  await c.query('CREATE SCHEMA public');
  await c.end();
  console.log(`Baza tozalandi: ${c.database}@${c.host}:${c.port}. Endi: npm run start:dev`);
}
main().catch((e) => { console.error('Tozalab bo\'lmadi:', e.message); process.exit(1); });
