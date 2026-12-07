import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Book } from '../book/book.entity';
import { WishlistItem } from './wishlist.entity';

const DUPLICATE_MSG = 'Bu kitob allaqachon saqlangan';

@Injectable()
export class WishlistService {
  constructor(
    @InjectRepository(WishlistItem) private repo: Repository<WishlistItem>,
    @InjectRepository(Book) private books: Repository<Book>,
  ) {}

  list(userId: number) {
    return this.repo.find({ where: { userId }, relations: ['book'], order: { createdAt: 'DESC' } });
  }

  count(userId: number) {
    return this.repo.countBy({ userId });
  }

  async add(userId: number, bookId: number) {
    if (!(await this.books.existsBy({ id: bookId }))) throw new NotFoundException('Kitob topilmadi');
    if (await this.repo.existsBy({ userId, bookId })) throw new ConflictException(DUPLICATE_MSG);
    try {
      return await this.repo.save(this.repo.create({ userId, bookId }));
    } catch (e: any) {
      // Bir vaqtda ikki so'rov: unique cheklov (23505) — 500 emas, 409 qaytaramiz
      if (e?.code === '23505') throw new ConflictException(DUPLICATE_MSG);
      throw e;
    }
  }

  async remove(userId: number, bookId: number) {
    const res = await this.repo.delete({ userId, bookId });
    if (!res.affected) throw new NotFoundException("Saqlanganlar ro'yxatida topilmadi");
    return { removed: true };
  }
}
