import { useEffect, useState } from 'react';
import { api, auth } from './api.js';
import Store from './Store.jsx';
import Login from './Login.jsx';
import Admin from './Admin.jsx';
import Account from './Account.jsx';
import { BookStack, GrowArt } from './Art.jsx';
import { ACCOUNT_NAV, ADMIN_NAV, Bell, Icon, SideNav, STORE_NAV } from './Shell.jsx';
import { t, UI_LANGS, setUiLang, useUiLang } from './i18n.js';
import { readParams, writeParams } from './url-state.js';
import { pageTitle } from './page-title.js';
import SearchSuggest from './SearchSuggest.jsx';
import { RotatingQuote, QUOTES, quoteText } from './quotes.jsx';

const SIZES = [16, 17.5, 19, 21];

const STORE_VIEWS = ['home', 'books', 'rent', 'favs', 'quotes'];

export default function App() {
  const [page, setPage] = useState(() => {
    const p = readParams();
    if (p.get('reset')) return 'login';
    return ['profile', 'notifications'].includes(p.get('view')) && auth.user ? 'account' : 'store';
  });
  const uiLang = useUiLang();
  const [tab, setTab] = useState(() => (['profile', 'notifications'].includes(readParams().get('view')) ? readParams().get('view') : 'dashboard'));
  const [view, setView] = useState(() => (STORE_VIEWS.includes(readParams().get('view')) ? readParams().get('view') : 'home'));
  const [user, setUser] = useState(auth.user);
  const [q, setQ] = useState(() => readParams().get('q') || '');
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || (window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark'));
  const [size, setSize] = useState(() => Number(localStorage.getItem('size') ?? 1));
  const [unread, setUnread] = useState(0);
  const [avatar, setAvatar] = useState(null);
  const [avatarBad, setAvatarBad] = useState(false);
  const [settings, setSettings] = useState(false);

  useEffect(() => { writeParams({ view: view === 'home' ? '' : view, q }); }, [view, q]);
  // Foydalanuvchi o'zi tanlamagan bo'lsa, qurilma rejimiga ergashamiz
  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-color-scheme: dark)');
    if (!mq?.addEventListener) return undefined;
    const on = (e) => { if (!localStorage.getItem('theme-manual')) setTheme(e.matches ? 'dark' : 'light'); };
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);
  const chooseTheme = (v) => { localStorage.setItem('theme-manual', '1'); setTheme(v); };
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('theme', theme); }, [theme]);
  useEffect(() => { document.documentElement.style.fontSize = SIZES[size] + 'px'; localStorage.setItem('size', size); }, [size]);

  // Kirgan foydalanuvchi uchun: o'qilmagan bildirishnomalar soni va avatar
  useEffect(() => {
    if (!user) { setUnread(0); setAvatar(null); return; }
    api('/notifications').then((list) => setUnread(list.filter((n) => !n.isRead).length)).catch(() => setUnread(0));
    api('/profile').then((p) => { setAvatar(p.avatarUrl ?? null); setAvatarBad(false); }).catch(() => setAvatar(null));
  }, [user, page]);

  // Escape bilan sozlamalar oynasini yopish
  useEffect(() => {
    if (!settings) return undefined;
    const onKey = (e) => { if (e.key === 'Escape') setSettings(false); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [settings]);

  useEffect(() => {
    const onExpired = () => { setUser(null); setPage('login'); };
    window.addEventListener('auth:expired', onExpired);
    return () => window.removeEventListener('auth:expired', onExpired);
  }, []);

  const go = (p, t = 'dashboard') => { setPage(p); setTab(t); };
  useEffect(() => { document.title = pageTitle({ page, view, tab, q }, t); }, [page, view, tab, q, uiLang]);
  const goStore = (v = 'home') => { setView(v); go('store'); };
  const logout = () => { auth.clear(); setUser(null); goStore('home'); };
  const onLogin = (u) => { setUser(u); if (u.role === 'admin') go('admin'); else goStore('home'); };

  const [openBook, setOpenBook] = useState(null);
  const pickSuggestion = (b) => { setQ(''); setView('books'); go('store'); setOpenBook({ id: b.id, n: Date.now() }); };
  const onSearch = (v) => { setQ(v); if (page !== 'store') { setView('books'); go('store'); } else if (v && view === 'home') setView('books'); };

  const pickStore = (key) => {
    if (key === 'profile') return user ? go('account', 'profile') : go('login');
    if (key === 'notifications') return user ? go('account', 'notifications') : go('login');
    if (key === 'settings') return setSettings(true);
    if (key !== 'books') setQ('');
    return goStore(key);
  };

  const initial = (user?.username ?? '?')[0].toUpperCase();
  const storeTab = page === 'store' ? view : null;

  let nav;
  if (page === 'admin' && user?.role === 'admin') {
    nav = {
      items: ADMIN_NAV, tab, onPick: setTab, title: t("Admin menyu"),
      promo: (
        <div className="promo"><strong>{t("Do'koningizni")}<br />{t("boshqaring")}</strong><small>{t("Biznesingizni o'stiring 🚀")}</small><GrowArt /></div>
      ),
    };
  } else if (page === 'account' && user) {
    nav = {
      items: ACCOUNT_NAV, tab, onPick: setTab, title: t("Hisob menyusi"), unread,
      promo: (
        <div className="promo"><strong>{t("Ko'proq o'qing,")}<br />{t("ko'proq biling")}</strong><small><RotatingQuote /></small><BookStack /></div>
      ),
    };
  } else {
    nav = {
      items: STORE_NAV, tab: page === 'store' ? storeTab : null, onPick: pickStore, title: t("Asosiy menyu"), unread,
      promo: (
        <div className="promo">
          <strong>{t("Kitob o'qing —")}<br />bilim oling!</strong><small>{t("Yangi kitoblar siz uchun")}</small>
          <button type="button" className="promo-go" aria-label={t("Kitoblarni ko'rish")} onClick={() => goStore('books')}><Icon name="arrow" size={18} /></button>
          <BookStack />
        </div>
      ),
    };
  }

  return (
    <div className="app">
      <a className="skip-link" href="#main">{t("Asosiy qismga o'tish")}</a>
      <SideNav {...nav} onLogout={user ? logout : undefined} onBrand={() => goStore('home')} />
      <div className="main-col">
        <header className="top">
          <SearchSuggest
            value={q} onChange={onSearch} onPick={pickSuggestion}
            placeholder={t('search.placeholder', t("Kitob nomi yoki muallif qidirish…"))} ariaLabel={t("Kitob yoki muallif qidirish")}
          />
          <nav className="top-actions">
            <button className="icon-btn aa" onClick={() => setSize((size + 1) % SIZES.length)} aria-label={t("Matn o'lchamini o'zgartirish")} title={t("Matn o'lchami")}>
              Aa
            </button>
            <span className="vsep" aria-hidden="true" />
            <select className="ui-lang" value={uiLang} onChange={(e) => setUiLang(e.target.value)} aria-label={t('ui.lang', t("Interfeys tili"))} title={t('ui.lang', t("Interfeys tili"))}>
              {Object.entries(UI_LANGS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
            <button className="icon-btn" onClick={() => chooseTheme(theme === 'dark' ? 'light' : 'dark')} aria-label={theme === 'dark' ? t("Kunduzgi rejim") : t("Tungi rejim")} title={theme === 'dark' ? t("Kunduzgi rejim") : t("Tungi rejim")}>
              <Icon name={theme === 'dark' ? 'moon' : 'sun'} size={22} />
            </button>
            {user && (
              <button
                className="icon-btn bell" onClick={() => go('account', 'notifications')}
                aria-label={unread ? `Bildirishnomalar: ${unread} ta o'qilmagan` : t("Bildirishnomalar")}
              >
                <Bell />
                {unread > 0 && <span className="count">{unread}</span>}
              </button>
            )}
            {user?.role === 'admin' && (
              <button className="btn soft" onClick={() => go('admin')}><Icon name="settings" size={16} /> {t("Admin panel")}</button>
            )}
            {user ? (
              <button className="user-chip" onClick={() => go('account')} title={`${user.username} · ${user.role}`} aria-label={`${user.username} profili`}>
                <span className="avatar-btn">{avatar && !avatarBad ? <img src={avatar} alt="" onError={() => setAvatarBad(true)} /> : initial}</span>
                <span className="uname">{user.username}</span>
                <Icon name="chevd" size={16} />
              </button>
            ) : (
              <button className="btn primary" onClick={() => go('login')}>{t("Kirish")}</button>
            )}
          </nav>
        </header>

        <main id="main" tabIndex={-1}>
          {page === 'store' && <Store q={q} openBook={openBook} view={view} setView={setView} onNeedLogin={() => go('login')} />}
          {page === 'login' && <Login onLogin={onLogin} />}
          {page === 'account' && (user ? <Account tab={tab} setTab={setTab} embedded /> : <Login onLogin={onLogin} />)}
          {page === 'admin' && (user?.role === 'admin' ? <Admin tab={tab} setTab={setTab} embedded /> : <p className="msg">{t("Bu sahifa faqat admin uchun.")}</p>)}
        </main>
      </div>

      {settings && (
        <div className="overlay" onClick={() => setSettings(false)}>
          <div className="dialog small" role="dialog" aria-modal="true" aria-label={t("Sozlamalar")} onClick={(e) => e.stopPropagation()}>
            <button className="x" onClick={() => setSettings(false)} aria-label={t("Yopish")}><Icon name="x" size={20} /></button>
            <h2>{t("Sozlamalar")}</h2>
            <div className="set-row"><span>{t("Mavzu")}</span>
              <div className="seg">
                <button className={theme === 'light' ? 'on' : ''} onClick={() => chooseTheme('light')}><Icon name="sun" size={16} /> {t("Kunduzgi")}</button>
                <button className={theme === 'dark' ? 'on' : ''} onClick={() => chooseTheme('dark')}><Icon name="moon" size={16} /> {t("Tungi")}</button>
              </div>
            </div>
            <div className="set-row"><span>{t("Matn o'lchami")}</span>
              <div className="seg">
                {['A', 'A+', 'A++', 'A+++'].map((l, i) => <button key={l} className={size === i ? 'on' : ''} onClick={() => setSize(i)}>{l}</button>)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
