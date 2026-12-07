import { loadLists, toggleList } from '../shelf-lists.js';
import { arrangeShelf, loadShelfPrefs } from '../shelf.js';

const E = (id, title) => ({ book: { id, title, format: 'ebook' }, createdAt: '2026-01-01' });

describe('shelf-lists', () => {
  it("qo'shadi, olib tashlaydi; later va done bir-birini chiqaradi", () => {
    expect(loadLists()).toEqual({ later: [], done: [] });
    toggleList('later', 1);
    expect(loadLists().later).toEqual([1]);
    toggleList('done', 1);
    expect(loadLists()).toEqual({ later: [], done: [1] });
    toggleList('done', 1);
    expect(loadLists().done).toEqual([]);
    expect(toggleList('xato', 5)).toEqual({ later: [], done: [] });
  });
  it("buzuq ma'lumot e'tiborsiz qoldiriladi", () => {
    localStorage.setItem('shelf:lists', '{x');
    expect(loadLists()).toEqual({ later: [], done: [] });
    localStorage.setItem('shelf:lists', JSON.stringify({ later: [1, 'a', 2.5], done: 'x' }));
    expect(loadLists()).toEqual({ later: [1], done: [] });
  });
  it("javon to'plam bo'yicha filtrlanadi", () => {
    toggleList('later', 2);
    const r = arrangeShelf([E(1, 'A'), E(2, 'B')], { sort: 'title', list: 'later' }, () => 0);
    expect(r.map((e) => e.book.id)).toEqual([2]);
    expect(loadShelfPrefs().list).toBe('');
  });
});
