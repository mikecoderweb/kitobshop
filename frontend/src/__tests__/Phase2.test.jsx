import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookReviews from '../BookReviews.jsx';
import { AdminAnnounce, AdminRentals, AdminReviews, AdminStats, AdminUsers } from '../AdminExtras.jsx';
import Account from '../Account.jsx';
import { bodyOf, callsTo, fail, mockApi, ok } from './helpers.js';

const loginAs = (role = 'user', id = 2, username = 'ali') => {
  localStorage.setItem('token', 'tok');
  localStorage.setItem('user', JSON.stringify({ id, username, role }));
};

describe('BookReviews', () => {
  const REVIEWS = {
    average: 4.5, count: 2,
    items: [
      { id: 1, userId: 3, username: 'vali', rating: 5, body: 'Zo\'r', verified: true },
      { id: 2, userId: 2, username: 'ali', rating: 4, body: 'Yaxshi', verified: false },
    ],
  };

  it("o'rtacha baho va sharhlarni ko'rsatadi, tasdiqlangan xaridor belgisi bilan", async () => {
    loginAs('user', 9, 'nomalum');
    mockApi({ 'GET /review/book/1': REVIEWS });
    render(<BookReviews bookId={1} />);

    expect(await screen.findByText(/4\.5 \(2\)/)).toBeInTheDocument();
    expect(screen.getByText('Tasdiqlangan xaridor')).toBeInTheDocument();
    expect(screen.getByText('Zo\'r')).toBeInTheDocument();
  });

  it("sharh qoldirish: bitta kitobga bitta sharh, POST yuboriladi", async () => {
    const user = userEvent.setup();
    loginAs('user', 9, 'nomalum');
    const fetchMock = mockApi({
      'GET /review/book/1': REVIEWS,
      'POST /review': ok({ id: 3 }, 201),
    });
    render(<BookReviews bookId={1} />);
    await user.type(await screen.findByLabelText('Sharhingiz'), 'Ajoyib');
    await user.click(screen.getByRole('button', { name: 'Sharh qoldirish' }));

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/review')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/review')[0])).toEqual({ bookId: 1, rating: 5, body: 'Ajoyib' });
  });

  it("mehmon sharh yoza olmaydi, tizimga kirish taklif qilinadi", async () => {
    mockApi({ 'GET /review/book/1': REVIEWS });
    render(<BookReviews bookId={1} />);
    expect(await screen.findByText('Sharh yozish uchun tizimga kiring.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sharh qoldirish' })).not.toBeInTheDocument();
  });
});

describe('Admin — ijaralar', () => {
  const RENTALS = [
    { id: 4, status: 'pending', days: 14, price: 5000, dueAt: null, remainingDays: null, book: { title: 'Kitob A' }, user: { id: 2, username: 'ali' } },
    { id: 5, status: 'active', days: 7, price: 3000, dueAt: '2026-03-01T00:00:00Z', remainingDays: 3, book: { title: 'Kitob B' }, user: { id: 3, username: 'vali' } },
  ];
  const EXTS = [{ id: 8, rentalId: 5, days: 14, price: 5000, rental: { book: { title: 'Kitob B' } } }];

  it("kutilayotgan ijarani tasdiqlash POST /rental/:id/confirm ni chaqiradi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({
      'GET /rental': RENTALS,
      'GET /rental/extensions?status=pending': EXTS,
      'POST /rental/4/confirm': { ...RENTALS[0], status: 'active' },
    });
    render(<AdminRentals />);

    const row = (await screen.findByText('Kitob A')).closest('tr');
    await user.click(within(row).getByRole('button', { name: "To'lov qabul qilindi" }));

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/rental/4/confirm')).toHaveLength(1));
  });

  it("uzaytirish so'rovini tasdiqlash extensions endpoint'iga boradi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({
      'GET /rental': RENTALS,
      'GET /rental/extensions?status=pending': EXTS,
      'POST /rental/extensions/8/confirm': { id: 8, status: 'confirmed' },
    });
    render(<AdminRentals />);
    await user.click(await screen.findByRole('button', { name: 'Tasdiqlash' }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/rental/extensions/8/confirm')).toHaveLength(1));
  });
});

