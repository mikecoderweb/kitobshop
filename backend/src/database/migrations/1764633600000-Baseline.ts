import { MigrationInterface, QueryRunner } from 'typeorm';

/**
 * Boshlang'ich sxema: barcha entity'lardan generatsiya qilingan (TypeORM schema diff, bo'sh bazaga).
 * Productionda ishga tushadi (NODE_ENV=production). Dev'da synchronize ishlaydi.
 *
 * Mavjud (synchronize bilan yaratilgan) productionga: bu migration allaqachon bajarilgan deb
 * "migrations" jadvaliga yozib qo'ying (quyida README'da ko'rsatilgan).
 */
const UP: string[] = [
  "CREATE TABLE \"categories\" (\"id\" SERIAL NOT NULL, \"name\" character varying NOT NULL, CONSTRAINT \"UQ_8b0be371d28245da6e4f4b61878\" UNIQUE (\"name\"), CONSTRAINT \"PK_24dbc6126a28ff948da33e97d3b\" PRIMARY KEY (\"id\"))",
  "CREATE TABLE \"books\" (\"id\" SERIAL NOT NULL, \"title\" character varying NOT NULL, \"author\" character varying NOT NULL, \"price\" numeric(12,2) NOT NULL, \"is_featured\" boolean NOT NULL DEFAULT false, \"coverUrl\" character varying, \"availableCopies\" integer NOT NULL DEFAULT '0', \"categoryId\" integer, CONSTRAINT \"PK_f3f2f25a099d24e12545b70b022\" PRIMARY KEY (\"id\"))",
  "CREATE TYPE \"public\".\"users_role_enum\" AS ENUM('admin', 'user')",
  "CREATE TABLE \"users\" (\"id\" SERIAL NOT NULL, \"username\" character varying NOT NULL, \"password\" character varying NOT NULL, \"role\" \"public\".\"users_role_enum\" NOT NULL DEFAULT 'user', \"firstName\" character varying(60), \"lastName\" character varying(60), \"email\" character varying(255), \"phone\" character varying(20), \"avatarUrl\" character varying, \"isActive\" boolean NOT NULL DEFAULT true, \"createdAt\" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT \"UQ_fe0bb3f6520ee0469504521e710\" UNIQUE (\"username\"), CONSTRAINT \"UQ_97672ac88f789774dd47f7c8be3\" UNIQUE (\"email\"), CONSTRAINT \"PK_a3ffb1c0c8416b9fc6f907b7433\" PRIMARY KEY (\"id\"))",
  "CREATE TABLE \"wishlist\" (\"id\" SERIAL NOT NULL, \"userId\" integer NOT NULL, \"bookId\" integer NOT NULL, \"createdAt\" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT \"UQ_7d30aded5099e1cfe849cc0152e\" UNIQUE (\"userId\", \"bookId\"), CONSTRAINT \"PK_620bff4a240d66c357b5d820eaa\" PRIMARY KEY (\"id\"))",
  "CREATE TABLE \"reviews\" (\"id\" SERIAL NOT NULL, \"userId\" integer NOT NULL, \"bookId\" integer NOT NULL, \"rating\" integer NOT NULL, \"body\" text, \"status\" character varying(20) NOT NULL DEFAULT 'visible', \"verified\" boolean NOT NULL DEFAULT false, \"createdAt\" TIMESTAMP NOT NULL DEFAULT now(), \"updatedAt\" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT \"UQ_38c643cf9c0ea57b5fbcba22982\" UNIQUE (\"userId\", \"bookId\"), CONSTRAINT \"CHK_2ea381a5c2f8bef0073a48f6bd\" CHECK (\"rating\" BETWEEN 1 AND 5), CONSTRAINT \"PK_231ae565c273ee700b283f15c1d\" PRIMARY KEY (\"id\"))",
  "CREATE TABLE \"rental_extensions\" (\"id\" SERIAL NOT NULL, \"rentalId\" integer NOT NULL, \"userId\" integer NOT NULL, \"days\" integer NOT NULL, \"price\" numeric(12,2) NOT NULL, \"status\" character varying(20) NOT NULL DEFAULT 'pending', \"createdAt\" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT \"PK_0111813ff54b6ef6f82c22fce11\" PRIMARY KEY (\"id\"))",
  "CREATE UNIQUE INDEX \"IDX_428b509c82cd0cd6a7c628b1f0\" ON \"rental_extensions\" (\"rentalId\") WHERE \"status\" = 'pending'",
  "CREATE TABLE \"rentals\" (\"id\" SERIAL NOT NULL, \"userId\" integer NOT NULL, \"bookId\" integer NOT NULL, \"days\" integer NOT NULL, \"price\" numeric(12,2) NOT NULL, \"status\" character varying(20) NOT NULL DEFAULT 'pending', \"startAt\" TIMESTAMP WITH TIME ZONE, \"dueAt\" TIMESTAMP WITH TIME ZONE, \"returnedAt\" TIMESTAMP WITH TIME ZONE, \"reminderSentAt\" TIMESTAMP WITH TIME ZONE, \"overdueNotifiedAt\" TIMESTAMP WITH TIME ZONE, \"createdAt\" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT \"PK_2b10d04c95a8bfe85b506ba52ba\" PRIMARY KEY (\"id\"))",
  "CREATE UNIQUE INDEX \"IDX_003ecf37ba9e85ceda8ff242cb\" ON \"rentals\" (\"userId\", \"bookId\") WHERE \"status\" IN ('pending', 'active')",
  "CREATE TABLE \"rental_options\" (\"id\" SERIAL NOT NULL, \"bookId\" integer NOT NULL, \"days\" integer NOT NULL, \"price\" numeric(12,2) NOT NULL, CONSTRAINT \"UQ_a89791f9abd76360b33925bac52\" UNIQUE (\"bookId\", \"days\"), CONSTRAINT \"PK_d89a2ea68bff41221bb8335f6e8\" PRIMARY KEY (\"id\"))",
  "CREATE TABLE \"orders\" (\"id\" SERIAL NOT NULL, \"customer_name\" character varying NOT NULL, \"quantity\" integer NOT NULL, \"bookId\" integer NOT NULL, \"userId\" integer, \"status\" character varying(20) NOT NULL DEFAULT 'new', \"paymentStatus\" character varying(20) NOT NULL DEFAULT 'unpaid', \"unitPrice\" numeric(12,2) NOT NULL DEFAULT '0', \"total\" numeric(14,2) NOT NULL DEFAULT '0', \"createdAt\" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT \"PK_710e2d4957aa5878dfe94e4ac2f\" PRIMARY KEY (\"id\"))",
  "CREATE TABLE \"notifications\" (\"id\" SERIAL NOT NULL, \"userId\" integer NOT NULL, \"type\" character varying(30) NOT NULL DEFAULT 'system', \"title\" character varying(150) NOT NULL, \"body\" text NOT NULL, \"isRead\" boolean NOT NULL DEFAULT false, \"createdAt\" TIMESTAMP NOT NULL DEFAULT now(), CONSTRAINT \"PK_6a72c3c0f683f6462415e653c3a\" PRIMARY KEY (\"id\"))",
  "ALTER TABLE \"books\" ADD CONSTRAINT \"FK_a0f13454de3df36e337e01dbd55\" FOREIGN KEY (\"categoryId\") REFERENCES \"categories\"(\"id\") ON DELETE SET NULL ON UPDATE NO ACTION",
  "ALTER TABLE \"wishlist\" ADD CONSTRAINT \"FK_f6eeb74a295e2aad03b76b0ba87\" FOREIGN KEY (\"userId\") REFERENCES \"users\"(\"id\") ON DELETE CASCADE ON UPDATE NO ACTION",
  "ALTER TABLE \"wishlist\" ADD CONSTRAINT \"FK_7bb20c471dc1f024c5da64ac9a9\" FOREIGN KEY (\"bookId\") REFERENCES \"books\"(\"id\") ON DELETE CASCADE ON UPDATE NO ACTION",
  "ALTER TABLE \"reviews\" ADD CONSTRAINT \"FK_7ed5659e7139fc8bc039198cc1f\" FOREIGN KEY (\"userId\") REFERENCES \"users\"(\"id\") ON DELETE CASCADE ON UPDATE NO ACTION",
  "ALTER TABLE \"reviews\" ADD CONSTRAINT \"FK_cab4e55252a9c18a27e81415299\" FOREIGN KEY (\"bookId\") REFERENCES \"books\"(\"id\") ON DELETE CASCADE ON UPDATE NO ACTION",
  "ALTER TABLE \"rental_extensions\" ADD CONSTRAINT \"FK_20f5fa0ec79d6bac451366f8569\" FOREIGN KEY (\"rentalId\") REFERENCES \"rentals\"(\"id\") ON DELETE CASCADE ON UPDATE NO ACTION",
  "ALTER TABLE \"rentals\" ADD CONSTRAINT \"FK_ffe1d7b0b585885667954522513\" FOREIGN KEY (\"userId\") REFERENCES \"users\"(\"id\") ON DELETE CASCADE ON UPDATE NO ACTION",
  "ALTER TABLE \"rentals\" ADD CONSTRAINT \"FK_63280a29e63109a052767f95134\" FOREIGN KEY (\"bookId\") REFERENCES \"books\"(\"id\") ON DELETE CASCADE ON UPDATE NO ACTION",
  "ALTER TABLE \"rental_options\" ADD CONSTRAINT \"FK_255c44d7c723b660de436a65042\" FOREIGN KEY (\"bookId\") REFERENCES \"books\"(\"id\") ON DELETE CASCADE ON UPDATE NO ACTION",
  "ALTER TABLE \"orders\" ADD CONSTRAINT \"FK_44fba34a7052127480dde32f290\" FOREIGN KEY (\"bookId\") REFERENCES \"books\"(\"id\") ON DELETE CASCADE ON UPDATE NO ACTION",
  "ALTER TABLE \"orders\" ADD CONSTRAINT \"FK_151b79a83ba240b0cb31b2302d1\" FOREIGN KEY (\"userId\") REFERENCES \"users\"(\"id\") ON DELETE SET NULL ON UPDATE NO ACTION",
  "ALTER TABLE \"notifications\" ADD CONSTRAINT \"FK_692a909ee0fa9383e7859f9b406\" FOREIGN KEY (\"userId\") REFERENCES \"users\"(\"id\") ON DELETE CASCADE ON UPDATE NO ACTION",
];

