// Qaydlar va o'qish joyini serverga sinxronlash (faqat tizimga kirgan foydalanuvchi uchun).
// Xato bo'lsa (oflayn) jim o'tadi: brauzerdagi nusxa baribir ishlayveradi.
import { api, auth } from './api.js';

export const syncOn = () => !!auth.token;
export const PUSH_DELAY = 2500;

export async function pullReading(bookId) {
  if (!syncOn()) return null;
  try { return await api(`/reading/${bookId}`); } catch { return null; }
}

export async function pushNote(bookId, { pos, text }) {
  return api(`/reading/${bookId}/notes`, { method: 'POST', body: { ...(pos == null ? {} : { pos }), text: text || '' } });
}

export const dropNote = (id) => api(`/reading/notes/${id}`, { method: 'DELETE' });

const timers = new Map();
/** Joyni 2.5 soniya jim turgach yuboradi (har soniyada emas) */
export function pushProgress(bookId, prefs, delay = PUSH_DELAY) {
  if (!syncOn()) return;
  clearTimeout(timers.get(bookId));
  timers.set(bookId, setTimeout(() => {
    timers.delete(bookId);
    const body = {};
    if (Number.isInteger(prefs.page) && prefs.page >= 1) body.page = prefs.page;
    if (Number.isFinite(prefs.time)) body.time = Math.max(0, Math.floor(prefs.time));
    if (Number.isFinite(prefs.dur)) body.dur = Math.max(0, Math.floor(prefs.dur));
    api(`/reading/${bookId}/progress`, { method: 'PUT', body }).catch(() => {});
  }, delay));
}

/** Serverdagi joy mahalliydan yangi bo'lsa, qaytariladigan patch; aks holda null */
export function newerProgress(server, localAt = 0) {
  if (!server) return null;
  const at = new Date(server.updatedAt || 0).getTime();
  if (!at || at <= localAt) return null;
  return { page: server.page, time: server.time, dur: server.dur };
}

/** To'plamlar: serverdan oladi (kirmagan bo'lsa null) */
export async function pullLists() {
  if (!syncOn()) return null;
  try {
    const d = await api('/reading/lists');
    const ids = (a) => (Array.isArray(a) ? a.filter(Number.isInteger) : []);
    return { later: ids(d?.later), done: ids(d?.done) };
  } catch { return null; }
}

/** To'plamdagi holatni serverga yozadi: list = 'later' | 'done' | null */
export function pushList(bookId, list) {
  if (!syncOn()) return;
  api(`/reading/lists/${bookId}`, { method: 'PUT', body: { list } }).catch(() => {});
}
