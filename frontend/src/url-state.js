// Holatni URL ga saqlash: sahifani yangilasa yoki havolani yuborsa, xuddi shu ko'rinish ochiladi.
export function readParams() {
  try { return new URLSearchParams(window.location.search); } catch { return new URLSearchParams(); }
}

/** Berilgan kalitlarni URL ga yozadi (bo'sh qiymatlar olib tashlanadi), tarixni to'ldirmaydi. */
export function writeParams(values) {
  const p = readParams();
  Object.entries(values).forEach(([k, v]) => {
    if (v === '' || v == null || v === false) p.delete(k); else p.set(k, String(v));
  });
  const qs = p.toString();
  const next = window.location.pathname + (qs ? `?${qs}` : '') + window.location.hash;
  if (next !== window.location.pathname + window.location.search + window.location.hash) {
    window.history.replaceState(null, '', next);
  }
}