const DOWN: string[] = [
  "DROP TABLE \"categories\"",
  "DROP TABLE \"books\"",
  "DROP TYPE \"public\".\"users_role_enum\"",
  "DROP TABLE \"users\"",
  "DROP TABLE \"wishlist\"",
  "DROP TABLE \"reviews\"",
  "DROP TABLE \"rental_extensions\"",
  "DROP INDEX \"public\".\"IDX_428b509c82cd0cd6a7c628b1f0\"",
  "DROP TABLE \"rentals\"",
  "DROP INDEX \"public\".\"IDX_003ecf37ba9e85ceda8ff242cb\"",
  "DROP TABLE \"rental_options\"",
  "DROP TABLE \"orders\"",
  "DROP TABLE \"notifications\"",
  "ALTER TABLE \"books\" DROP CONSTRAINT \"FK_a0f13454de3df36e337e01dbd55\"",
  "ALTER TABLE \"wishlist\" DROP CONSTRAINT \"FK_f6eeb74a295e2aad03b76b0ba87\"",
  "ALTER TABLE \"wishlist\" DROP CONSTRAINT \"FK_7bb20c471dc1f024c5da64ac9a9\"",
  "ALTER TABLE \"reviews\" DROP CONSTRAINT \"FK_7ed5659e7139fc8bc039198cc1f\"",
  "ALTER TABLE \"reviews\" DROP CONSTRAINT \"FK_cab4e55252a9c18a27e81415299\"",
  "ALTER TABLE \"rental_extensions\" DROP CONSTRAINT \"FK_20f5fa0ec79d6bac451366f8569\"",
  "ALTER TABLE \"rentals\" DROP CONSTRAINT \"FK_ffe1d7b0b585885667954522513\"",
  "ALTER TABLE \"rentals\" DROP CONSTRAINT \"FK_63280a29e63109a052767f95134\"",
  "ALTER TABLE \"rental_options\" DROP CONSTRAINT \"FK_255c44d7c723b660de436a65042\"",
  "ALTER TABLE \"orders\" DROP CONSTRAINT \"FK_44fba34a7052127480dde32f290\"",
  "ALTER TABLE \"orders\" DROP CONSTRAINT \"FK_151b79a83ba240b0cb31b2302d1\"",
  "ALTER TABLE \"notifications\" DROP CONSTRAINT \"FK_692a909ee0fa9383e7859f9b406\"",
];

export class Baseline1764633600000 implements MigrationInterface {
  name = 'Baseline1764633600000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    for (const q of UP) await queryRunner.query(q);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    for (const q of DOWN) await queryRunner.query(q);
  }
}
