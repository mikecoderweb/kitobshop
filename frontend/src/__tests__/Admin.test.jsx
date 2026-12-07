import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Admin from '../Admin.jsx';
import { BOOKS, CATS, bodyOf, callsTo, fail, mockApi, ok } from './helpers.js';

const ORDERS = [
  { id: 1, customer_name: 'Ali', quantity: 2, bookId: 1, book: BOOKS[0], createdAt: '2026-11-30T10:00:00.000Z' },
  { id: 2, customer_name: 'Vali', quantity: 1, bookId: 99, book: null, createdAt: '2026-11-30T11:00:00.000Z' },
];
const ADMIN_BOOKS = BOOKS.slice(0, 2); // "O'tkan kunlar", "Mehrobdan chayon"

const routes = (extra = {}) => ({
  'GET /book/admin/all': ADMIN_BOOKS,
  'GET /category': CATS,
  'GET /order': ORDERS,
  ...extra,
});

const rows = () => within(screen.getByRole('table')).getAllByRole('row');
const openTab = (user, name) => user.click(screen.getByRole('tab', { name }));

/** Kitoblar jadvali yuklanguncha kutadi (sarlavha + 2 qator) */
async function renderAdmin(extra = {}) {
  const fetchMock = mockApi(routes(extra));
  render(<Admin />);
  await userEvent.setup().click(screen.getByRole('tab', { name: 'Kitoblar' }));
  await waitFor(() => expect(rows()).toHaveLength(3));
  return fetchMock;
}

let confirmSpy;
beforeEach(() => {
  confirmSpy = jest.spyOn(window, 'confirm').mockReturnValue(true);
});
afterEach(() => confirmSpy.mockRestore());

