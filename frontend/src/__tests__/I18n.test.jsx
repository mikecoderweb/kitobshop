import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { setUiLang, t, getUiLang } from '../i18n.js';
import Account from '../Account.jsx';
import Store from '../Store.jsx';
import { callsTo, mockApi } from './helpers.js';
import '../i18n.js';

beforeAll(() => { global.URL.createObjectURL = jest.fn(() => 'blob:fake'); global.URL.revokeObjectURL = jest.fn(); });
afterEach(() => { act(() => setUiLang('uz')); localStorage.clear(); });

describe('i18n — interfeys tili', () => {
  it("tarjimasi yo'q kalit o'zbekcha fallback'ni qaytaradi", () => {
    expect(t('nav.nomalum', 'Sinov matni')).toBe('Sinov matni');
  });
  it("til almashsa tarjima o'zgaradi va localStorage'ga yoziladi", () => {
    act(() => setUiLang('en'));
    expect(getUiLang()).toBe('en');
    expect(t('nav.orders', 'Xaridlarim')).toBe('My purchases');
    expect(localStorage.getItem('ui_lang')).toBe('en');
    act(() => setUiLang('ru'));
    expect(t('store.top', 'Top kitoblar')).toBe('Топ книги');
  });
  it("noma'lum til e'tiborga olinmaydi", () => {
    act(() => setUiLang('xx'));
    expect(getUiLang()).toBe('uz');
  });
});

describe("Do'kon — tur filtri va til", () => {
  const BOOKS = [
    { id: 1, title: 'Real', author: 'A', price: 1000, is_featured: false, categoryId: 1, coverUrl: '/uploads/covers/1.jpg', format: 'physical', availableCopies: 1, language: 'uz' },
    { id: 2, title: 'Elektron', author: 'A', price: 2000, is_featured: false, categoryId: 1, coverUrl: '/uploads/covers/2.jpg', format: 'ebook', contentFile: 'e.pdf', availableCopies: 0, language: 'uz' },
    { id: 3, title: 'Audio', author: 'A', price: 3000, is_featured: false, categoryId: 1, coverUrl: '/uploads/covers/3.jpg', format: 'audiobook', contentFile: 'a.mp3', availableCopies: 0, language: 'uz' },
    { id: 4, title: 'Sinov matni', author: 'A', price: 4000, is_featured: false, categoryId: 1, coverUrl: '/uploads/covers/4.jpg', format: 'interactive', contentFile: 'i.html', availableCopies: 0, language: 'uz' },
  ];

  it("'Interaktiv' filtri faqat interaktiv kitoblarni ko'rsatadi", async () => {
    mockApi({ 'GET /book': BOOKS, 'GET /category': [{ id: 1, name: 'Roman' }] });
    const user = userEvent.setup();
    render(<Store q="" view="books" />);
    await user.click(await screen.findByRole('button', { name: 'Interaktiv' }));
    expect(screen.getByRole('button', { name: 'Sinov matni haqida batafsil' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Real haqida batafsil' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Audio haqida batafsil' })).toBeNull();
  });

  it("interaktiv kitob belgisi muqovada chiqadi", async () => {
    mockApi({ 'GET /book': BOOKS, 'GET /category': [{ id: 1, name: 'Roman' }] });
    render(<Store q="" view="books" />);
    await screen.findByRole('button', { name: 'Sinov matni haqida batafsil' });
    expect(document.querySelector('.fmt-interactive')).not.toBeNull();
    expect(document.querySelectorAll('.fmt-tag').length).toBe(4);
  });
});

describe('Xaridlarim — sotib olingan raqamli kitobni o\'qish', () => {
  it("to'langan e-book uchun 'O'qish' tugmasi; bosilsa o'quvchi ochiladi", async () => {
    localStorage.setItem('token', 't');
    localStorage.setItem('user', JSON.stringify({ id: 7, username: 'ali', role: 'user' }));
    const pdf = { ok: true, status: 200, json: async () => ({}), blob: async () => new Blob(['%PDF'], { type: 'application/pdf' }) };
    const fetchMock = mockApi({
      'GET /order/mine': [{
        id: 1, quantity: 1, status: 'new', paymentStatus: 'paid', total: 120000, createdAt: '2026-12-05T10:00:00Z',
        book: { id: 9, title: 'Yulduzli tunlar', format: 'ebook', coverUrl: '/uploads/covers/9.jpg', contentFile: 'x.pdf' },
      }],
      'GET /book/9/content': pdf,
    });
    const user = userEvent.setup();
    render(<Account tab="orders" embedded />);
    await user.click(await screen.findByRole('button', { name: /Yulduzli tunlar — O'qish/ }));
    // javondan tanlangach o'qish darrov boshlanadi
    expect((await screen.findByTitle("Yulduzli tunlar — o'qish")).getAttribute('src')).toMatch(/^blob:fake#page=1/);
    expect(callsTo(fetchMock, 'GET', '/order/mine').length).toBeGreaterThan(0);
  });
});
