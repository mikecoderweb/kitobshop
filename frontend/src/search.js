// Kitob qidiruvi: harf xatolariga chidamli, so'z tartibidan mustaqil, natijalar mosligi bo'yicha saralanadi.

/** Kichik harf, diakritiklar va apostrof turlari (o', o‘, oʻ) bir xil ko'rinishga keltiriladi. */
export function normalize(s) {
  return (s || '')
    .toLowerCase()
    .normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[ʻʼ’‘`´]/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Ikki so'z orasidagi masofa (Damerau-Levenshtein, qo'shni harflar almashishi 1 xato). `max` dan oshsa max+1. */
export function distance(a, b, max = 2) {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > max) return max + 1;
  const prev2 = []; let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let rowMin = i;
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, (prev2[j - 2] ?? Infinity) + 1);
      cur[j] = v;
      if (v < rowMin) rowMin = v;
    }
    if (rowMin > max) return max + 1;
    prev2.splice(0, prev2.length, ...prev); prev = cur;
  }
  return prev[b.length];
}

const allowed = (len) => (len <= 3 ? 0 : len <= 6 ? 1 : 2);

/** Bitta so'zning matn so'zlariga mosligi: 3 aniq/oldi, 2 ichida, 1 taxminiy (xato bilan), 0 — mos emas. */
function tokenScore(token, words, text) {
  if (words.includes(token)) return 3;
  if (words.some((w) => w.startsWith(token))) return 3;
  if (text.includes(token)) return 2;
  const max = allowed(token.length);
  if (max && words.some((w) => distance(token, w.slice(0, token.length + 1), max) <= max || distance(token, w, max) <= max)) return 1;
  return 0;
}

/**
 * Kitobning so'rovga mosligi (0 = mos emas). Barcha so'zlar mos kelishi shart.
 * Sarlavhadagi moslik muallifdagidan muhimroq. `fuzzy: false` bo'lsa xatolarga yo'l qo'yilmaydi.
 */
export function matchScore(query, book, { fuzzy = true } = {}) {
  const q = normalize(query);
  if (!q) return 1;
  const title = normalize(book.title);
  const author = normalize(book.author);
  const tw = title.split(' '); const aw = author.split(' ');
  let total = 0;
  for (const token of q.split(' ')) {
    const t = fuzzy ? tokenScore(token, tw, title) : (title.includes(token) ? 2 : 0);
    const a = fuzzy ? tokenScore(token, aw, author) : (author.includes(token) ? 2 : 0);
    if (!t && !a) return 0;
    total += Math.max(t * 2, a);
  }
  if (title.startsWith(q)) total += 5;
  return total;
}

/** Kitoblarni qidiradi: avval aniq mosliklar, bo'lmasa xatolarga chidamli. `approx` — taxminiy natija ekanini bildiradi. */
export function searchBooks(books, query) {
  const q = normalize(query);
  if (!q) return { items: books, approx: false };
  const exact = books.map((b) => [b, matchScore(q, b, { fuzzy: false })]).filter(([, s]) => s > 0);
  if (exact.length) return { items: exact.sort((x, y) => y[1] - x[1]).map(([b]) => b), approx: false };
  const loose = books.map((b) => [b, matchScore(q, b)]).filter(([, s]) => s > 0);
  return { items: loose.sort((x, y) => y[1] - x[1]).map(([b]) => b), approx: loose.length > 0 };
}
