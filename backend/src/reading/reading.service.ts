import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Book } from '../book/book.entity';
import { CreateNoteDto, ProgressDto } from './reading.dto';
import { ReadingList, ReadingNote, ReadingProgress } from './reading.entity';

export const MAX_NOTES_PER_BOOK = 200;

@Injectable()
export class ReadingService {
  constructor(
    @InjectRepository(ReadingNote) private notes: Repository<ReadingNote>,
    @InjectRepository(ReadingProgress) private progress: Repository<ReadingProgress>,
    @InjectRepository(Book) private books: Repository<Book>,
    @InjectRepository(ReadingList) private lists_: Repository<ReadingList>,
  ) {}

  private async ensureBook(bookId: number) {
    if (!(await this.books.existsBy({ id: bookId }))) throw new NotFoundException('Kitob topilmadi');
  }

  async get(userId: number, bookId: number) {
    const [notes, progress] = await Promise.all([
      this.notes.find({ where: { userId, bookId }, order: { pos: 'ASC', createdAt: 'ASC' } }),
      this.progress.findOneBy({ userId, bookId }),
    ]);
    return { notes, progress: progress ?? null };
  }

  async addNote(userId: number, bookId: number, dto: CreateNoteDto) {
    await this.ensureBook(bookId);
    if ((await this.notes.countBy({ userId, bookId })) >= MAX_NOTES_PER_BOOK) {
      throw new BadRequestException(`Bir kitobga ${MAX_NOTES_PER_BOOK} tagacha qayd saqlash mumkin`);
    }
    return this.notes.save(this.notes.create({ userId, bookId, pos: dto.pos ?? null, text: (dto.text ?? '').trim() }));
  }

  async removeNote(userId: number, id: number) {
    const res = await this.notes.delete({ id, userId });
    if (!res.affected) throw new NotFoundException('Qayd topilmadi');
    return { deleted: true };
  }

  /** Joyni yangilaydi (bor bo'lsa) yoki yaratadi; faqat berilgan maydonlar o'zgaradi */
  async saveProgress(userId: number, bookId: number, dto: ProgressDto) {
    await this.ensureBook(bookId);
    const cur = await this.progress.findOneBy({ userId, bookId });
    const patch = Object.fromEntries(Object.entries(dto).filter(([, v]) => v !== undefined));
    if (cur) {
      await this.progress.update({ id: cur.id }, patch);
      return { ...cur, ...patch };
    }
    return this.progress.save(this.progress.create({ userId, bookId, ...patch }));
  }

  async lists(userId: number) {
    const rows = await this.lists_.find({ where: { userId }, order: { createdAt: 'ASC' } });
    return { later: rows.filter((r) => r.list === 'later').map((r) => r.bookId), done: rows.filter((r) => r.list === 'done').map((r) => r.bookId) };
  }

  /** Kitobni to'plamga qo'yadi (avvalgisidan chiqaradi) yoki null bo'lsa to'plamdan olib tashlaydi */
  async setList(userId: number, bookId: number, list: 'later' | 'done' | null) {
    if (!list) { await this.lists_.delete({ userId, bookId }); return this.lists(userId); }
    await this.ensureBook(bookId);
    const cur = await this.lists_.findOneBy({ userId, bookId });
    if (cur) { if (cur.list !== list) await this.lists_.update({ id: cur.id }, { list }); }
    else await this.lists_.save(this.lists_.create({ userId, bookId, list }));
    return this.lists(userId);
  }
}