describe('Admin — foydalanuvchilar', () => {
  it("bloklash PATCH /user/:id/status ga {isActive:false} yuboradi", async () => {
    const user = userEvent.setup();
    const USERS = [{ id: 2, username: 'ali', role: 'user', isActive: true, createdAt: '2026-01-01T00:00:00Z' }];
    const fetchMock = mockApi({
      'GET /user': USERS,
      'PATCH /user/2/status': fail(400, 'x'),
    });
    fetchMock.mockImplementation(async (url, opts = {}) => {
      if (opts.method === 'PATCH') return ok({ ...USERS[0], isActive: false });
      return ok(USERS);
    });
    render(<AdminUsers />);
    await user.click(await screen.findByRole('button', { name: 'Bloklash' }));
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', '/user/2/status')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'PATCH', '/user/2/status')[0])).toEqual({ isActive: false });
  });

  it("parol maydoni ko'rinmaydi, faqat ma'lumot", async () => {
    mockApi({ 'GET /user': [{ id: 2, username: 'ali', role: 'user', isActive: true, createdAt: '2026-01-01T00:00:00Z' }] });
    render(<AdminUsers />);
    expect(await screen.findByText('ali')).toBeInTheDocument();
    expect(screen.queryByText(/password|parol/i)).not.toBeInTheDocument();
  });
});

describe('Admin — e\'lon va statistika', () => {
  it("e'lon: noto'g'ri ID'lar yuborilmaydi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({ 'POST /notifications/announce': { sent: 1 } });
    render(<AdminAnnounce />);
    await user.type(screen.getByLabelText('Sarlavha'), 'Salom');
    await user.type(screen.getByLabelText('Matn'), 'Matn');
    await user.type(screen.getByLabelText(/Foydalanuvchi ID/), '2, abc');
    await user.click(screen.getByRole('button', { name: 'Yuborish' }));

    expect(await screen.findByText(/raqam bo'lishi kerak/)).toBeInTheDocument();
    expect(callsTo(fetchMock, 'POST', '/notifications/announce')).toHaveLength(0);
  });

  it("e'lon: tanlangan ID'larga yuboriladi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({ 'POST /notifications/announce': { sent: 2 } });
    render(<AdminAnnounce />);
    await user.type(screen.getByLabelText('Sarlavha'), 'Salom');
    await user.type(screen.getByLabelText('Matn'), 'Matn');
    await user.type(screen.getByLabelText(/Foydalanuvchi ID/), '2, 5');
    await user.click(screen.getByRole('button', { name: 'Yuborish' }));

    expect(await screen.findByText('Yuborildi: 2 ta foydalanuvchiga')).toBeInTheDocument();
    expect(bodyOf(callsTo(fetchMock, 'POST', '/notifications/announce')[0])).toEqual({ title: 'Salom', body: 'Matn', userIds: [2, 5] });
  });

  it("statistika: asosiy ko'rsatkichlar va top kitoblar chiqadi", async () => {
    mockApi({
      'GET /analytics': {
        totalUsers: 8, activeRentals: 2, rentalRevenue: 11000,
        mostRented: [{ bookId: 1, title: 'Kitob X', count: 3 }], mostPurchased: [], mostPopular: [{ bookId: 1, title: 'Kitob X', count: 4 }],
      },
    });
    render(<AdminStats />);
    expect(await screen.findByText('Faol ijaralar')).toBeInTheDocument();
    expect(screen.getAllByText(/Kitob X/)).toHaveLength(2);
    expect(screen.getByText('Ma\'lumot yo\'q.')).toBeInTheDocument();
  });
});

