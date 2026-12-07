// Ommaviy kitoblar ro'yxati: qidiruv takliflari uchun bir marta olinadi va 1 daqiqa saqlanadi.
import { api } from './api.js';
import { isShown } from './book-format.js';

let cache = null;
let at = 0;
export function getBooks(now = Date.now()) {
  if (cache && now - at < 60_000) return cache;
  at = now;
  cache = api('/book').then((b) => b.filter(isShown)).catch((e) => { cache = null; throw e; });
  return cache;
}
export const resetBooksCache = () => { cache = null; at = 0; };
