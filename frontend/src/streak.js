// O'qish ketma-ketligi: o'qigan kunlar brauzerda saqlanadi (`read:days`).
const KEY = 'read:days';
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function loadDays(storage = localStorage) {
  try {
    const a = JSON.parse(storage.getItem(KEY) || '[]');
    return Array.isArray(a) ? a.filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)) : [];
  } catch { return []; }
}

/** Bugunni o'qilgan kun deb belgilaydi (bir kun bir marta, oxirgi 400 kun saqlanadi) */
export function markReadToday(now = new Date(), storage = localStorage) {
  const days = loadDays(storage);
  const t = iso(now);
  if (days.includes(t)) return days;
  const next = [...days, t].sort().slice(-400);
  try { storage.setItem(KEY, JSON.stringify(next)); } catch { /* e'tiborsiz */ }
  return next;
}

/** Ketma-ket kunlar soni. Bugun hali o'qilmagan bo'lsa ham kechagi ketma-ketlik saqlanadi (kun tugamagan) */
export function currentStreak(days, now = new Date()) {
  const set = new Set(days);
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!set.has(iso(d))) d.setDate(d.getDate() - 1);
  let n = 0;
  while (set.has(iso(d))) { n++; d.setDate(d.getDate() - 1); }
  return n;
}

export const daysThisMonth = (days, now = new Date()) => {
  const p = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-`;
  return days.filter((x) => x.startsWith(p)).length;
};
