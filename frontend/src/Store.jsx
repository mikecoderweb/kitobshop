import { useEffect, useMemo, useRef, useState } from 'react';
import { readParams, writeParams } from './url-state.js';
import { searchBooks } from './search.js';
import { api, auth, fetchBlob } from './api.js';
import Cover from './Cover.jsx';
import BookReviews from './BookReviews.jsx';
import { HeroArt } from './Art.jsx';
import { BookMark, Icon } from './Shell.jsx';
import { LANGS, langName, langTag } from './lang.js';
import { FORMATS, KIND_TABS, formatOf, isDigitalBook, isShown } from './book-format.js';
import DigitalReader from './DigitalReader.jsx';
import { t, useUiLang } from './i18n.js';
import QuotesPage from './QuotesPage.jsx';
import { recentIds } from './reader-prefs.js';
import { byRating, similarBooks } from './similar.js';

const PAGE = 24;
const norm = (s) => (s || '').toLowerCase().replace(/[ʻʼ’‘`]/g, "'");
const SORTS = {
  rec: ['Tavsiya etilgan', (a, b) => a.id - b.id],
  new: ['Yangilari', (a, b) => b.id - a.id],
  rating: ['Reyting bo\'yicha', byRating],
  az: ['Nomi bo\'yicha', (a, b) => a.title.localeCompare(b.title, 'uz')],
};
const TITLES = { books: 'Barcha kitoblar', favs: 'Sevimlilar' };

const localFavs = () => { try { return JSON.parse(localStorage.getItem('favs')) || []; } catch { return []; } };

/** Kategoriya nomiga qarab ikonka tanlaydi */
const catIcon = (name) => {
  const n = norm(name);
  if (n.includes('bolalar')) return 'smile';
  if (n.includes('detektiv')) return 'search';
  if (n.includes('fantast')) return 'sparkle';
  if (n.includes('tarix')) return 'landmark';
  if (n.includes('psixolog')) return 'brain';
  if (n.includes('ilm') || n.includes('texnolog')) return 'code';
  if (n.includes('biznes')) return 'bars';
  if (n.includes('sayoh')) return 'plane';
  if (n.includes('san')) return 'palette';
  return 'book';
};

export default function Store({ q = '', openBook = null, view = 'home', setView = () => {}, onNeedLogin = () => {} }) {
  useUiLang();
  const initial = useMemo(() => readParams(), []);
  const [kind, setKind] = useState(initial.get('kind') || '');
  const [books, setBooks] = useState([]);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [cat, setCat] = useState(Number(initial.get('cat')) || null);
  const [lang, setLang] = useState(initial.get('lang') || '');
  const [sort, setSort] = useState(initial.get('sort') in SORTS ? initial.get('sort') : 'rec');
  const [tab, setTab] = useState('rec');
  const [limit, setLimit] = useState(PAGE);
  const [open, setOpen] = useState(null);
  const [toast, setToast] = useState('');
  const [favs, setFavs] = useState(localFavs);
  const token = auth.token;
  const rail = useRef(null);

  useEffect(() => {
    Promise.all([api('/book'), api('/category')])
      // himoya: soxta (.svg) yoki sotuvga tayyor bo'lmagan kitob hech qayerda chiqmasin
      .then(([b, c]) => {
        const shown = b.filter((x) => isShown(x) && isDigitalBook(x)); // faqat onlayn o'qiladigan kitoblar
        setBooks(shown); setCats(c);
        // Havola orqali kelgan bo'lsa (?book=ID), shu kitob darrov ochiladi
        const want = Number(initial.get('book'));
        const hit = want && shown.find((x) => x.id === want);
        if (hit) setOpen({ book: hit });
      })
      .catch((e) => setError(e.message === t("Failed to fetch") ? t("Serverga ulanib bo'lmadi. Backend ishlayotganini tekshiring.") : e.message))
      .finally(() => setLoading(false));
  }, []);

  // Qidiruv taklifidan tanlangan kitobni ochadi
  useEffect(() => {
    const hit = openBook && books.find((b) => b.id === openBook.id);
    if (hit) setOpen({ book: hit });
  }, [openBook, books]);

  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(''), 5000); return () => clearTimeout(t); }, [toast]);
  useEffect(() => setLimit(PAGE), [cat, lang, sort, view, q]);
  // t("Bosh sahifa")ga qaytilganda tanlangan kategoriya va til filtrlari tozalanadi
  useEffect(() => { if (view === 'home') { setCat(null); setLang(''); } }, [view]);
  useEffect(() => {
    writeParams({ kind, cat, lang, sort: sort === 'rec' ? '' : sort });
  }, [kind, cat, lang, sort]);
  useEffect(() => {
    if (!loading) writeParams({ book: open?.book?.id ?? '' });
  }, [open, loading]);

  // Mehmon: brauzerda saqlanadi. Kirganda serverdagi ro'yxat olinadi va mehmon tanlaganlari unga ko'chiriladi.
  useEffect(() => {
    if (!token) { setFavs(localFavs()); return; }
    let live = true;
    (async () => {
      const saved = (await api('/wishlist')).map((i) => i.bookId);
      const guest = localFavs().filter((id) => !saved.includes(id));
      const res = await Promise.allSettled(guest.map((id) => api(`/wishlist/${id}`, { method: 'POST' })));
      const failed = guest.filter((_, i) => res[i].status === 'rejected');
      localStorage.setItem('favs', JSON.stringify(failed));
      if (live) setFavs([...saved, ...guest]);
    })().catch(() => {}); // server javob bermasa brauzerdagi ro'yxat qoladi
    return () => { live = false; };
  }, [token]);

  const toggleFav = async (id) => {
    const had = favs.includes(id);
    const flip = (on) => setFavs((f) => (on ? [...f.filter((x) => x !== id), id] : f.filter((x) => x !== id)));
    flip(!had);
    if (!auth.token) {
      localStorage.setItem('favs', JSON.stringify(had ? favs.filter((x) => x !== id) : [...favs, id]));
      return;
    }
    try { await api(`/wishlist/${id}`, { method: had ? 'DELETE' : 'POST' }); }
    catch (e) { flip(had); setToast(e.message); }
  };

  const langCounts = useMemo(() => {
    const m = {};
    books.forEach((b) => { const l = b.language || 'uz'; m[l] = (m[l] || 0) + 1; });
    return m;
  }, [books]);

  const counts = useMemo(() => {
    const m = {};
    books.forEach((b) => { m[b.categoryId] = (m[b.categoryId] || 0) + 1; });
    return m;
  }, [books]);

  // Bosh sahifa qatorlari
  const rows = useMemo(() => {
    const shown = books.filter(isShown);
    const byId = new Map(shown.map((b) => [b.id, b]));
    return {
      recent: recentIds().map((id) => byId.get(id)).filter(Boolean),
      audio: shown.filter((b) => b.format === 'audiobook').sort((a, b) => b.id - a.id).slice(0, 12),
      classics: shown.filter((b) => (b.format === 'ebook' || b.format === 'interactive') && (b.language || 'uz') !== 'uz')
        .sort((a, b) => a.title.localeCompare(b.title)).slice(0, 12),
    };
  }, [books]);

  const searching = !!q.trim();
  const showQuotes = view === 'quotes';
  const showHome = view === 'home' && !searching && !cat && !lang;

  // Qidiruv: avval aniq, topilmasa harf xatolariga chidamli ("mehrobdan chayn" → "Mehrobdan chayon")
  const found = useMemo(() => searchBooks(books, q), [books, q]);
  const approx = found.approx;
  const list = useMemo(() => {
    let base = found.items.filter((b) => isShown(b)
      && (!kind || formatOf(b) === kind)
      && (!cat || b.categoryId === cat)
      && (!lang || (b.language || 'uz') === lang)
      && (view !== 'favs' || favs.includes(b.id))
    );
    const t = norm(q).trim();
    const order = sort;
    // Qidiruvda va saralash tanlanmagan bo'lsa — mosligi bo'yicha tartib (searchBooks tartibi saqlanadi)
    if (!(t && sort === 'rec')) base = [...base].sort(SORTS[order][1]);
    return base;
  }, [found, cat, lang, view, favs, q, sort, kind]);

  const top = useMemo(() => books.filter((b) => b.is_featured).sort((a, b) => a.id - b.id).slice(0, 14), [books]);
  const popular = useMemo(() => {
    const arr = books.filter((b) => !kind || formatOf(b) === kind);
    if (tab === 'new') arr.sort((a, b) => b.id - a.id);
    else arr.sort((a, b) => a.id - b.id);
    return arr.slice(0, 12);
  }, [books, tab, kind]);

  if (loading) {
    return (
      <div aria-busy="true">
        <p className="sr-only" role="status">{t('store.loading', t("Kitoblar yuklanmoqda…"))}</p>
        <div className="skeleton sk-hero" aria-hidden="true" />
        <div className="grid sk-grid" aria-hidden="true">
          {Array.from({ length: 8 }, (_, i) => (
            <div key={i} className="sk-book"><div className="skeleton sk-cover" /><div className="skeleton sk-line" /><div className="skeleton sk-line short" /></div>
          ))}
        </div>
      </div>
    );
  }
  if (error) return <p className="err" role="alert">{error}</p>;

  const favBtn = (b, cls = 'fav-btn') => {
    const fav = favs.includes(b.id);
    return (
      <button className={`${cls}${fav ? ' on' : ''}`} aria-pressed={fav}
        aria-label={fav ? t("Saqlanganlardan olib tashlash") : t("Saqlash")} onClick={(e) => { e.stopPropagation(); toggleFav(b.id); }}>
        <Icon name="heart" size={18} />
      </button>
    );
  };

  const scrollRail = () => rail.current?.scrollBy({ left: 520, behavior: 'smooth' });

  return (
    <>
      {toast && <p className="toast" role="status">{toast}</p>}

      {showHome && (
        <>
          <section className="hero-banner" aria-labelledby="hero-h">
            <HeroArt />
            <div className="hero-text">
              <h1 id="hero-h">{t('store.heroTitle', 'Kitoblar dunyosiga')} <em>{t('store.heroEm', 'sayohat qiling!')}</em></h1>
              <p>{t('store.heroSub', t("Bilim, ilhom va yangi imkoniyatlar siz bilan"))}</p>
              <button className="btn primary" onClick={() => setView('books')}>{t("Kitoblarni ko'rish")} <Icon name="arrow" size={16} /></button>
            </div>
            <div className="hero-badge"><Icon name="book" size={22} /><div><b>{books.length}+</b><span>{t('kitob')} · {cats.length} {t("bo'lim")}</span></div></div>
          </section>

          {top.length > 0 && (
            <section aria-labelledby="top-h">
              <div className="sec-head">
                <h2 id="top-h"><span className="sec-ico flame"><Icon name="flame" size={22} /></span>{t("Top kitoblar")}</h2>
                <button className="btn soft" onClick={() => setView('books')}>{t("Barchasini ko'rish")} <Icon name="arrow" size={15} /></button>
              </div>
              <div className="rail-wrap">
                <div className="rail" ref={rail}>
                  {top.map((b) => (
                    <BookCard key={b.id} b={b} rail favBtn={favBtn} onOpen={(x) => setOpen({ book: x })} onBuy={(x) => setOpen({ book: x, mode: 'buy' })} />
                  ))}
                </div>
                <button className="rail-next" onClick={scrollRail} aria-label={t("Keyingisi")}><Icon name="arrow" size={22} /></button>
              </div>
            </section>
          )}


          {rows.recent.length > 0 && (
            <section aria-labelledby="recent-h">
              <div className="sec-head">
                <h2 id="recent-h"><span className="sec-ico star"><Icon name="book" size={22} /></span>{t("Yaqinda o'qilgan")}</h2>
                
              </div>
              <div className="rail-wrap">
                <div className="rail">
                  {rows.recent.map((b) => (
                    <BookCard key={b.id} b={b} rail favBtn={favBtn} onOpen={(x) => setOpen({ book: x })} onBuy={(x) => setOpen({ book: x, mode: 'buy' })} />
                  ))}
                </div>
              </div>
            </section>
          )}

          {rows.audio.length > 0 && (
            <section aria-labelledby="audio-h">
              <div className="sec-head">
                <h2 id="audio-h"><span className="sec-ico flame"><Icon name="bars" size={22} /></span>{t("Yangi audiokitoblar")}</h2>
                <button className="btn soft" onClick={() => { setKind('audiobook'); setView('books'); }}>{t("Barchasini ko'rish")} <Icon name="arrow" size={15} /></button>
              </div>
              <div className="rail-wrap">
                <div className="rail">
                  {rows.audio.map((b) => (
                    <BookCard key={b.id} b={b} rail favBtn={favBtn} onOpen={(x) => setOpen({ book: x })} onBuy={(x) => setOpen({ book: x, mode: 'buy' })} />
                  ))}
                </div>
              </div>
            </section>
          )}

          {rows.classics.length > 0 && (
            <section aria-labelledby="classics-h">
              <div className="sec-head">
                <h2 id="classics-h"><span className="sec-ico cats"><Icon name="book" size={22} /></span>{t("Jahon klassikasi")}</h2>
                <button className="btn soft" onClick={() => { setKind('ebook'); setView('books'); }}>{t("Barchasini ko'rish")} <Icon name="arrow" size={15} /></button>
              </div>
              <div className="rail-wrap">
                <div className="rail">
                  {rows.classics.map((b) => (
                    <BookCard key={b.id} b={b} rail favBtn={favBtn} onOpen={(x) => setOpen({ book: x })} onBuy={(x) => setOpen({ book: x, mode: 'buy' })} />
                  ))}
                </div>
              </div>
            </section>
          )}

          <section aria-labelledby="cat-h">
            <div className="sec-head">
              <h2 id="cat-h"><span className="sec-ico cats"><Icon name="grid" size={22} /></span>{t("Kitob kategoriyalari")}</h2>
              <button className="btn soft" onClick={() => setView('books')}>{t("Barchasini ko'rish")} <Icon name="arrow" size={15} /></button>
            </div>
            <div className="cat-row">
              {cats.map((c) => (
                <button key={c.id} className="cat-tile" onClick={() => { setCat(c.id); setView('books'); }}>
                  <Icon name={catIcon(c.name)} size={30} /><span>{t(c.name)}</span>
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="pop-h">
            <div className="sec-head">
              <h2 id="pop-h"><span className="sec-ico star"><Icon name="star" size={22} /></span>{t('store.popular', t("Mashhur kitoblar"))}</h2>
              <div className="seg" role="tablist" aria-label={t("Saralash")}>
                {[['rec', t('tab.rec', t("Ommabop"))], ['new', t('tab.new', t("Yangi"))]].map(([k, l]) => (
                  <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
                ))}
              </div>
            </div>
            <KindChips kind={kind} setKind={setKind} />
            <Grid items={popular} favBtn={favBtn} onOpen={(b) => setOpen({ book: b })} onBuy={(b) => setOpen({ book: b, mode: 'buy' })} />
          </section>
        </>
      )}

      {showQuotes && <QuotesPage books={books} q={q} onOpen={(b) => setOpen({ book: b })} />}

      {!showHome && !showQuotes && (
        <section aria-labelledby="all-h">
          <div className="toolbar">
            <h1 id="all-h">{searching ? `"${q.trim()}" bo'yicha natijalar` : cat ? cats.find((c) => c.id === cat)?.name : lang ? `${langName(lang)} kitoblar` : t(TITLES[view] || "Barcha kitoblar")}
              <small> · {list.length} ta</small></h1>
            <label className="sort">Saralash
              <select value={sort} onChange={(e) => setSort(e.target.value)}>
                {Object.entries(SORTS).map(([k, [name]]) => <option key={k} value={k}>{t(name)}</option>)}
              </select>
            </label>
          </div>

          <div className="chips" aria-label={t("Bo'limlar")}>
            <button className={`chip${!cat ? ' on' : ''}`} onClick={() => setCat(null)}>{t('store.all', t("Hammasi"))} <span>{books.length}</span></button>
            {cats.map((c) => (
              <button key={c.id} className={`chip${cat === c.id ? ' on' : ''}`} onClick={() => setCat(c.id)}>
                <Icon name={catIcon(c.name)} size={15} />{t(c.name)} <span>{counts[c.id] || 0}</span>
              </button>
            ))}
          </div>

          <KindChips kind={kind} setKind={setKind} />

          {Object.keys(langCounts).length > 1 && (
            <div className="chips lang-chips" aria-label={t("Til bo'yicha")}>
              <span className="chips-label"><Icon name="globe" size={16} /> {t("Til:")}</span>
              <button className={`chip${!lang ? ' on' : ''}`} onClick={() => setLang('')}>{t("Barcha tillar")}</button>
              {Object.keys(LANGS).filter((l) => langCounts[l]).map((l) => (
                <button key={l} className={`chip${lang === l ? ' on' : ''}`} aria-pressed={lang === l} onClick={() => setLang(l)}>
                  {langName(l)} <span>{langCounts[l]}</span>
                </button>
              ))}
            </div>
          )}

          {approx && list.length > 0 && (
            <p className="did-you-mean" role="status">{`"${q.trim()}" bo'yicha aniq natija yo'q — o'xshash kitoblar ko'rsatilmoqda.`}</p>
          )}
          {list.length === 0 ? (
            <p className="msg">
              {view === 'favs' ? t("Hali kitob saqlamadingiz. Kitob yonidagi ♡ tugmasini bosing.")
                : searching ? `"${q}" bo'yicha hech narsa topilmadi. Boshqa so'z yoki muallif nomini yozib ko'ring.`
                : t("Bu bo'limda hali kitob yo'q.")}
            </p>
          ) : (
            <Grid items={list.slice(0, limit)} favBtn={favBtn} onOpen={(b) => setOpen({ book: b })} onBuy={(b) => setOpen({ book: b, mode: 'buy' })} />
          )}

          {list.length > limit && (
            <div className="more">
              <button className="btn" onClick={() => setLimit(limit + PAGE)}>{t('store.more', t("Yana ko'rsatish"))} ({limit} / {list.length})</button>
            </div>
          )}
        </section>
      )}

      {open && (
        <BookDialog
          similar={similarBooks(books, open.book)} onPickSimilar={(b) => setOpen({ book: b })}
          book={open.book} startMode={open.mode} fav={favs.includes(open.book.id)} onFav={() => toggleFav(open.book.id)}
          onClose={() => setOpen(null)} onNeedLogin={onNeedLogin}
          
        />
      )}
    </>
  );
}

