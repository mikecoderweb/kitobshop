import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Account from '../Account.jsx';
import { bodyOf, callsTo, fail, mockApi, ok } from './helpers.js';

const PROFILE = {
  id: 2, username: 'ali', role: 'user', firstName: 'Ali', lastName: null,
  email: 'ali@x.uz', phone: '+998901234567', avatarUrl: null, createdAt: '2026-01-05T00:00:00Z',
};
const DASH = {
  profile: PROFILE,
  stats: { wishlistCount: 2, unreadNotifications: 1 },
  recentActivity: [{ id: 9, title: "Yangi e'lon", body: 'Matn', isRead: false, createdAt: '2026-02-01T00:00:00Z' }],
};
const WISH = [
  { id: 1, bookId: 1, book: { id: 1, title: "O'tkan kunlar", author: 'Abdulla Qodiriy', price: 45000 } },
];
const NOTIFS = [
  { id: 9, title: "Yangi e'lon", body: 'Matn', isRead: false, createdAt: '2026-02-01T00:00:00Z' },
  { id: 10, title: 'Eski', body: 'Matn 2', isRead: true, createdAt: '2026-01-01T00:00:00Z' },
];

const base = (extra = {}) => ({
  'GET /dashboard': DASH,
  'GET /profile': PROFILE,
  'GET /wishlist': WISH,
  'GET /notifications': NOTIFS,
  ...extra,
});

describe('Account — boshqaruv paneli', () => {
  it("statistikani va so'nggi faollikni ko'rsatadi", async () => {
    mockApi(base());
    render(<Account />);

    expect(await screen.findByText('Saqlangan kitoblar')).toBeInTheDocument();
    expect(screen.getByText("O'qilmagan bildirishnomalar")).toBeInTheDocument();
    expect(screen.getByText("Yangi e'lon")).toBeInTheDocument();
  });

  it("statistika kartasi bosilsa tegishli bo'limga o'tadi", async () => {
    const user = userEvent.setup();
    mockApi(base());
    render(<Account />);

    await user.click(await screen.findByText('Saqlangan kitoblar'));
    expect(await screen.findByText("O'tkan kunlar")).toBeInTheDocument();
  });

  it("xato bo'lsa xabarni ko'rsatadi", async () => {
    mockApi(base({ 'GET /dashboard': fail(500, 'Server xatosi') }));
    render(<Account />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Server xatosi');
  });
});

describe('Account — profil', () => {
  it("parol va boshqa maydonlarsiz profilni yuklaydi va formani to'ldiradi", async () => {
    const user = userEvent.setup();
    mockApi(base());
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Profil' }));

    expect(await screen.findByLabelText('Ism')).toHaveValue('Ali');
    expect(screen.getByLabelText('Email')).toHaveValue('ali@x.uz');
    expect(screen.getByLabelText('Telefon')).toHaveValue('+998901234567');
  });

  it("bo'sh maydonlar null sifatida yuboriladi (tozalash)", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(base({ 'PATCH /profile': { ...PROFILE, email: null } }));
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Profil' }));
    await user.clear(await screen.findByLabelText('Email'));
    await user.click(screen.getByRole('button', { name: 'Saqlash' }));

    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', '/profile')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'PATCH', '/profile')[0])).toMatchObject({
      firstName: 'Ali', lastName: null, email: null, phone: '+998901234567',
    });
    expect(await screen.findByText("Ma'lumotlar saqlandi")).toBeInTheDocument();
  });

  it("parollar mos kelmasa API ga so'rov yubormaydi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(base());
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Profil' }));
    await user.type(await screen.findByLabelText('Joriy parol'), 'eski-parol');
    await user.type(screen.getByLabelText('Yangi parol'), 'yangi-parol');
    await user.type(screen.getByLabelText('Yangi parolni tasdiqlang'), 'boshqa-parol');
    await user.click(screen.getByRole('button', { name: 'Parolni yangilash' }));

    expect(await screen.findByText('Yangi parollar bir xil emas')).toBeInTheDocument();
    expect(callsTo(fetchMock, 'POST', '/profile/password')).toHaveLength(0);
  });

  it("parol o'zgarganda joriy parol so'raladi va maydonlar tozalanadi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(base({ 'POST /profile/password': { changed: true } }));
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Profil' }));
    const current = await screen.findByLabelText('Joriy parol');
    await user.type(current, 'eski-parol');
    await user.type(screen.getByLabelText('Yangi parol'), 'yangi-parol');
    await user.type(screen.getByLabelText('Yangi parolni tasdiqlang'), 'yangi-parol');
    await user.click(screen.getByRole('button', { name: 'Parolni yangilash' }));

    expect(await screen.findByText("Parol o'zgartirildi")).toBeInTheDocument();
    expect(bodyOf(callsTo(fetchMock, 'POST', '/profile/password')[0])).toEqual({
      currentPassword: 'eski-parol', newPassword: 'yangi-parol',
    });
    expect(current).toHaveValue('');
  });

  it("5 MB dan katta rasmni yubormaydi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(base());
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Profil' }));
    const input = await screen.findByLabelText('Profil rasmini tanlash');
    const big = new File(['x'], 'big.png', { type: 'image/png' });
    Object.defineProperty(big, 'size', { value: 6 * 1024 * 1024 });
    await user.upload(input, big);

    expect(await screen.findByText('Rasm hajmi 5 MB dan oshmasligi kerak')).toBeInTheDocument();
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/profile/avatar'))).toBe(false);
  });
});

