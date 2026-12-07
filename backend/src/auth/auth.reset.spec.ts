import { BadRequestException, ConflictException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { createHash } from 'crypto';
import { AuthService } from './auth.service';

function setup() {
  const users: any = {
    findOneBy: jest.fn(), findOne: jest.fn(), update: jest.fn().mockResolvedValue({ affected: 1 }),
    create: jest.fn((u) => ({ ...u })), save: jest.fn(async (u) => ({ id: 7, ...u })),
  };
  const mail: any = { send: jest.fn().mockResolvedValue(undefined) };
  const jwt: any = { sign: jest.fn().mockReturnValue('t') };
  return { users, mail, service: new AuthService(users, jwt, mail) };
}
const sha = (t: string) => createHash('sha256').update(t).digest('hex');

describe('AuthService — email bilan ro\'yxatdan o\'tish', () => {
  it('email berilsa saqlanadi; band bo\'lsa 409', async () => {
    const m = setup();
    m.users.findOneBy.mockResolvedValue(null);
    await m.service.register({ username: 'ali', password: 'sinov-Parol-77', email: 'a@x.uz' });
    expect(m.users.create).toHaveBeenCalledWith(expect.objectContaining({ email: 'a@x.uz' }));

    m.users.findOneBy.mockImplementation(async (w: any) => (w.email ? { id: 1 } : null));
    await expect(m.service.register({ username: 'vali', password: 'sinov-Parol-77', email: 'a@x.uz' })).rejects.toThrow('Bu email band');
  });

  it('email berilmasa maydon umuman qo\'shilmaydi', async () => {
    const m = setup();
    m.users.findOneBy.mockResolvedValue(null);
    await m.service.register({ username: 'ali', password: 'sinov-Parol-77' });
    expect(m.users.create.mock.calls[0][0]).not.toHaveProperty('email');
  });
});

describe('AuthService.forgotPassword', () => {
  afterEach(() => { delete process.env.APP_URL; });

  it('mavjud email: token hash saqlanadi (o\'zi emas), xat havola bilan yuboriladi', async () => {
    process.env.APP_URL = 'https://shop.uz/';
    const m = setup();
    m.users.findOneBy.mockResolvedValue({ id: 3, isActive: true });
    const res = await m.service.forgotPassword({ email: 'a@x.uz' });

    expect(res.message).toMatch(/yuborildi/);
    const patch = m.users.update.mock.calls[0][1];
    const link = m.mail.send.mock.calls[0][0].text.match(/\?reset=([a-f0-9]+)/);
    expect(link).not.toBeNull();
    expect(patch.resetTokenHash).toBe(sha(link[1]));
    expect(patch.resetTokenHash).not.toBe(link[1]);
    expect(patch.resetExpiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * 60 * 1000);
    expect(m.mail.send.mock.calls[0][0].text).toContain('https://shop.uz/?reset=');
  });

  it('noma\'lum email: bir xil javob, xat ketmaydi (email bor-yo\'qligi sezdirilmaydi)', async () => {
    const m = setup();
    m.users.findOneBy.mockResolvedValue(null);
    const a = await m.service.forgotPassword({ email: 'yoq@x.uz' });
    m.users.findOneBy.mockResolvedValue({ id: 3, isActive: true });
    const b = await m.service.forgotPassword({ email: 'bor@x.uz' });
    expect(a).toEqual(b);
    expect(m.mail.send).toHaveBeenCalledTimes(1);
  });

  it('bloklangan hisobga havola yuborilmaydi', async () => {
    const m = setup();
    m.users.findOneBy.mockResolvedValue({ id: 3, isActive: false });
    await m.service.forgotPassword({ email: 'a@x.uz' });
    expect(m.mail.send).not.toHaveBeenCalled();
    expect(m.users.update).not.toHaveBeenCalled();
  });

  it('MailService berilmagan bo\'lsa ham yiqilmaydi', async () => {
    const users: any = { findOneBy: jest.fn().mockResolvedValue({ id: 1 }), update: jest.fn() };
    const s = new AuthService(users, {} as any);
    await expect(s.forgotPassword({ email: 'a@x.uz' })).resolves.toBeDefined();
  });

  it('havolasi sha256 hash orqali qidiriladi', async () => {
    const m = setup();
    m.users.findOne.mockResolvedValue(null);
    await expect(m.service.resetPassword({ token: 'x'.repeat(64), password: 'yangi123' })).rejects.toThrow(BadRequestException);
    expect(m.users.findOne.mock.calls[0][0].where.resetTokenHash).toBe(sha('x'.repeat(64)));
  });
});

describe('AuthService.resetPassword', () => {
  it('to\'g\'ri token: yangi parol hash qilinadi va token bir martalik (tozalanadi)', async () => {
    const m = setup();
    m.users.findOne.mockResolvedValue({ id: 3 });
    await m.service.resetPassword({ token: 'a'.repeat(64), password: 'yangi123' });
    const [id, patch] = m.users.update.mock.calls[0];
    expect(id).toBe(3);
    expect(await bcrypt.compare('yangi123', patch.password)).toBe(true);
    expect(patch.resetTokenHash).toBeNull();
    expect(patch.resetExpiresAt).toBeNull();
  });

  it('yaroqsiz yoki muddati o\'tgan token: 400 va parol o\'zgarmaydi', async () => {
    const m = setup();
    m.users.findOne.mockResolvedValue(null);
    await expect(m.service.resetPassword({ token: 'b'.repeat(64), password: 'yangi123' })).rejects.toThrow("yaroqsiz yoki muddati o'tgan");
    expect(m.users.update).not.toHaveBeenCalled();
  });
});
