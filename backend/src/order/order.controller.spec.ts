import { OrderController } from './order.controller';

function setup() {
  const service = { place: jest.fn(), findAll: jest.fn() };
  return { service, controller: new OrderController(service as any) };
}

describe('OrderController', () => {
  it('create — service.place ga uzatadi', async () => {
    const { service, controller } = setup();
    const dto = { customer_name: 'Ali', quantity: 1, bookId: 1 };
    service.place.mockResolvedValue({ id: 1, ...dto });

    await expect(controller.create(dto)).resolves.toEqual({ id: 1, ...dto });
    expect(service.place).toHaveBeenCalledWith(dto);
  });

  it('findAll — barcha buyurtmalarni qaytaradi', async () => {
    const { service, controller } = setup();
    service.findAll.mockResolvedValue([{ id: 1 }]);

    await expect(controller.findAll()).resolves.toEqual([{ id: 1 }]);
  });
});
