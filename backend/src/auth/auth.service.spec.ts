import { ConflictException, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcryptjs';
import { Role } from '../common/role.enum';
import { AuthService } from './auth.service';

function setup() {
  const users = {
    findOneBy: jest.fn(),
    create: jest.fn((u) => ({ ...u })),
    save: jest.fn(async (u) => ({ id: 7, ...u })),
  };
  const jwt = { sign: jest.fn().mockReturnValue('signed.token') };
  const service = new AuthService(users as any, jwt as any);
  return { users, jwt, service };
}

beforeEach(() => {
  jest.spyOn(console, 'log').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
  delete process.env.ADMIN_USERNAME;
  delete process.env.ADMIN_PASSWORD;
});

describe('AuthService.onModuleInit (admin yaratish)', () => {
  it('admin allaqachon bor bo\'lsa, qayta yaratmaydi', async () => {
    const { users, service } = setup();
    users.findOneBy.mockResolvedValue({ id: 1, username: 'admin' });

    await service.onModuleInit();

    expect(users.findOneBy).toHaveBeenCalledWith({ username: 'admin' });
    expect(users.save).not.toHaveBeenCalled();
  });

  it("admin yo'q bo'lsa, standart login/parol bilan yaratadi (parol hash qilinadi)", async () => {
    const { users, service } = setup();
    users.findOneBy.mockResolvedValue(null);

    await service.onModuleInit();

    const saved = users.save.mock.calls[0][0];
    expect(saved.username).toBe('admin');
    expect(saved.role).toBe(Role.ADMIN);
    expect(saved.password).not.toBe('admin12345');
    expect(await bcrypt.compare('admin12345', saved.password)).toBe(true);
  });

  it('ADMIN_USERNAME va ADMIN_PASSWORD muhit o\'zgaruvchilarini ishlatadi', async () => {
    process.env.ADMIN_USERNAME = 'boss';
    process.env.ADMIN_PASSWORD = 'maxfiy-parol';
    const { users, service } = setup();
    users.findOneBy.mockResolvedValue(null);

    await service.onModuleInit();

    const saved = users.save.mock.calls[0][0];
    expect(users.findOneBy).toHaveBeenCalledWith({ username: 'boss' });
    expect(saved.username).toBe('boss');
    expect(await bcrypt.compare('maxfiy-parol', saved.password)).toBe(true);
  });
});

describe('AuthService.register', () => {
  it('username band bo\'lsa ConflictException tashlaydi', async () => {
    const { users, service } = setup();
    users.findOneBy.mockResolvedValue({ id: 1, username: 'ali' });

    const promise = service.register({ username: 'ali', password: 'sinov-Parol-77' });

    await expect(promise).rejects.toThrow(ConflictException);
    await expect(promise).rejects.toThrow('Bu username band');
    expect(users.save).not.toHaveBeenCalled();
  });

  it("yangi user yaratadi: roli 'user', parol hash qilingan, token qaytaradi", async () => {
    const { users, jwt, service } = setup();
    users.findOneBy.mockResolvedValue(null);

    const result = await service.register({ username: 'ali', password: 'sinov-Parol-77' });

    const saved = users.save.mock.calls[0][0];
    expect(saved.role).toBe(Role.USER);
    expect(saved.password).not.toBe('sinov-Parol-77');
    expect(await bcrypt.compare('sinov-Parol-77', saved.password)).toBe(true);

    expect(jwt.sign).toHaveBeenCalledWith({ sub: 7, username: 'ali', role: 'user' });
    expect(result).toEqual({
      access_token: 'signed.token',
      user: { id: 7, username: 'ali', role: 'user' },
    });
  });

  it("javobda parol (hash ham) bo'lmaydi", async () => {
    const { users, service } = setup();
    users.findOneBy.mockResolvedValue(null);

    const result: any = await service.register({ username: 'ali', password: 'sinov-Parol-77' });

    expect(JSON.stringify(result)).not.toContain('password');
    expect(result.user.password).toBeUndefined();
  });
});

describe('AuthService.login', () => {
  let hash: string;
  beforeAll(async () => {
    hash = await bcrypt.hash('sinov-Parol-77', 4);
  });

  it("user topilmasa 401 beradi", async () => {
    const { users, service } = setup();
    users.findOneBy.mockResolvedValue(null);

    const promise = service.login({ username: 'yoq', password: 'sinov-Parol-77' });

    await expect(promise).rejects.toThrow(UnauthorizedException);
    await expect(promise).rejects.toThrow("Username yoki parol noto'g'ri");
  });

  it("parol noto'g'ri bo'lsa 401 beradi (xabar user topilmagandagi bilan bir xil)", async () => {
    const { users, jwt, service } = setup();
    users.findOneBy.mockResolvedValue({ id: 2, username: 'ali', password: hash, role: Role.USER });

    const promise = service.login({ username: 'ali', password: 'xato-parol' });

    await expect(promise).rejects.toThrow(UnauthorizedException);
    await expect(promise).rejects.toThrow("Username yoki parol noto'g'ri");
    expect(jwt.sign).not.toHaveBeenCalled();
  });

  it("to'g'ri login/parol bilan token va user ma'lumotini qaytaradi", async () => {
    const { users, jwt, service } = setup();
    users.findOneBy.mockResolvedValue({ id: 2, username: 'ali', password: hash, role: Role.USER });

    const result = await service.login({ username: 'ali', password: 'sinov-Parol-77' });

    expect(jwt.sign).toHaveBeenCalledWith({ sub: 2, username: 'ali', role: 'user' });
    expect(result).toEqual({
      access_token: 'signed.token',
      user: { id: 2, username: 'ali', role: 'user' },
    });
  });

  it('admin roli tokenga to\'g\'ri yoziladi', async () => {
    const { users, jwt, service } = setup();
    users.findOneBy.mockResolvedValue({ id: 1, username: 'admin', password: hash, role: Role.ADMIN });

    await service.login({ username: 'admin', password: 'sinov-Parol-77' });

    expect(jwt.sign).toHaveBeenCalledWith({ sub: 1, username: 'admin', role: 'admin' });
  });
});

describe('AuthService — brute-force va parol siyosati', () => {
  const make = (user: any) => {
    const users: any = { findOneBy: jest.fn().mockResolvedValue(user), update: jest.fn(), create: jest.fn((x) => x), save: jest.fn(async (x) => ({ id: 1, ...x })), findOne: jest.fn() };
    const jwt: any = { sign: jest.fn().mockReturnValue('tok') };
    return { svc: new AuthService(users, jwt), users };
  };

  it("5 ta noto'g'ri urinishdan keyin to'g'ri parol bilan ham 429 (shu IP uchun), boshqa IP kira oladi", async () => {
    const hash = bcrypt.hashSync('Togri-Parol-1', 4);
    const { svc } = make({ id: 1, username: 'ali', password: hash, role: 'user', isActive: true });
    for (let i = 0; i < 5; i++) await expect(svc.login({ username: 'ali', password: 'xato' }, '1.1.1.1')).rejects.toThrow(/noto'g'ri/);
    await expect(svc.login({ username: 'ali', password: 'Togri-Parol-1' }, '1.1.1.1')).rejects.toMatchObject({ status: 429 });
    await expect(svc.login({ username: 'ali', password: 'Togri-Parol-1' }, '2.2.2.2')).resolves.toHaveProperty('access_token');
  });

  it("mavjud bo'lmagan foydalanuvchi bir xil xabar oladi va urinishlari ham hisoblanadi (nomni aniqlab bo'lmaydi)", async () => {
    const { svc } = make(null);
    for (let i = 0; i < 5; i++) await expect(svc.login({ username: 'yoq', password: 'x' }, '3.3.3.3')).rejects.toThrow("Username yoki parol noto'g'ri");
    await expect(svc.login({ username: 'yoq', password: 'x' }, '3.3.3.3')).rejects.toMatchObject({ status: 429 });
  });

  it("zaif parol bilan ro'yxatdan o'tib bo'lmaydi", async () => {
    const { svc, users } = make(null);
    await expect(svc.register({ username: 'sardor', password: 'password' })).rejects.toThrow(/oddiy/);
    await expect(svc.register({ username: 'sardor', password: 'sardor1234' })).rejects.toThrow(/foydalanuvchi nomini/);
    expect(users.save).not.toHaveBeenCalled();
  });
});
