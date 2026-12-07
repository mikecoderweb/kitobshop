import { MigrationInterface, QueryRunner } from 'typeorm';

/** Qaydlar va o'qish joyi jadvallari. Qayta ishga tushirsa ham xato bermaydi. */
export class Reading1764979200000 implements MigrationInterface {
  name = 'Reading1764979200000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE IF NOT EXISTS "reading_notes" (
      "id" SERIAL PRIMARY KEY, "userId" integer NOT NULL, "bookId" integer NOT NULL,
      "pos" integer, "text" character varying(500) NOT NULL DEFAULT '',
      "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
      CONSTRAINT "FK_reading_notes_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
      CONSTRAINT "FK_reading_notes_book" FOREIGN KEY ("bookId") REFERENCES "books"("id") ON DELETE CASCADE)`);
    await q.query(`CREATE INDEX IF NOT EXISTS "IDX_reading_notes_user_book" ON "reading_notes" ("userId", "bookId")`);
    await q.query(`CREATE TABLE IF NOT EXISTS "reading_progress" (
      "id" SERIAL PRIMARY KEY, "userId" integer NOT NULL, "bookId" integer NOT NULL,
      "page" integer NOT NULL DEFAULT 1, "time" integer NOT NULL DEFAULT 0, "dur" integer NOT NULL DEFAULT 0,
      "updatedAt" TIMESTAMP NOT NULL DEFAULT now(),
      CONSTRAINT "UQ_reading_progress_user_book" UNIQUE ("userId", "bookId"),
      CONSTRAINT "FK_reading_progress_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
      CONSTRAINT "FK_reading_progress_book" FOREIGN KEY ("bookId") REFERENCES "books"("id") ON DELETE CASCADE)`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS "reading_progress"`);
    await q.query(`DROP TABLE IF EXISTS "reading_notes"`);
  }
}
