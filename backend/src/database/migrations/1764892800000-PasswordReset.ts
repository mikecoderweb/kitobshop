import { MigrationInterface, QueryRunner } from 'typeorm';

/** Parolni tiklash: token hash'i va muddati. Qayta ishga tushirsa ham xato bermaydi. */
export class PasswordReset1764892800000 implements MigrationInterface {
  name = 'PasswordReset1764892800000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "resetTokenHash" character varying(64)`);
    await q.query(`ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "resetExpiresAt" TIMESTAMP WITH TIME ZONE`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "resetExpiresAt"`);
    await q.query(`ALTER TABLE "users" DROP COLUMN IF EXISTS "resetTokenHash"`);
  }
}