function Grid({ items, favBtn, onOpen, onBuy }) {
  return (
    <div className="grid">
      {items.map((b) => <BookCard key={b.id} b={b} favBtn={favBtn} onOpen={onOpen} onBuy={onBuy} />)}
    </div>
  );
}

/**
 * Yagona kitob kartochkasi: do'konning hamma joyida (top karusel, katalog) bir xil ko'rinadi.
 * Pastki qism (narx + savat) HAMMA kitobda bir xil; kitob turi faqat muqova ustidagi belgi bilan ajraladi.
 */
function BookCard({ b, rail = false, favBtn, onOpen, onBuy }) {
  const fmt = formatOf(b);
  return (
    <article className={`book${rail ? ' rail-book' : ''}`}>
      <div className="book-cover">
        <button className="cover-btn" onClick={() => onOpen(b)} aria-label={`${b.title} haqida batafsil`}><Cover book={b} /></button>
        {(b.language || 'uz') !== 'uz' && <span className="lang-tag" title={langName(b.language)}>{langTag(b.language)}</span>}
        <span className={`fmt-tag fmt-${fmt}`}><Icon name={fmt === 'physical' ? 'book' : fmt === 'audiobook' ? 'bars' : 'sparkle'} size={12} />{t(`fmt.${fmt}`, FORMATS[fmt])}</span>
        {favBtn(b)}
      </div>
      <h3><button className="plain" onClick={() => onOpen(b)}>{b.title}</button></h3>
      <p className="author">{b.author}</p>
      <div className="book-foot">
        <b className="price free">{t("Tekin")}{b.rating != null && <span className="rate" title={`${b.reviewCount} ${t('sharh')}`}> ★ {b.rating.toFixed(1)}</span>}</b>
        <button className="cart-btn" aria-label={`O'qish: ${b.title}`} onClick={() => onOpen(b)}><Icon name="book" size={16} /></button>
      </div>
    </article>
  );
}

