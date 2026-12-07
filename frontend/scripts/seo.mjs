// Build'dan keyin: sitemap.xml, robots.txt va qidiruv botlari o'qiy oladigan kitoblar ro'yxati (kitoblar.html) yaratadi.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { siteUrl } from './site-url.mjs';

const SITE = siteUrl();
const books = JSON.parse(readFileSync(new URL('../seo/books.json', import.meta.url), 'utf8'));
const out = new URL('../dist/', import.meta.url);
mkdirSync(out, { recursive: true });

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const today = new Date().toISOString().slice(0, 10);
const LANG = { uz: "O'zbekcha", ru: 'Ruscha', en: 'Inglizcha', tr: 'Turkcha' };
const FORMAT = { physical: 'Bosma kitob', ebook: 'E-kitob', audiobook: 'Audiokitob', interactive: 'Interaktiv kitob' };

// sitemap: bosh sahifa + kitoblar ro'yxati + har bir kitob (?book=ID)
const urls = [
  { loc: `${SITE}/`, pr: '1.0' },
  { loc: `${SITE}/kitoblar.html`, pr: '0.8' },
  ...books.map((b) => ({ loc: `${SITE}/?book=${b.id}`, pr: '0.6' })),
];
writeFileSync(new URL('sitemap.xml', out),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
  urls.map((u) => `  <url><loc>${esc(u.loc)}</loc><lastmod>${today}</lastmod><priority>${u.pr}</priority></url>`).join('\n') + `\n</urlset>\n`);

// robots: hamma ochiq, faqat API va shaxsiy sahifalar yopiq
writeFileSync(new URL('robots.txt', out),
  `User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /uploads/avatars/\n\nSitemap: ${SITE}/sitemap.xml\n`);

// kitoblar.html: oddiy, tez, JavaScript'siz sahifa — kategoriya bo'yicha guruhlangan
const byCat = new Map();
for (const b of books) { const k = b.category || 'Boshqa'; (byCat.get(k) ?? byCat.set(k, []).get(k)).push(b); }
const ld = {
  '@context': 'https://schema.org', '@type': 'CollectionPage', name: "KitobShop — barcha kitoblar", url: `${SITE}/kitoblar.html`, inLanguage: 'uz',
  mainEntity: { '@type': 'ItemList', numberOfItems: books.length, itemListElement: books.slice(0, 100).map((b, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}/?book=${b.id}`, name: b.title })) },
};
const section = ([cat, list]) =>
  `<section><h2>${esc(cat)} <small>(${list.length})</small></h2><ul>\n` +
  list.map((b) => `<li><a href="/?book=${b.id}">${esc(b.title)}</a> — ${esc(b.author)} <small>· ${esc(LANG[b.language] ?? b.language)} · ${esc(FORMAT[b.format] ?? b.format)}</small></li>`).join('\n') + `\n</ul></section>`;
writeFileSync(new URL('kitoblar.html', out), `<!doctype html>
<html lang="uz"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Barcha kitoblar (${books.length} ta) — KitobShop</title>
<meta name="description" content="KitobShop kitoblar ro'yxati: ${books.length} ta kitob — o'zbek adabiyoti, jahon klassikasi, fantastika, detektiv va boshqalar. Bepul o'qing, tinglang va ijaraga oling.">
<link rel="canonical" href="${SITE}/kitoblar.html"><meta name="robots" content="index,follow">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>body{font:16px/1.6 system-ui,sans-serif;max-width:860px;margin:0 auto;padding:24px;color:#1c1a33}a{color:#4a3fd6}h1{margin-top:0}h2{margin-top:32px;border-bottom:1px solid #ddd;padding-bottom:4px}small{color:#666}ul{padding-left:20px}</style></head>
<body><header><p><a href="/">← KitobShop bosh sahifasi</a></p><h1>Barcha kitoblar</h1>
<p>KitobShop'da ${books.length} ta kitob bor: o'zbek va jahon adabiyoti, e-kitoblar va audiokitoblar. Kitob nomini bosing — saytda ochiladi.</p></header>
<main>${[...byCat].map(section).join('\n')}</main>
<footer><p><a href="/">KitobShop</a> — kitob do'koni va ijara</p></footer></body></html>\n`);

console.log(`SEO: ${SITE} — sitemap (${urls.length} URL), robots.txt, kitoblar.html (${books.length} kitob)`);
