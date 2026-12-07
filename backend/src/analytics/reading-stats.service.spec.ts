import { ReadingStatsService } from './reading-stats.service';

const qb = (one: any, many: any = []) => {
  const q: any = {};
  ['select', 'addSelect', 'where', 'groupBy', 'orderBy', 'addOrderBy', 'limit', 'having'].forEach((k) => { q[k] = jest.fn().mockReturnValue(q); });
  q.getRawOne = jest.fn().mockResolvedValue(one);
  q.getRawMany = jest.fn().mockResolvedValue(many);
  return q;
};

function setup(over: any = {}) {
  const progQ = [qb({ n: '4' }), qb({ n: '2' }), qb(null, over.byBook ?? [{ bookId: '1', n: '3' }, { bookId: '2', n: '1' }])];
  const progress: any = { createQueryBuilder: jest.fn(() => progQ.shift()) };
  const notes: any = { count: jest.fn().mockResolvedValue(17) };
  const lists: any = { countBy: jest.fn(async ({ list }) => (list === 'later' ? 6 : 9)) };
  const reviews: any = { createQueryBuilder: jest.fn(() => qb(null, over.rated ?? [{ bookId: '2', avg: '4.666', n: '3' }])) };
  const books: any = {
    find: jest.fn().mockResolvedValue([{ id: 1, title: 'A' }, { id: 2, title: 'B' }]),
    createQueryBuilder: jest.fn(() => qb(null, [{ format: 'physical', n: '10' }, { format: 'ebook', n: '30' }])),
  };
  return { svc: new ReadingStatsService(progress, notes, lists, reviews, books), books };
}

describe('ReadingStatsService', () => {
  it("o'quvchilar, qaydlar, to'plamlar va ro'yxatlarni hisoblaydi", async () => {
    const { svc } = setup();
    const s = await svc.summary(new Date('2026-12-07T00:00:00Z'));
    expect(s).toMatchObject({ readers: 4, readers7d: 2, notes: 17, later: 6, done: 9 });
    expect(s.topRead).toEqual([{ bookId: 1, title: 'A', count: 3 }, { bookId: 2, title: 'B', count: 1 }]);
    expect(s.topRated).toEqual([{ bookId: 2, title: 'B', avg: 4.7, count: 3 }]);
    expect(s.formats).toEqual([{ format: 'ebook', count: 30 }, { format: 'physical', count: 10 }]);
  });
  it("ma'lumot bo'lmasa nollar, kitob nomlari so'ralmaydi", async () => {
    const { svc, books } = setup({ byBook: [], rated: [] });
    const s = await svc.summary();
    expect(s.topRead).toEqual([]);
    expect(s.topRated).toEqual([]);
    expect(books.find).not.toHaveBeenCalled();
  });
  it("nomi topilmagan kitob '—' bilan chiqadi", async () => {
    const { svc, books } = setup({ byBook: [{ bookId: '99', n: '1' }] });
    books.find.mockResolvedValue([]);
    expect((await svc.summary()).topRead[0].title).toBe('—');
  });
});
