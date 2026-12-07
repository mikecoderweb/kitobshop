import { AnalyticsService } from './analytics.service';

const qbOf = (raw: any, many: any = []) => {
  const qb: any = {
    select: jest.fn().mockReturnThis(), addSelect: jest.fn().mockReturnThis(), where: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(), getRawOne: jest.fn().mockResolvedValue(raw), getRawMany: jest.fn().mockResolvedValue(many),
  };
  return qb;
};

function setup() {
  const users: any = { count: jest.fn().mockResolvedValue(12) };
  const rentalsQb = [qbOf({ sum: '1000' }), qbOf(null, [{ bookId: '1', n: '3' }, { bookId: '2', n: '1' }])];
  const rentals: any = { count: jest.fn().mockResolvedValue(4), createQueryBuilder: jest.fn(() => rentalsQb.shift()) };
  const extensions: any = { createQueryBuilder: jest.fn(() => qbOf({ sum: '500' })) };
  const ordersQb = [qbOf(null, [{ bookId: '1', n: '2' }]), qbOf({ sum: '7000' })];
  const orders: any = { createQueryBuilder: jest.fn(() => ordersQb.shift()) };
  const books: any = { find: jest.fn().mockResolvedValue([{ id: 1, title: 'A', coverUrl: 'a.jpg' }]) };
  const wishlist: any = { createQueryBuilder: jest.fn(() => qbOf(null, [{ bookId: '3', n: '5' }])) };
  return { users, rentals, extensions, orders, books, wishlist, service: new AnalyticsService(users, rentals, extensions, orders, books, wishlist) };
}

describe('AnalyticsService.summary', () => {
  it('daromad, faol ijaralar va reytinglarni hisoblaydi', async () => {
    const m = setup();
    const s = await m.service.summary();
    expect(s.totalUsers).toBe(12);
    expect(s.activeRentals).toBe(4);
    expect(s.orderRevenue).toBe(7000);
    expect(s.rentalRevenue).toBe(1500); // ijara + uzaytirish
    expect(s.mostRented[0]).toMatchObject({ bookId: 1, title: 'A', count: 3 });
    expect(s.mostPurchased).toEqual([expect.objectContaining({ bookId: 1, count: 2 })]);
    // mashhurlik = ijara + sotib olish + saqlash: kitob 1 → 3+2 = 5, kitob 3 → 5; kitob 2 → 1
    expect(s.mostPopular.map((x) => x.bookId).sort()).toEqual([1, 2, 3]);
    expect(s.mostPopular.find((x) => x.bookId === 3)).toMatchObject({ title: '—', coverUrl: null });
  });

  it('ma\'lumot bo\'lmasa nollar va bo\'sh ro\'yxatlar (kitoblar so\'ralmaydi)', async () => {
    const m = setup();
    m.rentals.createQueryBuilder = jest.fn(() => qbOf(null, []));
    m.extensions.createQueryBuilder = jest.fn(() => qbOf(undefined));
    m.orders.createQueryBuilder = jest.fn(() => qbOf(undefined, []));
    m.wishlist.createQueryBuilder = jest.fn(() => qbOf(null, []));
    const s = await m.service.summary();
    expect(s).toMatchObject({ orderRevenue: 0, rentalRevenue: 0, mostRented: [], mostPurchased: [], mostPopular: [] });
    expect(m.books.find).not.toHaveBeenCalled();
  });

  it('reyting eng ko\'pi bilan 5 ta', async () => {
    const m = setup();
    const many = Array.from({ length: 9 }, (_, i) => ({ bookId: String(i + 1), n: String(10 - i) }));
    m.rentals.createQueryBuilder = jest.fn(() => qbOf({ sum: 0 }, many));
    m.orders.createQueryBuilder = jest.fn(() => qbOf({ sum: 0 }, []));
    m.wishlist.createQueryBuilder = jest.fn(() => qbOf(null, []));
    const s = await m.service.summary();
    expect(s.mostRented).toHaveLength(5);
    expect(s.mostRented[0].count).toBe(10);
  });
});

describe('AnalyticsService.daily', () => {
  const dayQb = (rows: any[]) => ({ ...qbOf(null, rows) });
  const build = (oRows: any[], rRows: any[]) => {
    const m = setup();
    m.orders.createQueryBuilder = jest.fn(() => dayQb(oRows));
    m.rentals.createQueryBuilder = jest.fn(() => dayQb(rRows));
    return m;
  };

  it('har kun uchun yozuv chiqaradi (bo\'sh kunlar 0), bugun oxirida', async () => {
    const today = new Date().toISOString().slice(0, 10);
    const m = build([{ day: today, n: '2' }], [{ day: today, n: '1' }]);
    const out = await m.service.daily(3);
    expect(out).toHaveLength(3);
    expect(out[2]).toEqual({ day: today, orders: 2, rentals: 1 });
    expect(out[0]).toMatchObject({ orders: 0, rentals: 0 });
  });

  it('kunlar soni 1..90 oralig\'ida cheklanadi; noto\'g\'ri qiymat → 14', async () => {
    const m = build([], []);
    expect(await m.service.daily(0 as any)).toHaveLength(14); // 0 → falsy → 14
    expect(await m.service.daily(500)).toHaveLength(90);
    expect(await m.service.daily(-5)).toHaveLength(1);
    expect(await m.service.daily('abc' as any)).toHaveLength(14);
  });
});
