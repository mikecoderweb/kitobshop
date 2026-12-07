// Xatcho'plar va qaydlar: har bir kitob uchun brauzerda saqlanadi (`notes:<id>`).
// pos — audio uchun soniya, PDF uchun sahifa, interaktivda null.
const key = (id) => `notes:${id}`;
export const MAX_NOTES = 200;
export const MAX_TEXT = 500;

export function loadNotes(id, storage = localStorage) {
  try {
    const a = JSON.parse(storage.getItem(key(id)) || '[]');
    return Array.isArray(a) ? a.filter((n) => n && typeof n.id === 'string') : [];
  } catch { return []; }
}

function save(id, list, storage) {
  try { storage.setItem(key(id), JSON.stringify(list)); } catch { /* xotira to'la: e'tiborsiz */ }
  return list;
}

export function addNote(id, { pos = null, text = '' }, storage = localStorage) {
  const list = loadNotes(id, storage);
  if (list.length >= MAX_NOTES) return list;
  const note = { id: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`, pos: Number.isFinite(pos) ? pos : null, text: String(text).trim().slice(0, MAX_TEXT), at: Date.now() };
  return save(id, [...list, note].sort((a, b) => (a.pos ?? Infinity) - (b.pos ?? Infinity) || a.at - b.at), storage);
}

export function removeNote(id, noteId, storage = localStorage) {
  return save(id, loadNotes(id, storage).filter((n) => n.id !== noteId), storage);
}

export function updateNote(id, noteId, text, storage = localStorage) {
  return save(id, loadNotes(id, storage).map((n) => (n.id === noteId ? { ...n, text: String(text).trim().slice(0, MAX_TEXT) } : n)), storage);
}
