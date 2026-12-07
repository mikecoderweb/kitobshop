import { act, render, screen } from '@testing-library/react';
import Store from '../Store.jsx';
import Account from '../Account.jsx';
import { setUiLang } from '../i18n.js';
import { mockApi } from './helpers.js';

const CAT = { id: 1, name: 'Roman' };
const BOOKS = [
  { id: 1, title: 'Telba', author: 'Dostoyevskiy', price: 1000, is_featured: true, categoryId: 1, category: CAT, coverUrl: '/uploads/covers/1.jpg', format: 'physical', availableCopies: 1, language: 'uz' },
  { id: 2, title: 'Sinov ebook', author: 'A', price: 2000, is_featured: false, categoryId: 1, category: CAT, coverUrl: '/uploads/covers/2.jpg', format: 'ebook', contentFile: 'e.pdf', availableCopies: 0, language: 'uz' },
];

afterEach(() => act(() => setUiLang('uz')));

describe("Til o'zgarganda butun do'kon tarjima bo'ladi", () => {
  it("ruscha: bo'limlar, filtr chiplari, iqtiboslar va tugmalar", async () => {
    mockApi({ 'GET /book': BOOKS, 'GET /category': [CAT], 'GET /review/book/1': { average: 0, count: 0, items: [] } });
    act(() => setUiLang('ru'));
    render(<Store q="" />);
    expect(await screen.findByRole('heading', { name: 'Популярные книги' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Топ книги' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Цитаты из книг' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Аудиокниги' }) ?? true).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Все типы' }).length).toBeGreaterThan(0);
    expect(screen.queryByText('Mashhur gaplar')).toBeNull();
  });

  it("inglizcha: bosh sahifada iqtibos bo'limi yo'q, kitob turi yorliqlari tarjima qilingan", async () => {
    mockApi({ 'GET /book': BOOKS, 'GET /category': [CAT] });
    act(() => setUiLang('en'));
    render(<Store q="" />);
    expect(await screen.findByRole('heading', { name: 'Popular books' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Quotes from books' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Mashhur gaplar' })).toBeNull();
    expect(screen.getByText('E-book (PDF)', { selector: '.fmt-tag' })).toBeInTheDocument();
  });

  it("uzbekcha qaytganda matnlar asl holiga qaytadi", async () => {
    mockApi({ 'GET /book': BOOKS, 'GET /category': [CAT] });
    act(() => setUiLang('en'));
    const { unmount } = render(<Store q="" />);
    await screen.findByRole('heading', { name: 'Popular books' });
    unmount();
    act(() => setUiLang('uz'));
    render(<Store q="" />);
    expect(await screen.findByRole('heading', { name: 'Mashhur kitoblar' })).toBeInTheDocument();
  });

  it("hisob sahifasi ingliz tilida: bo'lim nomlari", async () => {
    localStorage.setItem('token', 't');
    localStorage.setItem('user', JSON.stringify({ id: 7, username: 'ali', role: 'user' }));
    mockApi({
      'GET /dashboard': { profile: { username: 'ali' }, stats: { wishlistCount: 0, unreadNotifications: 0 }, recentActivity: [] },
      'GET /book/featured': [], 'GET /order/mine': [], 'GET /rental/mine': [], 'GET /review/mine': [],
    });
    act(() => setUiLang('en'));
    render(<Account embedded />);
    expect(await screen.findByText('Purchased books')).toBeInTheDocument();
    localStorage.clear();
  });
});
