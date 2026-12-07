import { Book } from './book.entity';

/**
 * Do'konda faqat HAQIQIY muqovasi bor kitoblar ko'rinadi.
 * Generatsiya qilingan (.svg) muqova — soxta, u hisobga olinmaydi.
 * Raqamli kitob (e-kitob/audio) esa sotuvga faqat fayli yuklangandan keyin chiqadi.
 */
export const hasRealCover = (coverUrl?: string | null): boolean =>
  !!coverUrl && !coverUrl.toLowerCase().endsWith('.svg');

export const isDigital = (b: Pick<Book, 'format'>): boolean =>
  b.format === 'ebook' || b.format === 'audiobook' || b.format === 'interactive';

export const isListed = (b: Partial<Book>): boolean =>
  hasRealCover(b.coverUrl) && (!isDigital(b as Book) || !!b.contentFile);
