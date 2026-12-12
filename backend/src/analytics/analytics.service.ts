import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Book } from '../book/book.entity';
import { User } from '../auth/user.entity';
import { WishlistItem } from '../wishlist/wishlist.entity';

const TOP = 5;

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Book) private books: Repository<Book>,
    @InjectRepository(WishlistItem) private wishlist: Repository<WishlistItem>,
  ) {}

  /** Umumiy ko'rsatkichlar: foydalanuvchilar soni va eng ko'p saqlangan (sevimli) kitoblar. */
  async summary() {
    const [totalUsers, saved] = await Promise.all([
      this.users.count(),
      this.wishlist.createQueryBuilder('w')
        .select('w.bookId', 'bookId').addSelect('COUNT(w.id)', 'n')
        .groupBy('w.bookId').orderBy('COUNT(w.id)', 'DESC').limit(TOP).getRawMany(),
    ]);
    const ids = saved.map((r) => Number(r.bookId));
    const meta = new Map<number, Book>();
    if (ids.length) (await this.books.find({ where: { id: In(ids) }, select: ['id', 'title', 'coverUrl'] })).forEach((b) => meta.set(b.id, b));
    const mostPopular = saved
      .map((r) => ({ bookId: Number(r.bookId), title: meta.get(Number(r.bookId))?.title ?? '—', coverUrl: meta.get(Number(r.bookId))?.coverUrl ?? null, count: Number(r.n) }))
      .filter((x) => x.count > 0);
    return { totalUsers, mostPopular };
  }
}
