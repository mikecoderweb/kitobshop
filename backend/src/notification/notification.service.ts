import { BadRequestException, Injectable, Logger, NotFoundException, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { User } from '../auth/user.entity';
import { MailService } from '../common/mail.service';
import { AnnounceDto } from './notification.dto';
import { Notification } from './notification.entity';

@Injectable()
export class NotificationService {
  constructor(
    @InjectRepository(Notification) private repo: Repository<Notification>,
    @InjectRepository(User) private users: Repository<User>,
    @Optional() private mail?: MailService,
  ) {}

  private log = new Logger('Notification');

  list(userId: number, limit = 50) {
    return this.repo.find({ where: { userId }, order: { createdAt: 'DESC' }, take: limit });
  }

  unreadCount(userId: number) {
    return this.repo.countBy({ userId, isRead: false });
  }

  async markRead(userId: number, id: number) {
    const item = await this.repo.findOneBy({ id, userId });
    if (!item) throw new NotFoundException('Bildirishnoma topilmadi');
    if (!item.isRead) await this.repo.update(id, { isRead: true });
    return { ...item, isRead: true };
  }

  async markAllRead(userId: number) {
    const res = await this.repo.update({ userId, isRead: false }, { isRead: true });
    return { updated: res.affected ?? 0 };
  }

  /** Boshqa modullar (buyurtma, ijara) shu metodni chaqiradi. */
  async notify(userIds: number[], n: { title: string; body: string; type?: string; email?: boolean }) {
    if (!userIds.length) return 0;
    const rows = userIds.map((userId) => this.repo.create({ userId, title: n.title, body: n.body, type: n.type ?? 'system' }));
    await this.repo.save(rows);
    if (n.email) await this.emailTo(userIds, n.title, n.body);
    return rows.length;
  }

  /** Muhim bildirishnomalar emailga ham ketadi. Xat yuborilmasa ham asosiy jarayon to'xtamaydi. */
  private async emailTo(userIds: number[], subject: string, text: string) {
    if (!this.mail) return;
    try {
      const found = await this.users.find({ where: { id: In(userIds) }, select: ['id', 'email'] });
      await Promise.all(found.filter((u) => u.email).map((u) =>
        this.mail!.send({ to: u.email, subject: `KitobShop — ${subject}`, text: `${text}\n\nKitobShop` })
          .catch((e) => this.log.warn(`Email yuborilmadi (${u.id}): ${e?.message ?? e}`))));
    } catch (e) { this.log.warn(`Email tayyorlashda xato: ${(e as Error)?.message ?? e}`); }
  }

  /** Admin e'loni: userIds berilsa — tanlanganlarga, aks holda hammaga. */
  async announce(dto: AnnounceDto) {
    let ids: number[];
    if (dto.userIds?.length) {
      const found = await this.users.find({ where: { id: In(dto.userIds) }, select: ['id'] });
      ids = found.map((u) => u.id);
      if (!ids.length) throw new BadRequestException('Tanlangan foydalanuvchilar topilmadi');
    } else {
      ids = (await this.users.find({ select: ['id'] })).map((u) => u.id);
    }
    const sent = await this.notify(ids, { type: 'announcement', title: dto.title, body: dto.body });
    return { sent };
  }
}
