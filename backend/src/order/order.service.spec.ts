import { NotFoundException } from '@nestjs/common';
import { OrderService } from './order.service';

function setup() {
  const orders = {
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    create: jest.fn((d) => ({ ...d })),
    save: jest.fn(async (e) => ({ id: 10, ...e })),
    update: jest.fn(),
    delete: jest.fn(),
  };
  const books = { findOneBy: jest.fn() };
  const notifications = { notify: jest.fn().mockResolvedValue(1) };
  const service = new OrderService(orders as any, books as any, notifications as any);
  return { orders, books, notifications, service };
}

const BOOK = { id: 3, title: "O'tkan kunlar", price: 45000, coverUrl: '/uploads/covers/o.jpg', format: 'physical' };

describe('OrderService.place', () => {
  it("narxni bazadan oladi (klient narxi e'tiborga olinmaydi) va jami hisoblaydi", async () => {
    const { orders, books, service } = setup();
    books.findOneBy.mockResolvedValue(BOOK);

    const result: any = await service.place({ customer_name: 'Ali', quantity: 2, bookId: 3 });

    expect(books.findOneBy).toHaveBeenCalledWith({ id: 3 });
    expect(orders.save).toHaveBeenCalledWith(expect.objectContaining({
      unitPrice: 45000, total: 90000, status: 'new', paymentStatus: 'unpaid', userId: null,
    }));
    expect(result).toMatchObject({ id: 10, total: 90000 });
  });

  it("kitob yo'q bo'lsa 404 va buyurtma saqlanmaydi", async () => {
    const { orders, books, service } = setup();
    books.findOneBy.mockResolvedValue(null);

    await expect(service.place({ customer_name: 'Ali', quantity: 1, bookId: 9 })).rejects.toThrow(NotFoundException);
    expect(orders.save).not.toHaveBeenCalled();
  });

  it("ro'yxatdan o'tgan foydalanuvchi buyurtmasi userId bilan saqlanadi va xabar yuboriladi", async () => {
    const { orders, books, notifications, service } = setup();
    books.findOneBy.mockResolvedValue(BOOK);

    await service.place({ customer_name: 'Ali', quantity: 1, bookId: 3 }, 7);

    expect(orders.save).toHaveBeenCalledWith(expect.objectContaining({ userId: 7 }));
    expect(notifications.notify).toHaveBeenCalledWith([7], expect.objectContaining({ type: 'order' }));
  });
});

describe('OrderService.adminUpdate', () => {
  it("to'lov tasdiqlanganda foydalanuvchiga bildirishnoma yuboriladi", async () => {
    const { orders, notifications, service } = setup();
    // findOne: oldingi holat va update'dan keyingi qayta o'qish — ikkalasi ham ro'yxatdan o'tgan foydalanuvchiniki
    orders.findOne.mockResolvedValue({ id: 1, userId: 7, paymentStatus: 'unpaid', status: 'new', book: BOOK });

    await service.adminUpdate(1, { paymentStatus: 'paid' });

    expect(notifications.notify).toHaveBeenCalledWith([7], expect.objectContaining({ title: "So'rovingiz tasdiqlandi", email: true }));
  });

  it("mehmon buyurtmasi (userId yo'q) uchun bildirishnoma yo'q", async () => {
    const { orders, notifications, service } = setup();
    orders.findOne.mockResolvedValue({ id: 1, userId: null, paymentStatus: 'unpaid', status: 'new', book: BOOK });

    await service.adminUpdate(1, { paymentStatus: 'paid' });

    expect(notifications.notify).not.toHaveBeenCalled();
  });
});
