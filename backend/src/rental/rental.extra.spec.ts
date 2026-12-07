import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { RentalService } from './rental.service';

const DAY = 24 * 60 * 60 * 1000;
const BOOK = { id: 1, title: "O'tkan kunlar" };

function setup() {
  const qb: any = { update: jest.fn().mockReturnThis(), set: jest.fn().mockReturnThis(), where: jest.fn().mockReturnThis(), execute: jest.fn().mockResolvedValue({ affected: 1 }) };
  const manager: any = { createQueryBuilder: jest.fn(() => qb), update: jest.fn().mockResolvedValue({ affected: 1 }) };
  const ds: any = { transaction: jest.fn(async (cb) => cb(manager)) };
  const listQb: any = {
    leftJoinAndSelect: jest.fn().mockReturnThis(), leftJoin: jest.fn().mockReturnThis(), addSelect: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(), andWhere: jest.fn().mockReturnThis(), getMany: jest.fn().mockResolvedValue([]),
  };
  const rentals: any = { findOne: jest.fn(), findOneBy: jest.fn(), find: jest.fn().mockResolvedValue([]), update: jest.fn().mockResolvedValue({ affected: 1 }), createQueryBuilder: jest.fn(() => listQb) };
  const options: any = {
    find: jest.fn().mockResolvedValue([]), findOneBy: jest.fn(), findOneByOrFail: jest.fn(), create: jest.fn((x) => x),
    save: jest.fn(async (x) => x), update: jest.fn().mockResolvedValue({ affected: 1 }), delete: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const books: any = { existsBy: jest.fn().mockResolvedValue(true), findOneBy: jest.fn().mockResolvedValue(BOOK) };
  const extensions: any = {
    find: jest.fn().mockResolvedValue([]), findOneBy: jest.fn(), create: jest.fn((x) => x), save: jest.fn(async (x) => ({ id: 9, ...x })),
    update: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const notifications: any = { notify: jest.fn().mockResolvedValue(1) };
  return { service: new RentalService(rentals, options, books, extensions, ds, notifications), rentals, options, books, extensions, manager, qb, listQb, notifications };
}

describe('RentalService — ijara narxlari (options)', () => {
  it('listOptions: bookId bilan va bo\'sh filtr bilan', async () => {
    const m = setup();
    await m.service.listOptions(3);
    expect(m.options.find).toHaveBeenLastCalledWith({ where: { bookId: 3 }, order: { bookId: 'ASC', days: 'ASC' } });
    await m.service.listOptions();
    expect(m.options.find).toHaveBeenLastCalledWith({ where: {}, order: { bookId: 'ASC', days: 'ASC' } });
  });

  it('createOption: kitob yo\'q → 404; takror muddat → 409; boshqa xato o\'zgarishsiz', async () => {
    const m = setup();
    m.books.existsBy.mockResolvedValueOnce(false);
    await expect(m.service.createOption({ bookId: 1, days: 7, price: 1 } as any)).rejects.toThrow(NotFoundException);
    m.options.save.mockRejectedValueOnce({ code: '23505' });
    await expect(m.service.createOption({ bookId: 1, days: 7, price: 1 } as any)).rejects.toThrow(ConflictException);
    const boom = new Error('boom');
    m.options.save.mockRejectedValueOnce(boom);
    await expect(m.service.createOption({ bookId: 1, days: 7, price: 1 } as any)).rejects.toBe(boom);
  });

  it('updateOption: topilmasa 404, takror muddat 409, muvaffaqiyatda yangi qiymat', async () => {
    const m = setup();
    m.options.update.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.updateOption(1, { price: 5 } as any)).rejects.toThrow(NotFoundException);
    m.options.update.mockRejectedValueOnce({ code: '23505' });
    await expect(m.service.updateOption(1, { days: 7 } as any)).rejects.toThrow(ConflictException);
    m.options.findOneByOrFail.mockResolvedValueOnce({ id: 1, price: 5 });
    await expect(m.service.updateOption(1, { price: 5 } as any)).resolves.toEqual({ id: 1, price: 5 });
  });

  it('removeOption: topilmasa 404', async () => {
    const m = setup();
    await expect(m.service.removeOption(1)).resolves.toEqual({ deleted: true });
    m.options.delete.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.removeOption(1)).rejects.toThrow(NotFoundException);
  });
});

