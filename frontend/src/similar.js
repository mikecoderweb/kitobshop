// "O'xshash kitoblar": avval o'sha muallif, so'ng o'sha kategoriya va til; yuqori reytingli va muqovali oldinda.
export function similarBooks(books, book, limit = 6) {
  const score = (b) => (b.author && b.author === book.author ? 100 : 0)
    + (b.categoryId === book.categoryId ? 20 : 0)
    + ((b.language || 'uz') === (book.language || 'uz') ? 10 : 0)
    + (b.format === book.format ? 3 : 0)
    + (b.rating || 0);
  return books
    .filter((b) => b.id !== book.id && b.coverUrl)
    .map((b) => [b, score(b)])
    .filter(([, s]) => s >= 20)
    .sort((a, b) => b[1] - a[1] || a[0].id - b[0].id)
    .slice(0, limit)
    .map(([b]) => b);
}

/** Reyting bo'yicha: reytingi borlar oldinda (baho, so'ng sharhlar soni); reytingsizlar oxirida */
export const byRating = (a, b) => (b.rating ?? -1) - (a.rating ?? -1) || (b.reviewCount || 0) - (a.reviewCount || 0) || a.id - b.id;
