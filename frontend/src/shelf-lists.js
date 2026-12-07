// Shaxsiy to'plamlar: "Keyin o'qiyman" va "O'qib bo'ldim" (brauzerda saqlanadi).
export const LISTS = { later: "Keyin o'qiyman", done: "O'qib bo'ldim" };
const KEY = 'shelf:lists';

export function loadLists(storage = localStorage) {
  try {
    const p = JSON.parse(storage.getItem(KEY) || '{}');
    const ids = (a) => (Array.isArray(a) ? a.filter((x) => Number.isInteger(x)) : []);
    return { later: ids(p.later), done: ids(p.done) };
  } catch { return { later: [], done: [] }; }
}

/** Kitobni to'plamga qo'shadi/olib tashlaydi. "later" va "done" bir vaqtda bo'lmaydi. */
export function toggleList(name, id, storage = localStorage) {
  const l = loadLists(storage);
  if (!(name in LISTS)) return l;
  const other = name === 'later' ? 'done' : 'later';
  if (l[name].includes(id)) l[name] = l[name].filter((x) => x !== id);
  else { l[name] = [...l[name], id]; l[other] = l[other].filter((x) => x !== id); }
  try { storage.setItem(KEY, JSON.stringify(l)); } catch { /* e'tiborsiz */ }
  return l;
}

const SYNCED = 'shelf:lists:synced';

/**
 * Serverdagi holatni qo'llaydi. Birinchi sinxronda ikkala tomon birlashtiriladi (mahalliy kitoblar yo'qolmasin),
 * keyin server asosiy manba: boshqa qurilmada o'chirilgan kitob bu yerda ham o'chadi.
 * Qaytaradi: { lists, up } — up: serverga ko'tarilishi kerak bo'lgan [id, list] juftliklari.
 */
export function applyServerLists(server, storage = localStorage) {
  const first = storage.getItem(SYNCED) !== '1';
  let next = { later: [...server.later], done: [...server.done] };
  const up = [];
  if (first) {
    const local = loadLists(storage);
    const known = new Set([...server.later, ...server.done]);
    local.done.filter((id) => !known.has(id)).forEach((id) => { next.done.push(id); up.push([id, 'done']); });
    local.later.filter((id) => !known.has(id) && !next.done.includes(id)).forEach((id) => { next.later.push(id); up.push([id, 'later']); });
  }
  next = { done: [...new Set(next.done)], later: [...new Set(next.later)].filter((x) => !next.done.includes(x)) };
  try { storage.setItem(KEY, JSON.stringify(next)); storage.setItem(SYNCED, '1'); } catch { /* e'tiborsiz */ }
  return { lists: next, up };
}

/** Joriy holat: kitob qaysi to'plamda ('later' | 'done' | null) */
export const listOf = (lists, id) => (lists.done.includes(id) ? 'done' : lists.later.includes(id) ? 'later' : null);
