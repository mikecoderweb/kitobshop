import {
  BadRequestException, ConflictException, Injectable, NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, LessThan, Repository } from 'typeorm';
import { RentalExtension } from './rental-extension.entity';
import { Book } from '../book/book.entity';
import { isDigital } from '../book/book.listing';
import { NotificationService } from '../notification/notification.service';
import { RENTAL_STORED_STATUSES, Rental } from './rental.entity';
import { RentalOption } from './rental-option.entity';
import { ExtendRentalDto, RentalOptionDto, RequestRentalDto, UpdateRentalOptionDto } from './rental.dto';

const DAY_MS = 24 * 60 * 60 * 1000;
const FILTER_STATUSES = [...RENTAL_STORED_STATUSES, 'overdue'];
const fmtDate = (d: Date) => new Date(d).toLocaleDateString('uz-UZ');
const uniqueOr = (e: any, msg: string) => (e?.code === '23505' ? new ConflictException(msg) : e);

@Injectable()
export class RentalService {
  constructor(
    @InjectRepository(Rental) private rentals: Repository<Rental>,
    @InjectRepository(RentalOption) private options: Repository<RentalOption>,
    @InjectRepository(Book) private books: Repository<Book>,
    @InjectRepository(RentalExtension) private extensions: Repository<RentalExtension>,
    private ds: DataSource,
    private notifications: NotificationService,
  ) {}

  // ---------- muddat/narx (admin boshqaradi, hamma ko'radi) ----------

  listOptions(bookId?: number) {
    return this.options.find({ where: bookId ? { bookId } : {}, order: { bookId: 'ASC', days: 'ASC' } });
  }

  async createOption(dto: RentalOptionDto) {
    if (!(await this.books.existsBy({ id: dto.bookId }))) throw new NotFoundException('Kitob topilmadi');
    try {
      return await this.options.save(this.options.create(dto));
    } catch (e) {
      throw uniqueOr(e, 'Bu kitob uchun shu muddat allaqachon mavjud');
    }
  }

  async updateOption(id: number, dto: UpdateRentalOptionDto) {
    try {
      const res = await this.options.update(id, dto);
      if (!res.affected) throw new NotFoundException('Ijara muddati topilmadi');
    } catch (e) {
      throw uniqueOr(e, 'Bu kitob uchun shu muddat allaqachon mavjud');
    }
    return this.options.findOneByOrFail({ id });
  }

  async removeOption(id: number) {
    const res = await this.options.delete(id);
    if (!res.affected) throw new NotFoundException('Ijara muddati topilmadi');
    return { deleted: true };
  }

  // ---------- ijara hayot sikli ----------

  /** So'rov: nusxa band qilinadi, ijara "pending" bo'ladi. To'lov tasdiqlangach admin "confirm" qiladi. */
  async request(userId: number, dto: RequestRentalDto) {
    const option = await this.options.findOneBy({ id: dto.optionId, bookId: dto.bookId });
    if (!option) throw new NotFoundException('Ijara muddati topilmadi');
    const book = await this.books.findOneBy({ id: dto.bookId });
    if (!book) throw new NotFoundException('Kitob topilmadi');
    if (isDigital(book)) throw new BadRequestException("Raqamli kitob ijaraga berilmaydi, uni sotib oling");

    const open = await this.rentals.existsBy({ userId, bookId: book.id, status: 'pending' })
      || await this.rentals.existsBy({ userId, bookId: book.id, status: 'active' });
    if (open) throw new ConflictException('Bu kitob uchun faol ijara mavjud');

    const rental = await this.ds.transaction(async (m) => {
      await this.takeCopy(m, book.id);
      return m.save(m.create(Rental, {
        userId, bookId: book.id, days: option.days, price: option.price, status: 'pending',
      }));
    }).catch((e) => { throw uniqueOr(e, 'Bu kitob uchun faol ijara mavjud'); });

    await this.notifications.notify([userId], {
      type: 'rental',
      title: "Ijara so'rovi qabul qilindi",
      body: `${book.title} — ${option.days} kun. Administrator tasdiqlagach ijara faollashadi.`,
    });
    return this.view(await this.findOrFail(rental.id));
  }

  async cancel(userId: number, id: number) {
    const r = await this.rentals.findOneBy({ id, userId });
    if (!r) throw new NotFoundException('Ijara topilmadi');
    if (r.status !== 'pending') throw new ConflictException('Faqat kutilayotgan ijarani bekor qilish mumkin');

    await this.ds.transaction(async (m) => {
      const upd = await m.update(Rental, { id, status: 'pending' }, { status: 'cancelled' });
      if (!upd.affected) throw new ConflictException("Ijara holati o'zgardi, qayta urinib ko'ring");
      await this.releaseCopy(m, r.bookId);
    });
    return { ...r, status: 'cancelled', remainingDays: null };
  }

