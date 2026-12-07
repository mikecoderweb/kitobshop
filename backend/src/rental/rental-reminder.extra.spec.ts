import { RentalReminderService } from './rental-reminder.service';

function setup() {
  const rentals: any = { find: jest.fn().mockResolvedValue([]), update: jest.fn().mockResolvedValue({}) };
  const notifications: any = { notify: jest.fn().mockResolvedValue(1) };
  return { rentals, notifications, service: new RentalReminderService(rentals, notifications) };
}
const row = (id: number) => ({ id, userId: id * 10, book: { title: `Kitob ${id}` } });

describe('RentalReminderService', () => {
  const env = { ...process.env };
  afterEach(() => { process.env = { ...env }; jest.useRealTimers(); });

  it('runOnce: "ertaga tugaydi" va "muddati o\'tdi" eslatmalari alohida yuboriladi va bayroqlanadi', async () => {
    const m = setup();
    m.rentals.find.mockResolvedValueOnce([row(1)]).mockResolvedValueOnce([row(2), row(3)]);
    const now = new Date('2026-01-01T00:00:00Z');
    await expect(m.service.runOnce(now)).resolves.toEqual({ reminded: 1, overdue: 2 });
    expect(m.notifications.notify).toHaveBeenCalledTimes(3);
    expect(m.rentals.update).toHaveBeenCalledWith(1, { reminderSentAt: now });
    expect(m.rentals.update).toHaveBeenCalledWith(2, { overdueNotifiedAt: now });
  });

  it('runOnce: hech narsa bo\'lmasa hech narsa yubormaydi', async () => {
    const m = setup();
    await expect(m.service.runOnce()).resolves.toEqual({ reminded: 0, overdue: 0 });
    expect(m.notifications.notify).not.toHaveBeenCalled();
  });

  it('DISABLE_REMINDERS=true bo\'lsa taymer ishga tushmaydi', () => {
    process.env.DISABLE_REMINDERS = 'true';
    const m = setup();
    m.service.onModuleInit();
    expect((m.service as any).timer).toBeUndefined();
    m.service.onModuleDestroy();
  });

  it('taymer belgilangan oraliqda runOnce ni chaqiradi va xatoni yutmay logga yozadi', async () => {
    jest.useFakeTimers();
    process.env.REMINDER_INTERVAL_MS = '1000';
    delete process.env.DISABLE_REMINDERS;
    const m = setup();
    const err = jest.spyOn(console, 'error').mockImplementation(() => {});
    m.rentals.find.mockRejectedValue(new Error('db down'));
    m.service.onModuleInit();
    await jest.advanceTimersByTimeAsync(1000);
    expect(m.rentals.find).toHaveBeenCalled();
    expect(err).toHaveBeenCalledWith('Eslatma xatosi:', expect.any(Error));
    m.service.onModuleDestroy();
    err.mockRestore();
  });
});
