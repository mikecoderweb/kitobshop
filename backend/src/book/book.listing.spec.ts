import { hasRealCover, isDigital, isListed } from './book.listing';

describe('book.listing — qaysi kitob do\'konda ko\'rinadi', () => {
  it('haqiqiy rasm (jpg/png/webp) — muqova hisoblanadi', () => {
    expect(hasRealCover('/uploads/covers/seed-1.jpg')).toBe(true);
    expect(hasRealCover('/uploads/covers/abc.png')).toBe(true);
  });

  it("generatsiya qilingan .svg va muqovasi yo'q — soxta", () => {
    expect(hasRealCover('/uploads/covers/seed-1.svg')).toBe(false);
    expect(hasRealCover('/uploads/covers/SEED-1.SVG')).toBe(false);
    expect(hasRealCover(null)).toBe(false);
    expect(hasRealCover('')).toBe(false);
  });

  it("qog'oz kitob — faqat muqova bilan ko'rinadi", () => {
    expect(isListed({ format: 'physical', coverUrl: '/uploads/covers/a.jpg' })).toBe(true);
    expect(isListed({ format: 'physical', coverUrl: null })).toBe(false);
  });

  it("raqamli kitob — muqova va yuklangan fayl kerak", () => {
    expect(isDigital({ format: 'ebook' })).toBe(true);
    expect(isDigital({ format: 'audiobook' })).toBe(true);
    expect(isDigital({ format: 'physical' })).toBe(false);
    expect(isListed({ format: 'ebook', coverUrl: '/uploads/covers/a.jpg', contentFile: null })).toBe(false);
    expect(isListed({ format: 'audiobook', coverUrl: '/uploads/covers/a.jpg', contentFile: 'a.mp3' })).toBe(true);
    expect(isListed({ format: 'ebook', coverUrl: '/uploads/covers/seed-2.svg', contentFile: 'b.pdf' })).toBe(false);
  });
});

describe('interaktiv kitob', () => {
  it("interaktiv kitob ham raqamli hisoblanadi va fayli bo'lsa do'konda chiqadi", () => {
    expect(isDigital({ format: 'interactive' })).toBe(true);
    expect(isListed({ format: 'interactive', coverUrl: '/uploads/covers/i.jpg', contentFile: 'i.html' })).toBe(true);
    expect(isListed({ format: 'interactive', coverUrl: '/uploads/covers/i.jpg', contentFile: null })).toBe(false);
  });
});