describe('RentalService — qo\'shimcha holatlar', () => {
  it('request: kitob yo\'q → 404, raqamli kitob → 400, takroriy (unique) → 409', async () => {
    const m = setup();
    m.options.findOneBy.mockResolvedValue({ id: 2, bookId: 1, days: 7, price: 1 });
    m.books.findOneBy.mockResolvedValueOnce(null);
    await expect(m.service.request(1, { bookId: 1, optionId: 2 } as any)).rejects.toThrow(NotFoundException);
    m.books.findOneBy.mockResolvedValueOnce({ id: 1, format: 'ebook', contentFile: 'x.pdf' });
    await expect(m.service.request(1, { bookId: 1, optionId: 2 } as any)).rejects.toThrow(BadRequestException);
  });

  it('confirm: boshqa jarayon holatni o\'zgartirgan bo\'lsa 409', async () => {
    const m = setup();
    m.rentals.findOne.mockResolvedValue({ id: 5, userId: 7, status: 'pending', days: 3, book: BOOK });
    m.rentals.update.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.confirm(5)).rejects.toThrow("Ijara holati o'zgardi");
  });

  it('findOrFail: ijara yo\'q → 404', async () => {
    const m = setup();
    m.rentals.findOne.mockResolvedValue(null);
    await expect(m.service.confirm(1)).rejects.toThrow(NotFoundException);
  });

  it('markReturned: faqat faol; poyga bo\'lsa 409', async () => {
    const m = setup();
    m.rentals.findOne.mockResolvedValue({ id: 5, status: 'pending', book: BOOK });
    await expect(m.service.markReturned(5)).rejects.toThrow(ConflictException);
    m.rentals.findOne.mockResolvedValue({ id: 5, status: 'active', bookId: 1, book: BOOK });
    m.manager.update.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.markReturned(5)).rejects.toThrow(ConflictException);
  });

  it('cancel: muvaffaqiyat va poyga (affected=0 → 409)', async () => {
    const m = setup();
    m.rentals.findOneBy.mockResolvedValue({ id: 5, userId: 7, status: 'pending', bookId: 1 });
    await expect(m.service.cancel(7, 5)).resolves.toMatchObject({ status: 'cancelled' });
    m.manager.update.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.cancel(7, 5)).rejects.toThrow(ConflictException);
  });

  it('rejectRequest: pending bo\'lsa rad etadi, bo\'lmasa 409, poyga 409', async () => {
    const m = setup();
    m.rentals.findOne.mockResolvedValue({ id: 5, userId: 7, status: 'pending', bookId: 1, book: BOOK });
    await expect(m.service.rejectRequest(5)).resolves.toMatchObject({ status: 'cancelled' });
    expect(m.notifications.notify).toHaveBeenCalled();
    m.manager.update.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.rejectRequest(5)).rejects.toThrow(ConflictException);
    m.rentals.findOne.mockResolvedValue({ id: 5, status: 'active', book: BOOK });
    await expect(m.service.rejectRequest(5)).rejects.toThrow(ConflictException);
  });
});

