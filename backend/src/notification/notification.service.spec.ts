import { BadRequestException, NotFoundException } from '@nestjs/common';
import { NotificationService } from './notification.service';

function setup(allUserIds: number[] = [1, 2, 3]) {
  const repo = {
    find: jest.fn().mockResolvedValue([]),
    findOneBy: jest.fn(),
    countBy: jest.fn().mockResolvedValue(2),
    update: jest.fn().mockResolvedValue({ affected: 2 }),
    create: jest.fn((d) => ({ ...d })),
    save: jest.fn(async (rows) => rows),
  };
  const users = {
    find: jest.fn(async (opts: any) => {
      if (opts?.where) return allUserIds.filter((id) => opts.where.id.value.includes(id)).map((id) => ({ id }));
      return allUserIds.map((id) => ({ id }));
    }),
  };
  return { repo, users, service: new NotificationService(repo as any, users as any) };
}

describe('NotificationService', () => {
  it('markRead: boshqa foydalanuvchining bildirishnomasi 404 (findOneBy userId bilan)', async () => {
    const { repo, service } = setup();
    repo.findOneBy.mockResolvedValue(null);
    await expect(service.markRead(1, 50)).rejects.toThrow(NotFoundException);
    expect(repo.findOneBy).toHaveBeenCalledWith({ id: 50, userId: 1 });
  });

  it('markRead: o\'qilmagan bildirishnomani o\'qilgan qiladi', async () => {
    const { repo, service } = setup();
    repo.findOneBy.mockResolvedValue({ id: 5, userId: 1, isRead: false });
    const res = await service.markRead(1, 5);
    expect(repo.update).toHaveBeenCalledWith(5, { isRead: true });
    expect(res.isRead).toBe(true);
  });

  it('markAllRead: faqat shu foydalanuvchining o\'qilmaganlarini yangilaydi', async () => {
    const { repo, service } = setup();
    await expect(service.markAllRead(4)).resolves.toEqual({ updated: 2 });
    expect(repo.update).toHaveBeenCalledWith({ userId: 4, isRead: false }, { isRead: true });
  });

  it('announce: userIds berilmasa barcha foydalanuvchilarga yuboradi', async () => {
    const { repo, service } = setup([1, 2, 3]);
    await expect(service.announce({ title: 'Salom', body: 'Matn' })).resolves.toEqual({ sent: 3 });
    const rows = repo.save.mock.calls[0][0];
    expect(rows.map((r: any) => r.userId)).toEqual([1, 2, 3]);
    expect(rows.every((r: any) => r.type === 'announcement')).toBe(true);
  });

  it('announce: tanlangan foydalanuvchilarga yuboradi, mavjud bo\'lmaganlarini o\'tkazib yuboradi', async () => {
    const { repo, service } = setup([1, 2, 3]);
    await expect(service.announce({ title: 'T', body: 'B', userIds: [2, 99] })).resolves.toEqual({ sent: 1 });
    expect(repo.save.mock.calls[0][0].map((r: any) => r.userId)).toEqual([2]);
  });

  it('announce: hech kim topilmasa 400 va hech narsa saqlanmaydi', async () => {
    const { repo, service } = setup([1]);
    await expect(service.announce({ title: 'T', body: 'B', userIds: [77] })).rejects.toThrow(BadRequestException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('notify: bo\'sh ro\'yxat uchun hech narsa yozmaydi', async () => {
    const { repo, service } = setup();
    await expect(service.notify([], { title: 'T', body: 'B' })).resolves.toBe(0);
    expect(repo.save).not.toHaveBeenCalled();
  });
});
