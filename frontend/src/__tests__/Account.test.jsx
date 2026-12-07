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

describe('Account — ijaralar', () => {
  const RENTALS = [
    { id: 1, status: 'pending', days: 14, price: 5000, remainingDays: null, startAt: null, dueAt: null, book: { title: "O'tkan kunlar" } },
    { id: 2, status: 'active', days: 7, price: 3000, remainingDays: 3, startAt: '2026-02-01T00:00:00Z', dueAt: '2026-02-08T00:00:00Z', book: { title: 'Toza kod' } },
    { id: 3, status: 'overdue', days: 7, price: 3000, remainingDays: 0, startAt: '2026-01-01T00:00:00Z', dueAt: '2026-01-08T00:00:00Z', book: { title: 'Mehrobdan chayon' } },
  ];

  it("holatlarni va faol ijaralar uchun qolgan kunlarni ko'rsatadi", async () => {
    const user = userEvent.setup();
    mockApi(base({ 'GET /rental/mine': RENTALS }));
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Ijaralarim' }));

    expect(await screen.findByText('Faol')).toBeInTheDocument();
    expect(screen.getByText("Muddati o'tgan")).toBeInTheDocument();
    expect(screen.getByText('Qolgan kunlar: 3')).toBeInTheDocument();
  });

  it("faqat kutilayotgan ijarani bekor qilish tugmasi bor va u ishlaydi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi(base({
      'GET /rental/mine': RENTALS,
      'POST /rental/1/cancel': { ...RENTALS[0], status: 'cancelled' },
    }));
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Ijaralarim' }));

    const cancelButtons = await screen.findAllByRole('button', { name: 'Bekor qilish' });
    expect(cancelButtons).toHaveLength(1);
    await user.click(cancelButtons[0]);

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/rental/1/cancel')).toHaveLength(1));
    expect(await screen.findByText('Bekor qilingan')).toBeInTheDocument();
  });
});

describe('Account — buyurtmalar', () => {
  const ORDERS = [
    { id: 1, quantity: 1, total: 45000, status: 'new', paymentStatus: 'paid', createdAt: '2026-01-01T00:00:00Z', book: { title: "O'tkan kunlar" } },
    { id: 2, quantity: 2, total: 60000, status: 'new', paymentStatus: 'unpaid', createdAt: '2026-01-02T00:00:00Z', book: { title: 'Toza kod' } },
    { id: 3, quantity: 1, total: 30000, status: 'cancelled', paymentStatus: 'paid', createdAt: '2026-01-03T00:00:00Z', book: { title: 'Mehrobdan chayon' } },
  ];

  it("faqat to'langan va bekor qilinmagan buyurtmalar 'sotib olingan' bo'limida chiqadi", async () => {
    const user = userEvent.setup();
    mockApi(base({ 'GET /order/mine': ORDERS }));
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Buyurtmalarim' }));

    const heading = await screen.findByRole('heading', { name: 'Sotib olingan kitoblar' });
    const purchasedList = heading.nextElementSibling;
    const purchased = within(purchasedList).getAllByRole('listitem');
    expect(purchased).toHaveLength(1);
    expect(purchased[0]).toHaveTextContent("O'tkan kunlar");
    expect(within(purchasedList).queryByText('Toza kod')).not.toBeInTheDocument();
    expect(screen.getByText("To'lanmagan")).toBeInTheDocument();
  });
});

