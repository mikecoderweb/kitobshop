import { BookService } from './book.service';

const book = (id: number) => ({ id, title: `B${id}`, coverUrl: '/uploads/covers/x.png', format: 'physical', contentFile: null }) as any;

function make(books: any[], rows: any[] | null) {
  const repo: any = { find: jest.fn().mockResolvedValue(books) };
  const qb: any = { select: jest.fn().mockReturnThis(), addSelect: jest.fn().mockReturnThis(), where: jest.fn().mockReturnThis(), groupBy: jest.fn().mockReturnThis(), getRawMany: jest.fn().mockResolvedValue(rows) };
  const reviews: any = rows === null ? undefined : { createQueryBuilder: jest.fn().mockReturnValue(qb) };
  return { svc: new BookService(repo, {} as any, reviews), qb };
}

describe('BookService — reyting', () => {
  it("o'rtacha bahoni 1 o'nlikkacha yaxlitlaydi va sonini qo'shadi", async () => {
    const { svc } = make([book(1), book(2)], [{ bookId: '1', avg: '4.6666667', n: '3' }]);
    const list = await svc.listed();
    expect(list.find((b) => b.id === 1)).toMatchObject({ rating: 4.7, reviewCount: 3 });
    expect(list.find((b) => b.id === 2)).toMatchObject({ rating: null, reviewCount: 0 });
  });

  it("faqat 'visible' sharhlar hisoblanadi", async () => {
    const { svc, qb } = make([book(1)], []);
    await svc.listed();
    expect(qb.where).toHaveBeenCalledWith('r.status = :s', { s: 'visible' });
  });

  it('sharh repozitoriysi bo\'lmasa ham yiqilmaydi', async () => {
    const { svc } = make([book(1)], null);
    expect((await svc.listed())[0]).toMatchObject({ rating: null, reviewCount: 0 });
  });
});
