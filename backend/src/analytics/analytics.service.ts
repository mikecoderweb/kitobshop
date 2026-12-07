import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Book } from '../book/book.entity';
import { Order } from '../order/order.entity';
import { RentalExtension } from '../rental/rental-extension.entity';
import { Rental } from '../rental/rental.entity';
import { User } from '../auth/user.entity';
import { WishlistItem } from '../wishlist/wishlist.entity';

const TOP = 5;

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Rental) private rentals: Repository<Rental>,
    @InjectRepository(RentalExtension) private extensions: Repository<RentalExtension>,
    @InjectRepository(Order) private orders: Repository<Order>,
    @InjectRepository(Book) private books: Repository<Book>,
    @InjectRepository(WishlistItem) private wishlist: Repository<WishlistItem>,
  ) {}

  async summary() {
    const [totalUsers, activeRentals, rentalRev, extRev, rented, bought, saved] = await Promise.all([
      this.users.count(),
      this.rentals.count({ where: { status: 'active' } }),
      this.rentals.createQueryBuilder('r')
        .select('COALESCE(SUM(r.price), 0)', 'sum')
        .where("r.status IN ('active', 'returned')").getRawOne(),
      this.extensions.createQueryBuilder('e')
        .select('COALESCE(SUM(e.price), 0)', 'sum')
        .where("e.status = 'confirmed'").getRawOne(),
      this.rentals.createQueryBuilder('r')
        .select('r.bookId', 'bookId').addSelect('COUNT(r.id)', 'n')
        .where("r.status <> 'cancelled'").groupBy('r.bookId').getRawMany(),
      this.orders.createQueryBuilder('o')
        .select('o.bookId', 'bookId').addSelect('COALESCE(SUM(o.quantity), 0)', 'n')
        .where("o.paymentStatus = 'paid' AND o.status <> 'cancelled'").groupBy('o.bookId').getRawMany(),
      this.wishlist.createQueryBuilder('w')
        .select('w.bookId', 'bookId').addSelect('COUNT(w.id)', 'n')
        .groupBy('w.bookId').getRawMany(),
    ]);

    const toMap = (rows: any[]) => new Map(rows.map((r) => [Number(r.bookId), Number(r.n)]));
    const rentedMap = toMap(rented);
    const boughtMap = toMap(bought);
    const savedMap = toMap(saved);

    const allIds = new Set([...rentedMap.keys(), ...boughtMap.keys(), ...savedMap.keys()]);
    const titles = new Map<number, string>();
    const covers = new Map<number, string>();
    if (allIds.size) {
      (await this.books.find({ where: { id: In([...allIds]) }, select: ['id', 'title', 'coverUrl'] }))
        .forEach((b) => { titles.set(b.id, b.title); covers.set(b.id, b.coverUrl); });
    }

    const rank = (score: (id: number) => number) =>
      [...allIds]
        .map((id) => ({ bookId: id, title: titles.get(id) ?? '—', coverUrl: covers.get(id) ?? null, count: score(id) }))
        .filter((x) => x.count > 0)
        .sort((a, b) => b.count - a.count)
        .slice(0, TOP);

    const orderRev = await this.orders.createQueryBuilder('o')
      .select('COALESCE(SUM(o.total), 0)', 'sum')
      .where("o.paymentStatus = 'paid' AND o.status <> 'cancelled'").getRawOne();

    return {
      totalUsers,
      orderRevenue: Number(orderRev?.sum ?? 0),
      activeRentals,
      rentalRevenue: Number(rentalRev?.sum ?? 0) + Number(extRev?.sum ?? 0),
      mostRented: rank((id) => rentedMap.get(id) ?? 0),
      mostPurchased: rank((id) => boughtMap.get(id) ?? 0),
      // Mashhurlik: ijara + sotib olish + sevimlilarga qo'shish
      mostPopular: rank((id) => (rentedMap.get(id) ?? 0) + (boughtMap.get(id) ?? 0) + (savedMap.get(id) ?? 0)),
    };
  }

  /** Oxirgi N kun (UTC) bo'yicha kunlik buyurtmalar va ijaralar soni. */
  async daily(days = 14) {
    const n = Math.min(Math.max(Number(days) || 14, 1), 90);
    const since = new Date();
    since.setUTCHours(0, 0, 0, 0);
    since.setUTCDate(since.getUTCDate() - (n - 1));

    const oDay = `to_char("o"."createdAt", 'YYYY-MM-DD')`;
    const oRows = await this.orders.createQueryBuilder('o')
      .select(oDay, 'day').addSelect('COUNT(o.id)', 'n')
      .where('"o"."createdAt" >= :since', { since })
      .groupBy(oDay).getRawMany();

    const rDay = `to_char("r"."createdAt", 'YYYY-MM-DD')`;
    const rRows = await this.rentals.createQueryBuilder('r')
      .select(rDay, 'day').addSelect('COUNT(r.id)', 'n')
      .where('"r"."createdAt" >= :since', { since })
      .groupBy(rDay).getRawMany();

    const oMap = new Map(oRows.map((x) => [x.day, Number(x.n)]));
    const rMap = new Map(rRows.map((x) => [x.day, Number(x.n)]));
    const out: { day: string; orders: number; rentals: number }[] = [];
    for (let i = 0; i < n; i++) {
      const key = new Date(since.getTime() + i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      out.push({ day: key, orders: oMap.get(key) ?? 0, rentals: rMap.get(key) ?? 0 });
    }
    return out;
  }
}
