import { ConflictException, NotFoundException } from '@nestjs/common';
import { ReviewService } from './review.service';

function setup() {
  const reviews: any = {
    existsBy: jest.fn().mockResolvedValue(false),
    findOneBy: jest.fn(),
    create: jest.fn((x) => ({ ...x })),
    save: jest.fn(async (x) => ({ id: 3, createdAt: new Date(0), updatedAt: new Date(0), ...x })),
    delete: jest.fn().mockResolvedValue({ affected: 1 }),
    update: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const books: any = { existsBy: jest.fn().mockResolvedValue(true) };
  const orders: any = { existsBy: jest.fn().mockResolvedValue(false) };
  const rentals: any = { existsBy: jest.fn().mockResolvedValue(false) };
  return { reviews, books, orders, rentals, service: new ReviewService(reviews, books, orders, rentals) };
}

describe('ReviewService', () => {
  it("sharh yozish: bir foydalanuvchi bir kitobga bitta sharh", async () => {
    const m = setup();
    m.reviews.existsBy.mockResolvedValue(true);
    await expect(m.service.create(7, { bookId: 1, rating: 5 })).rejects.toThrow(ConflictException);
    expect(m.reviews.save).not.toHaveBeenCalled();
  });

  it("sotib olmagan foydalanuvchi sharhi verified=false, sotib olgani verified=true", async () => {
    const m = setup();
    await m.service.create(7, { bookId: 1, rating: 4 });
    expect(m.reviews.save).toHaveBeenLastCalledWith(expect.objectContaining({ verified: false }));

    m.orders.existsBy.mockResolvedValue(true);
    await m.service.create(8, { bookId: 1, rating: 4 });
    expect(m.reviews.save).toHaveBeenLastCalledWith(expect.objectContaining({ verified: true }));
  });

  it("boshqaning sharhini tahrirlash mumkin emas (404)", async () => {
    const m = setup();
    m.reviews.findOneBy.mockResolvedValue(null);
    await expect(m.service.update(7, 3, { rating: 1 })).rejects.toThrow(NotFoundException);
    expect(m.reviews.findOneBy).toHaveBeenCalledWith({ id: 3, userId: 7 });
  });

  it("egasi bo'lmagan oddiy foydalanuvchi o'chira olmaydi, admin o'chira oladi", async () => {
    const m = setup();
    await m.service.remove(7, 'user', 3);
    expect(m.reviews.delete).toHaveBeenLastCalledWith({ id: 3, userId: 7 });
    await m.service.remove(1, 'admin', 3);
    expect(m.reviews.delete).toHaveBeenLastCalledWith({ id: 3 });
  });

  it("forBook: o'rtacha bahoni yaxlitlaydi va faqat ko'rinadiganlarni so'raydi", async () => {
    const m = setup();
    const qb: any = {
      select: jest.fn().mockReturnThis(), addSelect: jest.fn().mockReturnThis(), where: jest.fn().mockReturnThis(),
      leftJoin: jest.fn().mockReturnThis(), orderBy: jest.fn().mockReturnThis(),
      getRawOne: jest.fn().mockResolvedValue({ avg: '4.3333', cnt: '3' }),
      getMany: jest.fn().mockResolvedValue([{ id: 1, rating: 5, user: { id: 2, username: 'ali' } }]),
    };
    m.reviews.createQueryBuilder = jest.fn(() => qb);
    const res = await m.service.forBook(1);
    expect(res.average).toBe(4.3);
    expect(res.count).toBe(3);
    expect(res.items[0]).toMatchObject({ username: 'ali' });
    expect(qb.where).toHaveBeenCalledWith(expect.stringContaining('status'), expect.objectContaining({ s: 'visible' }));
  });
});
