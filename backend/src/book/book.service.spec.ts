import { Not } from 'typeorm';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { BookService } from './book.service';

function setup(paidOrders = 0) {
  const repo = {
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    create: jest.fn((d) => ({ ...d })),
    save: jest.fn(async (e) => ({ id: 1, ...e })),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const orders = { count: jest.fn().mockResolvedValue(paidOrders) };
  return { repo, orders, service: new BookService(repo as any, orders as any) };
}

const real = (over: any = {}) => ({ id: 1, title: 'A', coverUrl: '/uploads/covers/a.jpg', format: 'physical', contentFile: null, ...over });

describe('BookService', () => {
  it("findAll — kategoriya bilan birga, yangilari birinchi bo'lib qaytaradi", async () => {
    const { repo, service } = setup();
    await service.findAll();
    expect(repo.find).toHaveBeenCalledWith({ relations: ['category'], order: { id: 'DESC' } });
  });

  it("listed — soxta (.svg) va muqovasiz kitoblarni do'kondan chiqarib tashlaydi", async () => {
    const { repo, service } = setup();
    repo.find.mockResolvedValue([
      real({ id: 1 }),
      real({ id: 2, coverUrl: '/uploads/covers/seed-2.svg' }),
      real({ id: 3, coverUrl: null }),
    ]);
    const out = await service.listed();
    expect(out.map((b) => b.id)).toEqual([1]);
  });

  it("listed — raqamli kitob faqat fayli yuklangandan keyin ko'rinadi", async () => {
    const { repo, service } = setup();
    repo.find.mockResolvedValue([
      real({ id: 1, format: 'ebook', contentFile: null }),
      real({ id: 2, format: 'ebook', contentFile: 'x.pdf' }),
    ]);
    expect((await service.listed()).map((b) => b.id)).toEqual([2]);
  });

  it('featured — faqat ko\'rinadigan va is_featured kitoblar', async () => {
    const { repo, service } = setup();
    repo.find.mockResolvedValue([
      real({ id: 2, is_featured: true }),
      real({ id: 1, is_featured: true, coverUrl: null }),
      real({ id: 3, is_featured: false }),
    ]);
    expect((await service.featured()).map((b) => b.id)).toEqual([2]);
  });

  it('publicOne — ko\'rinmas kitob uchun 404', async () => {
    const { repo, service } = setup();
    repo.findOne.mockResolvedValue(real({ coverUrl: '/uploads/covers/seed-1.svg' }));
    await expect(service.publicOne(1)).rejects.toThrow(NotFoundException);
  });

  it('publicOne — haqiqiy muqovali kitobni qaytaradi', async () => {
    const { repo, service } = setup();
    repo.findOne.mockResolvedValue(real());
    await expect(service.publicOne(1)).resolves.toMatchObject({ id: 1 });
  });

  it("findOne — topilmasa 404 beradi", async () => {
    const { repo, service } = setup();
    repo.findOne.mockResolvedValue(null);
    await expect(service.findOne(404)).rejects.toThrow(NotFoundException);
  });

  it("update — muqova yo'lini yangilaydi (cover yuklashda ishlatiladi)", async () => {
    const { repo, service } = setup();
    repo.findOne
      .mockResolvedValueOnce({ id: 1 })
      .mockResolvedValueOnce({ id: 1, coverUrl: '/uploads/covers/a.png' });
    const result = await service.update(1, { coverUrl: '/uploads/covers/a.png' });
    expect(repo.update).toHaveBeenCalledWith(1, { coverUrl: '/uploads/covers/a.png' });
    expect(result).toEqual({ id: 1, coverUrl: '/uploads/covers/a.png' });
  });

  describe('raqamli kontent', () => {
    it("admin har doim ochadi; oddiy foydalanuvchi to'lovsiz ocholmaydi", async () => {
      const { repo, service } = setup(0);
      repo.findOne.mockResolvedValue(real({ format: 'ebook', contentFile: 'k.pdf' }));
      await expect(service.contentPath(1, { sub: 9, role: 'admin' })).resolves.toMatch(/k\.pdf$/);
      await expect(service.contentPath(1, { sub: 9, role: 'user' })).rejects.toThrow(ForbiddenException);
    });

    it("to'langan buyurtmasi bor foydalanuvchi faylni oladi", async () => {
      const { repo, orders, service } = setup(1);
      repo.findOne.mockResolvedValue(real({ format: 'audiobook', contentFile: 'a.mp3' }));
      await expect(service.contentPath(1, { sub: 5, role: 'user' })).resolves.toMatch(/a\.mp3$/);
      expect(orders.count).toHaveBeenCalledWith({ where: { userId: 5, bookId: 1, paymentStatus: 'paid', status: Not('cancelled') } });
    });

    it("fayli yuklanmagan kitob uchun 404", async () => {
      const { repo, service } = setup(1);
      repo.findOne.mockResolvedValue(real({ format: 'ebook', contentFile: null }));
      await expect(service.contentPath(1, { sub: 5, role: 'user' })).rejects.toThrow(NotFoundException);
    });

    it("access — egasi uchun owned=true, hasFile va format qaytaradi", async () => {
      const { repo, service } = setup(1);
      repo.findOne.mockResolvedValue(real({ format: 'ebook', contentFile: 'k.pdf' }));
      await expect(service.access(1, { sub: 5, role: 'user' })).resolves.toEqual({
        format: 'ebook', hasFile: true, owned: true, listed: true,
      });
    });
  });
});
