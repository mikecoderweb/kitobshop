import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Store from '../Store.jsx';
import { callsTo, bodyOf, mockApi, ok } from './helpers.js';

const CAT = { id: 1, name: 'Roman' };
const PHYS = { id: 1, title: 'Haqiqiy kitob', author: 'Muallif', price: 45000, is_featured: false, categoryId: 1, category: CAT,
  coverUrl: '/uploads/covers/1.jpg', format: 'ebook', contentFile: 'h.pdf', availableCopies: 2, language: 'uz' };
const EBOOK = { id: 2, title: 'Raqamli kitob', author: 'Muallif', price: 30000, is_featured: false, categoryId: 1, category: CAT,
  coverUrl: '/uploads/covers/2.jpg', format: 'ebook', contentFile: 'x.pdf', availableCopies: 0, language: 'uz' };
const AUDIO = { id: 3, title: 'Audio kitob', author: 'Muallif', price: 52000, is_featured: false, categoryId: 1, category: CAT,
  coverUrl: '/uploads/covers/3.jpg', format: 'audiobook', contentFile: 'a.mp3', availableCopies: 0, language: 'uz' };
const FAKE = { id: 4, title: 'Soxta muqova', author: 'Muallif', price: 10000, is_featured: false, categoryId: 1, category: CAT,
  coverUrl: '/uploads/covers/seed-4.svg', format: 'ebook', contentFile: 's.pdf', availableCopies: 1, language: 'uz' };

const login = () => {
  localStorage.setItem('token', 't');
  localStorage.setItem('user', JSON.stringify({ id: 7, username: 'ali', role: 'user' }));
};
const routes = (extra = {}) => ({
  'GET /book': [PHYS, EBOOK, AUDIO, FAKE],
  'GET /category': [CAT],
  'GET /review/book/1': { average: 0, count: 0, items: [] },
  'GET /review/book/2': { average: 0, count: 0, items: [] },
  'GET /review/book/3': { average: 0, count: 0, items: [] },
  ...extra,
});

beforeAll(() => {
  global.URL.createObjectURL = jest.fn(() => 'blob:fake');
  global.URL.revokeObjectURL = jest.fn();
});
beforeEach(() => { localStorage.clear(); });
afterEach(() => jest.restoreAllMocks());

const cardFoot = (title) => {
  const article = screen.getByRole('button', { name: `${title} haqida batafsil` }).closest('article');
  return article.querySelector('.book-foot');
};

describe("Do'kon — soxta muqova va yagona kartochka", () => {
  it(".svg (soxta) muqovali kitob do'konda ko'rinmaydi", async () => {
    mockApi(routes());
    render(<Store q="" view="books" />);
    await screen.findByRole('button', { name: 'Haqiqiy kitob haqida batafsil' });
    expect(screen.queryByText('Soxta muqova')).toBeNull();
  });

  it("e-kitob va audiokitob kartochkasining pastki qismi bir xil tuzilishda (narx + o'qish)", async () => {
    mockApi(routes());
    render(<Store q="" view="books" />);
    await screen.findByRole('button', { name: 'Haqiqiy kitob haqida batafsil' });
    for (const t of ['Haqiqiy kitob', 'Raqamli kitob', 'Audio kitob']) {
      const foot = cardFoot(t);
      expect(foot.querySelector('.price')).toBeInTheDocument();
      expect(foot.querySelector('.cart-btn')).toBeInTheDocument();
      expect(foot.children).toHaveLength(2);
    }
  });

  it("kitob turi muqova ustida belgilanadi", async () => {
    mockApi(routes());
    render(<Store q="" view="books" />);
    await screen.findByRole('button', { name: 'Raqamli kitob haqida batafsil' });
    const ebook = screen.getByRole('button', { name: 'Raqamli kitob haqida batafsil' }).closest('article');
    expect(within(ebook).getByText('E-book (PDF)')).toBeInTheDocument();
    const audio = screen.getByRole('button', { name: 'Audio kitob haqida batafsil' }).closest('article');
    expect(within(audio).getByText('Audiokitob')).toBeInTheDocument();
  });

});

describe('Kitob oynasi — raqamli kitob', () => {
  it("raqamli kitobda ijara tabi yo'q; mehmonga kirish taklif qilinadi", async () => {
    mockApi(routes());
    render(<Store q="" view="books" />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Raqamli kitob haqida batafsil' }));
    expect(screen.queryByRole('tab', { name: /Ijaraga|Sotib/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Sotib olish|Buyurtma/ })).toBeNull();
    expect(await screen.findByText("Kitobni o'qish uchun akkaunt oching yoki tizimga kiring. Admin tasdig'i shart emas.")).toBeInTheDocument();
  });

  it("to'langan bo'lsa (owned) — o'qish tugmasi; bosilsa PDF himoyalangan so'rov bilan olinadi", async () => {
    login();
    const pdf = { ok: true, status: 200, json: async () => ({}), blob: async () => new Blob(['%PDF'], { type: 'application/pdf' }) };
    const fetchMock = mockApi(routes({
      'GET /book/2/access': { format: 'ebook', hasFile: true, owned: true, listed: true },
      'GET /order/mine': [],
      'GET /book/2/content': pdf,
    }));
    const user = userEvent.setup();
    render(<Store q="" view="books" />);
    await user.click(await screen.findByRole('button', { name: 'Raqamli kitob haqida batafsil' }));

    await user.click(await screen.findByRole('button', { name: "O'qishni boshlash" }));
    const frame = await screen.findByTitle("Raqamli kitob — o'qish");
    expect(frame.tagName).toBe('IFRAME');
    expect(frame.getAttribute('src')).toMatch(/^blob:fake#page=1&zoom=page-width/);
    // so'rov token bilan ketdi
    const call = fetchMock.mock.calls.find(([u]) => String(u).endsWith('/book/2/content'));
    expect(call[1].headers.Authorization).toBe('Bearer t');
  });

  it("audiokitob sotib olingach — 'Tinglash' va <audio> pleer chiqadi", async () => {
    login();
    const mp3 = { ok: true, status: 200, json: async () => ({}), blob: async () => new Blob(['ID3'], { type: 'audio/mpeg' }) };
    mockApi(routes({
      'GET /book/3/access': { format: 'audiobook', hasFile: true, owned: true, listed: true },
      'GET /order/mine': [],
      'GET /book/3/content': mp3,
    }));
    const user = userEvent.setup();
    const { container } = render(<Store q="" view="books" />);
    await user.click(await screen.findByRole('button', { name: 'Audio kitob haqida batafsil' }));
    await user.click(await screen.findByRole('button', { name: 'Tinglashni boshlash' }));
    await waitFor(() => expect(container.querySelector('audio')).not.toBeNull());
    expect(container.querySelector('audio')).toHaveAttribute('src', 'blob:fake');
  });
});
