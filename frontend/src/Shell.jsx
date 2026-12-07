import { t, useUiLang } from './i18n.js';
/** KitobShop logotipi: ochiq kitob (binafsha gradient) */
export const BookMark = ({ size = 34 }) => (
  <svg width={size} height={size * 0.86} viewBox="0 0 44 38" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="bm-a" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stopColor="#a78bff" />
        <stop offset="1" stopColor="#6b46f5" />
      </linearGradient>
      <linearGradient id="bm-b" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="#8f6bff" />
        <stop offset="1" stopColor="#5b3df5" />
      </linearGradient>
    </defs>
    <path d="M22 6C17 2.2 9.5 1.2 1.5 2.6v28.2c8-1.4 15.5-.4 20.5 3.4z" fill="url(#bm-a)" />
    <path d="M22 6c5-3.8 12.5-4.8 20.5-3.4v28.2c-8-1.4-15.5-.4-20.5 3.4z" fill="url(#bm-b)" />
    <path d="M22 6v28.2" stroke="#fff" strokeOpacity=".55" strokeWidth="1.4" />
    <path d="M7 9.5c4-.6 8 .1 11.5 1.9M7 15c4-.6 8 .1 11.5 1.9" stroke="#fff" strokeOpacity=".35" strokeWidth="1.3" fill="none" strokeLinecap="round" />
  </svg>
);

const ICONS = {
  home: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
  bag: '<path d="M5 8h14l-1 13H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  cal: '<rect x="3" y="4" width="18" height="17" rx="3"/><path d="M3 10h18M8 2v4M16 2v4M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/>',
  heart: '<path d="M12 21s-7-4.5-9.5-9A5 5 0 0 1 12 6a5 5 0 0 1 9.5 6c-2.5 4.5-9.5 9-9.5 9z"/>',
  star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
  bell: '<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
  book: '<path d="M2 4h6a4 4 0 0 1 4 4v13a3 3 0 0 0-3-3H2z"/><path d="M22 4h-6a4 4 0 0 0-4 4v13a3 3 0 0 1 3-3h7z"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  tag: '<path d="M3 12V4a1 1 0 0 1 1-1h8l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.3"/>',
  list: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.7-3.5 3.5-5.5 7-5.5s6.3 2 7 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M22 20c-.4-2.2-1.8-3.9-4-4.7"/>',
  mega: '<path d="M3 10v4h4l8 4V6L7 10z"/><path d="M19 9a4 4 0 0 1 0 6"/>',
  chart: '<path d="M5 21V12M12 21V4M19 21v-6"/>',
  box: '<path d="M21 8l-9-5-9 5v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  cart: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6"/>',
  chevd: '<path d="M6 9l6 6 6-6"/>',
  chevr: '<path d="M9 6l6 6-6 6"/>',
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  bookmark: '<path d="M6 3h12a1 1 0 0 1 1 1v17l-7-4-7 4V4a1 1 0 0 1 1-1z"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  check: '<path d="M5 12l5 5 9-10"/>',
  x: '<path d="M6 6l12 12M18 6L6 18"/>',
  brain: '<path d="M9.5 4A3 3 0 0 0 6.6 6.2 3 3 0 0 0 4.5 11a3 3 0 0 0 1.4 4.6A3.2 3.2 0 0 0 12 17V5.5A2.5 2.5 0 0 0 9.5 4z"/><path d="M14.5 4a3 3 0 0 1 2.9 2.2 3 3 0 0 1 2.1 4.8 3 3 0 0 1-1.4 4.6A3.2 3.2 0 0 1 12 17"/>',
  cap: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5"/>',
  bars: '<path d="M5 21V12M12 21V4M19 21v-6"/>',
  pulse: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  code: '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
  palette: '<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.5-2.2-.6-1.3.2-2.8 1.7-2.8H18a3 3 0 0 0 3-3C21 6.5 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="15" cy="7.5" r="1"/>',
  plane: '<path d="M21 3L3 11l7 3 3 7z"/><path d="M10 14l11-11"/>',
  landmark: '<path d="M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10l10-7 10 7z"/>',
  smile: '<circle cx="12" cy="12" r="9"/><path d="M8 14a5 5 0 0 0 8 0M9 9.5h.01M15 9.5h.01"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-7-1 2-2 3-3 3 0-4-1-7-4-9 0 5-4 7-4 12 0 4 3 8 7 8z"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 17l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  history: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
  crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/>',
  trend: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  quote: '<path d="M7 7h4v5a4 4 0 0 1-4 4"/><path d="M15 7h4v5a4 4 0 0 1-4 4"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>',
  image: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="1.5"/><path d="M21 16l-5-5-9 9"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
};

