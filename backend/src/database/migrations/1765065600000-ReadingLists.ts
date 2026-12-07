import { MigrationInterface, QueryRunner } from 'typeorm';

/** "Keyin o'qiyman" / "O'qib bo'ldim" to'plamlari jadvali. Qayta ishga tushirsa ham xato bermaydi. */
export class ReadingLists1765065600000 implements MigrationInterface {
  name = 'ReadingLists1765065600000';

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`CREATE TABLE IF NOT EXISTS "reading_lists" (
      "id" SERIAL PRIMARY KEY, "userId" integer NOT NULL, "bookId" integer NOT NULL,
      "list" character varying(10) NOT NULL, "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
      CONSTRAINT "UQ_reading_lists_user_book" UNIQUE ("userId", "bookId"),
      CONSTRAINT "FK_reading_lists_user" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE,
      CONSTRAINT "FK_reading_lists_book" FOREIGN KEY ("bookId") REFERENCES "books"("id") ON DELETE CASCADE)`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(`DROP TABLE IF EXISTS "reading_lists"`);
  }
}
