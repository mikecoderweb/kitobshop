// Oflayn o'qish: kitob fayli qurilmada (Cache API) saqlanadi. Faqat foydalanuvchi o'zi bosganda saqlanadi.
const CACHE = 'kitobshop-offline-v1';
const url = (id) => `/__offline/${id}`;

export const offlineSupported = () => typeof caches !== 'undefined' && typeof Response !== 'undefined';

export async function saveOffline(id, blob) {
  if (!offlineSupported()) return false;
  const c = await caches.open(CACHE);
  await c.put(url(id), new Response(blob, { headers: { 'Content-Type': blob.type || 'application/octet-stream' } }));
  return true;
}

export async function getOffline(id) {
  if (!offlineSupported()) return null;
  try {
    const c = await caches.open(CACHE);
    const r = await c.match(url(id));
    return r ? await r.blob() : null;
  } catch { return null; }
}

export async function hasOffline(id) {
  if (!offlineSupported()) return false;
  try { return !!(await (await caches.open(CACHE)).match(url(id))); } catch { return false; }
}

export async function removeOffline(id) {
  if (!offlineSupported()) return false;
  try { return await (await caches.open(CACHE)).delete(url(id)); } catch { return false; }
}