describe('Admin — umumiy', () => {
  it("sarlavha va 12 ta tab bor, standart tab — Boshqaruv paneli", async () => {
    mockApi(routes());
    render(<Admin />);

    expect(screen.getByRole('heading', { level: 1, name: 'Admin panel' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual([
      'Boshqaruv paneli', "So'rovlar", 'Kitoblar', 'Import', 'Kategoriyalar', 'Buyurtmalar', 'Ijaralar', 'Ijara narxlari', 'Foydalanuvchilar', 'Sharhlar', "E'lonlar", 'Statistika',
    ]);
    expect(screen.getByRole('tab', { name: 'Boshqaruv paneli' })).toHaveAttribute('aria-selected', 'true');
  });

  it("tab bosilganda aria-selected almashadi", async () => {
    const user = userEvent.setup();
    await renderAdmin();

    await openTab(user, 'Buyurtmalar');

    expect(screen.getByRole('tab', { name: 'Buyurtmalar' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Kitoblar' })).toHaveAttribute('aria-selected', 'false');
  });
});

describe('Admin — Kitoblar', () => {
  it("kitoblar jadvalda chiqadi: nom, muallif, kategoriya (narx ko'rsatilmaydi)", async () => {
    await renderAdmin();

    expect(rows()[1]).toHaveTextContent("O'tkan kunlar");
    expect(rows()[1]).toHaveTextContent('Abdulla Qodiriy');
    expect(rows()[1]).not.toHaveTextContent(/so'm/);
    expect(rows()[1]).toHaveTextContent('Badiiy adabiyot');
    expect(screen.getByRole('heading', { level: 2, name: /Kitoblar/ })).toHaveTextContent('2 / 2');
  });

  it("nom bo'yicha filtrlaydi", async () => {
    const user = userEvent.setup();
    await renderAdmin();

    await user.type(screen.getByRole('searchbox'), 'mehrob');

    expect(rows()).toHaveLength(2);
    expect(rows()[1]).toHaveTextContent('Mehrobdan chayon');
    expect(screen.getByRole('heading', { level: 2, name: /Kitoblar/ })).toHaveTextContent('1 / 2');
  });

  it("muallif bo'yicha filtrlaydi", async () => {
    const user = userEvent.setup();
    await renderAdmin();

    await user.type(screen.getByRole('searchbox'), 'qodiriy');

    expect(rows()).toHaveLength(3);
  });

  it("kategoriya tanlanmasdan qo'shishga urinilsa xato chiqadi va so'rov ketmaydi", async () => {
    const user = userEvent.setup();
    const fetchMock = await renderAdmin();

    await user.type(screen.getByLabelText('Nomi'), 'Yangi');
    await user.type(screen.getByLabelText('Muallif'), 'Muallif');
    await user.type(screen.getByLabelText("Narxi (so'm)"), '50000');
    await user.click(screen.getByRole('button', { name: "Kitobni qo'shish" }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Avval kategoriyani tanlang.');
    expect(callsTo(fetchMock, 'POST', '/book')).toHaveLength(0);
  });

  it("yangi kitob qo'shadi: narx va categoryId songa aylantiriladi, forma tozalanadi", async () => {
    const user = userEvent.setup();
    const fetchMock = await renderAdmin({ 'POST /book': ok({ id: 5 }, 201) });

    await user.type(screen.getByLabelText('Nomi'), 'Yangi kitob');
    await user.type(screen.getByLabelText('Muallif'), 'Muallif');
    await user.type(screen.getByLabelText("Narxi (so'm)"), '50000');
    await user.selectOptions(screen.getByLabelText('Kategoriya'), '1');
    await user.click(screen.getByRole('button', { name: "Kitobni qo'shish" }));

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/book')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/book')[0])).toEqual({
      title: 'Yangi kitob', author: 'Muallif', price: 50000, is_featured: true, categoryId: 1, availableCopies: 0, language: 'uz', format: 'physical',
    });
    await waitFor(() => expect(screen.getByLabelText('Nomi')).toHaveValue(''));
    expect(callsTo(fetchMock, 'POST', '/book/5/cover')).toHaveLength(0); // rasm tanlanmagan
    await waitFor(() => expect(callsTo(fetchMock, 'GET', '/book/admin/all')).toHaveLength(2)); // qo'shgandan keyin ro'yxat yangilandi
  });

  it("rasm tanlangan bo'lsa, kitobdan keyin muqovani ham yuklaydi", async () => {
    const user = userEvent.setup();
    const fetchMock = await renderAdmin({
      'POST /book': ok({ id: 5 }, 201),
      'POST /book/5/cover': ok({ id: 5 }, 201),
    });
    const file = new File(['rasm'], 'c.png', { type: 'image/png' });

    await user.type(screen.getByLabelText('Nomi'), 'Yangi kitob');
    await user.type(screen.getByLabelText('Muallif'), 'Muallif');
    await user.type(screen.getByLabelText("Narxi (so'm)"), '50000');
    await user.selectOptions(screen.getByLabelText('Kategoriya'), '1');
    await user.upload(screen.getByLabelText('Muqova rasmi (jpg, png, webp)'), file);
    await user.click(screen.getByRole('button', { name: "Kitobni qo'shish" }));

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/book/5/cover')).toHaveLength(1));
    const [, opts] = callsTo(fetchMock, 'POST', '/book/5/cover')[0];
    expect(opts.body).toBeInstanceOf(FormData);
    expect(opts.body.get('file').name).toBe('c.png');
  });

  it("server xato qaytarsa (masalan validatsiya) xabarni ko'rsatadi", async () => {
    const user = userEvent.setup();
    await renderAdmin({ 'POST /book': fail(400, ['price must not be less than 0']) });

    await user.type(screen.getByLabelText('Nomi'), 'Yangi');
    await user.type(screen.getByLabelText('Muallif'), 'M');
    await user.type(screen.getByLabelText("Narxi (so'm)"), '10');
    await user.selectOptions(screen.getByLabelText('Kategoriya'), '1');
    await user.click(screen.getByRole('button', { name: "Kitobni qo'shish" }));

    expect(await screen.findByRole('alert')).toHaveTextContent('price must not be less than 0');
  });

  it('"Top" katagi o\'zgartirilsa PATCH yuboradi', async () => {
    const user = userEvent.setup();
    const fetchMock = await renderAdmin({ 'PATCH /book/1': ok({ id: 1 }) });

    await user.click(within(rows()[1]).getByRole('checkbox'));

    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', '/book/1')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'PATCH', '/book/1')[0])).toEqual({ is_featured: false });
  });

  it("o'chirish: tasdiqlansa DELETE yuboradi va ro'yxatni yangilaydi", async () => {
    const user = userEvent.setup();
    const fetchMock = await renderAdmin({ 'DELETE /book/1': ok({ deleted: true }) });

    await user.click(within(rows()[1]).getByRole('button', { name: "O'chirish" }));

    expect(confirmSpy).toHaveBeenCalledWith("O'chirilsinmi?");
    await waitFor(() => expect(callsTo(fetchMock, 'DELETE', '/book/1')).toHaveLength(1));
    await waitFor(() => expect(callsTo(fetchMock, 'GET', '/book/admin/all')).toHaveLength(2));
  });

  it("o'chirish: tasdiqlanmasa hech narsa yuborilmaydi", async () => {
    confirmSpy.mockReturnValue(false);
    const user = userEvent.setup();
    const fetchMock = await renderAdmin({ 'DELETE /book/1': ok({ deleted: true }) });

    await user.click(within(rows()[1]).getByRole('button', { name: "O'chirish" }));

    expect(callsTo(fetchMock, 'DELETE', '/book/1')).toHaveLength(0);
  });

  it("jadvaldagi \"Muqova\" tugmasi orqali mavjud kitob muqovasi almashtiriladi", async () => {
    const fetchMock = await renderAdmin({ 'POST /book/1/cover': ok({ id: 1 }, 201) });
    const input = rows()[1].querySelector('input[type="file"]');
    const file = new File(['yangi'], 'yangi.webp', { type: 'image/webp' });

    fireEvent.change(input, { target: { files: [file] } });

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/book/1/cover')).toHaveLength(1));
    expect(callsTo(fetchMock, 'POST', '/book/1/cover')[0][1].body.get('file').name).toBe('yangi.webp');
  });

  it("kategoriya yo'q bo'lsa ogohlantiradi va Kategoriyalar tabiga olib boradi", async () => {
    const user = userEvent.setup();
    mockApi(routes({ 'GET /category': [] }));
    render(<Admin />);
    await user.click(screen.getByRole('tab', { name: 'Kitoblar' }));

    expect(await screen.findByText(/Kategoriya yo'q\./)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: "Kategoriya qo'shish" }));

    expect(screen.getByRole('tab', { name: 'Kategoriyalar' })).toHaveAttribute('aria-selected', 'true');
  });

  it("ro'yxat yuklanmasa xato xabari chiqadi", async () => {
    mockApi(routes({ 'GET /book/admin/all': fail(500, 'Server ishlamayapti') }));
    render(<Admin />);
    await userEvent.setup().click(screen.getByRole('tab', { name: 'Kitoblar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Server ishlamayapti');
  });
});

describe('Admin — Kategoriyalar', () => {
  async function openCategories(extra = {}) {
    const user = userEvent.setup();
    const fetchMock = await renderAdmin(extra);
    await openTab(user, 'Kategoriyalar');
    await waitFor(() => expect(rows()).toHaveLength(3));
    return { user, fetchMock };
  }

  it("kategoriyalar ro'yxati chiqadi", async () => {
    await openCategories();

    expect(rows()[1]).toHaveTextContent('Badiiy adabiyot');
    expect(rows()[2]).toHaveTextContent('Dasturlash');
  });

  it("yangi kategoriya qo'shadi va inputni tozalaydi", async () => {
    const { user, fetchMock } = await openCategories({ 'POST /category': ok({ id: 3 }, 201) });

    const input = screen.getByPlaceholderText('Yangi kategoriya nomi');
    await user.type(input, 'Tarix');
    await user.click(screen.getByRole('button', { name: "Qo'shish" }));

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/category')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/category')[0])).toEqual({ name: 'Tarix' });
    await waitFor(() => expect(input).toHaveValue(''));
  });

  it("xato bo'lsa (masalan nom takrorlangan) xabarni ko'rsatadi", async () => {
    const { user } = await openCategories({ 'POST /category': fail(500, 'Takroriy nom') });

    await user.type(screen.getByPlaceholderText('Yangi kategoriya nomi'), 'Dasturlash');
    await user.click(screen.getByRole('button', { name: "Qo'shish" }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Takroriy nom');
  });

  it("o'chirish tasdiqlansa DELETE yuboradi", async () => {
    const { user, fetchMock } = await openCategories({ 'DELETE /category/1': ok({ deleted: true }) });

    await user.click(within(rows()[1]).getByRole('button', { name: "O'chirish" }));

    await waitFor(() => expect(callsTo(fetchMock, 'DELETE', '/category/1')).toHaveLength(1));
  });

  it("o'chirish tasdiqlanmasa DELETE yuborilmaydi", async () => {
    confirmSpy.mockReturnValue(false);
    const { user, fetchMock } = await openCategories({ 'DELETE /category/1': ok({ deleted: true }) });

    await user.click(within(rows()[1]).getByRole('button', { name: "O'chirish" }));

    expect(callsTo(fetchMock, 'DELETE', '/category/1')).toHaveLength(0);
  });
});

describe('Admin — Buyurtmalar', () => {
  it("buyurtmalar: mijoz, kitob, soni chiqadi; summa ko'rsatilmaydi", async () => {
    const user = userEvent.setup();
    await renderAdmin();

    await openTab(user, 'Buyurtmalar');
    await waitFor(() => expect(rows()).toHaveLength(3));

    expect(rows()[1]).toHaveTextContent('Ali');
    expect(rows()[1]).toHaveTextContent("O'tkan kunlar");
    expect(rows()[1]).not.toHaveTextContent(/so'm/);
  });

  it("buyurtma bo'lmasa xabar chiqadi", async () => {
    const user = userEvent.setup();
    await renderAdmin({ 'GET /order': [] });

    await openTab(user, 'Buyurtmalar');

    expect(await screen.findByText("Hozircha buyurtma yo'q.")).toBeInTheDocument();
  });

  it("ruxsat bo'lmasa (403) xato xabari chiqadi", async () => {
    const user = userEvent.setup();
    await renderAdmin({ 'GET /order': fail(403, "Bu amal uchun ruxsat yo'q") });

    await openTab(user, 'Buyurtmalar');

    expect(await screen.findByRole('alert')).toHaveTextContent("Bu amal uchun ruxsat yo'q");
  });
});

describe('Admin — kitob tili', () => {
  it("yangi kitobga boshqa til tanlansa, POST da language yuboriladi", async () => {
    const user = userEvent.setup();
    const fetchMock = await renderAdmin({ 'POST /book': ok({ id: 10 }, 201) });
    await user.type(screen.getByLabelText('Nomi'), 'Clean Code');
    await user.type(screen.getByLabelText('Muallif'), 'Robert Martin');
    await user.type(screen.getByLabelText("Narxi (so'm)"), '90000');
    await user.selectOptions(screen.getByLabelText('Kategoriya'), '2');
    await user.selectOptions(screen.getByLabelText('Til'), 'en');
    await user.click(screen.getByRole('button', { name: "Kitobni qo'shish" }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/book')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/book')[0]).language).toBe('en');
  });

  it("tilning 5 ta varianti bor: o'zbekcha, ruscha, inglizcha, turkcha, qozoqcha", async () => {
    await renderAdmin();
    const options = within(screen.getByLabelText('Til')).getAllByRole('option').map((o) => o.value);
    expect(options).toEqual(['uz', 'ru', 'en', 'tr', 'kk']);
  });

  it("jadvalda har bir kitobning tili (UZ/EN) ko'rinadi", async () => {
    await renderAdmin();
    expect(within(screen.getByRole('table')).getAllByText('UZ').length).toBeGreaterThan(0);
  });
});
