import { AuthController } from './auth.controller';

function setup() {
  const auth = { register: jest.fn(), login: jest.fn() };
  const controller = new AuthController(auth as any);
  return { auth, controller };
}

describe('AuthController', () => {
  it('register — AuthService.register ga uzatadi', async () => {
    const { auth, controller } = setup();
    auth.register.mockResolvedValue({ access_token: 't' });
    const dto = { username: 'ali', password: 'sinov-Parol-77' };

    await expect(controller.register(dto)).resolves.toEqual({ access_token: 't' });
    expect(auth.register).toHaveBeenCalledWith(dto);
  });

  it('login — AuthService.login ga uzatadi', async () => {
    const { auth, controller } = setup();
    auth.login.mockResolvedValue({ access_token: 't' });
    const dto = { username: 'ali', password: 'sinov-Parol-77' };

    await expect(controller.login(dto, { ip: '1.2.3.4' })).resolves.toEqual({ access_token: 't' });
    expect(auth.login).toHaveBeenCalledWith(dto, '1.2.3.4');
  });

  it("me — tokendagi ma'lumotdan id, username va role qaytaradi (boshqa maydonlarsiz)", () => {
    const { controller } = setup();
    const req = { user: { sub: 3, username: 'ali', role: 'user', iat: 1, exp: 2 } };

    expect(controller.me(req)).toEqual({ id: 3, username: 'ali', role: 'user' });
  });
});
