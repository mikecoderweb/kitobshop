import { render, screen } from '@testing-library/react';
import Store from '../Store.jsx';
import { recentIds, savePrefs } from '../reader-prefs.js';
import { CATS, mockApi } from './helpers.js';

const mk = (id, title, extra = {}) => ({ id, title, author: 'A', price: 5000, coverUrl: `/u/${id}.png`, language: 'en', availableCopies: 99, contentFile: 'f.pdf', format: 'ebook', categoryId: 1, category: 'x', ...extra });
const BOOKS = [
  mk(1, 'Old Audio', { format: 'audiobook' }),
  mk(2, 'New Audio', { format: 'audiobook' }),
  mk(3, 'Classic One'),
  mk(4, 'Uzbek Book', { language: 'uz' }),
];

describe('Reader prefs — recentIds', () => {
  it('eng yangi o\'qilgan birinchi, belgisizlari chiqmaydi', () => {
    savePrefs(3, { page: 2 });
    jest.spyOn(Date, 'now').mockReturnValue(Date.now() + 1000);
    savePrefs(1, { page: 5 });
    localStorage.setItem('reader:9', JSON.stringify({ page: 1 }));
    expect(recentIds()).toEqual([1, 3]);
    Date.now.mockRestore();
  });
});

describe("Bosh sahifa qatorlari", () => {
  it('yangi audiokitoblar va klassikalar chiqadi; o\'zbekcha kitob klassikada emas', async () => {
    mockApi({ 'GET /book': BOOKS, 'GET /category': CATS });
    render(<Store q="" view="home" />);
    expect(await screen.findByRole('heading', { name: /Yangi audiokitoblar/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: /Jahon klassikasi/ })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: /Yaqinda o'qilgan/ })).not.toBeInTheDocument();
  });

  it('"Yaqinda o\'qilgan" faqat o\'qilgan kitob bo\'lsa chiqadi', async () => {
    savePrefs(3, { page: 4 });
    mockApi({ 'GET /book': BOOKS, 'GET /category': CATS });
    render(<Store q="" view="home" />);
    const h = await screen.findByRole('heading', { name: /Yaqinda o'qilgan/ });
    expect(h.closest('section')).toHaveTextContent('Classic One');
  });
});
