import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UserAdminService } from './user-admin.service';

function setup() {
  const users: any = {
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn().mockResolvedValue({ id: 2, isActive: false }),
    update: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const orders: any = { find: jest.fn().mockResolvedValue([]) };
  const rentals: any = { find: jest.fn().mockResolvedValue([]) };
  const reviews: any = { find: jest.fn().mockResolvedValue([]) };
  return { users, orders, rentals, reviews, service: new UserAdminService(users, orders, rentals, reviews) };
}

describe('UserAdminService', () => {
  it("ro'yxatda parol maydoni so'raladi emas", async () => {
    const { users, service } = setup();
    await service.list();
    const opts = users.find.mock.calls[0][0];
    expect(opts.select).not.toContain('password');
  });

  it("admin o'zini bloklay olmaydi", async () => {
    const { users, service } = setup();
    await expect(service.setActive(1, 1, false)).rejects.toThrow(BadRequestException);
    expect(users.update).not.toHaveBeenCalled();
  });

  it("mavjud bo'lmagan foydalanuvchi uchun 404", async () => {
    const { users, service } = setup();
    users.update.mockResolvedValue({ affected: 0 });
    await expect(service.setActive(1, 99, false)).rejects.toThrow(NotFoundException);
  });

  it("admin o'zining rolini pasaytira olmaydi", async () => {
    const { users, service } = setup();
    await expect(service.setRole(1, 1, 'user' as any)).rejects.toThrow(BadRequestException);
    expect(users.update).not.toHaveBeenCalled();
  });

  it("boshqa foydalanuvchi roli o'zgartiriladi", async () => {
    const { users, service } = setup();
    await service.setRole(1, 2, 'admin' as any);
    expect(users.update).toHaveBeenCalledWith(2, { role: 'admin' });
  });

  it("tarix: parol yo'q, faqat o'sha foydalanuvchining yozuvlari so'raladi", async () => {
    const { users, orders, rentals, reviews, service } = setup();
    await service.history(2);
    expect(users.findOne.mock.calls[0][0].select).not.toContain('password');
    expect(orders.find.mock.calls[0][0].where).toEqual({ userId: 2 });
    expect(rentals.find.mock.calls[0][0].where).toEqual({ userId: 2 });
    expect(reviews.find.mock.calls[0][0].where).toEqual({ userId: 2 });
  });
});