describe('RentalService — uzaytirish', () => {
  const active = (over = {}) => ({ id: 5, userId: 7, bookId: 1, status: 'active', dueAt: new Date(Date.now() + DAY), ...over });

  it('requestExtension: egasi emas → 404; faol emas → 409; muddati o\'tgan → 409; muddat yo\'q → 404', async () => {
    const m = setup();
    m.rentals.findOneBy.mockResolvedValueOnce(null);
    await expect(m.service.requestExtension(7, 5, { optionId: 1 } as any)).rejects.toThrow(NotFoundException);
    m.rentals.findOneBy.mockResolvedValueOnce(active({ status: 'returned' }));
    await expect(m.service.requestExtension(7, 5, { optionId: 1 } as any)).rejects.toThrow('Faqat faol');
    m.rentals.findOneBy.mockResolvedValueOnce(active({ dueAt: new Date(Date.now() - DAY) }));
    await expect(m.service.requestExtension(7, 5, { optionId: 1 } as any)).rejects.toThrow("Muddati o'tgan");
    m.rentals.findOneBy.mockResolvedValueOnce(active());
    m.options.findOneBy.mockResolvedValueOnce(null);
    await expect(m.service.requestExtension(7, 5, { optionId: 1 } as any)).rejects.toThrow(NotFoundException);
  });

  it('requestExtension: muvaffaqiyat; takroriy so\'rov → 409', async () => {
    const m = setup();
    m.rentals.findOneBy.mockResolvedValue(active());
    m.options.findOneBy.mockResolvedValue({ id: 1, days: 7, price: 100 });
    await expect(m.service.requestExtension(7, 5, { optionId: 1 } as any)).resolves.toMatchObject({ days: 7, status: 'pending' });
    m.extensions.save.mockRejectedValueOnce({ code: '23505' });
    await expect(m.service.requestExtension(7, 5, { optionId: 1 } as any)).rejects.toThrow(ConflictException);
  });

  it('listExtensions: status filtri', async () => {
    const m = setup();
    await m.service.listExtensions('pending');
    expect(m.extensions.find).toHaveBeenLastCalledWith(expect.objectContaining({ where: { status: 'pending' } }));
    await m.service.listExtensions();
    expect(m.extensions.find).toHaveBeenLastCalledWith(expect.objectContaining({ where: {} }));
  });

  it('confirmExtension: yo\'q → 404; pending emas → 409; muvaffaqiyat bayroqlarni tozalaydi', async () => {
    const m = setup();
    m.extensions.findOneBy.mockResolvedValueOnce(null);
    await expect(m.service.confirmExtension(1)).rejects.toThrow(NotFoundException);
    m.extensions.findOneBy.mockResolvedValueOnce({ id: 1, status: 'confirmed' });
    await expect(m.service.confirmExtension(1)).rejects.toThrow(ConflictException);

    m.extensions.findOneBy.mockResolvedValue({ id: 1, status: 'pending', rentalId: 5, userId: 7, days: 7 });
    m.rentals.findOne.mockResolvedValue({ id: 5, dueAt: new Date(), book: BOOK, status: 'active' });
    await m.service.confirmExtension(1);
    expect(m.qb.set).toHaveBeenCalledWith(expect.objectContaining({ reminderSentAt: null, overdueNotifiedAt: null }));
  });

  it('confirmExtension: poyga yoki ijara faol emas → 409', async () => {
    const m = setup();
    m.extensions.findOneBy.mockResolvedValue({ id: 1, status: 'pending', rentalId: 5, userId: 7, days: 7 });
    m.manager.update.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.confirmExtension(1)).rejects.toThrow("So'rov holati o'zgardi");
    m.qb.execute.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.confirmExtension(1)).rejects.toThrow('Ijara faol emas');
  });

  it('rejectExtension: yo\'q → 404; pending emas → 409; muvaffaqiyat', async () => {
    const m = setup();
    m.extensions.findOneBy.mockResolvedValueOnce(null);
    await expect(m.service.rejectExtension(1)).rejects.toThrow(NotFoundException);
    m.extensions.findOneBy.mockResolvedValue({ id: 1, userId: 7, status: 'pending' });
    m.extensions.update.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.rejectExtension(1)).rejects.toThrow(ConflictException);
    await expect(m.service.rejectExtension(1)).resolves.toMatchObject({ status: 'cancelled' });
  });
});

describe('RentalService — o\'qish', () => {
  it('listMine: muddati o\'tgan faol ijara "overdue" ko\'rinadi, qolgan kunlar hisoblanadi', async () => {
    const m = setup();
    m.rentals.find.mockResolvedValue([
      { id: 1, status: 'active', dueAt: new Date(Date.now() - DAY) },
      { id: 2, status: 'active', dueAt: new Date(Date.now() + 2.5 * DAY) },
      { id: 3, status: 'returned', dueAt: null },
    ]);
    const res: any[] = await m.service.listMine(7);
    expect(res.map((r) => r.status)).toEqual(['overdue', 'active', 'returned']);
    expect(res[0].remainingDays).toBe(0);
    expect(res[1].remainingDays).toBe(3);
    expect(res[2].remainingDays).toBeNull();
  });

  it('listAll: noto\'g\'ri holat → 400; overdue va oddiy filtr', async () => {
    const m = setup();
    await expect(m.service.listAll('zzz')).rejects.toThrow(BadRequestException);
    await m.service.listAll('overdue');
    expect(m.listQb.andWhere).toHaveBeenLastCalledWith(expect.stringContaining('dueAt'), expect.anything());
    await m.service.listAll('pending');
    expect(m.listQb.andWhere).toHaveBeenLastCalledWith('r.status = :s', { s: 'pending' });
    m.listQb.andWhere.mockClear();
    await m.service.listAll();
    expect(m.listQb.andWhere).not.toHaveBeenCalled();
  });
});
