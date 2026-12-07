import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Not, Repository } from 'typeorm';
import { BaseService } from '../common/base.service';
import { Book } from '../book/book.entity';
import { isDigital, isListed } from '../book/book.listing';
import { NotificationService } from '../notification/notification.service';
import { orderTotal } from './order';
import { UpdateOrderStatusDto } from './order.dto';
import { Order } from './order.entity';

@Injectable()
export class OrderService extends BaseService<Order> {
  constructor(
    @InjectRepository(Order) repo: Repository<Order>,
    @InjectRepository(Book) private books: Repository<Book>,
    private notifications: NotificationService,
  ) { super(repo, ['book']); }

  /** Mehmon (userId yo'q) yoki ro'yxatdan o'tgan foydalanuvchi buyurtmasi. */
  async place(dto: { customer_name: string; quantity: number; bookId: number }, userId?: number) {
    const book = await this.books.findOneBy({ id: dto.bookId });
    if (!book || !isListed(book)) throw new NotFoundException('Kitob topilmadi');
    const digital = isDigital(book);
    if (digital && !userId) throw new ForbiddenException("Raqamli kitobni sotib olish uchun tizimga kiring");
    if (digital && dto.quantity !== 1) throw new BadRequestException("Raqamli kitob faqat 1 nusxa bo'lib sotiladi");
    if (digital && await this.repo.existsBy({
      userId, bookId: book.id, status: Not('cancelled'), paymentStatus: In(['unpaid', 'paid']),
    })) throw new ConflictException('Bu kitobni allaqachon buyurtma qilgansiz');
    const total = orderTotal(book.price, dto.quantity);
    const order = await this.create({
      customer_name: dto.customer_name,
      quantity: dto.quantity,
      bookId: dto.bookId,
      userId: userId ?? null,
      status: 'new',
      paymentStatus: 'unpaid',
      unitPrice: book.price,
      total,
    });
    if (userId) {
      await this.notifications.notify([userId], {
        type: 'order',
        title: "So'rovingiz qabul qilindi",
        body: `${book.title} — ${dto.quantity} dona. ${digital
          ? 'Administrator tasdiqlagach kitob ochiladi.'
          : 'Administrator tasdiqlagach xabar beramiz.'}`,
      });
    }
    return order;
  }

  /** O'z buyurtmalari (yangilari birinchi). */
  mine(userId: number) {
    return this.repo.find({ where: { userId }, relations: ['book'], order: { createdAt: 'DESC' } });
  }

  async adminUpdate(id: number, dto: UpdateOrderStatusDto) {
    const before = await this.findOne(id);
    const after = await this.update(id, dto);
    if (after.userId) {
      if (dto.paymentStatus === 'paid' && before.paymentStatus !== 'paid') {
        await this.notifications.notify([after.userId], {
          type: 'order',
          title: "So'rovingiz tasdiqlandi",
          email: true,
          body: isDigital(after.book ?? { format: 'physical' })
            ? `${after.book?.title ?? 'Kitob'} endi ochiq — «Xaridlarim» javonidan o'qishingiz mumkin.`
            : `${after.book?.title ?? 'Buyurtma'} tasdiqlandi.`,
        });
      }
      if (dto.status === 'cancelled' && before.status !== 'cancelled') {
        await this.notifications.notify([after.userId], {
          type: 'order', title: "So'rov bekor qilindi", email: true, body: `${after.book?.title ?? 'Buyurtma'} bekor qilindi.`,
        });
      }
    }
    return after;
  }
}