  async confirm(id: number) {
    const r = await this.findOrFail(id);
    if (r.status !== 'pending') throw new ConflictException('Faqat kutilayotgan ijarani tasdiqlash mumkin');
    const startAt = new Date();
    const dueAt = new Date(startAt.getTime() + r.days * DAY_MS);
    const upd = await this.rentals.update({ id, status: 'pending' }, { status: 'active', startAt, dueAt });
    if (!upd.affected) throw new ConflictException("Ijara holati o'zgardi");

    await this.notifications.notify([r.userId], {
      type: 'rental', title: 'Ijara faollashtirildi', email: true,
      body: `${r.book.title} — ${fmtDate(dueAt)} gacha. Muddatida qaytaring.`,
    });
    return this.view(await this.findOrFail(id), startAt);
  }

  async markReturned(id: number) {
    const r = await this.findOrFail(id);
    if (r.status !== 'active') throw new ConflictException('Faqat faol ijarani qaytarish mumkin');

    await this.ds.transaction(async (m) => {
      const upd = await m.update(Rental, { id, status: 'active' }, { status: 'returned', returnedAt: new Date() });
      if (!upd.affected) throw new ConflictException("Ijara holati o'zgardi");
      await m.update(RentalExtension, { rentalId: id, status: 'pending' }, { status: 'cancelled' });
      await this.releaseCopy(m, r.bookId);
    });

    await this.notifications.notify([r.userId], {
      type: 'rental', title: 'Ijara yakunlandi', body: `${r.book.title} qaytarildi. Rahmat!`,
    });
    return this.view(await this.findOrFail(id));
  }

  /** Admin: kutilayotgan so'rovni rad etadi (nusxa qaytariladi). */
  async rejectRequest(id: number) {
    const r = await this.findOrFail(id);
    if (r.status !== 'pending') throw new ConflictException("Faqat kutilayotgan so'rovni rad etish mumkin");
    await this.ds.transaction(async (m) => {
      const upd = await m.update(Rental, { id, status: 'pending' }, { status: 'cancelled' });
      if (!upd.affected) throw new ConflictException("So'rov holati o'zgardi");
      await this.releaseCopy(m, r.bookId);
    });
    await this.notifications.notify([r.userId], {
      type: 'rental', title: "Ijara so'rovi rad etildi", email: true, body: `${r.book.title} — so'rov administrator tomonidan rad etildi.`,
    });
    return { ...r, status: 'cancelled', remainingDays: null };
  }

  // ---------- uzaytirish ----------

  /** Foydalanuvchi faol (muddati o'tmagan) ijarani uzaytirish so'raydi. Admin tasdiqlaydi. */
  async requestExtension(userId: number, rentalId: number, dto: ExtendRentalDto) {
    const r = await this.rentals.findOneBy({ id: rentalId, userId });
    if (!r) throw new NotFoundException('Ijara topilmadi');
    if (r.status !== 'active') throw new ConflictException('Faqat faol ijarani uzaytirish mumkin');
    if (r.dueAt <= new Date()) throw new ConflictException("Muddati o'tgan ijarani uzaytirib bo'lmaydi");

    const option = await this.options.findOneBy({ id: dto.optionId, bookId: r.bookId });
    if (!option) throw new NotFoundException('Ijara muddati topilmadi');

    const ext = await this.extensions.save(this.extensions.create({
      rentalId, userId, days: option.days, price: option.price, status: 'pending',
    })).catch((e) => { throw uniqueOr(e, "Uzaytirish so'rovi allaqachon yuborilgan"); });

    const book = await this.books.findOneBy({ id: r.bookId });
    await this.notifications.notify([userId], {
      type: 'rental', title: "Uzaytirish so'rovi qabul qilindi",
      body: `${book?.title ?? 'Ijara'} — +${option.days} kun. To'lov tasdiqlangach muddat uzaytiriladi.`,
    });
    return ext;
  }

  listExtensions(status?: string) {
    return this.extensions.find({
      where: status ? { status } : {}, relations: ['rental', 'rental.book'], order: { createdAt: 'DESC' },
    });
  }

