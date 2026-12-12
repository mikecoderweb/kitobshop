import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import BookReviews from '../BookReviews.jsx';
import { AdminAnnounce, AdminReviews, AdminStats, AdminUsers } from '../AdminExtras.jsx';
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
    expect(screen.getByText("O'qigan o'quvchi")).toBeInTheDocument();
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
        totalUsers: 8, mostPopular: [{ bookId: 1, title: 'Kitob X', count: 4 }],
      },
    });
    render(<AdminStats />);
    expect(await screen.findByText('Foydalanuvchilar')).toBeInTheDocument();
    expect(screen.getAllByText(/Kitob X/)).toHaveLength(1);
    expect(screen.queryByText(/ijara/i)).not.toBeInTheDocument();
  });
});

describe('AdminStats — o\'qish bloki', () => {
  const BASE = { totalUsers: 1, mostPopular: [] };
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
    expect(await screen.findByText('Foydalanuvchilar')).toBeInTheDocument();
    expect(screen.queryByText("O'quvchilar")).not.toBeInTheDocument();
  });
});

describe('Account — uzaytirish va sharhlar', () => {
  beforeEach(() => loginAs('user', 2, 'ali'));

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

describe('Admin — rol va tarix', () => {
  const BOOKS = [{ id: 1, title: 'Kitob Q', author: 'M', price: 1000, availableCopies: 2, is_featured: false, categoryId: 1, category: { name: 'R' } }];
  const OPTS = [{ id: 4, bookId: 1, days: 14, price: 5000 }];

  it("foydalanuvchini admin qilish va tarixini ko'rish", async () => {
    const user = userEvent.setup();
    const USERS = [{ id: 2, username: 'ali', role: 'user', isActive: true, createdAt: '2026-01-01T00:00:00Z' }];
    const fetchMock = mockApi({
      'GET /user': USERS,
      'PATCH /user/2/role': { ...USERS[0], role: 'admin' },
      'GET /user/2/history': { user: USERS[0], reviews: [{ id: 1, bookTitle: 'Kitob T', rating: 4, status: 'visible', body: 'Yaxshi', createdAt: '2026-01-02T00:00:00Z' }] },
    });
    render(<AdminUsers />);
    await user.click(await screen.findByRole('button', { name: 'Admin qilish' }));
    await waitFor(() => expect(callsTo(fetchMock, 'PATCH', '/user/2/role')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'PATCH', '/user/2/role')[0])).toEqual({ role: 'admin' });

    await user.click(screen.getByRole('button', { name: 'Tarix' }));
    expect(await screen.findByText(/Kitob T/)).toBeInTheDocument();
  });

});
