import { BASE_TITLE, pageTitle } from '../page-title.js';

describe('pageTitle', () => {
  it("bosh sahifa asosiy sarlavhani saqlaydi", () => {
    expect(pageTitle({ page: 'store', view: 'home' })).toBe(BASE_TITLE);
  });
  it("bo'limlar nomi bilan", () => {
    expect(pageTitle({ page: 'store', view: 'quotes' })).toBe('Iqtiboslar · KitobShop');
    expect(pageTitle({ page: 'account', tab: 'orders' })).toBe('Mening kitoblarim · KitobShop');
    expect(pageTitle({ page: 'admin' })).toBe('Admin · KitobShop');
    expect(pageTitle({ page: 'login' })).toBe('Kirish · KitobShop');
  });
  it("qidiruv sarlavhada ko'rinadi va tarjima funksiyasi ishlatiladi", () => {
    expect(pageTitle({ page: 'store', view: 'books', q: '  dune ' })).toBe('«dune» · KitobShop');
    expect(pageTitle({ page: 'store', view: 'favs' }, (s) => `T(${s})`)).toBe('T(Sevimlilar) · KitobShop');
    expect(pageTitle({ page: 'account', tab: 'nomalum' })).toBe('Hisobim · KitobShop');
  });
});
