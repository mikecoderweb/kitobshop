import { useSyncExternalStore } from 'react';
import { TEXT_RU, TEXT_EN } from './i18n-text.js';

/**
 * Interfeys tili: uz (asl matn) | ru | en.
 * Tarjimasi yo'q matn o'zbekcha (fallback) holida qoladi — ya'ni t(key, 'o\'zbekcha matn').
 */
export const UI_LANGS = { uz: "O'zbekcha", ru: 'Русский', en: 'English' };

const DICT = {
  ru: {
    'nav.dashboard': 'Панель управления', 'nav.profile': 'Мой профиль', 'nav.orders': 'Мои покупки',
    'nav.rentals': 'Мои аренды', 'nav.wishlist': 'Избранное', 'nav.reviews': 'Мои отзывы',
    'nav.notifications': 'Уведомления', 'nav.home': 'Главная', 'nav.books': 'Книги', 'nav.rent': 'Аренда',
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
    'dlg.category': 'Категория', 'dlg.lang': 'Язык', 'dlg.author': 'Автор', 'dlg.type': 'Тип',
    'dlg.copies': 'Экземпляров для аренды', 'dlg.price': 'Цена', 'dlg.name': 'Ваше имя', 'dlg.qty': 'Количество',
    'dlg.total': 'Итого:', 'dlg.rent': 'Аренда', 'dlg.buy': 'Купить', 'dlg.order': 'Оформить заказ',
    'dlg.favAdd': 'В избранное', 'dlg.favOn': 'В избранном', 'dlg.login': 'Войти',
    'dlg.digitalLogin': 'Чтобы купить электронную книгу, войдите в аккаунт.',
    'dlg.pdfHint': 'После покупки вы сможете читать PDF прямо здесь.', 'dlg.audioHint': 'После покупки вы сможете слушать аудио здесь.',
    'dlg.pending': 'Заказ принят. Книга откроется после подтверждения оплаты.', 'dlg.waitPay': 'Ожидание оплаты',
    'dlg.startRead': 'Начать чтение', 'dlg.startListen': 'Начать прослушивание', 'dlg.loading': 'Загрузка…',
    'acc.title': 'Мой аккаунт', 'acc.purchased': 'Купленные книги', 'acc.history': 'История заказов',
    'acc.read': 'Читать', 'acc.listen': 'Слушать', 'acc.none': 'Пока нет купленных книг.',
  },
  en: {
    'nav.dashboard': 'Dashboard', 'nav.profile': 'My profile', 'nav.orders': 'My purchases',
    'nav.rentals': 'My rentals', 'nav.wishlist': 'Wishlist', 'nav.reviews': 'My reviews',
    'nav.notifications': 'Notifications', 'nav.home': 'Home', 'nav.books': 'Books', 'nav.rent': 'Rent',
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
    'dlg.category': 'Category', 'dlg.lang': 'Language', 'dlg.author': 'Author', 'dlg.type': 'Type',
    'dlg.copies': 'Copies for rent', 'dlg.price': 'Price', 'dlg.name': 'Your name', 'dlg.qty': 'Quantity',
    'dlg.total': 'Total:', 'dlg.rent': 'Rent', 'dlg.buy': 'Buy', 'dlg.order': 'Place order',
    'dlg.favAdd': 'Add to favorites', 'dlg.favOn': 'In favorites', 'dlg.login': 'Log in',
    'dlg.digitalLogin': 'Log in to buy this digital book.',
    'dlg.pdfHint': 'After purchase you can read the PDF right here.', 'dlg.audioHint': 'After purchase you can listen to the audio right here.',
    'dlg.pending': 'Order received. The book opens once payment is confirmed.', 'dlg.waitPay': 'Awaiting payment',
    'dlg.startRead': 'Start reading', 'dlg.startListen': 'Start listening', 'dlg.loading': 'Loading…',
    'acc.title': 'My account', 'acc.purchased': 'Purchased books', 'acc.history': 'Order history',
    'acc.read': 'Read', 'acc.listen': 'Listen', 'acc.none': 'No purchased books yet.',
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