describe('Xaridlarim — kitob javoni', () => {
  const paid = (id, book, quantity = 1) => ({ id, quantity, status: 'new', paymentStatus: 'paid', total: 1000, createdAt: '2026-01-01T00:00:00Z', book });
  const BK = (id, title, format = 'physical') => ({ id, title, author: 'Muallif', coverUrl: `/c/${id}.jpg`, format, contentFile: format === 'physical' ? null : 'f' });

  it("bir kitob ikki marta olingan bo'lsa javonda bitta, dona soni qo'shiladi", async () => {
    localStorage.setItem('token', 't'); localStorage.setItem('user', JSON.stringify({ id: 2, username: 'ali', role: 'user' }));
    mockApi({ 'GET /order/mine': [paid(1, BK(1, 'Kitob A')), paid(2, BK(1, 'Kitob A'), 2), paid(3, BK(2, 'Kitob B'))] });
    render(<Account tab="orders" setTab={() => {}} embedded />);
    const shelf = await screen.findByRole('region', { name: 'Kitob javonim' });
    expect(within(shelf).getAllByRole('button')).toHaveLength(2);
    expect(within(shelf).getByRole('button', { name: /Kitob A/ })).toBeInTheDocument();
    expect(shelf).toHaveTextContent('×3');
  });

  it("qog'oz kitob bosilsa yetkazish haqida eslatma chiqadi, 'Javonga qaytarish' yopadi", async () => {
    localStorage.setItem('token', 't'); localStorage.setItem('user', JSON.stringify({ id: 2, username: 'ali', role: 'user' }));
    mockApi({ 'GET /order/mine': [paid(1, BK(1, 'Qog\'oz kitob'))] });
    const user = userEvent.setup();
    render(<Account tab="orders" setTab={() => {}} embedded />);
    await user.click(await screen.findByRole('button', { name: /Qog'oz kitob — Qog'oz kitob/ }));
    expect(screen.getByText(/yetkaziladi/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Javonga qaytarish' }));
    expect(screen.queryByText(/yetkaziladi/)).not.toBeInTheDocument();
  });

  it("to'langan kitob bo'lmasa bo'sh javon va xabar", async () => {
    localStorage.setItem('token', 't'); localStorage.setItem('user', JSON.stringify({ id: 2, username: 'ali', role: 'user' }));
    mockApi({ 'GET /order/mine': [] });
    render(<Account tab="orders" setTab={() => {}} embedded />);
    expect(await screen.findByText("Hali sotib olingan kitob yo'q.")).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Kitob javonim' })).toBeInTheDocument();
  });

  it("raqamli kitob javondan tanlansa fayl darrov yuklanadi (qo'shimcha bosishsiz)", async () => {
    localStorage.setItem('token', 't'); localStorage.setItem('user', JSON.stringify({ id: 2, username: 'ali', role: 'user' }));
    global.URL.createObjectURL = jest.fn(() => 'blob:fake');
    global.URL.revokeObjectURL = jest.fn();
    const pdf = { ok: true, status: 200, json: async () => ({}), blob: async () => new Blob(['%PDF'], { type: 'application/pdf' }) };
    mockApi({ 'GET /order/mine': [paid(1, BK(7, 'Raqamli', 'ebook'))], 'GET /book/7/content': pdf });
    const user = userEvent.setup();
    render(<Account tab="orders" setTab={() => {}} embedded />);
    await user.click(await screen.findByRole('button', { name: /Raqamli — O'qish/ }));
    expect(await screen.findByTitle("Raqamli — o'qish")).toBeInTheDocument();
  });
});

describe('Account — javon sozlamalari va ijara javoni', () => {
  const paid = (id, title, format, createdAt) => ({ id, status: 'confirmed', paymentStatus: 'paid', quantity: 1, createdAt, book: { id, title, author: 'A', format, coverUrl: '/c.png', contentFile: 'f' } });

  it("ijara javonida faqat faol ijaralar chiqadi, qolgan kunlari bilan", async () => {
    const user = userEvent.setup();
    mockApi(base({ 'GET /rental/mine': [
      { id: 1, status: 'active', days: 7, remainingDays: 3, book: { id: 5, title: 'Toza kod', coverUrl: '/c.png' } },
      { id: 2, status: 'pending', days: 7, remainingDays: null, book: { id: 6, title: 'Kutilayotgan', coverUrl: '/c.png' } },
    ] }));
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Ijaralarim' }));
    const shelf = await screen.findByRole('region', { name: 'Ijara javonim' });
    expect(within(shelf).getByRole('img', { name: /Toza kod — 3 kun/ })).toBeInTheDocument();
    expect(within(shelf).queryByText('Kutilayotgan')).not.toBeInTheDocument();
  });

  it("javon turi bo'yicha filtrlanadi va tanlov saqlanadi", async () => {
    const user = userEvent.setup();
    mockApi(base({ 'GET /order/mine': [paid(1, 'Kitob A', 'ebook', '2026-01-01'), paid(2, 'Kitob B', 'audiobook', '2026-02-01')] }));
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Buyurtmalarim' }));
    const shelf = await screen.findByRole('region', { name: 'Kitob javonim' });
    expect(within(shelf).getAllByRole('button')).toHaveLength(2);
    await user.click(screen.getByRole('button', { name: 'Audiokitob' }));
    expect(within(shelf).getAllByRole('button')).toHaveLength(1);
    expect(JSON.parse(localStorage.getItem('shelf:prefs')).kind).toBe('audiobook');
    await user.click(screen.getByRole('button', { name: 'E-kitob' }));
    expect(within(shelf).getByRole('button', { name: /Kitob A/ })).toBeInTheDocument();
  });
});
