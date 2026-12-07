import { arrangeShelf, loadShelfPrefs, saveShelfPrefs } from '../shelf.js';

const E = (id, title, format, createdAt) => ({ book: { id, title, format }, createdAt });
const entries = [E(1, 'Beta', 'ebook', '2026-01-01'), E(2, 'Alfa', 'audiobook', '2026-03-01'), E(3, 'Gamma', 'ebook', '2026-02-01')];
const readAt = (id) => ({ 1: 500, 2: 0, 3: 900 }[id] || 0);

describe('arrangeShelf', () => {
  it("oxirgi o'qilgan birinchi, o'qilmaganlar sana bo'yicha", () => {
    expect(arrangeShelf(entries, { sort: 'recent' }, readAt).map((e) => e.book.id)).toEqual([3, 1, 2]);
  });
  it("nomi va sana bo'yicha", () => {
    expect(arrangeShelf(entries, { sort: 'title' }, readAt).map((e) => e.book.title)).toEqual(['Alfa', 'Beta', 'Gamma']);
    expect(arrangeShelf(entries, { sort: 'bought' }, readAt).map((e) => e.book.id)).toEqual([2, 3, 1]);
  });
  it("turi bo'yicha filtr va asl massiv o'zgarmaydi", () => {
    const copy = [...entries];
    expect(arrangeShelf(entries, { kind: 'ebook', sort: 'title' }, readAt).map((e) => e.book.id)).toEqual([1, 3]);
    expect(arrangeShelf(entries, { kind: 'physical' }, readAt)).toEqual([]);
    expect(entries).toEqual(copy);
  });
});

describe('shelf prefs', () => {
  it('saqlanadi; buzuq qiymat standartga qaytadi', () => {
    expect(loadShelfPrefs()).toEqual({ sort: 'recent', kind: '', list: '' });
    saveShelfPrefs({ sort: 'title', kind: 'audiobook' });
    expect(loadShelfPrefs()).toEqual({ sort: 'title', kind: 'audiobook', list: '' });
    localStorage.setItem('shelf:prefs', JSON.stringify({ sort: 'x', kind: 'y' }));
    expect(loadShelfPrefs()).toEqual({ sort: 'recent', kind: '', list: '' });
    localStorage.setItem('shelf:prefs', '{buzuq');
    expect(loadShelfPrefs()).toEqual({ sort: 'recent', kind: '', list: '' });
  });
});
