import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import QuotesPage, { bookForQuote, dayIndex } from '../QuotesPage.jsx';
import { ALL_QUOTES } from '../quotes.jsx';
import { fitFont } from '../quotes-image.js';

const books = [
  { id: 1, title: 'Pride and Prejudice', coverUrl: '/uploads/p.png' },
  { id: 2, title: 'Pride and Prejudice (audio)', coverUrl: '/uploads/pa.png' },
  { id: 3, title: 'Emma', coverUrl: null },
];

describe('Iqtiboslar', () => {
  it("ko'p iqtibos bor, har birida muallif, matn va tarjima", () => {
    expect(ALL_QUOTES.length).toBeGreaterThanOrEqual(100);
    for (const q of ALL_QUOTES) {
      expect(q.author).toBeTruthy();
      expect(q.book).toBeTruthy();
      expect(q.uz || q.en).toBeTruthy();
    }
    const keys = ALL_QUOTES.map((q) => `${q.book}|${q.en}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('kitobni nomining boshi bo\'yicha topadi, muqovasizini o\'tkazib yuboradi', () => {
    expect(bookForQuote(books, { book: 'Pride and Prejudice' }).id).toBe(1);
    expect(bookForQuote(books, { book: 'Emma' })).toBeNull();
    expect(bookForQuote(books, { book: 'Yo\'q kitob' })).toBeNull();
  });

  it('kun iqtibosi indeksi chegarada', () => {
    const i = dayIndex(ALL_QUOTES.length, new Date(2026, 11, 7));
    expect(i).toBeGreaterThanOrEqual(0);
    expect(i).toBeLessThan(ALL_QUOTES.length);
  });

  it('sahifa kartochkalar chiqaradi, qidiruv va "yana" ishlaydi', async () => {
    const user = userEvent.setup();
    const { rerender } = render(<QuotesPage books={books} />);
    expect(screen.getByRole('heading', { name: /Iqtiboslar/ })).toBeInTheDocument();
    expect(screen.getByText(/Kun iqtibosi/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Yana ko'rsatish/ }));
    rerender(<QuotesPage books={books} q="xyzxyzxyz" />);
    expect(screen.getByText(/topilmadi/)).toBeInTheDocument();
    rerender(<QuotesPage books={books} q="Hope is the thing" />);
    expect(screen.getByRole('figure')).toHaveTextContent(/Emily Dickinson/);
  });

  it('"Kitobni ochish" mos kitobni uzatadi', async () => {
    const user = userEvent.setup();
    const onOpen = jest.fn();
    render(<QuotesPage books={books} q="universally acknowledged" onOpen={onOpen} />);
    await user.click(screen.getByRole('button', { name: /Kitobni ochish/ }));
    expect(onOpen).toHaveBeenCalledWith(expect.objectContaining({ id: 1 }));
  });

  it('fitFont uzun matnni ham sig\'diradi', () => {
    const ctx = { font: '', measureText: (s) => ({ width: s.length * 20 }) };
    const r = fitFont(ctx, 'so\'z '.repeat(60), 800, 700);
    expect(r.size).toBeGreaterThanOrEqual(34);
    expect(r.lines.length).toBeGreaterThan(1);
  });
});
