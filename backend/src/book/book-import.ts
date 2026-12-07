import { LANGUAGES } from '../common/languages';
import { BOOK_FORMATS } from './book.entity';

export const MAX_IMPORT = 200;

export interface ImportRow { title?: unknown; author?: unknown; category?: unknown; language?: unknown; format?: unknown; price?: unknown; is_featured?: unknown; availableCopies?: unknown }
export interface CleanRow { title: string; author: string; categoryName: string; language: string; format: string; price: number; is_featured: boolean; availableCopies: number }

const str = (v: unknown) => (typeof v === 'string' || typeof v === 'number' ? String(v).trim() : '');
const truthy = (v: unknown) => ['1', 'true', 'ha', 'yes', 'ha.'].includes(str(v).toLowerCase());
export const norm = (s: string) => s.toLowerCase().replace(/[ʻʼ’‘`]/g, "'").replace(/\s+/g, ' ').trim();
export const dupKey = (title: string, author: string) => `${norm(title)}|${norm(author)}`;

/** Bitta qatorni tekshiradi: { row } yoki { error } */
export function cleanRow(r: ImportRow): { row?: CleanRow; error?: string } {
  const title = str(r?.title);
  const author = str(r?.author);
  if (!title) return { error: 'Kitob nomi yo\'q' };
  if (title.length > 200) return { error: 'Nom juda uzun (200 belgigacha)' };
  if (!author) return { error: 'Muallif yo\'q' };
  const categoryName = str(r.category);
  if (!categoryName) return { error: "Kategoriya yo'q" };
  const language = str(r.language).toLowerCase() || 'uz';
  if (!(LANGUAGES as readonly string[]).includes(language)) return { error: `Noma'lum til: ${language}` };
  const format = str(r.format).toLowerCase() || 'physical';
  if (!(BOOK_FORMATS as readonly string[]).includes(format)) return { error: `Noma'lum tur: ${format}` };
  const priceRaw = str(r.price);
  const price = priceRaw === '' ? 0 : Number(priceRaw.replace(/\s/g, ''));
  if (!Number.isFinite(price) || price < 0) return { error: 'Narx noto\'g\'ri' };
  const copiesRaw = str(r.availableCopies);
  const availableCopies = copiesRaw === '' ? 0 : Number(copiesRaw);
  if (!Number.isInteger(availableCopies) || availableCopies < 0) return { error: 'Nusxalar soni noto\'g\'ri' };
  return { row: { title, author, categoryName, language, format, price, is_featured: truthy(r.is_featured), availableCopies } };
}
