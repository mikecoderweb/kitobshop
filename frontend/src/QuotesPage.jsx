import { useMemo, useState } from 'react';
import { ALL_QUOTES, quoteText } from './quotes.jsx';
import { downloadQuoteImage } from './quotes-image.js';
import { Icon } from './Shell.jsx';
import { getUiLang, t, useUiLang } from './i18n.js';

const PAGE = 18;
const norm = (s) => (s || '').toLowerCase().replace(/[ʻʼ’‘`]/g, "'").normalize('NFKD').replace(/[̀-ͯ]/g, '');

/** Iqtibosga mos kitobni katalogdan topadi (nomning boshi bo'yicha; muqovasi borini afzal ko'radi) */
export function bookForQuote(books, q) {
  const key = norm(q.book);
  const found = books.filter((b) => b.coverUrl && norm(b.title).startsWith(key));
  return found.sort((a, b) => a.title.length - b.title.length)[0] || null;
}

const hueOf = (s) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 360, 7);

/** Kun iqtibosi: har kuni bittadan, sana bo'yicha aniqlanadi */
export const dayIndex = (n, d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000) % n;

function shuffled(arr, seed) {
  const a = [...arr];
  let s = seed || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) % 4294967296;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function QuoteCard({ q, book, big = false, onOpen, onNotice }) {
  const lang = getUiLang();
  const text = quoteText(q);
  const hue = hueOf(q.book);
  const copy = async () => {
    const line = `“${text}” — ${q.author}, ${q.book}`;
    try { await navigator.clipboard.writeText(line); onNotice(t("Iqtibos nusxalandi")); }
    catch { onNotice(t("Nusxalab bo'lmadi")); }
  };
  const save = async () => {
    const ok = await downloadQuoteImage({ text, author: q.author, bookTitle: book?.title || q.book, coverUrl: book?.coverUrl }).catch(() => false);
    onNotice(ok ? t("Rasm saqlandi") : t("Rasm yaratib bo'lmadi"));
  };
  return (
    <figure className={`qcard${big ? ' big' : ''}`} style={{ '--hue': hue }}>
      {book?.coverUrl && <img className="qcard-bg" src={book.coverUrl} alt="" loading="lazy" />}
      <div className="qcard-shade" />
      <span className="qcard-mark" aria-hidden="true">“</span>
      <blockquote>{text}</blockquote>
      {lang !== 'en' && q.en && <p className="qcard-orig" lang="en">{q.en}</p>}
      <figcaption>
        <strong>{q.author}</strong>
        <span>{book?.title || q.book}</span>
      </figcaption>
      <div className="qcard-actions">
        <button type="button" className="qbtn" onClick={copy} aria-label={t("Nusxalash")} title={t("Nusxalash")}><Icon name="copy" size={16} /></button>
        <button type="button" className="qbtn" onClick={save} aria-label={t("Rasm sifatida saqlash")} title={t("Rasm sifatida saqlash")}><Icon name="image" size={16} /></button>
        {book && <button type="button" className="qbtn wide" onClick={() => onOpen(book)}><Icon name="book" size={16} /> {t("Kitobni ochish")}</button>}
      </div>
    </figure>
  );
}

export default function QuotesPage({ books = [], q = '', onOpen = () => {} }) {
  useUiLang();
  const [seed, setSeed] = useState(0);
  const [limit, setLimit] = useState(PAGE);
  const [author, setAuthor] = useState('');
  const [notice, setNotice] = useState('');

  const flash = (m) => { setNotice(m); setTimeout(() => setNotice(''), 2200); };
  const authors = useMemo(() => [...new Set(ALL_QUOTES.map((x) => x.author))].sort((a, b) => a.localeCompare(b)), []);
  const needle = norm(q).trim();

  const list = useMemo(() => {
    const base = ALL_QUOTES.filter((x) => (!author || x.author === author)
      && (!needle || [x.uz, x.en, x.ru, x.author, x.book].some((f) => f && norm(f).includes(needle))));
    return seed ? shuffled(base, seed) : base;
  }, [author, needle, seed]);

  const daily = ALL_QUOTES[dayIndex(ALL_QUOTES.length)];

  return (
    <section aria-labelledby="quotes-h">
      <div className="toolbar">
        <h1 id="quotes-h">{t("Iqtiboslar")} <small>· {list.length} ta</small></h1>
        <div className="quotes-tools">
          <label className="sort">{t("Muallif")}
            <select value={author} onChange={(e) => { setAuthor(e.target.value); setLimit(PAGE); }}>
              <option value="">{t("Hammasi")}</option>
              {authors.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </label>
          <button type="button" className="btn soft" onClick={() => { setSeed(Math.floor(Math.random() * 1e9) + 1); setLimit(PAGE); }}>
            <Icon name="sparkle" size={16} /> {t("Aralashtirish")}
          </button>
        </div>
      </div>
      {notice && <p className="toast" role="status">{notice}</p>}

      {!needle && !author && !seed && (
        <div className="qdaily">
          <h2 className="qdaily-h"><span className="sec-ico star"><Icon name="sparkle" size={20} /></span>{t("Kun iqtibosi")}</h2>
          <QuoteCard q={daily} book={bookForQuote(books, daily)} big onOpen={onOpen} onNotice={flash} />
        </div>
      )}

      {list.length === 0 ? (
        <p className="msg">{`"${q.trim()}" bo'yicha iqtibos topilmadi.`}</p>
      ) : (
        <div className="qgrid">
          {list.slice(0, limit).map((x) => <QuoteCard key={`${x.book}-${x.en}`} q={x} book={bookForQuote(books, x)} onOpen={onOpen} onNotice={flash} />)}
        </div>
      )}
      {list.length > limit && (
        <div className="more"><button className="btn" onClick={() => setLimit(limit + PAGE)}>{t("Yana ko'rsatish")} ({limit} / {list.length})</button></div>
      )}
    </section>
  );
}
