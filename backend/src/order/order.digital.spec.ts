import { BadRequestException, ConflictException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { OrderService } from './order.service';

function setup() {
  const orders = {
    find: jest.fn().mockResolvedValue([]),
    findOne: jest.fn(),
    create: jest.fn((d) => ({ ...d })),
    save: jest.fn(async (e) => ({ id: 10, ...e })),
    update: jest.fn(),
    delete: jest.fn(),
    existsBy: jest.fn().mockResolvedValue(false),
  };
  const books = { findOneBy: jest.fn() };
  const notifications = { notify: jest.fn().mockResolvedValue(1) };
  return { orders, books, notifications, service: new OrderService(orders as any, books as any, notifications as any) };
}

const ebook = { id: 5, title: 'Raqamli', price: 30000, coverUrl: '/uploads/covers/e.jpg', format: 'ebook', contentFile: 'e.pdf' };

describe('OrderService — raqamli kitob', () => {
  it("mehmon raqamli kitobni sotib ola olmaydi", async () => {
    const { books, service } = setup();
    books.findOneBy.mockResolvedValue(ebook);
    await expect(service.place({ customer_name: 'Mehmon', quantity: 1, bookId: 5 })).rejects.toThrow(ForbiddenException);
  });

  it("raqamli kitob 1 nusxadan ko'p buyurtma qilinmaydi", async () => {
    const { books, service } = setup();
    books.findOneBy.mockResolvedValue(ebook);
    await expect(service.place({ customer_name: 'Ali', quantity: 2, bookId: 5 }, 7)).rejects.toThrow(BadRequestException);
  });

  it("ro'yxatdan o'tgan foydalanuvchi raqamli kitobni buyurtma qiladi (to'lov kutiladi)", async () => {
    const { orders, books, notifications, service } = setup();
    books.findOneBy.mockResolvedValue(ebook);
    const r: any = await service.place({ customer_name: 'Ali', quantity: 1, bookId: 5 }, 7);
    expect(r.paymentStatus).toBe('unpaid');
    expect(orders.save).toHaveBeenCalled();
    expect(notifications.notify.mock.calls[0][1].body).toMatch(/kitob ochiladi/);
  });

  it('bir xil raqamli kitob ikkinchi marta buyurtma qilinmaydi', async () => {
    const { orders, books, service } = setup();
    books.findOneBy.mockResolvedValue(ebook);
    orders.existsBy.mockResolvedValue(true);
    await expect(service.place({ customer_name: 'Ali', quantity: 1, bookId: 5 }, 7)).rejects.toThrow(ConflictException);
    expect(orders.save).not.toHaveBeenCalled();
  });

  it("do'konda ko'rinmaydigan (fayli yo'q) raqamli kitob buyurtma qilinmaydi", async () => {
    const { books, service } = setup();
    books.findOneBy.mockResolvedValue({ ...ebook, contentFile: null });
    await expect(service.place({ customer_name: 'Ali', quantity: 1, bookId: 5 }, 7)).rejects.toThrow(NotFoundException);
  });

  it("admin to'lovni tasdiqlaganda raqamli kitob ochilganini xabar qiladi", async () => {
    const { orders, notifications, service } = setup();
    orders.findOne.mockResolvedValue({ id: 1, userId: 7, paymentStatus: 'unpaid', status: 'new', book: ebook });
    orders.update.mockResolvedValue(undefined);
    orders.findOne.mockResolvedValueOnce({ id: 1, userId: 7, paymentStatus: 'unpaid', status: 'new', book: ebook })
      .mockResolvedValueOnce({ id: 1, userId: 7, paymentStatus: 'paid', status: 'new', book: ebook });
    await service.adminUpdate(1, { paymentStatus: 'paid' });
    expect(notifications.notify.mock.calls[0][1].body).toMatch(/endi ochiq/);
  });
});