  /** Tasdiqlash: muddat qo'shiladi va eslatma bayroqlari tozalanadi (yangi muddat uchun qayta eslatiladi). */
  async confirmExtension(extId: number) {
    const ext = await this.extensions.findOneBy({ id: extId });
    if (!ext) throw new NotFoundException("So'rov topilmadi");
    if (ext.status !== 'pending') throw new ConflictException("Faqat kutilayotgan so'rovni tasdiqlash mumkin");

    await this.ds.transaction(async (m) => {
      const upd = await m.update(RentalExtension, { id: extId, status: 'pending' }, { status: 'confirmed' });
      if (!upd.affected) throw new ConflictException("So'rov holati o'zgardi");
      const res = await m.createQueryBuilder().update(Rental)
        .set({
          dueAt: () => `"dueAt" + make_interval(days => ${Number(ext.days)})`,
          reminderSentAt: null,
          overdueNotifiedAt: null,
        })
        .where('id = :id AND status = :s', { id: ext.rentalId, s: 'active' })
        .execute();
      if (!res.affected) throw new ConflictException('Ijara faol emas');
    });

    const r = await this.findOrFail(ext.rentalId);
    await this.notifications.notify([ext.userId], {
      type: 'rental', title: 'Ijara uzaytirildi',
      body: `${r.book.title} — +${ext.days} kun. Yangi muddat: ${fmtDate(r.dueAt)}.`,
    });
    return this.view(r);
  }

  async rejectExtension(extId: number) {
    const ext = await this.extensions.findOneBy({ id: extId });
    if (!ext) throw new NotFoundException("So'rov topilmadi");
    const upd = await this.extensions.update({ id: extId, status: 'pending' }, { status: 'cancelled' });
    if (!upd.affected) throw new ConflictException("Faqat kutilayotgan so'rovni rad etish mumkin");
    await this.notifications.notify([ext.userId], {
      type: 'rental', title: "Uzaytirish so'rovi rad etildi", body: "Batafsil ma'lumot uchun administratorga murojaat qiling.",
    });
    return { ...ext, status: 'cancelled' };
  }

  // ---------- o'qish ----------

  async listMine(userId: number) {
    const now = new Date();
    const rows = await this.rentals.find({
      where: { userId }, relations: ['book', 'extensions'], order: { createdAt: 'DESC' },
    });
    return rows.map((r) => this.view(r, now));
  }

  /** Admin ro'yxati. Foydalanuvchi faqat id va username bilan chiqadi (parol hash'i yo'q). */
  async listAll(status?: string) {
    if (status && !FILTER_STATUSES.includes(status)) throw new BadRequestException("Noto'g'ri holat");
    const now = new Date();
    const qb = this.rentals.createQueryBuilder('r')
      .leftJoinAndSelect('r.book', 'b')
      .leftJoin('r.user', 'u').addSelect(['u.id', 'u.username'])
      .orderBy('r.createdAt', 'DESC');
    if (status === 'overdue') qb.andWhere('r.status = :s AND r.dueAt < :now', { s: 'active', now });
    else if (status) qb.andWhere('r.status = :s', { s: status });
    const rows = await qb.getMany();
    return rows.map((r) => this.view(r, now));
  }

  // ---------- yordamchilar ----------

  /** Nusxani atomik band qiladi: faqat availableCopies > 0 bo'lsa kamaytiradi (poyga sharoitida ham to'g'ri). */
  private async takeCopy(m: EntityManager, bookId: number) {
    const res = await m.createQueryBuilder().update(Book)
      .set({ availableCopies: () => '"availableCopies" - 1' })
      .where('id = :id AND "availableCopies" > 0', { id: bookId })
      .execute();
    if (!res.affected) throw new ConflictException('Bu kitob hozir mavjud emas');
  }

  private async releaseCopy(m: EntityManager, bookId: number) {
    await m.createQueryBuilder().update(Book)
      .set({ availableCopies: () => '"availableCopies" + 1' })
      .where('id = :id', { id: bookId })
      .execute();
  }

  private async findOrFail(id: number) {
    const r = await this.rentals.findOne({ where: { id }, relations: ['book', 'extensions'] });
    if (!r) throw new NotFoundException('Ijara topilmadi');
    return r;
  }

  /** Ko'rinish: active + muddat o'tgan → "overdue"; active uchun qolgan kunlar. */
  private view(r: Rental, now = new Date()) {
    const isActive = r.status === 'active';
    const overdue = isActive && !!r.dueAt && r.dueAt < now;
    const remainingDays = isActive && r.dueAt
      ? Math.max(0, Math.ceil((r.dueAt.getTime() - now.getTime()) / DAY_MS))
      : null;
    return { ...r, status: overdue ? 'overdue' : r.status, remainingDays };
  }
}
