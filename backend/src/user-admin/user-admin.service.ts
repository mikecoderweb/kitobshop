import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../auth/user.entity';
import { Role } from '../common/role.enum';
import { Order } from '../order/order.entity';
import { Rental } from '../rental/rental.entity';
import { Review } from '../review/review.entity';

const PUBLIC_FIELDS = ['id', 'username', 'firstName', 'lastName', 'email', 'phone', 'role', 'isActive', 'createdAt'] as const;

@Injectable()
export class UserAdminService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(Order) private orders: Repository<Order>,
    @InjectRepository(Rental) private rentals: Repository<Rental>,
    @InjectRepository(Review) private reviews: Repository<Review>,
  ) {}

  /** Parol hash'i hech qachon qaytmaydi. */
  list() {
    return this.users.find({ select: [...PUBLIC_FIELDS], order: { id: 'DESC' } });
  }

  async setActive(actingAdminId: number, id: number, isActive: boolean) {
    if (id === actingAdminId && !isActive) throw new BadRequestException("O'zingizni bloklay olmaysiz");
    const res = await this.users.update(id, { isActive });
    if (!res.affected) throw new NotFoundException('Foydalanuvchi topilmadi');
    return this.users.findOne({ where: { id }, select: [...PUBLIC_FIELDS] });
  }

  async setRole(actingAdminId: number, id: number, role: Role) {
    if (id === actingAdminId && role !== Role.ADMIN) throw new BadRequestException("O'zingizning rolingizni o'zgartira olmaysiz");
    const res = await this.users.update(id, { role });
    if (!res.affected) throw new NotFoundException('Foydalanuvchi topilmadi');
    return this.users.findOne({ where: { id }, select: [...PUBLIC_FIELDS] });
  }

  /** Foydalanuvchi tarixi: buyurtmalar, ijaralar, sharhlar. Faqat admin ko'radi. */
  async history(id: number) {
    const user = await this.users.findOne({ where: { id }, select: [...PUBLIC_FIELDS] });
    if (!user) throw new NotFoundException('Foydalanuvchi topilmadi');
    const [orders, rentals, reviews] = await Promise.all([
      this.orders.find({ where: { userId: id }, relations: ['book'], order: { createdAt: 'DESC' } }),
      this.rentals.find({ where: { userId: id }, relations: ['book'], order: { createdAt: 'DESC' } }),
      this.reviews.find({ where: { userId: id }, relations: ['book'], order: { createdAt: 'DESC' } }),
    ]);
    return {
      user,
      orders: orders.map((o) => ({ id: o.id, bookTitle: o.book?.title, quantity: o.quantity, total: o.total, status: o.status, paymentStatus: o.paymentStatus, createdAt: o.createdAt })),
      rentals: rentals.map((r) => ({ id: r.id, bookTitle: r.book?.title, days: r.days, price: r.price, status: r.status, startAt: r.startAt, dueAt: r.dueAt, returnedAt: r.returnedAt, createdAt: r.createdAt })),
      reviews: reviews.map((r) => ({ id: r.id, bookTitle: r.book?.title, rating: r.rating, body: r.body, status: r.status, createdAt: r.createdAt })),
    };
  }
}
