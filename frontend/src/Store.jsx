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
const TITLES = { books: 'Barcha kitoblar', rent: 'Ijaraga kitoblar', favs: 'Sevimlilar' };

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
        const shown = b.filter(isShown);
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
      && (view !== 'rent' || (!isDigitalBook(b) && (b.availableCopies ?? 0) > 0)));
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
                : view === 'rent' ? t("Hozircha ijaraga kitob yo'q.") : t("Bu bo'limda hali kitob yo'q.")}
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
          onOrdered={(m) => { setOpen(null); setToast(m); window.scrollTo({ top: 0, behavior: 'smooth' }); }}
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
        <button className="cart-btn" aria-label={`Sotib olish: ${b.title}`} onClick={() => onBuy(b)}><Icon name="cart" size={16} /></button>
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

function BookDialog({ similar = [], onPickSimilar = () => {}, book, startMode, fav, onFav, onClose, onOrdered, onNeedLogin }) {
  const digital = isDigitalBook(book);
  const fmt = formatOf(book);
  const [name, setName] = useState(auth.user?.username ?? '');
  const [qty, setQty] = useState(1);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [opts, setOpts] = useState([]);
  const [optId, setOptId] = useState('');
  const [mode, setMode] = useState(digital ? 'buy' : (startMode || 'rent'));
  const [rentErr, setRentErr] = useState('');
  const [loadingOpts, setLoadingOpts] = useState(!digital);
  const [access, setAccess] = useState(null);   // { owned } — raqamli kitobni ochish huquqi
  const [pending, setPending] = useState(false); // to'lanmagan buyurtma bormi

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; };
  }, [onClose]);

  // Ijara muddatlari faqat qog'oz kitob uchun
  useEffect(() => {
    if (digital) return;
    let live = true;
    api(`/rental/options?bookId=${book.id}`)
      .then((o) => {
        if (!live) return;
        setOpts(o); setOptId(o[0]?.id ?? '');
        if (!o.length) setMode('buy');
        setLoadingOpts(false);
      })
      .catch(() => { if (live) { setMode('buy'); setLoadingOpts(false); } });
    return () => { live = false; };
  }, [book.id, digital]);

  // Raqamli kitob: ochish huquqi va to'lanmagan buyurtma holati
  useEffect(() => {
    if (!digital || !auth.token) return;
    let live = true;
    Promise.all([api(`/book/${book.id}/access`), api('/order/mine')])
      .then(([a, orders]) => {
        if (!live) return;
        setAccess(a);
        setPending(orders.some((o) => o.bookId === book.id && o.paymentStatus === 'unpaid' && o.status !== 'cancelled'));
      })
      .catch(() => live && setAccess({ owned: false }));
    return () => { live = false; };
  }, [book.id, digital]);

  const copies = book.availableCopies ?? 0;
  const canRent = !digital && opts.length > 0;
  const opt = opts.find((o) => String(o.id) === String(optId));

  // Kirgan foydalanuvchi buyurtmasi hisobiga bog'lanadi; mehmon oddiy yo'l bilan buyurtma beradi (faqat qog'oz)
  const buy = async (e) => {
    e.preventDefault();
    if (digital && !auth.token) return onNeedLogin();
    setBusy(true); setErr('');
    try {
      const q = digital ? 1 : qty;
      await api(auth.token ? '/order/mine' : '/order', { method: 'POST', body: { customer_name: name, quantity: q, bookId: book.id } });
      onOrdered(digital
        ? `So'rov yuborildi: ${book.title}. Admin tasdiqlagach kitob ochiladi.`
        : `So'rov yuborildi: ${book.title} × ${q}. Admin tasdiqlaydi.`);
    } catch (e2) { setErr(e2.message); setBusy(false); }
  };

  const rent = async () => {
    if (!auth.token) return onNeedLogin();
    setBusy(true); setRentErr('');
    try {
      await api('/rental', { method: 'POST', body: { bookId: book.id, optionId: Number(optId) } });
      onOrdered(`Ijara so'rovi yuborildi: ${book.title}. To'lov tasdiqlangach ijara faollashadi.`);
    } catch (e2) { setRentErr(e2.message); setBusy(false); }
  };

  const [shared, setShared] = useState(false);
  const share = async () => {
    const url = `${window.location.origin}/?book=${book.id}`;
    try { await navigator.clipboard.writeText(url); } catch { window.prompt?.(t("Havola"), url); return; }
    setShared(true); setTimeout(() => setShared(false), 2000);
  };

  const buyForm = (
    <form onSubmit={buy} className="buy-form">
      <div className="price-line"><b className="big-price free">{t("Tekin")}</b></div>
      <label>{t('dlg.name', t("Ismingiz"))}
        <input value={name} onChange={(e) => setName(e.target.value)} required autoFocus={startMode === 'buy'} />
      </label>
      {!digital && (
        <div className="qty">
          <span>{t("Soni")}</span>
          <button type="button" className="btn" onClick={() => setQty(Math.max(1, qty - 1))} aria-label={t("Kamaytirish")}><Icon name="minus" size={16} /></button>
          <output>{qty}</output>
          <button type="button" className="btn" onClick={() => setQty(qty + 1)} aria-label={t("Ko'paytirish")}><Icon name="plus" size={16} /></button>
        </div>
      )}
      <p className="msg">{t("So'rovni admin tasdiqlaydi.")}</p>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn primary wide cta" disabled={busy}><Icon name="cart" size={20} /> {busy ? 'Yuborilmoqda…' : t("Buyurtma berish")} <Icon name="chevr" size={18} /></button>
    </form>
  );

  const digitalBlock = access?.owned ? (
    <DigitalReader book={book} />
  ) : !auth.token ? (
    <div className="buy-form">
      <div className="price-line"><b className="big-price free">{t("Tekin")}</b></div>
      <p className="msg">{t('dlg.digitalLogin', t("Raqamli kitobni sotib olish uchun tizimga kiring."))}</p>
      <button type="button" className="btn primary wide cta" onClick={onNeedLogin}>{t("Kirish")}</button>
    </div>
  ) : (
    <form onSubmit={buy} className="buy-form">
      <div className="price-line"><b className="big-price free">{t("Tekin")}</b></div>
      <p className="msg">{pending
        ? t("Buyurtmangiz qabul qilingan. To'lov tasdiqlangach kitob shu yerda ochiladi.")
        : fmt === 'interactive' ? t("Sotib olgach interaktiv kitob shu yerda ochiladi.")
        : fmt === 'audiobook' ? t("Sotib olgach audioni shu yerda tinglaysiz.") : t("Sotib olgach kitobni shu yerda PDF ko'rinishida o'qiysiz.")}</p>
      <label>{t('dlg.name', t("Ismingiz"))}
        <input value={name} onChange={(e) => setName(e.target.value)} required />
      </label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn primary wide cta" disabled={busy || pending}>
        <Icon name="cart" size={20} /> {busy ? 'Yuborilmoqda…' : pending ? t("To'lov kutilmoqda") : t("Sotib olish")} <Icon name="chevr" size={18} />
      </button>
    </form>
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
            {!digital && <div><Icon name="book" size={22} /><dt>{t('dlg.copies', t("Ijara uchun nusxalar"))}</dt><dd>{copies} ta</dd></div>}
            <div><Icon name="bag" size={22} /><dt>{t('dlg.price', t("Narxi"))}</dt><dd>{t("Tekin")}</dd></div>
          </dl>
          <div className="brand-tile"><BookMark size={36} /><div><strong>KitobShop</strong><small>{t("Bilim bilan yuksaling!")}</small></div></div>
        </div>

        <div className="dlg-right">
          {!digital && (
            <div className="mode-tabs" role="tablist">
              {canRent && <button role="tab" aria-selected={mode === 'rent'} className={mode === 'rent' ? 'on' : ''} onClick={() => setMode('rent')}><Icon name="cal" size={16} /> {t("Ijaraga olish")}</button>}
              <button role="tab" aria-selected={mode === 'buy'} className={mode === 'buy' ? 'on' : ''} onClick={() => setMode('buy')}><Icon name="bag" size={16} /> {t("Sotib olish")}</button>
            </div>
          )}
          <h2 id="dlg-t">{book.title}</h2>
          <p className="dlg-author"><Icon name="user" size={20} />{book.author}</p>

          {digital ? digitalBlock : loadingOpts && mode === 'rent' ? (
            <p className="msg" aria-busy="true">{t('dlg.loading', 'Yuklanmoqda…')}</p>
          ) : mode === 'rent' && canRent ? (
            <>
              <div className="price-line">
                <b className="big-price free">{t("Tekin")}</b>
              </div>
              <div className="info-box"><Icon name="clock" size={24} /><div>
                <strong>Ijara muddati: {opts.map((o) => o.days).join(', ')} kun</strong>
                <small>{t("O'zingizga qulay muddatni tanlang")}</small></div></div>
              <h3 className="sub-h"><Icon name="cal" size={18} /> {t("Ijara muddati")}</h3>
              <div className="opt-row" role="radiogroup" aria-label={t("Ijara muddati")}>
                {opts.map((o) => (
                  <button key={o.id} type="button" role="radio" aria-checked={String(o.id) === String(optId)}
                    className={`opt${String(o.id) === String(optId) ? ' on' : ''}`} onClick={() => setOptId(o.id)}>
                    <span className="opt-days">{String(o.id) === String(optId) && <Icon name="check" size={16} className="tick" />}{o.days} kun</span>
                  </button>
                ))}
              </div>
              <div className="sum">
                <div><Icon name="clock" size={18} /><span>{t("Muddat")}</span><b>{opt?.days ?? 0} kun</b></div>
                <div className="total-row"><span>{t("Ijara")}</span><b>{t("Tekin")}</b></div>
              </div>
              {copies <= 0 && <p className="msg">{t("Hozircha mavjud emas.")}</p>}
              {rentErr && <p className="err" role="alert">{rentErr}</p>}
              {!auth.token && <p className="msg">{t("Ijaraga olish uchun tizimga kiring.")}</p>}
              <button type="button" className="btn primary wide cta" disabled={busy || !optId || copies <= 0} onClick={rent}>
                <Icon name="cart" size={20} /> {busy ? 'Yuborilmoqda…' : auth.token ? t("Ijaraga olish") : t("Ijaraga olish uchun kirish")} <Icon name="chevr" size={18} />
              </button>
            </>
          ) : buyForm}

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
