// Brauzer yorlig'i va ekran o'qigichlar uchun har bir sahifaga alohida sarlavha.
const STORE = { books: 'Kitoblar', rent: 'Ijara', favs: 'Sevimlilar', quotes: 'Iqtiboslar' };
const ACCOUNT = { dashboard: 'Hisobim', profile: 'Profil', orders: 'Xaridlarim', rentals: 'Ijaralarim', wishlist: 'Saqlanganlar', reviews: 'Sharhlarim', notifications: 'Bildirishnomalar' };
export const BASE_TITLE = "KitobShop — kitob do'koni va ijara";

/** translate — t funksiyasi (tilga qarab). Natija: "Iqtiboslar · KitobShop" yoki asosiy sarlavha */
export function pageTitle({ page, view, tab, q }, translate = (s) => s) {
  let name = '';
  if (page === 'store') name = q?.trim() ? `«${q.trim()}»` : STORE[view] ? translate(STORE[view]) : '';
  else if (page === 'account') name = translate(ACCOUNT[tab] || 'Hisobim');
  else if (page === 'admin') name = 'Admin';
  else if (page === 'login') name = translate('Kirish');
  return name ? `${name} · KitobShop` : BASE_TITLE;
}