describe('AdminStats — o\'qish bloki', () => {
  const BASE = { totalUsers: 1, activeRentals: 0, rentalRevenue: 0, mostRented: [], mostPurchased: [], mostPopular: [] };
  it("o'qish ko'rsatkichlari, eng ko'p o'qilgan, baholangan va turlar chiqadi", async () => {
    mockApi({
      'GET /analytics': BASE,
      'GET /analytics/reading': {
        readers: 4, readers7d: 2, notes: 17, later: 6, done: 9,
        topRead: [{ bookId: 1, title: "O'tkan kunlar", count: 3 }], topRated: [{ bookId: 2, title: 'Telba', avg: 4.7, count: 3 }],
        formats: [{ format: 'ebook', count: 30 }, { format: 'xyz', count: 1 }],
      },
    });
    render(<AdminStats />);
    expect(await screen.findByText("Oxirgi 7 kunda faol")).toBeInTheDocument();
    expect(screen.getByText("O'tkan kunlar")).toBeInTheDocument();
    expect(screen.getByText(/★ 4.7 \(3\)/)).toBeInTheDocument();
    expect(screen.getByText('E-kitob')).toBeInTheDocument();
    expect(screen.getByText('xyz')).toBeInTheDocument();
  });
  it("o'qish endpointi xato bersa ham asosiy statistika ko'rinadi", async () => {
    mockApi({ 'GET /analytics': BASE, 'GET /analytics/reading': fail(500, 'xato') });
    render(<AdminStats />);
    expect(await screen.findByText('Faol ijaralar')).toBeInTheDocument();
    expect(screen.queryByText("O'quvchilar")).not.toBeInTheDocument();
  });
});

describe('Account — uzaytirish va sharhlar', () => {
  beforeEach(() => loginAs('user', 2, 'ali'));

  it("faol ijarada uzaytirish so'rovi POST /rental/:id/extend ga boradi", async () => {
    const user = userEvent.setup();
    const RENT = [{ id: 5, status: 'active', days: 7, price: 3000, remainingDays: 3, bookId: 1, extensions: [], startAt: null, dueAt: null, book: { title: 'Kitob B' } }];
    const fetchMock = mockApi({
      'GET /rental/mine': RENT,
      'GET /rental/options?bookId=1': [{ id: 7, days: 14, price: 5000 }],
      'POST /rental/5/extend': { id: 1, status: 'pending' },
    });
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Ijaralarim' }));
    await user.click(await screen.findByRole('button', { name: 'Uzaytirish' }));

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/rental/5/extend')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/rental/5/extend')[0])).toEqual({ optionId: 7 });
  });

  it("sharhlarim: sharhni o'chirish DELETE /review/:id", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({
      'GET /review/mine': [{ id: 11, bookTitle: 'Kitob C', rating: 4, body: 'Yaxshi', status: 'visible' }],
      'DELETE /review/11': { deleted: true },
    });
    render(<Account />);
    await user.click(screen.getByRole('button', { name: 'Sharhlarim' }));
    await user.click(await screen.findByRole('button', { name: "O'chirish" }));

    await waitFor(() => expect(callsTo(fetchMock, 'DELETE', '/review/11')).toHaveLength(1));
  });
});

describe("Do'kon — ijaraga olish", () => {
  it("tizimga kirgan foydalanuvchi mavjud kitobni ijaraga oladi (POST /rental)", async () => {
    const user = userEvent.setup();
    loginAs('user', 2, 'ali');
    const { default: Store } = await import('../Store.jsx');
    const BOOK = { id: 1, title: 'Kitob R', author: 'Muallif', price: 45000, is_featured: false, categoryId: 1, coverUrl: '/uploads/covers/r.jpg', format: 'physical', availableCopies: 2, category: { id: 1, name: 'Roman' } };
    const fetchMock = mockApi({
      'GET /book': [BOOK],
      'GET /category': [{ id: 1, name: 'Roman' }],
      'GET /rental/options?bookId=1': [{ id: 3, days: 14, price: 5000 }],
      'GET /review/book/1': { average: 0, count: 0, items: [] },
      'POST /rental': { id: 9, status: 'pending' },
    });
    render(<Store q="" />);
    await user.click(await screen.findByRole('button', { name: 'Kitob R haqida batafsil' }));
    await user.click(await screen.findByRole('button', { name: 'Ijaraga olish' }));

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/rental')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/rental')[0])).toEqual({ bookId: 1, optionId: 3 });
  });

  it("mehmon ijara tugmasini ko'rmaydi, kirish taklifini ko'radi", async () => {
    const { default: Store } = await import('../Store.jsx');
    const BOOK = { id: 1, title: 'Kitob R', author: 'Muallif', price: 45000, is_featured: false, categoryId: 1, coverUrl: '/uploads/covers/r.jpg', format: 'physical', availableCopies: 2, category: { id: 1, name: 'Roman' } };
    mockApi({
      'GET /book': [BOOK],
      'GET /category': [{ id: 1, name: 'Roman' }],
      'GET /rental/options?bookId=1': [{ id: 3, days: 14, price: 5000 }],
      'GET /review/book/1': { average: 0, count: 0, items: [] },
    });
    render(<Store q="" />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Kitob R haqida batafsil' }));
    expect(await screen.findByText('Ijaraga olish uchun tizimga kiring.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ijaraga olish' })).not.toBeInTheDocument();
  });
});

