import { BOOKS, CATEGORIES } from './seed-data';

describe('seed ma\'lumotlari', () => {
  it("kamida 100 ta kitob va 8 ta kategoriya bor", () => {
    expect(BOOKS.length).toBeGreaterThanOrEqual(100);
    expect(CATEGORIES).toHaveLength(8);
  });

  it("har bir kitobning kategoriyasi CATEGORIES ro'yxatida bor", () => {
    const unknown = BOOKS.filter(([, , cat]) => !CATEGORIES.includes(cat)).map(([title]) => title);
    expect(unknown).toEqual([]);
  });

  it("har bir kategoriyada kamida bitta kitob bor", () => {
    const empty = CATEGORIES.filter((c) => !BOOKS.some(([, , cat]) => cat === c));
    expect(empty).toEqual([]);
  });

  it("nom va muallif bo'sh emas", () => {
    const bad = BOOKS.filter(([title, author]) => !title.trim() || !author.trim());
    expect(bad).toEqual([]);
  });

  it('kitob nomlari takrorlanmaydi', () => {
    const titles = BOOKS.map(([title]) => title);
    expect(new Set(titles).size).toBe(titles.length);
  });

  it('kategoriya nomlari takrorlanmaydi', () => {
    expect(new Set(CATEGORIES).size).toBe(CATEGORIES.length);
  });
});
