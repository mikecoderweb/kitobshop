import { ConflictException, NotFoundException } from '@nestjs/common';
import { RentalService } from './rental.service';

const DAY = 24 * 60 * 60 * 1000;

function setup() {
  const qb: any = {
    update: jest.fn().mockReturnThis(),
    set: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    execute: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const manager: any = {
    createQueryBuilder: jest.fn(() => qb),
    update: jest.fn().mockResolvedValue({ affected: 1 }),
    save: jest.fn(async (x) => ({ id: 5, ...x })),
    create: jest.fn((_cls, x) => ({ ...x })),
  };
  const ds: any = { transaction: jest.fn(async (cb) => cb(manager)) };
  const rentals: any = {
    existsBy: jest.fn().mockResolvedValue(false),
    findOneBy: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const options: any = { findOneBy: jest.fn(), find: jest.fn(), create: jest.fn((x) => x), save: jest.fn(async (x) => x) };
  const books: any = { findOneBy: jest.fn(), existsBy: jest.fn() };
  const extensions: any = { save: jest.fn(async (x) => ({ id: 9, ...x })), create: jest.fn((x) => x), findOneBy: jest.fn(), update: jest.fn().mockResolvedValue({ affected: 1 }), existsBy: jest.fn().mockResolvedValue(false) };
  const notifications: any = { notify: jest.fn().mockResolvedValue(1) };
  const service = new RentalService(rentals, options, books, extensions, ds, notifications);
  return { service, rentals, options, books, extensions, ds, manager, qb, notifications };
}

const OPTION = { id: 2, bookId: 1, days: 14, price: 5000 };
const BOOK = { id: 1, title: "O'tkan kunlar", availableCopies: 1 };

describe('RentalService.request', () => {
  it("muddat va narxni bazadan oladi, nusxani band qiladi, ijarani 'pending' qiladi", async () => {
    const m = setup();
    m.options.findOneBy.mockResolvedValue(OPTION);
    m.books.findOneBy.mockResolvedValue(BOOK);
    m.rentals.findOne.mockResolvedValue({ id: 5, status: 'pending', days: 14, price: 5000, book: BOOK });

    await m.service.request(7, { bookId: 1, optionId: 2 });

    expect(m.qb.where).toHaveBeenCalledWith(expect.stringContaining('availableCopies'), { id: 1 });
    expect(m.manager.save).toHaveBeenCalledWith(expect.objectContaining({
      userId: 7, bookId: 1, days: 14, price: 5000, status: 'pending',
    }));
    expect(m.notifications.notify).toHaveBeenCalledWith([7], expect.objectContaining({ type: 'rental' }));
  });

  it("muddat boshqa kitobga tegishli bo'lsa 404", async () => {
    const m = setup();
    m.options.findOneBy.mockResolvedValue(null);
    await expect(m.service.request(7, { bookId: 1, optionId: 99 })).rejects.toThrow(NotFoundException);
    expect(m.ds.transaction).not.toHaveBeenCalled();
  });

  it("foydalanuvchida shu kitob uchun ochiq ijara bo'lsa 409", async () => {
    const m = setup();
    m.options.findOneBy.mockResolvedValue(OPTION);
    m.books.findOneBy.mockResolvedValue(BOOK);
    m.rentals.existsBy.mockResolvedValueOnce(true);
    await expect(m.service.request(7, { bookId: 1, optionId: 2 })).rejects.toThrow(ConflictException);
    expect(m.ds.transaction).not.toHaveBeenCalled();
  });

  it("nusxa qolmagan bo'lsa 409 (tranzaksiya ichida)", async () => {
    const m = setup();
    m.options.findOneBy.mockResolvedValue(OPTION);
    m.books.findOneBy.mockResolvedValue({ ...BOOK, availableCopies: 0 });
    m.qb.execute.mockResolvedValueOnce({ affected: 0 });
    await expect(m.service.request(7, { bookId: 1, optionId: 2 })).rejects.toThrow('Bu kitob hozir mavjud emas');
    expect(m.manager.save).not.toHaveBeenCalled();
  });
});

describe('RentalService lifecycle', () => {
  it("confirm: faollashtiradi, muddat = days kun, qolgan kunlarni hisoblaydi", async () => {
    const m = setup();
    m.rentals.findOne
      .mockResolvedValueOnce({ id: 5, userId: 7, status: 'pending', days: 14, book: BOOK })
      .mockResolvedValueOnce({ id: 5, userId: 7, status: 'active', days: 14, book: BOOK, dueAt: new Date(Date.now() + 14 * DAY) });

    const res: any = await m.service.confirm(5);

    const [, patch] = m.rentals.update.mock.calls[0];
    expect(patch.status).toBe('active');
    expect(patch.dueAt.getTime() - patch.startAt.getTime()).toBe(14 * DAY);
    expect(res.remainingDays).toBe(14);
  });

  it("confirm: faqat pending ijarani", async () => {
    const m = setup();
    m.rentals.findOne.mockResolvedValue({ id: 5, userId: 7, status: 'active', days: 14, book: BOOK });
    await expect(m.service.confirm(5)).rejects.toThrow(ConflictException);
  });

  it("return: nusxani qaytaradi (availableCopies + 1)", async () => {
    const m = setup();
    m.rentals.findOne
      .mockResolvedValueOnce({ id: 5, userId: 7, status: 'active', bookId: 1, book: BOOK })
      .mockResolvedValueOnce({ id: 5, userId: 7, status: 'returned', bookId: 1, book: BOOK });
    await m.service.markReturned(5);
    expect(m.qb.set).toHaveBeenCalledWith(expect.objectContaining({ availableCopies: expect.any(Function) }));
    expect(m.manager.update).toHaveBeenCalledWith(expect.anything(), { id: 5, status: 'active' }, expect.objectContaining({ status: 'returned' }));
  });

  it("cancel: faqat pending va faqat egasi; nusxani qaytaradi", async () => {
    const m = setup();
    m.rentals.findOneBy.mockResolvedValue({ id: 5, userId: 7, status: 'active', bookId: 1 });
    await expect(m.service.cancel(7, 5)).rejects.toThrow(ConflictException);

    m.rentals.findOneBy.mockResolvedValue(null);
    await expect(m.service.cancel(8, 5)).rejects.toThrow(NotFoundException);
  });
});

describe('RentalService view (overdue)', () => {
  it("active va muddat o'tgan bo'lsa 'overdue' ko'rsatiladi, qolgan kun 0", () => {
    const { service } = setup();
    const view = (service as any).view({ status: 'active', dueAt: new Date(Date.now() - 2 * DAY) });
    expect(view.status).toBe('overdue');
    expect(view.remainingDays).toBe(0);
  });

  it("active va muddat hali o'tmagan bo'lsa qolgan kunlar hisoblanadi", () => {
    const { service } = setup();
    const view = (service as any).view({ status: 'active', dueAt: new Date(Date.now() + 3 * DAY - 1000) });
    expect(view.status).toBe('active');
    expect(view.remainingDays).toBe(3);
  });

  it("pending/returned holatlar o'zgarmaydi", () => {
    const { service } = setup();
    expect((service as any).view({ status: 'pending', dueAt: null }).status).toBe('pending');
    expect((service as any).view({ status: 'returned', dueAt: new Date(0) }).status).toBe('returned');
  });
});

describe('RentalService extensions', () => {
  it("muddati o'tgan ijarani uzaytirib bo'lmaydi", async () => {
    const m = setup();
    m.rentals.findOneBy.mockResolvedValue({ id: 5, userId: 7, bookId: 1, status: 'active', dueAt: new Date(Date.now() - DAY) });
    await expect(m.service.requestExtension(7, 5, { optionId: 2 })).rejects.toThrow(ConflictException);
    expect(m.extensions.save).not.toHaveBeenCalled();
  });

  it("uzaytirish so'rovi pending bo'lib saqlanadi, muddat variantdan olinadi", async () => {
    const m = setup();
    m.rentals.findOneBy.mockResolvedValue({ id: 5, userId: 7, bookId: 1, status: 'active', dueAt: new Date(Date.now() + DAY) });
    m.options.findOneBy.mockResolvedValue(OPTION);
    await m.service.requestExtension(7, 5, { optionId: 2 });
    expect(m.extensions.save).toHaveBeenCalledWith(expect.objectContaining({ rentalId: 5, days: 14, price: 5000, status: 'pending' }));
  });

  it("boshqa kitobning muddatini ishlatib bo'lmaydi (404)", async () => {
    const m = setup();
    m.rentals.findOneBy.mockResolvedValue({ id: 5, userId: 7, bookId: 1, status: 'active', dueAt: new Date(Date.now() + DAY) });
    m.options.findOneBy.mockResolvedValue(null);
    await expect(m.service.requestExtension(7, 5, { optionId: 99 })).rejects.toThrow(NotFoundException);
  });

  it("tasdiqlash muddatni SQL orqali qo'shadi va eslatma bayroqlarini tozalaydi", async () => {
    const m = setup();
    m.extensions.findOneBy.mockResolvedValue({ id: 9, rentalId: 5, userId: 7, days: 14, status: 'pending' });
    m.rentals.findOne.mockResolvedValue({ id: 5, userId: 7, status: 'active', days: 7, book: BOOK, dueAt: new Date() });
    await m.service.confirmExtension(9);
    expect(m.qb.set).toHaveBeenCalledWith(expect.objectContaining({ reminderSentAt: null, overdueNotifiedAt: null }));
    const setArg = m.qb.set.mock.calls[0][0];
    expect(setArg.dueAt()).toContain('make_interval(days => 14)');
  });
});

describe('RentalService.rejectRequest', () => {
  it("faqat kutilayotgan so'rovni rad etish mumkin", async () => {
    const m = setup();
    m.rentals.findOne.mockResolvedValue({ id: 5, userId: 7, bookId: 1, status: 'active', book: BOOK });
    await expect(m.service.rejectRequest(5)).rejects.toThrow(ConflictException);
    expect(m.ds.transaction).not.toHaveBeenCalled();
  });

  it("pending so'rov rad etiladi va nusxa qaytariladi", async () => {
    const m = setup();
    m.rentals.findOne.mockResolvedValue({ id: 5, userId: 7, bookId: 1, status: 'pending', book: BOOK });
    await m.service.rejectRequest(5);
    expect(m.manager.update).toHaveBeenCalledWith(expect.anything(), { id: 5, status: 'pending' }, { status: 'cancelled' });
    expect(m.notifications.notify).toHaveBeenCalledWith([7], expect.objectContaining({ type: 'rental' }));
  });
});