describe('Admin — ijara narxlari, nusxalar, rol va tarix', () => {
  const BOOKS = [{ id: 1, title: 'Kitob Q', author: 'M', price: 1000, availableCopies: 2, is_featured: false, categoryId: 1, category: { name: 'R' } }];
  const OPTS = [{ id: 4, bookId: 1, days: 14, price: 5000 }];

  it("muddat narxini o'zgartirib saqlash PATCH /rental/options/:id", async () => {
    const user = userEvent.setup();
    const { AdminRentalOptions: Opts } = await import('../AdminExtras.jsx');
    const fetchMock = mockApi({
      'GET /book/admin/all': BOOKS,
      'GET /rental/options?bookId=1': OPTS,
      'PATCH /rental/options/4': { ...OPTS[0], price: 6000 },
    });
    render(<Opts />);
    const input = await screen.findByLabelText('14 kunlik narx');
    await user.clear(input);
    await user.type(input, '6000');
    await user.click(screen.getByRole('button', { name: 'Saqlash' }));

    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', '/rental/options/4')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'PATCH', '/rental/options/4')[0])).toEqual({ price: 6000 });
  });

  it("yangi muddat POST /rental/options ga bookId bilan yuboriladi", async () => {
    const user = userEvent.setup();
    const { AdminRentalOptions: Opts } = await import('../AdminExtras.jsx');
    const fetchMock = mockApi({
      'GET /book/admin/all': BOOKS,
      'GET /rental/options?bookId=1': [],
      'POST /rental/options': ok({ id: 5 }, 201),
    });
    render(<Opts />);
    await user.type(await screen.findByLabelText('Kunlar'), '30');
    await user.type(screen.getByLabelText("Narxi (so'm)"), '9000');
    await user.click(screen.getByRole('button', { name: "Qo'shish" }));

    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/rental/options')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/rental/options')[0])).toEqual({ bookId: 1, days: 30, price: 9000 });
  });

  it("foydalanuvchini admin qilish va tarixini ko'rish", async () => {
    const user = userEvent.setup();
    const USERS = [{ id: 2, username: 'ali', role: 'user', isActive: true, createdAt: '2026-01-01T00:00:00Z' }];
    const fetchMock = mockApi({
      'GET /user': USERS,
      'PATCH /user/2/role': { ...USERS[0], role: 'admin' },
      'GET /user/2/history': { user: USERS[0], orders: [], rentals: [{ id: 1, bookTitle: 'Kitob T', days: 7, price: 3000, status: 'returned', createdAt: '2026-01-02T00:00:00Z' }], reviews: [] },
    });
    render(<AdminUsers />);
    await user.click(await screen.findByRole('button', { name: 'Admin qilish' }));
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', '/user/2/role')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'PATCH', '/user/2/role')[0])).toEqual({ role: 'admin' });

    await user.click(screen.getByRole('button', { name: 'Tarix' }));
    expect(await screen.findByText(/Kitob T/)).toBeInTheDocument();
  });

  it("kitob nusxalari o'zgarganda PATCH /book/:id yuboriladi", async () => {
    const user = userEvent.setup();
    const { default: Admin } = await import('../Admin.jsx');
    const fetchMock = mockApi({
      'GET /book/admin/all': BOOKS,
      'GET /category': [{ id: 1, name: 'R' }],
      'PATCH /book/1': { ...BOOKS[0], availableCopies: 5 },
    });
    render(<Admin />);
    await user.click(screen.getByRole('tab', { name: 'Kitoblar' }));
    const input = await screen.findByLabelText('Kitob Q nusxalari');
    await user.clear(input);
    await user.type(input, '5');
    await user.tab();
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', '/book/1')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'PATCH', '/book/1')[0])).toEqual({ availableCopies: 5 });
  });
});