describe('Account — saqlanganlar', () => {
  it("saqlangan kitobni olib tashlaydi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(base({ 'DELETE /wishlist/1': ok({ removed: true }) }));
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Saqlanganlar' }));
    await user.click(await screen.findByRole('button', { name: /saqlanganlardan olib tashlash/ }));

    await waitFor(() => expect(callsTo(fetchMock, 'DELETE', '/wishlist/1')).toHaveLength(1));
    expect(await screen.findByText("Saqlangan kitoblar yo'q.")).toBeInTheDocument();
  });
});

describe('Account — bildirishnomalar', () => {
  it("bitta bildirishnomani o'qilgan deb belgilaydi", async () => {
    const user = userEvent.setup();
    mockApi(base({ 'PATCH /notifications/9/read': { ...NOTIFS[0], isRead: true } }));
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Bildirishnomalar' }));
    const list = await screen.findByRole('list');
    await user.click(within(list).getByRole('button', { name: "O'qilgan deb belgilash" }));

    await waitFor(() => expect(screen.queryByRole('button', { name: "O'qilgan deb belgilash" })).not.toBeInTheDocument());
  });

  it("hammasini o'qilgan deb belgilaydi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(base({ 'POST /notifications/read-all': { updated: 1 } }));
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Bildirishnomalar' }));
    await user.click(await screen.findByRole('button', { name: "Hammasini o'qilgan deb belgilash" }));

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/notifications/read-all')).toHaveLength(1));
    expect(screen.queryByRole('button', { name: "Hammasini o'qilgan deb belgilash" })).not.toBeInTheDocument();
  });
});

describe("Mening kitoblarim — kitob javoni", () => {
  const BK = (id, title, format = 'ebook') => ({ id, title, author: 'Muallif', coverUrl: `/c/${id}.jpg`, format, contentFile: 'f' });
  const user2 = () => { localStorage.setItem('token', 't'); localStorage.setItem('user', JSON.stringify({ id: 2, username: 'ali', role: 'user' })); };
  const opened = (id, at) => localStorage.setItem(`reader:${id}`, JSON.stringify({ page: 1, at }));
  beforeEach(() => localStorage.clear());

  it("javonda o'qilgan kitoblar chiqadi (buyurtma/to'lov shart emas); o'qilmagani chiqmaydi", async () => {
    user2();
    opened(1, 100); opened(2, 200);
    mockApi({ 'GET /book': [BK(1, 'Kitob A'), BK(2, 'Kitob B'), BK(3, 'Kitob C')] });
    render(<Account tab="orders" setTab={() => {}} embedded />);
    const shelf = await screen.findByRole('region', { name: 'Kitob javonim' });
    expect(within(shelf).getAllByRole('button')).toHaveLength(2);
    expect(within(shelf).queryByRole('button', { name: /Kitob C/ })).not.toBeInTheDocument();
  });

  it("hech narsa o'qilmagan bo'lsa bo'sh javon va xabar", async () => {
    user2();
    mockApi({ 'GET /book': [BK(1, 'Kitob A')] });
    render(<Account tab="orders" setTab={() => {}} embedded />);
    expect(await screen.findByText("Hali kitob o'qimadingiz. Do'konda istalgan kitobni oching va o'qing.")).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Kitob javonim' })).toBeInTheDocument();
  });

  it("raqamli kitob javondan tanlansa fayl darrov yuklanadi (qo'shimcha bosishsiz)", async () => {
    user2();
    opened(7, 100);
    global.URL.createObjectURL = jest.fn(() => 'blob:fake');
    global.URL.revokeObjectURL = jest.fn();
    const pdf = { ok: true, status: 200, json: async () => ({}), blob: async () => new Blob(['%PDF'], { type: 'application/pdf' }) };
    mockApi({ 'GET /book': [BK(7, 'Raqamli')], 'GET /book/7/content': pdf });
    const u = userEvent.setup();
    render(<Account tab="orders" setTab={() => {}} embedded />);
    await u.click(await screen.findByRole('button', { name: /Raqamli — O'qish/ }));
    expect(await screen.findByTitle("Raqamli — o'qish")).toBeInTheDocument();
  });

  it("javon turi bo'yicha filtrlanadi va tanlov saqlanadi", async () => {
    user2();
    opened(1, 100); opened(2, 200);
    const u = userEvent.setup();
    mockApi(base({ 'GET /book': [BK(1, 'Kitob A', 'ebook'), BK(2, 'Kitob B', 'audiobook')] }));
    render(<Account />);
    await u.click(screen.getByRole('button', { name: 'Mening kitoblarim' }));
    const shelf = await screen.findByRole('region', { name: 'Kitob javonim' });
    expect(within(shelf).getAllByRole('button')).toHaveLength(2);
    await u.click(screen.getByRole('button', { name: 'Audiokitob' }));
    expect(within(shelf).getAllByRole('button')).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem('shelf:prefs')).kind).toBe('audiobook');
    await u.click(screen.getByRole('button', { name: 'E-kitob' }));
    expect(within(shelf).getByRole('button', { name: /Kitob A/ })).toBeInTheDocument();
  });

  it("hisob menyusida ijara va buyurtma bo'limlari yo'q", async () => {
    user2();
    mockApi(base({ 'GET /book': [], 'GET /review/mine': [], 'GET /book/featured': [] }));
    render(<Account />);
    expect(screen.queryByRole('button', { name: /Ijaralarim|Buyurtmalarim/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Mening kitoblarim' })).toBeInTheDocument();
  });
});
