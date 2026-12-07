import { RentalReminderService } from './rental-reminder.service';

const DAY = 24 * 60 * 60 * 1000;

function setup(soon: any[], late: any[]) {
  const rentals: any = {
    find: jest.fn().mockResolvedValueOnce(soon).mockResolvedValueOnce(late),
    update: jest.fn().mockResolvedValue({ affected: 1 }),
  };
  const notifications: any = { notify: jest.fn().mockResolvedValue(1) };
  return { rentals, notifications, service: new RentalReminderService(rentals, notifications) };
}

describe('RentalReminderService.runOnce', () => {
  it("ertaga tugaydigan ijaraga eslatma yuboradi va bayroqni belgilaydi", async () => {
    const now = new Date();
    const r = { id: 1, userId: 7, book: { title: 'Kitob' } };
    const { rentals, notifications, service } = setup([r], []);

    await expect(service.runOnce(now)).resolves.toEqual({ reminded: 1, overdue: 0 });

    expect(notifications.notify).toHaveBeenCalledWith([7], expect.objectContaining({ title: 'Ijara muddati ertaga tugaydi' }));
    expect(rentals.update).toHaveBeenCalledWith(1, { reminderSentAt: now });
  });

  it("muddati o'tganlarga bir marta 'muddati o'tdi' xabari yuboradi", async () => {
    const now = new Date();
    const r = { id: 2, userId: 8, book: { title: 'Kitob' } };
    const { rentals, notifications, service } = setup([], [r]);

    await service.runOnce(now);

    expect(notifications.notify).toHaveBeenCalledWith([8], expect.objectContaining({ title: "Ijara muddati o'tdi" }));
    expect(rentals.update).toHaveBeenCalledWith(2, { overdueNotifiedAt: now });
  });

  it("so'rovlar faqat bayrog'i bo'lmaganlarni oladi (IsNull filtri)", async () => {
    const { rentals, service } = setup([], []);
    await service.runOnce(new Date());
    const soonWhere = rentals.find.mock.calls[0][0].where;
    expect(soonWhere.status).toBe('active');
    expect(soonWhere.reminderSentAt._type).toBe('isNull');
    expect(new Date(soonWhere.dueAt._value[1]).getTime() - new Date(soonWhere.dueAt._value[0]).getTime()).toBe(DAY);
  });
});
