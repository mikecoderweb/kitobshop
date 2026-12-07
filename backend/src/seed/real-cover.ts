/**
 * Haqiqiy kitob muqovasini Open Library'dan topadi (https://openlibrary.org, bepul va kalitsiz).
 * Hech qachon xato tashlamaydi: tarmoq yo'q, topilmadi yoki rasm shubhali bo'lsa — `null` qaytaradi
 * (u holda kitobda generatsiya qilingan muqova qoladi).
 */
export type FetchLike = (url: string, init?: any) => Promise<{
  ok: boolean; status: number; json(): Promise<any>; arrayBuffer(): Promise<ArrayBuffer>;
}>;

const SEARCH = 'https://openlibrary.org/search.json';
const COVERS = 'https://covers.openlibrary.org/b/id';
const MIN_BYTES = 3000; // bundan kichik rasm — odatda bo'sh/yo'q rasm
const norm = (s: string) => (s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

/** Qidiruv natijasi sarlavhasi so'ralgan nomga mos keladimi (noto'g'ri kitob muqovasini olmaslik uchun) */
export function titleMatches(wanted: string, found: string): boolean {
  const a = norm(wanted);
  const b = norm(found);
  if (!a || !b) return false;
  if (a === b) return true;
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  return short.length >= 4 && (long.startsWith(short + ' ') || long === short);
}

export const isJpeg = (buf: Buffer) => buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;

async function getJson(fetchFn: FetchLike, url: string, timeoutMs: number) {
  const res = await fetchFn(url, { signal: AbortSignal.timeout(timeoutMs), headers: { 'User-Agent': 'KitobShop/1.0 (school project)' } });
  if (!res.ok) return null;
  return res.json();
}

export async function findRealCover(
  title: string, author: string,
  opts: { fetchFn?: FetchLike; timeoutMs?: number } = {},
): Promise<Buffer | null> {
  const fetchFn = opts.fetchFn ?? (globalThis.fetch as unknown as FetchLike);
  const timeoutMs = opts.timeoutMs ?? 8000;
  if (!fetchFn || !title?.trim()) return null;
  try {
    const q = `${SEARCH}?title=${encodeURIComponent(title)}${author ? `&author=${encodeURIComponent(author)}` : ''}&limit=8&fields=title,cover_i`;
    const data = await getJson(fetchFn, q, timeoutMs);
    const docs: any[] = Array.isArray(data?.docs) ? data.docs : [];
    const hit = docs.find((d) => d?.cover_i && titleMatches(title, d.title));
    if (!hit) return null;

    const res = await fetchFn(`${COVERS}/${hit.cover_i}-L.jpg?default=false`, { signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) return null;
    const buf = Buffer.from(await res.arrayBuffer());
    return buf.length >= MIN_BYTES && isJpeg(buf) ? buf : null;
  } catch {
    return null;
  }
}
