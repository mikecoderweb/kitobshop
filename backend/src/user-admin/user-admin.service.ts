import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../auth/user.entity';
import { Role } from '../common/role.enum';
import { Review } from '../review/review.entity';

const PUBLIC_FIELDS = ['id', 'username', 'firstName', 'lastName', 'email', 'phone', 'role', 'isActive', 'createdAt'] as const;

@Injectable()
export class UserAdminService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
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

  /** Foydalanuvchi tarixi: sharhlar. Faqat admin ko'radi. */
  async history(id: number) {
    const user = await this.users.findOne({ where: { id }, select: [...PUBLIC_FIELDS] });
    if (!user) throw new NotFoundException('Foydalanuvchi topilmadi');
    const reviews = await this.reviews.find({ where: { userId: id }, relations: ['book'], order: { createdAt: 'DESC' } });
    return {
      user,
      reviews: reviews.map((r) => ({ id: r.id, bookTitle: r.book?.title, rating: r.rating, body: r.body, status: r.status, createdAt: r.createdAt })),
    };
  }
}
