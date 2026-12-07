import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Book } from '../book/book.entity';
import { ReadingList, ReadingNote, ReadingProgress } from '../reading/reading.entity';
import { Review } from '../review/review.entity';

const TOP = 5;
const DAY = 24 * 60 * 60 * 1000;

/** Admin uchun o'qish statistikasi: o'quvchilar, eng ko'p o'qilgan va eng yuqori baholangan kitoblar, tur bo'yicha taqsimot */
@Injectable()
export class ReadingStatsService {
  constructor(
    @InjectRepository(ReadingProgress) private progress: Repository<ReadingProgress>,
    @InjectRepository(ReadingNote) private notes: Repository<ReadingNote>,
    @InjectRepository(ReadingList) private lists: Repository<ReadingList>,
    @InjectRepository(Review) private reviews: Repository<Review>,
    @InjectRepository(Book) private books: Repository<Book>,
  ) {}

  async summary(now = new Date()) {
    const since = new Date(now.getTime() - 7 * DAY);
    const [readers, readers7d, noteCount, later, done, byBook, rated, formats] = await Promise.all([
      this.progress.createQueryBuilder('p').select('COUNT(DISTINCT p.userId)', 'n').getRawOne(),
      this.progress.createQueryBuilder('p').select('COUNT(DISTINCT p.userId)', 'n').where('p.updatedAt >= :since', { since }).getRawOne(),
      this.notes.count(),
      this.lists.countBy({ list: 'later' }),
      this.lists.countBy({ list: 'done' }),
      this.progress.createQueryBuilder('p').select('p.bookId', 'bookId').addSelect('COUNT(DISTINCT p.userId)', 'n')
        .groupBy('p.bookId').orderBy('n', 'DESC').limit(TOP).getRawMany(),
      this.reviews.createQueryBuilder('r').select('r.bookId', 'bookId').addSelect('AVG(r.rating)', 'avg').addSelect('COUNT(r.id)', 'n')
        .where("r.status = 'visible'").groupBy('r.bookId').having('COUNT(r.id) >= 1').orderBy('avg', 'DESC').addOrderBy('n', 'DESC').limit(TOP).getRawMany(),
      this.books.createQueryBuilder('b').select('b.format', 'format').addSelect('COUNT(b.id)', 'n').groupBy('b.format').getRawMany(),
    ]);

    const ids = [...new Set([...byBook, ...rated].map((r: any) => Number(r.bookId)))];
    const titles = new Map<number, string>();
    if (ids.length) (await this.books.find({ where: { id: In(ids) }, select: ['id', 'title'] })).forEach((b) => titles.set(b.id, b.title));
    const title = (id: any) => titles.get(Number(id)) ?? '—';

    return {
      readers: Number(readers?.n ?? 0),
      readers7d: Number(readers7d?.n ?? 0),
      notes: noteCount,
      later,
      done,
      topRead: byBook.map((r: any) => ({ bookId: Number(r.bookId), title: title(r.bookId), count: Number(r.n) })),
      topRated: rated.map((r: any) => ({ bookId: Number(r.bookId), title: title(r.bookId), avg: Math.round(Number(r.avg) * 10) / 10, count: Number(r.n) })),
      formats: formats.map((r: any) => ({ format: r.format, count: Number(r.n) })).sort((a, b) => b.count - a.count),
    };
  }
}
