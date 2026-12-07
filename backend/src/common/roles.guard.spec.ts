import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { RolesGuard } from './roles.guard';
import { ROLES_KEY } from './roles.decorator';

function setup(roles: string[] | undefined) {
  const reflector = { getAllAndOverride: jest.fn().mockReturnValue(roles) };
  const jwt = { verifyAsync: jest.fn() };
  const guard = new RolesGuard(reflector as any, jwt as any);

  const makeContext = (headers: Record<string, string> = {}) => {
    const req: any = { headers };
    const context: any = {
      getHandler: () => 'handler',
      getClass: () => 'class',
      switchToHttp: () => ({ getRequest: () => req }),
    };
    return { context, req };
  };
  return { reflector, jwt, guard, makeContext };
}

describe('RolesGuard', () => {
  it("metadata'ni handler va class bo'yicha o'qiydi", async () => {
    const { guard, reflector, makeContext } = setup(['public']);
    await guard.canActivate(makeContext().context);
    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(ROLES_KEY, ['handler', 'class']);
  });

  it("@Roles('public') — tokensiz ham ruxsat beradi va JWT'ni tekshirmaydi", async () => {
    const { guard, jwt, makeContext } = setup(['public']);
    await expect(guard.canActivate(makeContext().context)).resolves.toBe(true);
    expect(jwt.verifyAsync).not.toHaveBeenCalled();
  });

  it('token bo\'lmasa 401 beradi', async () => {
    const { guard, makeContext } = setup(['admin']);
    const promise = guard.canActivate(makeContext().context);
    await expect(promise).rejects.toThrow(UnauthorizedException);
    await expect(promise).rejects.toThrow('Token kerak');
  });

  it("'Bearer' so'zi bor, lekin token yo'q bo'lsa 401 beradi", async () => {
    const { guard, makeContext } = setup(['admin']);
    await expect(guard.canActivate(makeContext({ authorization: 'Bearer' }).context)).rejects.toThrow(
      UnauthorizedException,
    );
  });

  it('token yaroqsiz yoki muddati o\'tgan bo\'lsa 401 beradi', async () => {
    const { guard, jwt, makeContext } = setup(['admin']);
    jwt.verifyAsync.mockRejectedValue(new Error('jwt expired'));

    const promise = guard.canActivate(makeContext({ authorization: 'Bearer eskirgan' }).context);

    await expect(promise).rejects.toThrow(UnauthorizedException);
    await expect(promise).rejects.toThrow('Token yaroqsiz');
  });

  it("admin eshigiga oddiy user kirsa 403 beradi", async () => {
    const { guard, jwt, makeContext } = setup(['admin']);
    jwt.verifyAsync.mockResolvedValue({ sub: 2, role: 'user' });

    await expect(guard.canActivate(makeContext({ authorization: 'Bearer t' }).context)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it("admin eshigiga admin kirsa ruxsat beradi va req.user ni to'ldiradi", async () => {
    const { guard, jwt, makeContext } = setup(['admin']);
    const payload = { sub: 1, username: 'admin', role: 'admin' };
    jwt.verifyAsync.mockResolvedValue(payload);
    const { context, req } = makeContext({ authorization: 'Bearer t' });

    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(jwt.verifyAsync).toHaveBeenCalledWith('t', { algorithms: ['HS256'] });
    expect(req.user).toEqual(payload);
  });

  it("@Roles('admin','user') — user ham, admin ham kira oladi", async () => {
    const { guard, jwt, makeContext } = setup(['admin', 'user']);

    jwt.verifyAsync.mockResolvedValueOnce({ role: 'user' });
    await expect(guard.canActivate(makeContext({ authorization: 'Bearer a' }).context)).resolves.toBe(true);

    jwt.verifyAsync.mockResolvedValueOnce({ role: 'admin' });
    await expect(guard.canActivate(makeContext({ authorization: 'Bearer b' }).context)).resolves.toBe(true);
  });

  it("@Roles bo'lmasa, to'g'ri token yetarli (rol tekshirilmaydi)", async () => {
    const { guard, jwt, makeContext } = setup(undefined);
    jwt.verifyAsync.mockResolvedValue({ role: 'user' });

    await expect(guard.canActivate(makeContext({ authorization: 'Bearer t' }).context)).resolves.toBe(true);
  });

  it("@Roles bo'lmasa ham tokensiz kirib bo'lmaydi", async () => {
    const { guard, makeContext } = setup(undefined);
    await expect(guard.canActivate(makeContext().context)).rejects.toThrow(UnauthorizedException);
  });
});

describe('RolesGuard — bazadagi haqiqiy holat', () => {
  const NOW = Math.floor(Date.now() / 1000);
  function live(row: any) {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['admin', 'user']) };
    const jwt = { verifyAsync: jest.fn() };
    const users = { findOne: jest.fn().mockResolvedValue(row) };
    const guard = new RolesGuard(reflector as any, jwt as any, users as any);
    const ctx = (token = 't') => {
      const req: any = { headers: { authorization: `Bearer ${token}` } };
      return { req, context: { getHandler: () => 'h', getClass: () => 'c', switchToHttp: () => ({ getRequest: () => req }) } as any };
    };
    return { guard, jwt, users, ctx };
  }

  it("bloklangan foydalanuvchi tokeni bilan ham kira olmaydi (403)", async () => {
    const { guard, jwt, ctx } = live({ role: 'user', isActive: false, tokenValidAfter: null });
    jwt.verifyAsync.mockResolvedValue({ sub: 5, role: 'user', iat: NOW });
    await expect(guard.canActivate(ctx().context)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("o'chirilgan foydalanuvchi — 401", async () => {
    const { guard, jwt, ctx } = live(null);
    jwt.verifyAsync.mockResolvedValue({ sub: 5, role: 'user', iat: NOW });
    await expect(guard.canActivate(ctx().context)).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it("parol o'zgargandan oldingi token yaroqsiz; keyingisi yaroqli", async () => {
    const { guard, jwt, ctx } = live({ role: 'user', isActive: true, tokenValidAfter: new Date((NOW + 100) * 1000) });
    jwt.verifyAsync.mockResolvedValue({ sub: 5, role: 'user', iat: NOW });
    await expect(guard.canActivate(ctx().context)).rejects.toThrow(/Sessiya tugagan/);
    jwt.verifyAsync.mockResolvedValue({ sub: 5, role: 'user', iat: NOW + 200 });
    const g2 = live({ role: 'user', isActive: true, tokenValidAfter: new Date((NOW + 100) * 1000) });
    g2.jwt.verifyAsync.mockResolvedValue({ sub: 5, role: 'user', iat: NOW + 200 });
    await expect(g2.guard.canActivate(g2.ctx().context)).resolves.toBe(true);
  });

  it("rol bazadan olinadi: tokenda admin, bazada user bo'lsa admin eshigi yopiq", async () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(['admin']) };
    const jwt = { verifyAsync: jest.fn().mockResolvedValue({ sub: 5, role: 'admin', iat: NOW }) };
    const users = { findOne: jest.fn().mockResolvedValue({ role: 'user', isActive: true, tokenValidAfter: null }) };
    const guard = new RolesGuard(reflector as any, jwt as any, users as any);
    const req: any = { headers: { authorization: 'Bearer t' } };
    const context: any = { getHandler: () => 'h', getClass: () => 'c', switchToHttp: () => ({ getRequest: () => req }) };
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(ForbiddenException);
  });

  it("baza 15 soniya keshlanadi (har so'rovda so'ralmaydi); forget keshni tozalaydi", async () => {
    const { guard, jwt, users, ctx } = live({ role: 'user', isActive: true, tokenValidAfter: null });
    jwt.verifyAsync.mockResolvedValue({ sub: 5, role: 'user', iat: NOW });
    await guard.canActivate(ctx().context);
    await guard.canActivate(ctx().context);
    expect(users.findOne).toHaveBeenCalledTimes(1);
    guard.forget(5);
    await guard.canActivate(ctx().context);
    expect(users.findOne).toHaveBeenCalledTimes(2);
  });

  it("'Bearer' bo'lmagan sarlavha (Basic, bo'sh) rad etiladi", async () => {
    const { guard, ctx } = live({ role: 'user', isActive: true });
    const { context, req } = ctx();
    req.headers.authorization = 'Basic abc';
    await expect(guard.canActivate(context)).rejects.toThrow(/Token kerak/);
  });
});
