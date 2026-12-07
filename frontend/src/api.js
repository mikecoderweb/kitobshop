const BASE = '/api/v1';

export const auth = {
  get token() { return localStorage.getItem('token'); },
  get user() { try { return JSON.parse(localStorage.getItem('user')); } catch { return null; } },
  save(d) { localStorage.setItem('token', d.access_token); localStorage.setItem('user', JSON.stringify(d.user)); },
  clear() { localStorage.removeItem('token'); localStorage.removeItem('user'); },
};

/** 401: sessiya tugagan bo'lsa App'ga xabar beriladi (login xatosida token yo'q, hodisa chiqmaydi) */
function expire() {
  const had = !!auth.token;
  auth.clear();
  if (had) window.dispatchEvent(new Event('auth:expired'));
}

async function parse(res) {
  const json = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401) expire();
    const m = json?.message;
    throw new Error(Array.isArray(m) ? m.join(', ') : m || 'Xatolik yuz berdi');
  }
  return json.data;
}

const authHeader = () => (auth.token ? { Authorization: `Bearer ${auth.token}` } : {});

export async function api(path, { method = 'GET', body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...authHeader() },
    body: body ? JSON.stringify(body) : undefined,
  });
  return parse(res);
}

export async function upload(path, file) {
  const fd = new FormData();
  fd.append('file', file);
  return parse(await fetch(BASE + path, { method: 'POST', headers: authHeader(), body: fd }));
}

/** Himoyalangan ikkilik fayl (PDF / audio): token bilan olinadi va vaqtinchalik blob URL qaytariladi */
export async function fetchBlob(path) {
  const res = await fetch(BASE + path, { headers: authHeader() });
  if (!res.ok) {
    const j = await res.json().catch(() => null);
    if (res.status === 401) expire();
    throw new Error(j?.message || 'Faylni ochib bo\'lmadi');
  }
  return URL.createObjectURL(await res.blob());
}

export const money = (n) => new Intl.NumberFormat('uz-UZ').format(n) + " so'm";
