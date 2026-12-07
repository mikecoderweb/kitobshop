import { ConflictException, NotFoundException } from '@nestjs/common';
import { WishlistService } from './wishlist.service';

function setup() {
  const repo = {
    find: jest.fn().mockResolvedValue([]),
    countBy: jest.fn().mockResolvedValue(3),
    existsBy: jest.fn().mockResolvedValue(false),
    create: jest.fn((d) => ({ ...d })),
    save: jest.fn(async (e) => ({ id: 1, ...e })),
    delete: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const books = { existsBy: jest.fn().mockResolvedValue(true) };
  return { repo, books, service: new WishlistService(repo as any, books as any) };
}

describe('WishlistService', () => {
  it('add: kitob yo\'q bo\'lsa 404', async () => {
    const { books, repo, service } = setup();
    books.existsBy.mockResolvedValue(false);
    await expect(service.add(1, 9)).rejects.toThrow(NotFoundException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('add: takroriy yozuv 409 (saqlamaydi)', async () => {
    const { repo, service } = setup();
    repo.existsBy.mockResolvedValue(true);
    await expect(service.add(1, 2)).rejects.toThrow(ConflictException);
    expect(repo.save).not.toHaveBeenCalled();
  });

  it('add: bir vaqtdagi unique xatosi (23505) 409 ga aylanadi', async () => {
    const { repo, service } = setup();
    repo.save.mockRejectedValue(Object.assign(new Error('dup'), { code: '23505' }));
    await expect(service.add(1, 2)).rejects.toThrow(ConflictException);
  });

  it('add: boshqa xatolarni o\'zgartirmasdan uzatadi', async () => {
    const { repo, service } = setup();
    repo.save.mockRejectedValue(new Error('db down'));
    await expect(service.add(1, 2)).rejects.toThrow('db down');
  });

  it('add: to\'g\'ri holatda userId va bookId bilan saqlaydi', async () => {
    const { repo, service } = setup();
    await service.add(7, 2);
    expect(repo.save).toHaveBeenCalledWith({ userId: 7, bookId: 2 });
  });

  it('remove: faqat o\'z userId + bookId bo\'yicha o\'chiradi', async () => {
    const { repo, service } = setup();
    await expect(service.remove(7, 2)).resolves.toEqual({ removed: true });
    expect(repo.delete).toHaveBeenCalledWith({ userId: 7, bookId: 2 });
  });

  it('remove: ro\'yxatda yo\'q bo\'lsa 404', async () => {
    const { repo, service } = setup();
    repo.delete.mockResolvedValue({ affected: 0 });
    await expect(service.remove(7, 2)).rejects.toThrow(NotFoundException);
  });

  it('count: foydalanuvchi bo\'yicha sanaydi', async () => {
    const { repo, service } = setup();
    await expect(service.count(7)).resolves.toBe(3);
    expect(repo.countBy).toHaveBeenCalledWith({ userId: 7 });
  });
});
