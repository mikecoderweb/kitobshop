// Kitob javonini tartiblash va saralash sozlamalari (brauzerda saqlanadi).
import { loadPrefs } from './reader-prefs.js';
import { loadLists } from './shelf-lists.js';

export const SHELF_SORTS = { recent: "Oxirgi o'qilgan", title: "Nomi bo'yicha", bought: 'Olingan sana' };
export const SHELF_KINDS = [['', 'Hammasi'], ['ebook', 'E-kitob'], ['audiobook', 'Audiokitob'], ['interactive', 'Interaktiv'], ['physical', "Qog'oz"]];
const KEY = 'shelf:prefs';

export function loadShelfPrefs(storage = localStorage) {
  try {
    const p = JSON.parse(storage.getItem(KEY) || '{}');
    return { sort: p.sort in SHELF_SORTS ? p.sort : 'recent', kind: SHELF_KINDS.some(([k]) => k === p.kind) ? p.kind : '', list: ['later', 'done'].includes(p.list) ? p.list : '' };
  } catch { return { sort: 'recent', kind: '', list: '' }; }
}

export function saveShelfPrefs(p, storage = localStorage) {
  try { storage.setItem(KEY, JSON.stringify(p)); } catch { /* e'tiborsiz */ }
}

/** entries: [{ book, createdAt, ... }] -> filtrlangan va tartiblangan yangi massiv */
export function arrangeShelf(entries, { sort = 'recent', kind = '', list: coll = '' } = {}, readAt = (id) => loadPrefs(id).at || 0) {
  const ids = coll ? loadLists()[coll] || [] : null;
  const list = entries.filter((e) => (!kind || e.book.format === kind) && (!ids || ids.includes(e.book.id)));
  const bought = (e) => new Date(e.createdAt || 0).getTime();
  const cmp = {
    recent: (a, b) => readAt(b.book.id) - readAt(a.book.id) || bought(b) - bought(a),
    title: (a, b) => a.book.title.localeCompare(b.book.title),
    bought: (a, b) => bought(b) - bought(a),
  }[sort] || (() => 0);
  return [...list].sort(cmp);
}
