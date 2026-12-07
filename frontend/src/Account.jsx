import { useCallback, useEffect, useRef, useState } from 'react';
import { api, upload } from './api.js';
import Cover from './Cover.jsx';
import { Icon } from './Shell.jsx';
import DigitalReader from './DigitalReader.jsx';
import { getUiLang, t, useUiLang } from './i18n.js';
import { progressOf } from './reader-prefs.js';
import { LISTS, applyServerLists, listOf, loadLists, toggleList } from './shelf-lists.js';
import { pullLists, pushList } from './reading-sync.js';
import { currentStreak, daysThisMonth, loadDays } from './streak.js';
import { SHELF_KINDS, SHELF_SORTS, arrangeShelf, loadShelfPrefs, saveShelfPrefs } from './shelf.js';
import { isDigitalBook } from './book-format.js';
import { StarInput, StarRating } from './Stars.jsx';

const TABS = [
  ['dashboard', 'Boshqaruv paneli'],
  ['profile', 'Profil'],
  ['rentals', 'Ijaralarim'],
  ['orders', 'Buyurtmalarim'],
  ['reviews', 'Sharhlarim'],
  ['wishlist', 'Saqlanganlar'],
  ['notifications', 'Bildirishnomalar'],
];
const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const LOCALE = { uz: 'uz-UZ', ru: 'ru-RU', en: 'en-GB' };
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString(LOCALE[getUiLang()] || 'uz-UZ') : '');

export default function Account({ tab: tabProp, setTab: setTabProp, embedded = false } = {}) {
  const [localTab, setLocalTab] = useState('dashboard');
  const tab = tabProp ?? localTab;
  const setTab = setTabProp ?? setLocalTab;
  return (
    <section className="account">
      <h1 className="page-h">{t("Mening hisobim")}</h1>
      {!embedded && (
      <nav className="account-tabs" aria-label={t("Hisob bo'limlari")}>
        {TABS.map(([key, label]) => (
          <button
            key={key} type="button"
            className={`btn ${tab === key ? 'primary' : 'ghost'}`}
            aria-current={tab === key ? 'page' : undefined}
            onClick={() => setTab(key)}
          >
            {t(label)}
          </button>
        ))}
      </nav>
      )}
      {tab === 'dashboard' && <Dashboard onNavigate={setTab} />}
      {tab === 'profile' && <Profile />}
      {tab === 'rentals' && <Rentals />}
      {tab === 'orders' && <Orders />}
      {tab === 'reviews' && <MyReviews />}
      {tab === 'wishlist' && <Wishlist />}
      {tab === 'notifications' && <Notifications />}
    </section>
  );
}

