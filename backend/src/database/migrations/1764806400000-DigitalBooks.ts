import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Kitob turi (qog'oz / e-kitob / audiokitob) va raqamli fayl nomi.
 * Mavjud kitoblar 'physical' bo'lib qoladi. Qayta ishga tushirsa ham xato bermaydi.
 */
export class DigitalBooks1764806400000 implements MigrationInterface {
  name = 'DigitalBooks1764806400000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "books" ADD COLUMN IF NOT EXISTS "format" character varying(12) NOT NULL DEFAULT 'physical'`);
    await q.query(`ALTER TABLE "books" ADD COLUMN IF NOT EXISTS "contentFile" character varying`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "books" DROP COLUMN IF EXISTS "contentFile"`);
    await q.query(`ALTER TABLE "books" DROP COLUMN IF EXISTS "format"`);
  }
}
