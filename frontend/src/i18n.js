import { useSyncExternalStore } from 'react';
import { TEXT_RU, TEXT_EN } from './i18n-text.js';

/**
 * Interfeys tili: uz (asl matn) | ru | en.
 * Tarjimasi yo'q matn o'zbekcha (fallback) holida qoladi — ya'ni t(key, 'o\'zbekcha matn').
 */
export const UI_LANGS = { uz: "O'zbekcha", ru: 'Русский', en: 'English' };

const DICT = {
  ru: {
    'nav.dashboard': 'Панель управления', 'nav.profile': 'Мой профиль', 'nav.orders': 'Мои книги', 'nav.wishlist': 'Избранное', 'nav.reviews': 'Мои отзывы',
    'nav.notifications': 'Уведомления', 'nav.home': 'Главная', 'nav.books': 'Книги',
    'nav.quotes': 'Цитаты', 'nav.deals': 'Акции', 'nav.favs': 'Избранное', 'nav.logout': 'Выйти', 'nav.settings': 'Настройки',
    'search.placeholder': 'Поиск книги или автора...', 'ui.lang': 'Язык интерфейса',
    'store.heroTitle': 'Путешествуйте по миру книг!', 'store.heroSub': 'Знания, вдохновение и новые возможности — рядом с вами',
    'store.browse': 'Смотреть книги', 'store.top': 'Топ книги', 'store.categories': 'Категории книг',
    'store.popular': 'Популярные книги', 'store.seeAll': 'Смотреть все', 'store.more': 'Показать ещё',
    'store.loading': 'Книги загружаются…', 'store.all': 'Все', 'store.lang': 'Язык:',
    'sort.rec': 'Рекомендуемые', 'sort.new': 'Новинки', 'sort.cheap': 'Сначала дешёвые', 'sort.pricey': 'Сначала дорогие', 'sort.az': 'По названию',
    'tab.rec': 'Популярные', 'tab.new': 'Новинки', 'tab.cheap': 'Дешёвые',
    'kind.all': 'Все типы', 'kind.physical': 'Печатные книги', 'kind.ebook': 'E-book (PDF)',
    'kind.audiobook': 'Аудиокниги', 'kind.interactive': 'Интерактивные книги',
    'fmt.physical': 'Печатная книга', 'fmt.ebook': 'E-book (PDF)', 'fmt.audiobook': 'Аудиокнига', 'fmt.interactive': 'Интерактивная книга',
    'dlg.category': 'Категория', 'dlg.lang': 'Язык', 'dlg.author': 'Автор', 'dlg.type': 'Тип', 'dlg.price': 'Цена',
    'dlg.favAdd': 'В избранное', 'dlg.favOn': 'В избранном', 'dlg.login': 'Войти',
    'dlg.digitalLogin': 'Чтобы читать книгу, создайте аккаунт или войдите. Одобрение администратора не требуется.',
    'dlg.startRead': 'Начать чтение', 'dlg.startListen': 'Начать прослушивание', 'dlg.loading': 'Загрузка…',
    'acc.title': 'Мой аккаунт', 'acc.purchased': 'Купленные книги', 'acc.history': 'История заказов',
    'acc.read': 'Читать', 'acc.listen': 'Слушать', 'acc.none': 'Вы ещё ничего не читали.',
  },
  en: {
    'nav.dashboard': 'Dashboard', 'nav.profile': 'My profile', 'nav.orders': 'My books', 'nav.wishlist': 'Wishlist', 'nav.reviews': 'My reviews',
    'nav.notifications': 'Notifications', 'nav.home': 'Home', 'nav.books': 'Books',
    'nav.quotes': 'Quotes', 'nav.deals': 'Deals', 'nav.favs': 'Favorites', 'nav.logout': 'Log out', 'nav.settings': 'Settings',
    'search.placeholder': 'Search for a book or author...', 'ui.lang': 'Interface language',
    'store.heroTitle': 'Travel the world of books!', 'store.heroSub': 'Knowledge, inspiration and new opportunities — with you',
    'store.browse': 'Browse books', 'store.top': 'Top books', 'store.categories': 'Book categories',
    'store.popular': 'Popular books', 'store.seeAll': 'See all', 'store.more': 'Show more',
    'store.loading': 'Loading books…', 'store.all': 'All', 'store.lang': 'Language:',
    'sort.rec': 'Recommended', 'sort.new': 'Newest', 'sort.cheap': 'Price: low to high', 'sort.pricey': 'Price: high to low', 'sort.az': 'By title',
    'tab.rec': 'Popular', 'tab.new': 'New', 'tab.cheap': 'Cheapest',
    'kind.all': 'All types', 'kind.physical': 'Print books', 'kind.ebook': 'E-book (PDF)',
    'kind.audiobook': 'Audiobooks', 'kind.interactive': 'Interactive books',
    'fmt.physical': 'Print book', 'fmt.ebook': 'E-book (PDF)', 'fmt.audiobook': 'Audiobook', 'fmt.interactive': 'Interactive book',
    'dlg.category': 'Category', 'dlg.lang': 'Language', 'dlg.author': 'Author', 'dlg.type': 'Type', 'dlg.price': 'Price',
    'dlg.favAdd': 'Add to favorites', 'dlg.favOn': 'In favorites', 'dlg.login': 'Log in',
    'dlg.digitalLogin': 'To read this book, create an account or log in. No admin approval needed.',
    'dlg.startRead': 'Start reading', 'dlg.startListen': 'Start listening', 'dlg.loading': 'Loading…',
    'acc.title': 'My account', 'acc.purchased': 'Purchased books', 'acc.history': 'Order history',
    'acc.read': 'Read', 'acc.listen': 'Listen', 'acc.none': 'You haven\'t read anything yet.',
  },
};

let current = (typeof localStorage !== 'undefined' && localStorage.getItem('ui_lang')) || 'uz';
const listeners = new Set();

export function setUiLang(code) {
  if (!UI_LANGS[code]) return;
  current = code;
  try { localStorage.setItem('ui_lang', code); } catch { /* xotira yo'q bo'lsa ham ishlaydi */ }
  if (typeof document !== 'undefined') document.documentElement.lang = code;
  listeners.forEach((f) => f());
}

export const getUiLang = () => current;

const TEXT = { ru: TEXT_RU, en: TEXT_EN };

/** Tarjima. Avval interfeys kalitlari, so'ng o'zbekcha matn jadvali, topilmasa fallback / kalitning o'zi. */
export function t(key, fallback) {
  return DICT[current]?.[key] ?? TEXT[current]?.[key] ?? fallback ?? key;
}

/** Komponent tilga qarab qayta chizilishi uchun */
export function useUiLang() {
  return useSyncExternalStore((f) => { listeners.add(f); return () => listeners.delete(f); }, () => current);
}
