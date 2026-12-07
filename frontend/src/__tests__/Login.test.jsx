import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Login from '../Login.jsx';
import { bodyOf, callsTo, fail, mockApi, ok } from './helpers.js';

const session = { access_token: 'tok', user: { id: 1, username: 'ali', role: 'user' } };

describe('Login', () => {
  it('standart holatda "Hisobga kirish" formasi chiqadi', () => {
    render(<Login onLogin={jest.fn()} />);

    expect(screen.getByRole('heading', { name: 'Hisobga kirish' })).toBeInTheDocument();
    expect(screen.getByLabelText('Username')).toBeInTheDocument();
    expect(screen.getByLabelText('Parol')).toHaveAttribute('type', 'password');
  });

  it("havola bosilsa login ↔ ro'yxatdan o'tish rejimlari almashadi", async () => {
    const user = userEvent.setup();
    render(<Login onLogin={jest.fn()} />);

    await user.click(screen.getByRole('button', { name: "Hisobingiz yo'qmi? Ro'yxatdan o'ting" }));
    expect(screen.getByRole('heading', { name: "Ro'yxatdan o'tish" })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hisobingiz bormi? Kiring' }));
    expect(screen.getByRole('heading', { name: 'Hisobga kirish' })).toBeInTheDocument();
  });

  it("ro'yxatdan o'tishda parol kamida 8 belgi bo'lishi talab qilinadi (login'da yo'q)", async () => {
    const user = userEvent.setup();
    render(<Login onLogin={jest.fn()} />);

    expect(screen.getByLabelText('Parol')).toHaveAttribute('minLength', '1');
    await user.click(screen.getByRole('button', { name: /Ro'yxatdan o'ting/ }));
    expect(screen.getByLabelText('Parol')).toHaveAttribute('minLength', '8');
  });

  it("muvaffaqiyatli kirish: /auth/login ga POST, sessiya saqlanadi, onLogin chaqiriladi", async () => {
    const user = userEvent.setup();
    const onLogin = jest.fn();
    const fetchMock = mockApi({ 'POST /auth/login': ok(session, 201) });
    render(<Login onLogin={onLogin} />);

    await user.type(screen.getByLabelText('Username'), 'ali');
    await user.type(screen.getByLabelText('Parol'), 'parol123');
    await user.click(screen.getByRole('button', { name: 'Kirish' }));

    await waitFor(() => expect(onLogin).toHaveBeenCalledWith(session.user));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/auth/login')[0])).toEqual({ username: 'ali', password: 'parol123' });
    expect(localStorage.getItem('token')).toBe('tok');
    expect(JSON.parse(localStorage.getItem('user'))).toEqual(session.user);
  });

  it("ro'yxatdan o'tish rejimida /auth/register ga POST qiladi", async () => {
    const user = userEvent.setup();
    const onLogin = jest.fn();
    const fetchMock = mockApi({ 'POST /auth/register': ok(session, 201) });
    render(<Login onLogin={onLogin} />);

    await user.click(screen.getByRole('button', { name: /Ro'yxatdan o'ting/ }));
    await user.type(screen.getByLabelText('Username'), 'ali');
    await user.type(screen.getByLabelText('Parol'), 'parol123');
    await user.click(screen.getByRole('button', { name: "Ro'yxatdan o'tish" }));

    await waitFor(() => expect(onLogin).toHaveBeenCalledWith(session.user));
    expect(callsTo(fetchMock, 'POST', '/auth/register')).toHaveLength(1);
  });

  it("xato bo'lsa xabarni ko'rsatadi va onLogin chaqirilmaydi", async () => {
    const user = userEvent.setup();
    const onLogin = jest.fn();
    mockApi({ 'POST /auth/login': fail(401, "Username yoki parol noto'g'ri") });
    render(<Login onLogin={onLogin} />);

    await user.type(screen.getByLabelText('Username'), 'ali');
    await user.type(screen.getByLabelText('Parol'), 'xato');
    await user.click(screen.getByRole('button', { name: 'Kirish' }));

    expect(await screen.findByRole('alert')).toHaveTextContent("Username yoki parol noto'g'ri");
    expect(onLogin).not.toHaveBeenCalled();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it("keyingi urinishda eski xato xabari tozalanadi", async () => {
    const user = userEvent.setup();
    const onLogin = jest.fn();
    let attempt = 0;
    mockApi({ 'POST /auth/login': () => (++attempt === 1 ? fail(401, 'Birinchi xato') : ok(session, 201)) });
    render(<Login onLogin={onLogin} />);

    await user.type(screen.getByLabelText('Username'), 'ali');
    await user.type(screen.getByLabelText('Parol'), 'x');
    await user.click(screen.getByRole('button', { name: 'Kirish' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Birinchi xato');

    await user.click(screen.getByRole('button', { name: 'Kirish' }));
    await waitFor(() => expect(onLogin).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('Login — parolni tiklash va email', () => {
  it("ro'yxatdan o'tishda email ixtiyoriy: bo'sh bo'lsa so'rovga qo'shilmaydi, berilsa yuboriladi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({ 'POST /auth/register': ok(session, 201) });
    render(<Login onLogin={jest.fn()} />);
    await user.click(screen.getByRole('button', { name: /Ro'yxatdan o'ting/ }));
    await user.type(screen.getByLabelText('Username'), 'ali');
    await user.type(screen.getByLabelText('Parol'), 'parol123');
    await user.click(screen.getByRole('button', { name: "Ro'yxatdan o'tish" }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/auth/register')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/auth/register')[0])).toEqual({ username: 'ali', password: 'parol123' });
  });

  it("'Parolni unutdingizmi?' → email so'raydi va havola yuborilgani haqida xabar chiqadi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({ 'POST /auth/forgot-password': ok({ message: 'Havola yuborildi' }, 201) });
    render(<Login onLogin={jest.fn()} />);
    await user.click(screen.getByRole('button', { name: 'Parolni unutdingizmi?' }));
    expect(screen.getByRole('heading', { name: 'Parolni tiklash' })).toBeInTheDocument();
    expect(screen.queryByLabelText('Parol')).not.toBeInTheDocument();
    await user.type(screen.getByLabelText('Email'), 'ali@x.uz');
    await user.click(screen.getByRole('button', { name: 'Havola yuborish' }));
    expect(await screen.findByRole('status')).toHaveTextContent('Havola yuborildi');
    expect(bodyOf(callsTo(fetchMock, 'POST', '/auth/forgot-password')[0])).toEqual({ email: 'ali@x.uz' });
  });

  it("?reset=TOKEN bilan ochilsa yangi parol formasi chiqadi va token yuboriladi, so'ng login", async () => {
    window.history.replaceState(null, '', '/?reset=abc123tokenabc123token');
    const user = userEvent.setup();
    const fetchMock = mockApi({ 'POST /auth/reset-password': ok({ message: 'Parol yangilandi' }, 201) });
    render(<Login onLogin={jest.fn()} />);
    expect(screen.getByRole('heading', { name: "Yangi parol o'rnatish" })).toBeInTheDocument();
    await user.type(screen.getByLabelText('Yangi parol'), 'yangi123');
    await user.click(screen.getByRole('button', { name: 'Parolni saqlash' }));
    expect(await screen.findByRole('heading', { name: 'Hisobga kirish' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Parol yangilandi');
    expect(bodyOf(callsTo(fetchMock, 'POST', '/auth/reset-password')[0])).toEqual({ token: 'abc123tokenabc123token', password: 'yangi123' });
    expect(window.location.search).not.toContain('reset');
  });

  it("muddati o'tgan havola: xato ko'rsatiladi", async () => {
    window.history.replaceState(null, '', '/?reset=expiredtokenexpiredtoken');
    const user = userEvent.setup();
    mockApi({ 'POST /auth/reset-password': fail(400, "Havola yaroqsiz yoki muddati o'tgan") });
    render(<Login onLogin={jest.fn()} />);
    await user.type(screen.getByLabelText('Yangi parol'), 'yangi123');
    await user.click(screen.getByRole('button', { name: 'Parolni saqlash' }));
    expect(await screen.findByRole('alert')).toHaveTextContent("yaroqsiz yoki muddati o'tgan");
  });
});
