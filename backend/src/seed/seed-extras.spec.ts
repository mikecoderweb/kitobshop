import { LANGUAGES } from '../common/languages';
import { BOOKS, CATEGORIES, EXTRA_BOOKS, ORIGINALS } from './seed-data';

describe("qo'shimcha (boshqa tildagi) kitoblar ma'lumoti", () => {
  it("barcha tillar ro'yxatdagi ruxsat etilgan kodlardan", () => {
    const bad = EXTRA_BOOKS.filter(([, , , lang]) => !(LANGUAGES as readonly string[]).includes(lang));
    expect(bad).toEqual([]);
  });
  it("kamida to'rtta har xil til bor (ruscha, inglizcha, turkcha, qozoqcha)", () => {
    const langs = new Set(EXTRA_BOOKS.map(([, , , l]) => l));
    ['ru', 'en', 'tr', 'kk'].forEach((l) => expect(langs.has(l)).toBe(true));
  });
  it("kategoriyalari mavjud kategoriyalar ichida", () => {
    expect(EXTRA_BOOKS.filter(([, , c]) => !CATEGORIES.includes(c))).toEqual([]);
  });
  it("nomlari na o'zaro, na asosiy kitoblar bilan takrorlanmaydi", () => {
    const all = [...BOOKS.map(([t]) => t), ...EXTRA_BOOKS.map(([t]) => t)];
    expect(new Set(all).size).toBe(all.length);
  });
  it("nom va muallif bo'sh emas", () => {
    expect(EXTRA_BOOKS.filter(([t, a]) => !t.trim() || !a.trim())).toEqual([]);
  });
  it("ORIGINALS dagi har bir kalit haqiqatan ham asosiy kitob nomi (yozuv xatosi yo'q)", () => {
    const titles = new Set(BOOKS.map(([t]) => t));
    expect(Object.keys(ORIGINALS).filter((k) => !titles.has(k))).toEqual([]);
  });
});
