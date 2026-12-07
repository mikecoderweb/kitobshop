import { distance, matchScore, normalize, searchBooks } from '../search.js';

const B = [
  { id: 1, title: 'Mehrobdan chayon', author: 'Abdulla Qodiriy' },
  { id: 2, title: "O'tkan kunlar", author: 'Abdulla Qodiriy' },
  { id: 3, title: 'Toza kod', author: 'Robert Martin' },
  { id: 4, title: 'Sapiens', author: 'Yuval Noah Harari' },
];
const ids = (r) => r.items.map((b) => b.id);

describe('normalize', () => {
  it('kichik harf, apostrof turlari va ortiqcha belgilar', () => {
    expect(normalize("  O‘TKAN   Kunlar!! ")).toBe("o'tkan kunlar");
    expect(normalize("oʻtkan")).toBe("o'tkan");
    expect(normalize(null)).toBe('');
    expect(normalize('Café')).toBe('cafe');
  });
});

describe('distance', () => {
  it('aniq, almashtirish, qo\'shish va qo\'shni harflar almashishi', () => {
    expect(distance('kod', 'kod')).toBe(0);
    expect(distance('chayn', 'chayon')).toBe(1);
    expect(distance('tkoa', 'toka')).toBe(1);
    expect(distance('abc', 'xyz')).toBeGreaterThan(2);
    expect(distance('a', 'abcdef')).toBeGreaterThan(2);
  });
});

describe('searchBooks', () => {
  it('bo\'sh so\'rov hammasini qaytaradi', () => {
    expect(searchBooks(B, '  ').items).toHaveLength(4);
    expect(searchBooks(B, '').approx).toBe(false);
  });

  it('aniq moslik: sarlavha va muallif bo\'yicha, approx=false', () => {
    expect(searchBooks(B, 'toza')).toEqual({ items: [B[2]], approx: false });
    expect(ids(searchBooks(B, 'qodiriy'))).toEqual([1, 2]);
  });

  it('so\'z tartibi muhim emas va barcha so\'zlar mos kelishi kerak', () => {
    expect(ids(searchBooks(B, 'kod toza'))).toEqual([3]);
    expect(ids(searchBooks(B, 'toza kunlar'))).toEqual([]);
  });

  it('apostrof turi farq qilmaydi', () => {
    expect(ids(searchBooks(B, "o‘tkan"))).toEqual([2]);
    // apostrofsiz yozilsa ham 1 ta xato sifatida topiladi (taxminiy natija)
    expect(ids(searchBooks(B, 'otkan'))).toEqual([2]);
    expect(searchBooks(B, 'otkan').approx).toBe(true);
  });

  it('harf xatosi bilan topadi va approx=true', () => {
    const r = searchBooks(B, 'mehrobdan chayn');
    expect(ids(r)).toEqual([1]);
    expect(r.approx).toBe(true);
    expect(ids(searchBooks(B, 'sapeins'))).toEqual([4]);
    expect(ids(searchBooks(B, 'harrai'))).toEqual([4]);
  });

  it('qisqa so\'zlarda (≤3) xatoga yo\'l qo\'yilmaydi, mutlaqo boshqa so\'z topilmaydi', () => {
    expect(ids(searchBooks(B, 'kid'))).toEqual([]);
    expect(ids(searchBooks(B, 'zzzzzz'))).toEqual([]);
  });

  it('mosligi bo\'yicha saralanadi: sarlavha boshidagi moslik birinchi', () => {
    const books = [{ id: 1, title: 'Yangi kod', author: 'A' }, { id: 2, title: 'Kod san\'ati', author: 'B' }];
    expect(ids(searchBooks(books, 'kod'))).toEqual([2, 1]);
  });
});

describe('matchScore', () => {
  it('sarlavha muallifdan muhimroq; mos emas → 0', () => {
    expect(matchScore('martin', B[2])).toBeGreaterThan(0);
    expect(matchScore('martin', B[0])).toBe(0);
    expect(matchScore('toza', B[2])).toBeGreaterThan(matchScore('robert', B[2]));
  });
});
