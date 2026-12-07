import { NotificationService } from './notification.service';

function make(users: Array<{ id: number; email: string | null }>, mail?: { send: jest.Mock }) {
  const repo: any = { create: jest.fn((x) => x), save: jest.fn().mockResolvedValue([]) };
  const usersRepo: any = { find: jest.fn().mockResolvedValue(users) };
  return { svc: new NotificationService(repo, usersRepo, mail as any), repo, usersRepo };
}

describe('NotificationService — email', () => {
  it("email: true bo'lsa, emaili bor foydalanuvchiga xat ketadi", async () => {
    const mail = { send: jest.fn().mockResolvedValue(undefined) };
    const { svc } = make([{ id: 1, email: 'a@x.uz' }, { id: 2, email: null }], mail);
    await svc.notify([1, 2], { title: 'Tasdiqlandi', body: 'Kitob ochiq', email: true });
    expect(mail.send).toHaveBeenCalledTimes(1);
    expect(mail.send).toHaveBeenCalledWith(expect.objectContaining({ to: 'a@x.uz', subject: 'KitobShop — Tasdiqlandi' }));
  });

  it("email bayrog'i yo'q bo'lsa xat yuborilmaydi va foydalanuvchilar so'ralmaydi", async () => {
    const mail = { send: jest.fn() };
    const { svc, usersRepo } = make([{ id: 1, email: 'a@x.uz' }], mail);
    await svc.notify([1], { title: 'x', body: 'y' });
    expect(mail.send).not.toHaveBeenCalled();
    expect(usersRepo.find).not.toHaveBeenCalled();
  });

  it('xat yuborilmasa ham bildirishnoma saqlanadi va xato tashlanmaydi', async () => {
    const mail = { send: jest.fn().mockRejectedValue(new Error('SMTP yo\'q')) };
    const { svc, repo } = make([{ id: 1, email: 'a@x.uz' }], mail);
    await expect(svc.notify([1], { title: 'x', body: 'y', email: true })).resolves.toBe(1);
    expect(repo.save).toHaveBeenCalled();
  });

  it("MailService berilmasa (test muhiti) ham ishlaydi", async () => {
    const { svc } = make([{ id: 1, email: 'a@x.uz' }]);
    await expect(svc.notify([1], { title: 'x', body: 'y', email: true })).resolves.toBe(1);
  });
});
