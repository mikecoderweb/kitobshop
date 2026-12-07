import { api, auth, money, upload } from '../api.js';
import { fail, mockApi, ok } from './helpers.js';

describe('money()', () => {
  it("so'm qo'shimchasi va ming ajratgich bilan formatlaydi", () => {
    expect(money(45000)).toMatch(/^45\D{0,2}000 so'm$/);
    expect(money(1250000)).toMatch(/^1\D{0,2}250\D{0,2}000 so'm$/);
  });

  it('0 ni ham chiroyli chiqaradi', () => {
    expect(money(0)).toBe("0 so'm");
  });
});

describe('auth (localStorage)', () => {
  it('save — token va user ni saqlaydi', () => {
    auth.save({ access_token: 'abc', user: { id: 1, username: 'ali', role: 'user' } });

    expect(auth.token).toBe('abc');
    expect(auth.user).toEqual({ id: 1, username: 'ali', role: 'user' });
  });

  it("clear — ikkalasini ham o'chiradi", () => {
    auth.save({ access_token: 'abc', user: { id: 1 } });
    auth.clear();

    expect(auth.token).toBeNull();
    expect(auth.user).toBeNull();
  });

  it("user — hech narsa saqlanmagan bo'lsa null", () => {
    expect(auth.user).toBeNull();
  });

  it("user — localStorage'dagi JSON buzilgan bo'lsa xato bermaydi, null qaytaradi", () => {
    localStorage.setItem('user', '{buzilgan json');
    expect(auth.user).toBeNull();
  });
});

describe('api()', () => {
  it("muvaffaqiyatli javobdan faqat 'data' ni qaytaradi", async () => {
    mockApi({ 'GET /book': [{ id: 1 }] });
    await expect(api('/book')).resolves.toEqual([{ id: 1 }]);
  });

  it("standart GET, JSON header, token bo'lmasa Authorization yuborilmaydi", async () => {
    const fetchMock = mockApi({ 'GET /book': [] });

    await api('/book');

    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/book');
    expect(opts.method).toBe('GET');
    expect(opts.headers['Content-Type']).toBe('application/json');
    expect(opts.headers.Authorization).toBeUndefined();
    expect(opts.body).toBeUndefined();
  });

  it("token bo'lsa Authorization: Bearer ... yuboriladi", async () => {
    auth.save({ access_token: 'tok123', user: { id: 1 } });
    const fetchMock = mockApi({ 'GET /order': [] });

    await api('/order');

    expect(fetchMock.mock.calls[0][1].headers.Authorization).toBe('Bearer tok123');
  });

  it('body obyektini JSON qilib yuboradi', async () => {
    const fetchMock = mockApi({ 'POST /order': ok({ id: 1 }, 201) });

    await api('/order', { method: 'POST', body: { customer_name: 'Ali', quantity: 2, bookId: 1 } });

    const [, opts] = fetchMock.mock.calls[0];
    expect(opts.method).toBe('POST');
    expect(JSON.parse(opts.body)).toEqual({ customer_name: 'Ali', quantity: 2, bookId: 1 });
  });

  it("xato javobda server xabari bilan Error tashlaydi", async () => {
    mockApi({ 'GET /book/9': fail(404, 'Topilmadi') });
    await expect(api('/book/9')).rejects.toThrow('Topilmadi');
  });

  it("validatsiya xabarlari massiv bo'lsa, vergul bilan birlashtiradi", async () => {
    mockApi({ 'POST /book': fail(400, ['title must be a string', 'price must not be less than 0']) });

    await expect(api('/book', { method: 'POST', body: {} })).rejects.toThrow(
      'title must be a string, price must not be less than 0',
    );
  });

  it("javob JSON bo'lmasa umumiy xabar beradi", async () => {
    global.fetch = jest.fn(async () => ({
      ok: false,
      status: 502,
      json: async () => { throw new Error('not json'); },
    }));

    await expect(api('/book')).rejects.toThrow('Xatolik yuz berdi');
  });

  it("401 kelsa saqlangan token va user o'chiriladi (sessiya tugagan)", async () => {
    auth.save({ access_token: 'eskirgan', user: { id: 1 } });
    mockApi({ 'GET /order': fail(401, 'Token yaroqsiz') });

    await expect(api('/order')).rejects.toThrow('Token yaroqsiz');

    expect(auth.token).toBeNull();
    expect(auth.user).toBeNull();
  });

  it("boshqa xatolarda (masalan 403) token o'chirilmaydi", async () => {
    auth.save({ access_token: 'yaxshi', user: { id: 1 } });
    mockApi({ 'GET /order': fail(403, "Bu amal uchun ruxsat yo'q") });

    await expect(api('/order')).rejects.toThrow("Bu amal uchun ruxsat yo'q");

    expect(auth.token).toBe('yaxshi');
  });

  it('tarmoq xatosi (fetch reject) o\'zgarishsiz yuqoriga chiqadi', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Failed to fetch'));
    await expect(api('/book')).rejects.toThrow('Failed to fetch');
  });
});

describe('upload()', () => {
  it("faylni FormData ('file' maydoni) bilan POST qiladi", async () => {
    const fetchMock = mockApi({ 'POST /book/5/cover': ok({ id: 5 }, 201) });
    const file = new File(['x'], 'cover.png', { type: 'image/png' });

    const result = await upload('/book/5/cover', file);

    const [url, opts] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/v1/book/5/cover');
    expect(opts.method).toBe('POST');
    expect(opts.body).toBeInstanceOf(FormData);
    expect(opts.body.get('file').name).toBe('cover.png');
    expect(result).toEqual({ id: 5 });
  });

  it("Content-Type qo'lda qo'yilmaydi (brauzer boundary bilan o'zi qo'yadi), token esa yuboriladi", async () => {
    auth.save({ access_token: 'tok', user: { id: 1 } });
    const fetchMock = mockApi({ 'POST /book/5/cover': ok({}, 201) });

    await upload('/book/5/cover', new File(['x'], 'a.png', { type: 'image/png' }));

    const { headers } = fetchMock.mock.calls[0][1];
    expect(headers['Content-Type']).toBeUndefined();
    expect(headers.Authorization).toBe('Bearer tok');
  });

  it('server xatosini Error sifatida tashlaydi', async () => {
    mockApi({ 'POST /book/5/cover': fail(400, 'Faqat jpg, png yoki webp rasm yuklang') });

    await expect(upload('/book/5/cover', new File(['x'], 'a.gif'))).rejects.toThrow(
      'Faqat jpg, png yoki webp rasm yuklang',
    );
  });
});
