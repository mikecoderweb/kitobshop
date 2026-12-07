import { Injectable, OnApplicationBootstrap, OnModuleInit, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { IsNull, Like, Or, Repository } from 'typeorm';
import { Book } from '../book/book.entity';
import { Category } from '../category/category.entity';
import { UPLOADS_DIR } from '../common/cover-upload';
import { RentalOption } from '../rental/rental-option.entity';
import { findRealCover, FetchLike } from './real-cover';
import { BOOKS, CATEGORIES, EXTRA_BOOKS, ORIGINALS } from './seed-data';

const SEED_TITLES = new Set<string>([...BOOKS.map(([t]) => t), ...EXTRA_BOOKS.map(([t]) => t)]);
/** Eski, generatsiya qilingan (soxta) muqovalar */
const GENERATED_COVER = '/uploads/covers/seed-%.svg';

/**
 * Seed kitoblar. Muqova faqat HAQIQIY rasm bo'lsa qo'yiladi (Open Library'dan).
 * Muqovasi yo'q kitob do'konda ko'rinmaydi (book.listing.ts). Soxta SVG muqovalar yozilmaydi.
 */
@Injectable()
export class SeedService implements OnModuleInit, OnApplicationBootstrap {
  constructor(
    @InjectRepository(Category) private cats: Repository<Category>,
    @InjectRepository(Book) private books: Repository<Book>,
    @Optional() @InjectRepository(RentalOption) private options?: Repository<RentalOption>,
  ) {}

  async onModuleInit() {
    if (process.env.DISABLE_SEED === 'true') return; // serverless: katalog tayyor yuklangan, har sovuq startda tekshirmaymiz
    await this.purgeGeneratedCovers();
    await this.seedBooks();
  }

  /** Hamma modul tayyor bo'lgach: qo'shimcha tillar, ijara narxlari, haqiqiy muqovalar (fonda) */
  async onApplicationBootstrap() {
    if (process.env.DISABLE_SEED === 'true') return;
    await this.seedExtraBooks();
    await this.seedRentalDefaults();
    if (process.env.DISABLE_REAL_COVERS === 'true') return;
    this.upgradeCovers().catch((e) => console.error('Muqova yangilash xatosi:', e?.message ?? e));
  }

  /**
   * Soxta (SVG) muqovali seed kitoblarni bazadan olib tashlaydi.
   * Buyurtma, ijara, sevimli yoki sharhi bor kitoblar tarixni buzmaslik uchun qoladi (do'konda yashirin).
   */
  async purgeGeneratedCovers(): Promise<number> {
    // TypeORM (postgres) DELETE uchun [qatorlar, soni] qaytaradi — massiv uzunligi doim 2
    const [rows]: [unknown[], number] = await this.books.query(
      `DELETE FROM books WHERE "coverUrl" LIKE $1
         AND id NOT IN (
           SELECT "bookId" FROM orders UNION SELECT "bookId" FROM rentals
           UNION SELECT "bookId" FROM wishlist UNION SELECT "bookId" FROM reviews)
       RETURNING id`,
      [GENERATED_COVER],
    );
    const n = rows.length;
    if (n) console.log(`Seed: ${n} ta soxta muqovali kitob olib tashlandi`);
    return n;
  }

  /** Boshqa tillardagi kitoblar. Mavjud nomni qayta yozmaydi. Muqovasiz (do'konda ko'rinmaydi) saqlanadi. */
  async seedExtraBooks(): Promise<number> {
    const catIds = new Map<string, number>();
    let added = 0;
    for (const [title, author, catName, language] of EXTRA_BOOKS) {
      if (await this.books.findOneBy({ title })) continue;
      if (!catIds.has(catName)) {
        const c = (await this.cats.findOneBy({ name: catName })) ?? (await this.cats.save(this.cats.create({ name: catName })));
        catIds.set(catName, c.id);
      }
      await this.books.save(this.books.create({
        title, author, language,
        price: 40000 + (((BOOKS.length + added) * 7919) % 26) * 5000,
        is_featured: true,
        categoryId: catIds.get(catName),
        coverUrl: null,
      }));
      added++;
    }
    if (added) console.log(`Seed: ${added} ta xorijiy tildagi kitob qo'shildi (muqovasi keyin yuklanadi)`);
    return added;
  }

  /**
   * Seed kitoblarning haqiqiy muqovasini topadi. Faqat muqovasi yo'q yoki soxta (.svg) kitoblar uchun.
   * Topilmasa — kitob muqovasiz qoladi va do'konda ko'rinmaydi.
   */
  async upgradeCovers(fetchFn?: FetchLike, concurrency = 4): Promise<number> {
    const dir = join(UPLOADS_DIR, 'covers');
    mkdirSync(dir, { recursive: true });
    const pending = (await this.books.find({
      where: [{ coverUrl: IsNull() }, { coverUrl: Like(GENERATED_COVER) }],
    })).map((b) => ({ b, q: this.coverQuery(b) })).filter((x) => x.q);
    let done = 0;
    for (let i = 0; i < pending.length; i += concurrency) {
      await Promise.all(pending.slice(i, i + concurrency).map(async ({ b, q }) => {
        const buf = await findRealCover(q![0], q![1], { fetchFn });
        if (!buf) return;
        const file = `seed-${b.id}.jpg`;
        writeFileSync(join(dir, file), buf);
        await this.books.update(b.id, { coverUrl: `/uploads/covers/${file}` });
        done++;
      }));
    }
    if (pending.length) console.log(`Seed: ${done}/${pending.length} ta kitobga haqiqiy muqova qo'yildi`);
    return done;
  }

  /** Qidiruv uchun [asl nom, muallif]: tarjima kitoblar ORIGINALS dan; qolganlari o'z nomidan. Seed bo'lmasa null. */
  coverQuery(b: Book): [string, string] | null {
    if (ORIGINALS[b.title]) return ORIGINALS[b.title];
    return SEED_TITLES.has(b.title) ? [b.title, b.author] : null;
  }

  /** Ijara bo'limi bo'sh qolmasligi uchun: seed qog'oz kitoblarga 7/14/30 kunlik narx va nusxalar */
  private async seedRentalDefaults() {
    if (!this.options) return;
    const withOptions = new Set((await this.options.find()).map((o) => o.bookId));
    const missing = (await this.books.find()).filter(
      (b) => !withOptions.has(b.id) && SEED_TITLES.has(b.title) && (b.format ?? 'physical') === 'physical',
    );
    if (!missing.length) return;
    const rows: RentalOption[] = [];
    for (const b of missing) {
      const base = Number(b.price) || 0;
      for (const [days, k] of [[7, 0.4], [14, 0.6], [30, 0.85]] as const) {
        rows.push(this.options.create({ bookId: b.id, days, price: Math.max(1000, Math.round((base * k) / 1000) * 1000) }));
      }
      if (!b.availableCopies) b.availableCopies = 3;
    }
    await this.books.save(missing);
    await this.options.save(rows);
    console.log(`Seed: ${missing.length} ta kitobga ijara narxlari qo'shildi`);
  }

  /** Bo'sh bazaga kategoriyalar va top kitoblar (muqovasiz). Mavjud kitobni qayta yozmaydi. */
  private async seedBooks() {
    const ids = new Map<string, number>();
    for (const name of CATEGORIES) {
      const c = (await this.cats.findOneBy({ name })) ?? (await this.cats.save(this.cats.create({ name })));
      ids.set(name, c.id);
    }
    let added = 0;
    for (let i = 0; i < BOOKS.length; i++) {
      const [title, author, cat] = BOOKS[i];
      if (await this.books.findOneBy({ title })) continue;
      await this.books.save(this.books.create({
        title, author,
        price: 35000 + ((i * 7919) % 26) * 5000,
        is_featured: true,
        categoryId: ids.get(cat),
        coverUrl: null,
      }));
      added++;
    }
    if (added) console.log(`Seed: ${added} ta top kitob qo'shildi (muqovasi keyin yuklanadi)`);
  }
}
