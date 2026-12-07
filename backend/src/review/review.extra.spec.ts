import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ReviewService } from './review.service';

function setup() {
  const qb: any = {
    select: jest.fn().mockReturnThis(), addSelect: jest.fn().mockReturnThis(), where: jest.fn().mockReturnThis(),
    leftJoin: jest.fn().mockReturnThis(), leftJoinAndSelect: jest.fn().mockReturnThis(), orderBy: jest.fn().mockReturnThis(),
    getRawOne: jest.fn().mockResolvedValue({ avg: '4.26', cnt: '3' }),
    getMany: jest.fn().mockResolvedValue([{ id: 1, bookId: 2, userId: 3, rating: 5, user: { id: 3, username: 'ali' }, book: { title: 'T' } }]),
  };
  const reviews: any = {
    createQueryBuilder: jest.fn(() => qb), find: jest.fn().mockResolvedValue([]), existsBy: jest.fn().mockResolvedValue(false),
    findOneBy: jest.fn(), findOneByOrFail: jest.fn(), create: jest.fn((x) => x), save: jest.fn(async (x) => ({ id: 1, ...x })),
    delete: jest.fn().mockResolvedValue({ affected: 1 }), update: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const books: any = { existsBy: jest.fn().mockResolvedValue(true) };
  const orders: any = { existsBy: jest.fn().mockResolvedValue(false) };
  const rentals: any = { existsBy: jest.fn().mockResolvedValue(false) };
  return { qb, reviews, books, orders, rentals, service: new ReviewService(reviews, books, orders, rentals) };
}

describe('ReviewService — qo\'shimcha', () => {
  it('forBook: o\'rtacha 1 xonagacha yaxlitlanadi, soni va sharhlar qaytadi', async () => {
    const m = setup();
    const res = await m.service.forBook(2);
    expect(res.average).toBe(4.3);
    expect(res.count).toBe(3);
    expect(res.items[0]).toMatchObject({ username: 'ali', rating: 5 });
  });

  it('forBook: sharh yo\'q bo\'lsa 0 / 0', async () => {
    const m = setup();
    m.qb.getRawOne.mockResolvedValue({ avg: null, cnt: '0' });
    m.qb.getMany.mockResolvedValue([]);
    await expect(m.service.forBook(2)).resolves.toEqual({ average: 0, count: 0, items: [] });
    m.qb.getRawOne.mockResolvedValue(undefined);
    await expect(m.service.forBook(2)).resolves.toMatchObject({ average: 0, count: 0 });
  });

  it('mine: foydalanuvchi sharhlari', async () => {
    const m = setup();
    m.reviews.find.mockResolvedValue([{ id: 1, bookId: 2, userId: 3, rating: 4, book: { title: 'T' } }]);
    await expect(m.service.mine(3)).resolves.toEqual([expect.objectContaining({ bookTitle: 'T' })]);
  });

  it('create: kitob yo\'q → 404; unique buzilishi → 409; boshqa xato o\'zgarishsiz; ijara bo\'lsa verified', async () => {
    const m = setup();
    m.books.existsBy.mockResolvedValueOnce(false);
    await expect(m.service.create(1, { bookId: 9, rating: 5 } as any)).rejects.toThrow(NotFoundException);
    m.reviews.save.mockRejectedValueOnce({ code: '23505' });
    await expect(m.service.create(1, { bookId: 1, rating: 5 } as any)).rejects.toThrow(ConflictException);
    const boom = new Error('x');
    m.reviews.save.mockRejectedValueOnce(boom);
    await expect(m.service.create(1, { bookId: 1, rating: 5 } as any)).rejects.toBe(boom);
    m.rentals.existsBy.mockResolvedValueOnce(true);
    await m.service.create(1, { bookId: 1, rating: 5, body: '  zo\'r  ' } as any);
    expect(m.reviews.save).toHaveBeenLastCalledWith(expect.objectContaining({ verified: true, body: "zo'r" }));
  });

  it('update: o\'z sharhini tahrirlaydi, bo\'sh matn null bo\'ladi', async () => {
    const m = setup();
    m.reviews.findOneBy.mockResolvedValue({ id: 1, rating: 3, body: 'eski' });
    await m.service.update(1, 1, { rating: 5, body: '   ' } as any);
    expect(m.reviews.save).toHaveBeenLastCalledWith(expect.objectContaining({ rating: 5, body: null }));
    await m.service.update(1, 1, {} as any);
  });

  it('remove: egasi faqat o\'zinikini, admin istalganini; topilmasa 404', async () => {
    const m = setup();
    await m.service.remove(5, 'user', 1);
    expect(m.reviews.delete).toHaveBeenLastCalledWith({ id: 1, userId: 5 });
    await m.service.remove(5, 'admin', 1);
    expect(m.reviews.delete).toHaveBeenLastCalledWith({ id: 1 });
    m.reviews.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.remove(5, 'user', 1)).rejects.toThrow(NotFoundException);
  });

  it('listAll: noto\'g\'ri holat → 400; filtr bilan va filtrsiz', async () => {
    const m = setup();
    expect(() => m.service.listAll('zzz')).toThrow(BadRequestException);
    await m.service.listAll('visible');
    expect(m.qb.where).toHaveBeenCalledWith('r.status = :s', { s: 'visible' });
    m.qb.where.mockClear();
    await m.service.listAll();
    expect(m.qb.where).not.toHaveBeenCalled();
  });

  it('moderate: topilmasa 404, bo\'lmasa yangilangan sharh', async () => {
    const m = setup();
    m.reviews.update.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.moderate(1, 'hidden')).rejects.toThrow(NotFoundException);
    m.reviews.findOneByOrFail.mockResolvedValue({ id: 1, status: 'hidden' });
    await expect(m.service.moderate(1, 'hidden')).resolves.toMatchObject({ status: 'hidden' });
  });
});
