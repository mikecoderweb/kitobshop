import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Store from '../Store.jsx';
import { byRating, similarBooks } from '../similar.js';
import { CATS, mockApi } from './helpers.js';

const mk = (id, title, extra = {}) => ({ id, title, author: 'X', price: 1, coverUrl: `/u/${id}.png`, language: 'uz', availableCopies: 1, format: 'ebook', contentFile: 'f.pdf', categoryId: 1, category: CATS[0], ...extra });

describe('similarBooks', () => {
  const base = mk(1, 'Asosiy', { author: 'Qodiriy' });
  it("avval o'sha muallif, keyin o'sha kategoriya; o'zini va muqovasizni o'tkazadi", () => {
    const books = [base, mk(2, 'Boshqa muallif'), mk(3, 'Shu muallif', { author: 'Qodiriy', categoryId: 2 }), mk(4, 'Muqovasiz', { coverUrl: null, author: 'Qodiriy' }), mk(5, 'Boshqa kategoriya', { categoryId: 9, language: 'en' })];
    expect(similarBooks(books, base).map((b) => b.id)).toEqual([3, 2]);
  });
  it('limit ishlaydi, reytingi yuqori oldinda', () => {
    const books = [base, ...Array.from({ length: 10 }, (_, i) => mk(i + 10, `K${i}`, { rating: i === 7 ? 5 : null }))];
    const r = similarBooks(books, base, 3);
    expect(r).toHaveLength(3);
    expect(r[0].id).toBe(17);
  });
});

describe('byRating', () => {
  it('reytingsizlar oxirida, teng bo\'lsa sharhlar soni ko\'p oldinda', () => {
    const list = [{ id: 1, rating: null }, { id: 2, rating: 4.5, reviewCount: 2 }, { id: 3, rating: 4.5, reviewCount: 9 }, { id: 4, rating: 5, reviewCount: 1 }];
    expect([...list].sort(byRating).map((b) => b.id)).toEqual([4, 3, 2, 1]);
  });
});

describe('Do\'kon — reyting va o\'xshash kitoblar', () => {
  const BOOKS = [mk(1, 'Birinchi', { rating: 4.5, reviewCount: 3 }), mk(2, 'Ikkinchi'), mk(3, 'Uchinchi', { rating: 3.2, reviewCount: 1 })];

  it("kartochkada yulduzcha va baho chiqadi, reytingsizda yo'q", async () => {
    mockApi({ 'GET /book': BOOKS, 'GET /category': CATS });
    render(<Store q="" view="books" />);
    const cards = await screen.findAllByRole('article');
    expect(cards[0]).toHaveTextContent('★ 4.5');
    expect(cards[1]).not.toHaveTextContent('★');
  });

  it("'Reyting bo'yicha' saralash", async () => {
    const user = userEvent.setup();
    mockApi({ 'GET /book': BOOKS, 'GET /category': CATS });
    render(<Store q="" view="books" />);
    await screen.findAllByRole('article');
    await user.selectOptions(screen.getByLabelText('Saralash'), 'rating');
    expect(screen.getAllByRole('article').map((a) => within(a).getByRole('heading', { level: 3 }).textContent)).toEqual(['Birinchi', 'Uchinchi', 'Ikkinchi']);
  });

  it("kitob oynasida 'O'xshash kitoblar' chiqadi va bosilganda o'sha kitob ochiladi", async () => {
    const user = userEvent.setup();
    mockApi({ 'GET /book': BOOKS, 'GET /category': CATS, 'GET /rental/options?bookId=1': [], 'GET /review/book/1': { items: [], count: 0, average: null }, 'GET /review/book/3': { items: [], count: 0, average: null } });
    render(<Store q="" view="books" />);
    await user.click(await screen.findByRole('button', { name: 'Birinchi' }));
    const sim = within(screen.getByRole('dialog')).getByRole('region', { name: /O'xshash kitoblar/ });
    await user.click(within(sim).getByRole('button', { name: 'Uchinchi' }));
    expect(await screen.findByRole('heading', { name: 'Uchinchi', level: 2 })).toBeInTheDocument();
  });
});