/** Tur filtri: Real kitob / E-book PDF / Audiokitob / Interaktiv */
function KindChips({ kind, setKind }) {
  return (
    <div className="chips kind-chips" role="group" aria-label={t("Kitob turi")}>
      {KIND_TABS.map(([k, label]) => (
        <button key={k || 'all'} type="button" className={`chip${kind === k ? ' on' : ''}`} aria-pressed={kind === k} onClick={() => setKind(k)}>
          {t(`kind.${k || 'all'}`, label)}
        </button>
      ))}
    </div>
  );
}

function BookDialog({ similar = [], onPickSimilar = () => {}, book, fav, onFav, onClose, onNeedLogin }) {
  const fmt = formatOf(book);
  const [access, setAccess] = useState(null);   // { owned } — akkaunt ochgan foydalanuvchi har doim o'qiy oladi
  const [accessErr, setAccessErr] = useState(false);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);

  // Kirgan foydalanuvchi uchun ochish huquqini tekshiramiz
  useEffect(() => {
    if (!auth.token) return;
    let live = true;
    api(`/book/${book.id}/access`)
      .then((a) => live && setAccess(a))
      .catch(() => live && setAccessErr(true));
    return () => { live = false; };
  }, [book.id]);

  const [shared, setShared] = useState(false);
  const share = async () => {
    const url = `${window.location.origin}/?book=${book.id}`;
    try { await navigator.clipboard.writeText(url); } catch { window.prompt?.(t("Havola"), url); return; }
    setShared(true); setTimeout(() => setShared(false), 2000);
  };

  const readLabel = fmt === 'audiobook' ? t("Akkaunt ochib, tinglash") : t("Akkaunt ochib, o'qish");
  const digitalBlock = !auth.token ? (
    <div className="buy-form">
      <div className="price-line"><b className="big-price free">{t("Tekin")}</b></div>
      <p className="msg">{t('dlg.digitalLogin', t("Kitobni o'qish uchun akkaunt oching yoki tizimga kiring. Admin tasdig'i shart emas."))}</p>
      <button type="button" className="btn primary wide cta" onClick={onNeedLogin}><Icon name="book" size={20} /> {readLabel} <Icon name="chevr" size={18} /></button>
    </div>
  ) : access?.owned ? (
    <DigitalReader book={book} />
  ) : accessErr ? (
    <p className="err" role="alert">{t("Kitobni ochib bo'lmadi. Sahifani yangilab ko'ring.")}</p>
  ) : (
    <p className="msg" aria-busy="true">{t('dlg.loading', 'Yuklanmoqda…')}</p>
  );

  return (
    <div className="overlay" onClick={onClose}>
      <div className="dialog book-dlg" role="dialog" aria-modal="true" aria-labelledby="dlg-t" onClick={(e) => e.stopPropagation()}>
        <button className="x" onClick={onClose} aria-label={t("Yopish")}><Icon name="x" size={22} /></button>

        <div className="dlg-left">
          <div className="dlg-cover"><Cover book={book} size="lg" /></div>
          <dl className="facts">
            <div><Icon name="tag" size={22} /><dt>{t('dlg.category', t("Kategoriya"))}</dt><dd>{book.category?.name ? t(book.category.name) : t('Kategoriyasiz')}</dd></div>
            <div><Icon name="globe" size={22} /><dt>{t('dlg.lang', 'Til')}</dt><dd>{langName(book.language || 'uz')}</dd></div>
            <div><Icon name="user" size={22} /><dt>{t('dlg.author', t("Muallif"))}</dt><dd>{book.author}</dd></div>
            <div><Icon name="book" size={22} /><dt>{t('dlg.type', t("Turi"))}</dt><dd>{t(`fmt.${fmt}`, FORMATS[fmt])}</dd></div>
            <div><Icon name="bag" size={22} /><dt>{t('dlg.price', t("Narxi"))}</dt><dd>{t("Tekin")}</dd></div>
          </dl>
          <div className="brand-tile"><BookMark size={36} /><div><strong>KitobShop</strong><small>{t("Bilim bilan yuksaling!")}</small></div></div>
        </div>

        <div className="dlg-right">
          <h2 id="dlg-t">{book.title}</h2>
          <p className="dlg-author"><Icon name="user" size={20} />{book.author}</p>

          {digitalBlock}

          <button type="button" className="btn soft wide" onClick={share}>
            <Icon name="arrow" size={16} /> {shared ? t("Havola nusxalandi") : t("Ulashish")}
          </button>
          <button type="button" className={`btn outline wide${fav ? ' on' : ''}`} aria-pressed={fav} onClick={onFav}>
            <Icon name="heart" size={18} /> {fav ? t("Saqlangan") : t("Sevimlilarga qo'shish")}
          </button>
          <p className="secure"><Icon name="shield" size={20} /> {t("Xavfsiz va ishonchli xizmat")} <Icon name="info" size={16} /></p>
          {similar.length > 0 && (
            <section className="similar" aria-label={t("O'xshash kitoblar")}>
              <h3 className="sub-h"><Icon name="book" size={18} /> {t("O'xshash kitoblar")}</h3>
              <ul className="plain similar-row">
                {similar.map((b) => (
                  <li key={b.id}>
                    <button type="button" className="similar-item" onClick={() => onPickSimilar(b)} aria-label={b.title}>
                      <Cover book={b} /><span>{b.title}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <BookReviews bookId={book.id} />
        </div>
      </div>
    </div>
  );
}
