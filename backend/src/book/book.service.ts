import { ForbiddenException, Injectable, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { join } from 'path';
import { Not, Repository } from 'typeorm';
import { BadRequestException } from '@nestjs/common';
import { Category } from '../category/category.entity';
import { MAX_IMPORT, cleanRow, dupKey, norm, type ImportRow } from './book-import';
import { BaseService } from '../common/base.service';
import { CONTENT_DIR } from '../common/content-upload';
import { Order } from '../order/order.entity';
import { Review } from '../review/review.entity';
import { Book, BookFormat } from './book.entity';
import { isListed } from './book.listing';

@Injectable()
export class BookService extends BaseService<Book> {
  constructor(
    @InjectRepository(Book) repo: Repository<Book>,
    @InjectRepository(Order) private orders: Repository<Order>,
    @Optional() @InjectRepository(Review) private reviews?: Repository<Review>,
    @Optional() @InjectRepository(Category) private categories?: Repository<Category>,
  ) { super(repo, ['category']); }

  /** Do'kon ro'yxati: faqat haqiqiy muqovasi bor (va raqamli bo'lsa, fayli yuklangan) kitoblar */
  async listed(): Promise<Array<Book & { rating: number | null; reviewCount: number }>> {
    const all = await this.repo.find({ relations: ['category'], order: { id: 'DESC' } });
    const stats = await this.ratingStats();
    return all.filter(isListed).map((b) => ({ ...b, rating: stats.get(b.id)?.rating ?? null, reviewCount: stats.get(b.id)?.count ?? 0 }));
  }

  /** Ko'rinadigan sharhlar bo'yicha o'rtacha baho (1 o'nlik xonagacha) va soni — bitta so'rovda */
  async ratingStats(): Promise<Map<number, { rating: number; count: number }>> {
    const out = new Map<number, { rating: number; count: number }>();
    if (!this.reviews) return out;
    const rows: Array<{ bookId: number | string; avg: string; n: string }> = await this.reviews
      .createQueryBuilder('r')
      .select('r.bookId', 'bookId').addSelect('AVG(r.rating)', 'avg').addSelect('COUNT(*)', 'n')
      .where('r.status = :s', { s: 'visible' }).groupBy('r.bookId').getRawMany();
    rows.forEach((r) => out.set(Number(r.bookId), { rating: Math.round(Number(r.avg) * 10) / 10, count: Number(r.n) }));
    return out;
  }

  async featured() {
    return (await this.listed()).filter((b) => b.is_featured).sort((a, b) => a.id - b.id);
  }

  /** Ochiq (mehmon) ko'rish: soxta yoki ko'rinmas kitob 404 qaytaradi */
  async publicOne(id: number): Promise<Book> {
    const b = await this.findOne(id);
    if (!isListed(b)) throw new NotFoundException('Topilmadi');
    return b;
  }

  /** Foydalanuvchi raqamli kitobni ochishi mumkinmi: admin — ha; boshqalar — to'langan buyurtma bo'lsa */
  async owns(userId: number, bookId: number): Promise<boolean> {
    return (await this.orders.count({ where: { userId, bookId, paymentStatus: 'paid', status: Not('cancelled') } })) > 0;
  }

  async access(id: number, user: { sub: number; role: string }) {
    const b = await this.findOne(id);
    const owned = user.role === 'admin' || (await this.owns(user.sub, id));
    return { format: b.format as BookFormat, hasFile: !!b.contentFile, owned, listed: isListed(b) };
  }

  /** Raqamli fayl yo'li — faqat egasi yoki admin uchun */
  async contentPath(id: number, user: { sub: number; role: string }): Promise<string> {
    const b = await this.findOne(id);
    if (!b.contentFile) throw new NotFoundException('Bu kitob uchun fayl yuklanmagan');
    if (!(user.role === 'admin' || (await this.owns(user.sub, id)))) {
      throw new ForbiddenException("Kitobni ochish uchun avval sotib oling. To'lov tasdiqlangach o'qish mumkin bo'ladi.");
    }
    return join(CONTENT_DIR, b.contentFile);
  }

  /** Ommaviy import: har qatorni tekshiradi; xatoli va takroriy qatorlar o'tkazib yuboriladi, qolganlari yaratiladi. */
  async importMany(items: ImportRow[]) {
    if (!Array.isArray(items) || items.length === 0) throw new BadRequestException("Import uchun kamida bitta qator kerak");
    if (items.length > MAX_IMPORT) throw new BadRequestException(`Bir martada ${MAX_IMPORT} tagacha qator yuklash mumkin`);
    const cats = new Map((await this.categories!.find()).map((c) => [norm(c.name), c]));
    const have = new Set((await this.repo.find({ select: ['title', 'author'] })).map((b) => dupKey(b.title, b.author)));
    const created: Array<{ id: number; title: string }> = [];
    const skipped: Array<{ row: number; title: string; reason: string }> = [];
    for (const [i, raw] of items.entries()) {
      const { row, error } = cleanRow(raw);
      const title = typeof raw?.title === 'string' ? raw.title : '';
      if (!row) { skipped.push({ row: i + 1, title, reason: error! }); continue; }
      const cat = cats.get(norm(row.categoryName));
      if (!cat) { skipped.push({ row: i + 1, title: row.title, reason: `Kategoriya topilmadi: ${row.categoryName}` }); continue; }
      const key = dupKey(row.title, row.author);
      if (have.has(key)) { skipped.push({ row: i + 1, title: row.title, reason: 'Bu kitob allaqachon bor' }); continue; }
      have.add(key);
      const b = await this.create({
        title: row.title, author: row.author, price: row.price, is_featured: row.is_featured, categoryId: cat.id,
        language: row.language, format: row.format, availableCopies: row.availableCopies,
      } as any);
      created.push({ id: b.id, title: b.title });
    }
    return { created: created.length, items: created, skipped };
  }
}