function Dashboard({ onNavigate }) {
  const [d, setD] = useState(null);
  const [err, setErr] = useState('');
  const [extra, setExtra] = useState({ purchased: 0, rentals: 0, reviews: 0, active: [] });
  const [featured, setFeatured] = useState([]);

  useEffect(() => {
    api('/dashboard').then(setD).catch((e) => setErr(e.message));
    api('/book/featured').then(setFeatured).catch(() => {});
    Promise.all([
      api('/order/mine').catch(() => []),
      api('/rental/mine').catch(() => []),
      api('/review/mine').catch(() => []),
    ]).then(([o, r, rv]) => {
      const active = r.filter((x) => x.status === 'active' || x.status === 'overdue');
      setExtra({
        purchased: o.filter((x) => x.paymentStatus === 'paid' && x.status !== 'cancelled').length,
        rentals: active.length,
        reviews: rv.length,
        active,
      });
    });
  }, []);

  if (err) return <p className="err" role="alert">{err}</p>;
  if (!d) return <p className="msg" aria-busy="true">{t("Yuklanmoqda…")}</p>;
  const name = d.profile.firstName || d.profile.username;
  const progress = (r) => {
    const start = new Date(r.startAt).getTime();
    const due = new Date(r.dueAt).getTime();
    if (!start || !due || due <= start) return 0;
    return Math.max(0, Math.min(100, Math.round(((Date.now() - start) / (due - start)) * 100)));
  };
  const cards = [
    ['orders', 'Sotib olingan kitoblar', extra.purchased, 'cart', 'violet'],
    ['rentals', 'Faol ijaralar', extra.rentals, 'cal', 'green'],
    ['wishlist', 'Saqlangan kitoblar', d.stats.wishlistCount, 'heart', 'blue'],
    ['reviews', 'Sharhlar', extra.reviews, 'star', 'amber'],
  ];
  return (
    <>
      <div className="hello">
        <div>
          <h2>{t('Salom')}, {name}!</h2>
          <p>{t("O'qish sayohatingizni davom ettiring 📚")}</p>
        </div>
        <div className="quote"><span>{t("“Kitob — qo'lingizdagi tush.”")}</span></div>
      </div>

      <div className="stats">
        {cards.map(([tab, label, n, icon, tone]) => (
          <button key={tab} type="button" className="panel stat" onClick={() => onNavigate(tab)}>
            <span className={`stat-ico ${tone}`}><Icon name={icon} size={22} /></span>
            <strong>{n}</strong><small>{t(label)}</small>
          </button>
        ))}
        <button type="button" className="panel stat" onClick={() => onNavigate('notifications')}>
          <span className="stat-ico rose"><Icon name="bell" size={22} /></span>
          <strong>{d.stats.unreadNotifications}</strong><small>{t("O'qilmagan bildirishnomalar")}</small>
        </button>
      </div>

      <div className="grid2">
        <section className="panel">
          <div className="sec-head slim"><h3>{t("Hozir o'qilmoqda")}</h3>
            <button type="button" className="btn link" onClick={() => onNavigate('rentals')}>{t("Hammasi")} <Icon name="arrow" size={14} /></button></div>
          {extra.active.length === 0 ? <p className="msg">{t("Faol ijara yo'q. Do'kondan kitob ijaraga oling.")}</p> : (
            <ul className="reading">
              {extra.active.slice(0, 2).map((r) => (
                <li key={r.id}>
                  <div className="mini-cover"><Cover book={r.book} /></div>
                  <div className="reading-body">
                    <strong>{r.book?.title}</strong>
                    <small>{r.book?.author} · muddat: {fmtDate(r.dueAt)}</small>
                    <div className="bar-row"><div className="progress" role="progressbar" aria-valuenow={progress(r)} aria-valuemin="0" aria-valuemax="100"><i style={{ width: `${progress(r)}%` }} /></div><b>{progress(r)}%</b></div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className="panel">
          <div className="sec-head slim"><h3>{t("So'nggi faollik")}</h3></div>
          {d.recentActivity.length === 0 ? (
            <p className="msg">{t("Hozircha faollik yo'q.")}</p>
          ) : (
            <ul className="timeline">
              {d.recentActivity.map((n) => (
                <li key={n.id}><strong>{n.title}</strong> <small>{fmtDate(n.createdAt)}</small></li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="sec-head slim"><h3>{t("Tavsiya etilgan kitoblar")}</h3></div>
        {featured.length === 0 ? <p className="msg">{t("Hozircha tavsiyalar yo'q.")}</p> : (
          <ul className="shelf-row">
            {featured.slice(0, 8).map((b) => (
              <li key={b.id}>
                <Cover book={b} />
                <strong>{b.title}</strong>
                <small>{b.author}</small>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Profile() {
  const [p, setP] = useState(null);
  const [f, setF] = useState({ firstName: '', lastName: '', email: '', phone: '' });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    const d = await api('/profile');
    setP(d);
    setF({ firstName: d.firstName ?? '', lastName: d.lastName ?? '', email: d.email ?? '', phone: d.phone ?? '' });
  }, []);
  useEffect(() => { load().catch((e) => setErr(e.message)); }, [load]);

  const flash = (text) => { setErr(''); setMsg(text); };
  const fail = (e) => { setMsg(''); setErr(e.message); };

  const save = async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(
      Object.entries(f).map(([k, v]) => [k, v.trim() === '' ? null : v.trim()]),
    );
    try { setP(await api('/profile', { method: 'PATCH', body })); flash(t("Ma'lumotlar saqlandi")); } catch (x) { fail(x); }
  };

  const onPick = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (file.size > MAX_AVATAR_BYTES) return fail(new Error(t("Rasm hajmi 5 MB dan oshmasligi kerak")));
    try { setP(await upload('/profile/avatar', file)); flash(t("Profil rasmi yangilandi")); } catch (x) { fail(x); }
  };

  const removeAvatar = async () => {
    try { setP(await api('/profile/avatar', { method: 'DELETE' })); flash(t("Profil rasmi o'chirildi")); } catch (x) { fail(x); }
  };

  const changePw = async (e) => {
    e.preventDefault();
    if (pw.next !== pw.confirm) return fail(new Error(t("Yangi parollar bir xil emas")));
    try {
      const r = await api('/profile/password', { method: 'POST', body: { currentPassword: pw.current, newPassword: pw.next } });
      if (r?.access_token) localStorage.setItem('token', r.access_token); // eski sessiyalar tugaydi, bu qurilma yangi token oladi
      setPw({ current: '', next: '', confirm: '' });
      flash(t("Parol o'zgartirildi"));
    } catch (x) { fail(x); }
  };

  if (!p) return err ? <p className="err" role="alert">{err}</p> : <p className="msg" aria-busy="true">{t("Yuklanmoqda…")}</p>;

  return (
    <>
      {msg && <p className="msg" role="status">{msg}</p>}
      {err && <p className="err" role="alert">{err}</p>}

      <div className="panel avatar-row">
        {p.avatarUrl
          ? <img className="avatar" src={p.avatarUrl} alt={`${p.username} profil rasmi`} />
          : <div className="avatar avatar-empty" aria-hidden="true">{p.username[0]?.toUpperCase()}</div>}
        <div>
          <label className="btn ghost">
            Rasm yuklash
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onPick} hidden aria-label={t("Profil rasmini tanlash")} />
          </label>
          {p.avatarUrl && <button type="button" className="btn danger" onClick={removeAvatar}>{t("Rasmni o'chirish")}</button>}
          <small>{t("jpg, png yoki webp, 5 MB gacha")}</small>
        </div>
      </div>

      <form className="panel form" onSubmit={save}>
        <h2>{t("Shaxsiy ma'lumotlar")}</h2>
        <small>Username: {p.username} · Ro'yxatdan o'tgan: {fmtDate(p.createdAt)}</small>
        <div className="fields">
          <label>Ism
            <input value={f.firstName} maxLength={60} onChange={(e) => setF({ ...f, firstName: e.target.value })} />
          </label>
          <label>Familiya
            <input value={f.lastName} maxLength={60} onChange={(e) => setF({ ...f, lastName: e.target.value })} />
          </label>
          <label>Email
            <input type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          </label>
          <label>Telefon
            <input type="tel" value={f.phone} placeholder="+998901234567" onChange={(e) => setF({ ...f, phone: e.target.value })} />
          </label>
        </div>
        <button className="btn primary">{t("Saqlash")}</button>
      </form>

      <form className="panel form" onSubmit={changePw}>
        <h2>{t("Parolni o'zgartirish")}</h2>
        <div className="fields">
          <label>Joriy parol
            <input type="password" autoComplete="current-password" value={pw.current} required onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          </label>
          <label>Yangi parol
            <input type="password" autoComplete="new-password" minLength={8} value={pw.next} required onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          </label>
          <label>Yangi parolni tasdiqlang
            <input type="password" autoComplete="new-password" minLength={8} value={pw.confirm} required onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
          </label>
        </div>
        <button className="btn primary">{t("Parolni yangilash")}</button>
      </form>
    </>
  );
}

function Wishlist() {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/wishlist').then(setItems).catch((e) => setErr(e.message)); }, []);

  const remove = async (bookId) => {
    try {
      await api(`/wishlist/${bookId}`, { method: 'DELETE' });
      setItems((list) => list.filter((i) => i.bookId !== bookId));
    } catch (e) { setErr(e.message); }
  };

  if (err) return <p className="err" role="alert">{err}</p>;
  if (!items) return <p className="msg" aria-busy="true">{t("Yuklanmoqda…")}</p>;
  if (items.length === 0) return <p className="msg">{t("Saqlangan kitoblar yo'q.")}</p>;
  return (
    <ul className="plain">
      {items.map((i) => (
        <li key={i.id} className="panel row">
          <div>
            <h3>{i.book.title}</h3>
            <small>{i.book.author}</small>
          </div>
          <button type="button" className="btn danger" onClick={() => remove(i.bookId)}
            aria-label={`${i.book.title} ni saqlanganlardan olib tashlash`}>
            O'chirish
          </button>
        </li>
      ))}
    </ul>
  );
}

function Notifications() {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/notifications').then(setItems).catch((e) => setErr(e.message)); }, []);

  const markRead = async (id) => {
    try {
      const updated = await api(`/notifications/${id}/read`, { method: 'PATCH' });
      setItems((list) => list.map((n) => (n.id === id ? updated : n)));
    } catch (e) { setErr(e.message); }
  };
  const markAll = async () => {
    try {
      await api('/notifications/read-all', { method: 'POST' });
      setItems((list) => list.map((n) => ({ ...n, isRead: true })));
    } catch (e) { setErr(e.message); }
  };

  if (err) return <p className="err" role="alert">{err}</p>;
  if (!items) return <p className="msg" aria-busy="true">{t("Yuklanmoqda…")}</p>;
  const unread = items.filter((n) => !n.isRead).length;
  return (
    <>
      <div className="row">
        <span>{unread} ta o'qilmagan</span>
        {unread > 0 && <button type="button" className="btn ghost" onClick={markAll}>{t("Hammasini o'qilgan deb belgilash")}</button>}
      </div>
      {items.length === 0 ? <p className="msg">{t("Bildirishnomalar yo'q.")}</p> : (
        <ul className="plain">
          {items.map((n) => (
            <li key={n.id} className={`panel notif${n.isRead ? '' : ' unread'}`}>
              <strong>{n.title}</strong>
              <p>{n.body}</p>
              <small>{fmtDate(n.createdAt)}</small>
              {!n.isRead && <button type="button" className="btn link" onClick={() => markRead(n.id)}>{t("O'qilgan deb belgilash")}</button>}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

const RENTAL_LABEL = {
  pending: "To'lov tasdiqlanishi kutilmoqda",
  active: 'Faol',
  overdue: "Muddati o'tgan",
  returned: 'Qaytarilgan',
  cancelled: 'Bekor qilingan',
};
const ORDER_LABEL = { new: 'Yangi', confirmed: 'Tasdiqlangan', cancelled: 'Bekor qilingan' };
const PAYMENT_LABEL = { unpaid: "To'lanmagan", paid: "To'langan", refunded: 'Qaytarilgan' };

function Rentals() {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => { api('/rental/mine').then(setItems).catch((e) => setErr(e.message)); }, []);

  const cancel = async (id) => {
    try {
      const updated = await api(`/rental/${id}/cancel`, { method: 'POST' });
      setItems((list) => list.map((r) => (r.id === id ? { ...r, ...updated } : r)));
    } catch (e) { setErr(e.message); }
  };

  if (err) return <p className="err" role="alert">{err}</p>;
  if (!items) return <p className="msg" aria-busy="true">{t("Yuklanmoqda…")}</p>;
  if (items.length === 0) return <p className="msg">{t("Ijaralar yo'q.")}</p>;
  const onShelf = items.filter((r) => r.status === 'active' && r.book).map((r) => ({
    id: r.id, book: r.book, quantity: 1,
    badge: r.remainingDays != null ? `${r.remainingDays} ${t('kun')}` : '',
  }));
  return (
    <>
    {onShelf.length > 0 && (
      <>
        <h2>{t("Ijara javonim")}</h2>
        <Bookshelf books={onShelf} readonly label={t("Ijara javonim")} />
      </>
    )}
    <ul className="plain">
      {items.map((r) => (
        <li key={r.id} className="panel">
          <div className="row">
            <h3>{r.book.title}</h3>
            <span className={`badge ${r.status}`}>{RENTAL_LABEL[r.status] ?? r.status}</span>
          </div>
          <small>{r.days} kun</small>
          {r.startAt && <p><small>Boshlangan: {fmtDate(r.startAt)} · Muddati: {fmtDate(r.dueAt)}</small></p>}
          {r.remainingDays !== null && r.remainingDays !== undefined && r.status === 'active' && (
            <p><strong>Qolgan kunlar: {r.remainingDays}</strong></p>
          )}
          {r.status === 'pending' && (
            <button type="button" className="btn danger" onClick={() => cancel(r.id)}>{t("Bekor qilish")}</button>
          )}
          {r.status === 'active' && <ExtendControl rental={r} />}
        </li>
      ))}
    </ul>
    </>
  );
}

/** Kitob javoni: sotib olingan kitoblar yog'och javonda muqovasi bilan turadi. Bosilsa "o'qish stoli" ochiladi. */
const ACTION = { audiobook: ["Tinglash", 'acc.listen'], ebook: ["O'qish", 'acc.read'], interactive: ["O'qish", 'acc.read'] };
const heightOf = (id) => 94 + ((id * 37) % 7); // 94–100%: kitoblar bir xil bo'lmasin

function Bookshelf({ books, openId, onPick = () => {}, readonly = false, label }) {
  useUiLang();
  return (
    <div className="bookcase" role="region" aria-label={label || t("Kitob javonim")}>
      {books.length === 0 && <p className="shelf-empty">{t('acc.none', "Hali sotib olingan kitob yo'q.")}</p>}
      <ul className="plain shelf">
        {books.map(({ id, book, quantity, badge }) => {
          const digital = isDigitalBook(book);
          const [label, key] = ACTION[book.format] || [];
          const action = digital ? t(key, label) : t("Qog'oz kitob");
          const prog = digital ? progressOf(book) : null;
          return (
            <li key={id} className="shelf-slot">
              {readonly ? (
                <div className="shelf-book" role="img" aria-label={`${book.title}${badge ? ` — ${badge}` : ''}`} style={{ '--h': `${heightOf(book.id)}%` }}>
                  <Cover book={book} />
                  {badge && <span className="shelf-qty" aria-hidden="true">{badge}</span>}
                  <span className="shelf-title" aria-hidden="true">{book.title}</span>
                </div>
              ) : (
              <button
                type="button" className={`shelf-book${openId === book.id ? ' out' : ''}`} aria-pressed={openId === book.id}
                aria-label={`${book.title} — ${action}${prog ? ` (${prog.detail})` : ''}`} style={{ '--h': `${heightOf(book.id)}%` }}
                onClick={() => onPick(book.id)}
              >
                <Cover book={book} />
                {digital && <span className={`shelf-tag ${book.format}`} aria-hidden="true">{book.format === 'audiobook' ? '🎧' : '📖'}</span>}
                {prog && (
                  <span className="shelf-prog" aria-hidden="true">
                    {prog.pct != null && <i style={{ width: `${prog.pct}%` }} />}
                    <b>{prog.label}</b>
                  </span>
                )}
                {quantity > 1 && <span className="shelf-qty" aria-hidden="true">×{quantity}</span>}
                <span className="shelf-title" aria-hidden="true">{book.title}</span>
              </button>
              )}
              <span className="sr-only">{book.title} · {quantity} dona</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** O'qish stoli: tanlangan kitob haqida ma'lumot va o'quvchi/pleer */
function ReadingDesk({ entry, onClose, onListChange }) {
  useUiLang();
  const { book, quantity, createdAt } = entry;
  const digital = isDigitalBook(book);
  const [lists, setLists] = useState(loadLists);
  const ref = useRef(null);
  useEffect(() => { ref.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' }); }, [book.id]);
  return (
    <section className="desk" ref={ref} aria-label={`${book.title}`}>
      <div className="desk-head">
        <div className="desk-cover"><Cover book={book} /></div>
        <div className="desk-info">
          <h3>{book.title}</h3>
          <p>{book.author}</p>
          <small>{quantity} dona · {fmtDate(createdAt)}</small>
          {digital && progressOf(book) && <small className="desk-prog">{t("Davom ettirish")}: {progressOf(book).detail}</small>}
          {!digital && <p className="desk-note">{t("Qog'oz kitob: buyurtmangiz bo'yicha yetkaziladi.")}</p>}
        </div>
        <div className="desk-actions">
          {Object.entries(LISTS).map(([k, name]) => (
            <button key={k} type="button" className={`btn soft${lists[k].includes(book.id) ? ' on' : ''}`} aria-pressed={lists[k].includes(book.id)} onClick={() => { const n = toggleList(k, book.id); setLists(n); pushList(book.id, listOf(n, book.id)); onListChange?.(); }}>{t(name)}</button>
          ))}
          <button type="button" className="btn soft" onClick={onClose}>{t("Javonga qaytarish")}</button>
        </div>
      </div>
      {digital && <DigitalReader key={book.id} book={book} autoStart />}
    </section>
  );
}

function StreakBadge() {
  useUiLang();
  const days = loadDays();
  const streak = currentStreak(days);
  if (!streak) return null;
  return (
    <p className="streak" role="status">
      <span aria-hidden="true">🔥</span> <b>{streak}</b> {t("kun ketma-ket o'qidingiz")} · {t("Shu oyda")}: <b>{daysThisMonth(days)}</b> {t("kun")}
    </p>
  );
}

function Orders() {
  useUiLang();
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  const [openId, setOpenId] = useState(null); // ochilgan kitob id si
  const [shelf, setShelf] = useState(loadShelfPrefs);
  // Kirgan foydalanuvchi: to'plamlar serverdan olinib, mahalliy bilan birlashtiriladi (mahalliylar serverga ko'tariladi)
  useEffect(() => {
    pullLists().then((s) => {
      if (!s) return;
      applyServerLists(s).up.forEach(([id, k]) => pushList(id, k));
      setShelf((x) => ({ ...x }));
    });
  }, []);
  const setShelfPref = (patch) => setShelf((s) => { const n = { ...s, ...patch }; saveShelfPrefs(n); return n; });
  useEffect(() => { api('/order/mine').then(setItems).catch((e) => setErr(e.message)); }, []);

  if (err) return <p className="err" role="alert">{err}</p>;
  if (!items) return <p className="msg" aria-busy="true">{t("Yuklanmoqda…")}</p>;

  // Faqat to'langan buyurtmalar "sotib olingan kitob" hisoblanadi. Bir kitob bir marta (dona soni qo'shiladi).
  const purchased = [];
  items.filter((o) => o.paymentStatus === 'paid' && o.status !== 'cancelled' && o.book).forEach((o) => {
    const ex = purchased.find((x) => x.book.id === o.book.id);
    if (ex) ex.quantity += o.quantity;
    else purchased.push({ id: o.id, book: o.book, quantity: o.quantity, createdAt: o.createdAt });
  });
  const picked = purchased.find((x) => x.book.id === openId) || null;
  return (
    <>
      <h2>{t('acc.purchased', t("Sotib olingan kitoblar"))}</h2>
      <StreakBadge />
      {purchased.length > 1 && (
        <div className="shelf-tools">
          <div className="seg" role="group" aria-label={t("Javon turi")}>
            {SHELF_KINDS.map(([k, name]) => (
              <button key={k} type="button" className={shelf.kind === k ? 'on' : ''} aria-pressed={shelf.kind === k} onClick={() => setShelfPref({ kind: k })}>{t(name)}</button>
            ))}
          </div>
          <div className="seg" role="group" aria-label={t("To'plam")}>
            {[['', 'Hammasi'], ...Object.entries(LISTS)].map(([k, name]) => (
              <button key={k || 'all'} type="button" className={shelf.list === k ? 'on' : ''} aria-pressed={shelf.list === k} onClick={() => setShelfPref({ list: k })}>{t(name)}</button>
            ))}
          </div>
          <label className="sort">{t("Saralash")}
            <select value={shelf.sort} onChange={(e) => setShelfPref({ sort: e.target.value })}>
              {Object.entries(SHELF_SORTS).map(([k, name]) => <option key={k} value={k}>{t(name)}</option>)}
            </select>
          </label>
        </div>
      )}
      <Bookshelf books={arrangeShelf(purchased, shelf)} openId={openId} onPick={(id) => setOpenId(openId === id ? null : id)} />
      {purchased.length > 0 && (shelf.kind || shelf.list) && arrangeShelf(purchased, shelf).length === 0 && <p className="msg">{t("Bu turda kitob yo'q.")}</p>}
      {picked && <ReadingDesk entry={picked} onClose={() => setOpenId(null)} onListChange={() => setShelf((s) => ({ ...s }))} />}
      <h2>{t('acc.history', t("Buyurtmalar tarixi"))}</h2>
      {items.length === 0 ? <p className="msg">{t("Buyurtmalar yo'q.")}</p> : (
        <ul className="plain">
          {items.map((o) => (
            <li key={o.id} className="panel">
              <div className="row">
                <strong>{o.book?.title}</strong>
                <span className={`badge ${o.paymentStatus}`}>{PAYMENT_LABEL[o.paymentStatus] ?? o.paymentStatus}</span>
              </div>
              <small>{fmtDate(o.createdAt)} · {o.quantity} dona · {ORDER_LABEL[o.status] ?? o.status}</small>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/** Faol ijarani uzaytirish so'rovi (admin tasdiqlaydi) */
function ExtendControl({ rental }) {
  const [opts, setOpts] = useState([]);
  const [optId, setOptId] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const pending = (rental.extensions || []).some((e) => e.status === 'pending');

  useEffect(() => {
    api(`/rental/options?bookId=${rental.bookId}`)
      .then((o) => { setOpts(o); setOptId(o[0]?.id ?? ''); })
      .catch(() => {});
  }, [rental.bookId]);

  if (pending) return <p className="msg">{t("Uzaytirish so'rovi kutilmoqda.")}</p>;
  if (opts.length === 0) return null;

  const submit = async () => {
    setBusy(true); setErr(''); setMsg('');
    try {
      await api(`/rental/${rental.id}/extend`, { method: 'POST', body: { optionId: Number(optId) } });
      setMsg(t("So'rov yuborildi"));
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <div className="row">
      <select aria-label={t("Uzaytirish muddati")} value={optId} onChange={(e) => setOptId(e.target.value)}>
        {opts.map((o) => <option key={o.id} value={o.id}>+{o.days} kun</option>)}
      </select>
      <button type="button" className="btn ghost" disabled={busy || !optId} onClick={submit}>{t("Uzaytirish")}</button>
      {msg && <small role="status">{msg}</small>}
      {err && <small className="err" role="alert">{err}</small>}
    </div>
  );
}

/** Foydalanuvchining o'z sharhlari: tahrirlash va o'chirish */
function MyReviews() {
  const [items, setItems] = useState(null);
  const [err, setErr] = useState('');
  const [editId, setEditId] = useState(null);
  const [draft, setDraft] = useState({ rating: 5, body: '' });

  const load = useCallback(() => api('/review/mine').then(setItems).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const save = async (id) => {
    setErr('');
    try {
      await api(`/review/${id}`, { method: 'PATCH', body: { rating: Number(draft.rating), body: draft.body.trim() || null } });
      setEditId(null);
      await load();
    } catch (e) { setErr(e.message); }
  };

  const remove = async (id) => {
    setErr('');
    try { await api(`/review/${id}`, { method: 'DELETE' }); await load(); } catch (e) { setErr(e.message); }
  };

  if (err && !items) return <p className="err" role="alert">{err}</p>;
  if (!items) return <p className="msg" aria-busy="true">{t("Yuklanmoqda…")}</p>;
  if (items.length === 0) return <p className="msg">{t("Hali sharh yozmagansiz.")}</p>;

  return (
    <>
      {err && <p className="err" role="alert">{err}</p>}
      <ul className="plain">
        {items.map((r) => (
          <li key={r.id} className="panel">
            <div className="row">
              <h3>{r.bookTitle}</h3>
              <span><StarRating value={r.rating} />{r.status === 'hidden' && <span className="badge cancelled"> {t("Yashirilgan")}</span>}</span>
            </div>
            {editId === r.id ? (
              <div className="form">
                <div className="field-row"><span className="lbl">{t("Baho")}</span><StarInput value={Number(draft.rating)} onChange={(n) => setDraft({ ...draft, rating: n })} /></div>
                <label>Sharh
                  <textarea rows={3} maxLength={2000} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
                </label>
                <div className="row">
                  <button type="button" className="btn primary" onClick={() => save(r.id)}>{t("Saqlash")}</button>
                  <button type="button" className="btn ghost" onClick={() => setEditId(null)}>{t("Bekor qilish")}</button>
                </div>
              </div>
            ) : (
              <>
                {r.body && <p>{r.body}</p>}
                <div className="row">
                  <button type="button" className="btn ghost" onClick={() => { setEditId(r.id); setDraft({ rating: r.rating, body: r.body ?? '' }); }}>{t("Tahrirlash")}</button>
                  <button type="button" className="btn danger" onClick={() => remove(r.id)}>{t("O'chirish")}</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
