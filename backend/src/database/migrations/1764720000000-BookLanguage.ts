import { MigrationInterface, QueryRunner } from 'typeorm';

/** Kitoblarga til ustuni (mavjud kitoblar 'uz' bo'lib qoladi). Qayta ishga tushirsa ham xato bermaydi. */
export class BookLanguage1764720000000 implements MigrationInterface {
  name = 'BookLanguage1764720000000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "books" ADD COLUMN IF NOT EXISTS "language" character varying(10) NOT NULL DEFAULT 'uz'`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "books" DROP COLUMN IF EXISTS "language"`);
  }
}