export function Icon({ name, size = 18, className = '' }) {
  return (
    <svg className={`ico ${className}`.trim()} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"
      dangerouslySetInnerHTML={{ __html: ICONS[name] || '' }} />
  );
}

export const ACCOUNT_NAV = [
  ['dashboard', 'Boshqaruv paneli', 'home'],
  ['profile', 'Mening profilim', 'user'],
  ['orders', 'Xaridlarim', 'bag'],
  ['rentals', 'Ijaralarim', 'cal'],
  ['wishlist', 'Saqlanganlar', 'heart'],
  ['reviews', 'Sharhlarim', 'star'],
  ['notifications', 'Bildirishnomalar', 'bell'],
];

export const ADMIN_NAV = [
  ['dashboard', 'Boshqaruv paneli', 'home'],
  ['requests', "So'rovlar", 'bell'],
  ['book', 'Kitoblar', 'box'],
  ['import', 'Import', 'plus'],
  ['category', 'Kategoriyalar', 'tag'],
  ['order', 'Buyurtmalar', 'list'],
  ['rentals', 'Ijaralar', 'cal'],
  ['options', 'Ijara narxlari', 'clock'],
  ['users', 'Foydalanuvchilar', 'users'],
  ['reviews', 'Sharhlar', 'star'],
  ['announce', "E'lonlar", 'bell'],
  ['stats', 'Statistika', 'chart'],
];

export const STORE_NAV = [
  ['home', 'Bosh sahifa', 'home'],
  ['books', 'Kitoblar', 'book'],
  ['rent', 'Ijara', 'cal'],
  ['favs', 'Sevimlilar', 'heart'],
  ['quotes', 'Iqtiboslar', 'quote'],
  ['profile', 'Profil', 'user'],
  ['notifications', 'Bildirishnoma', 'bell'],
  ['settings', 'Sozlamalar', 'settings'],
];

/** Chap menyu: bo'limlar ro'yxati, faol bo'lim belgilanadi; pastda — chiqish va reklama kartochkasi */
export function SideNav({ items, tab, onPick, title, unread = 0, onLogout, promo, onBrand }) {
  useUiLang();
  return (
    <aside className="side-nav" aria-label={title}>
      <button type="button" className="side-brand" onClick={onBrand} aria-label="KitobShop bosh sahifa">
        <BookMark size={38} /><span>{t("Kitob")}<b>Shop</b></span>
      </button>
      <nav>
        {items.map(([key, label, icon]) => (
          <button
            key={key} type="button"
            className={`side-item${tab === key ? ' on' : ''}`}
            aria-current={tab === key ? 'page' : undefined}
            onClick={() => onPick(key)}
          >
            <Icon name={icon} size={20} />
            <span>{t(`nav.${key}`, label)}</span>
            {key === 'notifications' && unread > 0 && <b className="count">{unread}</b>}
          </button>
        ))}
        {onLogout && (
          <button type="button" className="side-item" onClick={onLogout}>
            <Icon name="logout" size={20} /><span>{t('nav.logout', t("Chiqish"))}</span>
          </button>
        )}
      </nav>
      {promo}
    </aside>
  );
}

export const Bell = () => <Icon name="bell" size={20} />;
