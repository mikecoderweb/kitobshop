import {
  ConflictException, Injectable, NotFoundException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Book } from '../book/book.entity';
import { Order } from '../order/order.entity';
import { Rental } from '../rental/rental.entity';
import { CreateReviewDto, UpdateReviewDto } from './review.dto';
import { REVIEW_STATUSES, Review } from './review.entity';

const uniqueOr = (e: any, msg: string) => (e?.code === '23505' ? new ConflictException(msg) : e);

const view = (r: Review & { user?: { id: number; username: string }; book?: { title: string } }) => ({
  id: r.id,
  bookId: r.bookId,
  bookTitle: r.book?.title,
  userId: r.userId,
  username: r.user?.username,
  rating: r.rating,
  body: r.body,
  status: r.status,
  verified: r.verified,
  createdAt: r.createdAt,
  updatedAt: r.updatedAt,
});

@Injectable()
export class ReviewService {
  constructor(
    @InjectRepository(Review) private reviews: Repository<Review>,
    @InjectRepository(Book) private books: Repository<Book>,
    @InjectRepository(Order) private orders: Repository<Order>,
    @InjectRepository(Rental) private rentals: Repository<Rental>,
  ) {}

  /** Kitobning ko'rinadigan sharhlari + o'rtacha baho va soni. */
  async forBook(bookId: number) {
    const [agg, rows] = await Promise.all([
      this.reviews.createQueryBuilder('r')
        .select('AVG(r.rating)', 'avg').addSelect('COUNT(r.id)', 'cnt')
        .where('r.bookId = :bookId AND r.status = :s', { bookId, s: 'visible' })
        .getRawOne(),
      this.reviews.createQueryBuilder('r')
        .leftJoin('r.user', 'u').addSelect(['u.id', 'u.username'])
        .where('r.bookId = :bookId AND r.status = :s', { bookId, s: 'visible' })
        .orderBy('r.createdAt', 'DESC')
        .getMany(),
    ]);
    return {
      average: agg?.avg ? Math.round(parseFloat(agg.avg) * 10) / 10 : 0,
      count: parseInt(agg?.cnt ?? '0', 10),
      items: rows.map(view),
    };
  }

  async mine(userId: number) {
    const rows = await this.reviews.find({ where: { userId }, relations: ['book'], order: { updatedAt: 'DESC' } });
    return rows.map(view);
  }

  async create(userId: number, dto: CreateReviewDto) {
    if (!(await this.books.existsBy({ id: dto.bookId }))) throw new NotFoundException('Kitob topilmadi');
    if (await this.reviews.existsBy({ userId, bookId: dto.bookId })) {
      throw new ConflictException('Siz bu kitobga allaqachon sharh yozgansiz');
    }
    const verified = await this.hasPurchaseOrRental(userId, dto.bookId);
    try {
      const saved = await this.reviews.save(this.reviews.create({
        userId, bookId: dto.bookId, rating: dto.rating, body: dto.body?.trim() || null, verified,
      }));
      return view(saved);
    } catch (e) {
      throw uniqueOr(e, 'Siz bu kitobga allaqachon sharh yozgansiz');
    }
  }

  /** Faqat o'z sharhi — boshqa foydalanuvchiniki topilmaydi (404). */
  async update(userId: number, id: number, dto: UpdateReviewDto) {
    const r = await this.reviews.findOneBy({ id, userId });
    if (!r) throw new NotFoundException('Sharh topilmadi');
    if (dto.rating !== undefined) r.rating = dto.rating;
    if (dto.body !== undefined) r.body = dto.body?.trim() || null;
    return view(await this.reviews.save(r));
  }

  /** Egasi o'chiradi; admin har qanday sharhni o'chira oladi (moderatsiya). */
  async remove(userId: number, role: string, id: number) {
    const where = role === 'admin' ? { id } : { id, userId };
    const res = await this.reviews.delete(where);
    if (!res.affected) throw new NotFoundException('Sharh topilmadi');
    return { deleted: true };
  }

  listAll(status?: string) {
    if (status && !REVIEW_STATUSES.includes(status as any)) throw new BadRequestException("Noto'g'ri holat");
    const qb = this.reviews.createQueryBuilder('r')
      .leftJoin('r.user', 'u').addSelect(['u.id', 'u.username'])
      .leftJoinAndSelect('r.book', 'b')
      .orderBy('r.createdAt', 'DESC');
    if (status) qb.where('r.status = :s', { s: status });
    return qb.getMany().then((rows) => rows.map((r) => ({ ...view(r), bookTitle: r.book?.title })));
  }

  async moderate(id: number, status: string) {
    const res = await this.reviews.update(id, { status });
    if (!res.affected) throw new NotFoundException('Sharh topilmadi');
    return view(await this.reviews.findOneByOrFail({ id }));
  }

  /** Sotib olgan (to'langan buyurtma) yoki ijaraga olgan (faol/qaytarilgan) foydalanuvchi. */
  private async hasPurchaseOrRental(userId: number, bookId: number) {
    if (await this.orders.existsBy({ userId, bookId, paymentStatus: 'paid' })) return true;
    return this.rentals.existsBy({ userId, bookId, status: In(['active', 'returned']) });
  }
}
