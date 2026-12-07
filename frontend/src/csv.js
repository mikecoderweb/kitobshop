// Oddiy CSV o'qigich: vergul, nuqtali vergul yoki Tab; "qo'shtirnoq" ichida ajratgich va qator ochilishi mumkin.
export function detectDelimiter(line) {
  const counts = [',', ';', '\t'].map((d) => [d, line.split(d).length - 1]);
  return counts.sort((a, b) => b[1] - a[1])[0][1] > 0 ? counts[0][0] : ',';
}

export function parseCsv(text) {
  const src = String(text || '').replace(/^﻿/, '');
  const first = src.split(/\r?\n/, 1)[0] || '';
  const d = detectDelimiter(first);
  const rows = [];
  let row = []; let cell = ''; let q = false;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (q) {
      if (c === '"' && src[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c;
    } else if (c === '"') q = true;
    else if (c === d) { row.push(cell); cell = ''; } else if (c === '\n' || c === '\r') {
      if (c === '\r' && src[i + 1] === '\n') i++;
      row.push(cell); cell = '';
      if (row.some((x) => x.trim() !== '')) rows.push(row);
      row = [];
    } else cell += c;
  }
  row.push(cell);
  if (row.some((x) => x.trim() !== '')) rows.push(row);
  return rows.map((r) => r.map((x) => x.trim()));
}

// Sarlavha nomlari (o'zbekcha va inglizcha) -> maydon
const ALIASES = {
  title: ['title', 'nomi', 'kitob', 'kitob nomi', 'name'],
  author: ['author', 'muallif'],
  category: ['category', 'kategoriya', "bo'lim"],
  language: ['language', 'til'],
  format: ['format', 'tur', 'turi'],
  price: ['price', 'narx', 'narxi'],
  is_featured: ['featured', 'is_featured', 'top', 'mashhur'],
  availableCopies: ['copies', 'availablecopies', 'nusxa', 'nusxalar', 'soni'],
};

export function rowsToItems(rows) {
  if (rows.length < 2) return { items: [], missing: ['title', 'author', 'category'] };
  const head = rows[0].map((h) => h.toLowerCase().replace(/[ʻʼ’‘`]/g, "'").trim());
  const idx = {};
  Object.entries(ALIASES).forEach(([field, names]) => { const i = head.findIndex((h) => names.includes(h)); if (i >= 0) idx[field] = i; });
  const missing = ['title', 'author', 'category'].filter((f) => idx[f] === undefined);
  const items = rows.slice(1).map((r) => Object.fromEntries(Object.entries(idx).map(([f, i]) => [f, r[i] ?? ''])));
  return { items, missing };
}
