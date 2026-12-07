import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, IsNull, LessThan, Repository } from 'typeorm';
import { NotificationService } from '../notification/notification.service';
import { Rental } from './rental.entity';

const DAY_MS = 24 * 60 * 60 * 1000;
const BATCH = 500;

/**
 * Muddat eslatmalari: "ertaga tugaydi" va "muddati o'tdi".
 * Har bir eslatma ijara uchun bir marta yuboriladi (reminderSentAt / overdueNotifiedAt bayroqlari).
 * REMINDER_INTERVAL_MS (default 1 soat). DISABLE_REMINDERS=true bo'lsa o'chiriladi.
 */
@Injectable()
export class RentalReminderService implements OnModuleInit, OnModuleDestroy {
  private timer?: NodeJS.Timeout;

  constructor(
    @InjectRepository(Rental) private rentals: Repository<Rental>,
    private notifications: NotificationService,
  ) {}

  onModuleInit() {
    if (process.env.DISABLE_REMINDERS === 'true') return;
    const every = Number(process.env.REMINDER_INTERVAL_MS) || 60 * 60 * 1000;
    this.timer = setInterval(() => {
      this.runOnce().catch((e) => console.error('Eslatma xatosi:', e));
    }, every);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  async runOnce(now = new Date()) {
    const soon = await this.rentals.find({
      where: { status: 'active', dueAt: Between(now, new Date(now.getTime() + DAY_MS)), reminderSentAt: IsNull() },
      relations: ['book'], take: BATCH,
    });
    for (const r of soon) {
      await this.notifications.notify([r.userId], {
        type: 'reminder', title: 'Ijara muddati ertaga tugaydi', body: `${r.book.title} — 1 kun qoldi.`,
      });
      await this.rentals.update(r.id, { reminderSentAt: now });
    }

    const late = await this.rentals.find({
      where: { status: 'active', dueAt: LessThan(now), overdueNotifiedAt: IsNull() },
      relations: ['book'], take: BATCH,
    });
    for (const r of late) {
      await this.notifications.notify([r.userId], {
        type: 'reminder', title: "Ijara muddati o'tdi", body: `${r.book.title} — iltimos, tezroq qaytaring.`,
      });
      await this.rentals.update(r.id, { overdueNotifiedAt: now });
    }
    return { reminded: soon.length, overdue: late.length };
  }
}
