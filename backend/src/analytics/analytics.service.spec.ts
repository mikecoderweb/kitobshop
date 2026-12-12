import { AnalyticsService } from './analytics.service';

const qbOf = (many: any = []) => {
  const qb: any = {
    select: jest.fn().mockReturnThis(), addSelect: jest.fn().mockReturnThis(), groupBy: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(), limit: jest.fn().mockReturnThis(), getRawMany: jest.fn().mockResolvedValue(many),
  };
  return qb;
};

function setup(saved: any[] = [{ bookId: '1', n: '5' }, { bookId: '3', n: '2' }]) {
  const users: any = { count: jest.fn().mockResolvedValue(12) };
  const books: any = { find: jest.fn().mockResolvedValue([{ id: 1, title: 'A', coverUrl: 'a.jpg' }]) };
  const wishlist: any = { createQueryBuilder: jest.fn(() => qbOf(saved)) };
  return { users, books, wishlist, service: new AnalyticsService(users, books, wishlist) };
}

describe('AnalyticsService.summary', () => {
  it("foydalanuvchilar soni va eng ko'p saqlangan kitoblarni qaytaradi", async () => {
    const m = setup();
    const s = await m.service.summary();
    expect(s.totalUsers).toBe(12);
    expect(s.mostPopular[0]).toMatchObject({ bookId: 1, title: 'A', count: 5 });
    expect(s.mostPopular.find((x) => x.bookId === 3)).toMatchObject({ title: '—', coverUrl: null, count: 2 });
    expect(Object.keys(s).sort()).toEqual(['mostPopular', 'totalUsers']); // ijara/sotuv ko'rsatkichlari yo'q
  });

  it("ma'lumot bo'lmasa bo'sh ro'yxat (kitoblar so'ralmaydi)", async () => {
    const m = setup([]);
    const s = await m.service.summary();
    expect(s).toEqual({ totalUsers: 12, mostPopular: [] });
    expect(m.books.find).not.toHaveBeenCalled();
  });

  it("eng ko'pi bilan 5 ta so'raladi", async () => {
    const m = setup();
    await m.service.summary();
    expect(m.wishlist.createQueryBuilder.mock.results[0].value.limit).toHaveBeenCalledWith(5);
  });
});
