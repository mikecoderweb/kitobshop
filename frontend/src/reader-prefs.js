import { markReadToday } from './streak.js';

// E-kitob/audiokitob o'quvchisi: har bir kitob uchun joy va sozlamalar brauzerda saqlanadi.
const key = (id) => `reader:${id}`;
const DEFAULTS = { page: 1, zoom: 'page-width', night: false, time: 0, rate: 1 };

export function loadPrefs(id) {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(key(id)) || '{}') }; } catch { return { ...DEFAULTS }; }
}

export function savePrefs(id, patch) {
  const next = { ...loadPrefs(id), ...patch, at: Date.now() };
  markReadToday();
  try { localStorage.setItem(key(id), JSON.stringify(next)); } catch { /* xotira to'la yoki yopiq: e'tiborsiz */ }
  return next;
}

export const RATES = [0.75, 1, 1.25, 1.5, 2];
export const ZOOMS = [['page-width', "Eniga"], ['page-fit', 'Sahifa'], ['100', '100%'], ['125', '125%'], ['150', '150%'], ['200', '200%']];

/** PDF ko'rsatgichi uchun URL bo'lagi: sahifa va masshtab */
export const pdfHash = ({ page, zoom }) => `#page=${Math.max(1, Math.floor(page) || 1)}&zoom=${zoom}&toolbar=1`;

/** Audio: yakuniga yaqin bo'lsa boshidan boshlanadi (tugatilgan kitobni qayta ochganda) */
export const resumeTime = (time, duration) => (!duration || time < 5 || time > duration - 10 ? 0 : time);

/** Yaqinda o'qilgan kitob id'lari (eng yangisi birinchi); faqat `at` belgisi borlari */
export function recentIds(limit = 12, storage = localStorage) {
  const out = [];
  try {
    for (let i = 0; i < storage.length; i++) {
      const k = storage.key(i);
      const m = /^reader:(\d+)$/.exec(k || '');
      if (!m) continue;
      const at = JSON.parse(storage.getItem(k) || '{}').at;
      if (at) out.push([Number(m[1]), at]);
    }
  } catch { /* e'tiborsiz */ }
  return out.sort((a, b) => b[1] - a[1]).slice(0, limit).map((x) => x[0]);
}

/** Javon uchun o'qish holati: audio — foiz va vaqt, PDF — sahifa raqami; boshlanmagan bo'lsa null */
export function progressOf(book, storage = localStorage) {
  let p;
  try { p = JSON.parse(storage.getItem(key(book.id)) || 'null'); } catch { p = null; }
  if (!p || !p.at) return null;
  if (book.format === 'audiobook') {
    if (!p.time || p.time < 5) return null;
    const pct = p.dur ? Math.min(100, Math.round((p.time / p.dur) * 100)) : null;
    return { pct, label: pct == null ? fmtTime(p.time) : `${pct}%`, detail: p.dur ? `${fmtTime(p.time)} / ${fmtTime(p.dur)}` : fmtTime(p.time) };
  }
  if (!p.page || p.page <= 1) return null;
  return { pct: null, label: `p. ${p.page}`, detail: `p. ${p.page}`, page: p.page };
}

export function fmtTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(s / 3600); const m = Math.floor((s % 3600) / 60); const r = s % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0'); const rr = String(r).padStart(2, '0');
  return h ? `${h}:${mm}:${rr}` : `${mm}:${rr}`;
}
