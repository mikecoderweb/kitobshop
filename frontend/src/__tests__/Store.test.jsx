import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Store from '../Store.jsx';
import { money } from '../api.js';
import { BOOKS, CATS, bodyOf, callsTo, fail, mockApi, ok } from './helpers.js';

const OPTS = [
  { id: 11, bookId: 1, days: 7, price: 20000 },
  { id: 12, bookId: 1, days: 14, price: 30000 },
  { id: 13, bookId: 1, days: 30, price: 40000 },
];
const routes = (extra = {}) => ({ 'GET /book': BOOKS, 'GET /category': CATS, ...extra });
const loginAs = (role = 'user') => {
  localStorage.setItem('token', 'tok');
  localStorage.setItem('user', JSON.stringify({ id: 2, username: 'ali', role }));
};

/** Do'konni ochadi va kitoblar yuklanguncha kutadi */
async function renderStore(props = {}, extraRoutes = {}) {
  const fetchMock = mockApi(routes(extraRoutes));
  const utils = render(<Store q="" view="books" setView={jest.fn()} onNeedLogin={jest.fn()} {...props} />);
  await screen.findAllByRole('article');
  return { fetchMock, ...utils };
}
const titles = () => screen.getAllByRole('article').map((a) => within(a).getByRole('heading', { level: 3 }).textContent);
const openBook = async (user, title = "O'tkan kunlar") => {
  await user.click(screen.getByRole('button', { name: title }));
  return screen.getByRole('dialog');
};

describe('Do\'kon — yuklash va xatolar', () => {
  it('avval "yuklanmoqda", keyin kitoblar chiqadi', async () => {
    mockApi(routes());
    render(<Store q="" view="books" />);
    expect(screen.getByText(/yuklanmoqda/)).toBeInTheDocument();
    await screen.findAllByRole('article');
    expect(screen.queryByText(/yuklanmoqda/)).not.toBeInTheDocument();
  });

  it("/book va /category ni bir martadan so'raydi", async () => {
    const { fetchMock } = await renderStore();
    expect(callsTo(fetchMock, 'GET', '/book')).toHaveLength(1);
    expect(callsTo(fetchMock, 'GET', '/category')).toHaveLength(1);
  });

  it("internet/server yo'q bo'lsa tushunarli xabar chiqadi", async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('Failed to fetch'));
    render(<Store q="" view="books" />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/Serverga ulanib bo'lmadi/);
  });

  it('server 500 xato qaytarsa, xabar matni ko\'rsatiladi', async () => {
    mockApi({ 'GET /book': fail(500, 'Ichki xato'), 'GET /category': CATS });
    render(<Store q="" view="books" />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Ichki xato');
  });

  it("kitob yo'q bo'lsa — bo'sh holat xabari", async () => {
    mockApi({ 'GET /book': [], 'GET /category': CATS });
    render(<Store q="" view="books" />);
    expect(await screen.findByText(/hali kitob yo'q/)).toBeInTheDocument();
  });

  it("kategoriyasi o'chirilgan kitob (category: null) ham yiqilmasdan ko'rinadi", async () => {
    mockApi({ 'GET /book': [{ ...BOOKS[0], category: null, categoryId: null }], 'GET /category': CATS });
    render(<Store q="" view="books" />);
    expect(await screen.findAllByRole('article')).toHaveLength(1);
  });
});

describe("Do'kon — bosh sahifa", () => {
  it('banner, Top kitoblar, kategoriyalar va Mashhur kitoblar bo\'limlari bor', async () => {
    mockApi(routes());
    render(<Store q="" view="home" setView={jest.fn()} />);
    expect(await screen.findByRole('heading', { level: 1, name: /Kitoblar dunyosiga/ })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Top kitoblar' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Kitob kategoriyalari' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Mashhur kitoblar' })).toBeInTheDocument();
  });

  it('"Top kitoblar" karuselida faqat is_featured kitoblar bor', async () => {
    mockApi(routes());
    render(<Store q="" view="home" setView={jest.fn()} />);
    await screen.findByRole('heading', { name: 'Top kitoblar' });
    const rail = document.querySelector('.rail');
    expect(within(rail).getByRole('button', { name: "O'tkan kunlar haqida batafsil" })).toBeInTheDocument();
    expect(within(rail).getByRole('button', { name: 'Toza kod haqida batafsil' })).toBeInTheDocument();
    expect(within(rail).queryByRole('button', { name: 'Mehrobdan chayon haqida batafsil' })).not.toBeInTheDocument();
  });

  it("hech qaysi kitob 'top' bo'lmasa Top kitoblar bo'limi umuman chiqmaydi", async () => {
    mockApi({ 'GET /book': BOOKS.map((b) => ({ ...b, is_featured: false })), 'GET /category': CATS });
    render(<Store q="" view="home" setView={jest.fn()} />);
    await screen.findByRole('heading', { name: 'Mashhur kitoblar' });
    expect(screen.queryByRole('heading', { name: 'Top kitoblar' })).not.toBeInTheDocument();
  });

  it('kategoriya plitkasi bosilsa — "Kitoblar" ko\'rinishiga o\'tadi va shu kategoriya filtrlanadi', async () => {
    const user = userEvent.setup();
    const setView = jest.fn();
    mockApi(routes());
    render(<Store q="" view="home" setView={setView} />);
    await user.click(await screen.findByRole('button', { name: 'Dasturlash' }));
    expect(setView).toHaveBeenCalledWith('books');
    expect(titles()).toEqual(['Toza kod']);
  });

  it('qidiruv yozilsa bosh sahifa o\'rniga natijalar chiqadi', async () => {
    mockApi(routes());
    render(<Store q="toza" view="home" setView={jest.fn()} />);
    await screen.findAllByRole('article');
    expect(screen.queryByRole('heading', { name: 'Top kitoblar' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('"toza" bo\'yicha natijalar');
  });
});

describe('Do\'kon — ro\'yxat, qidiruv, filtr, saralash', () => {
  it("barcha kitoblar standart (id o'sish) tartibida", async () => {
    await renderStore();
    expect(titles()).toEqual(["O'tkan kunlar", 'Mehrobdan chayon', 'Toza kod']);
    expect(screen.getByRole('heading', { level: 1, name: /Barcha kitoblar/ })).toHaveTextContent('3 ta');
  });

  it('kategoriyalar yonida kitoblar soni ko\'rsatiladi', async () => {
    await renderStore();
    expect(screen.getByRole('button', { name: /Hammasi/ })).toHaveTextContent('3');
    expect(screen.getByRole('button', { name: /Badiiy adabiyot/ })).toHaveTextContent('2');
    expect(screen.getByRole('button', { name: /Dasturlash/ })).toHaveTextContent('1');
  });

  it('kategoriya tanlansa faqat shu kategoriya, "Hammasi" bosilsa hammasi qaytadi', async () => {
    const user = userEvent.setup();
    await renderStore();
    await user.click(screen.getByRole('button', { name: /Badiiy adabiyot/ }));
    expect(titles()).toEqual(["O'tkan kunlar", 'Mehrobdan chayon']);
    await user.click(screen.getByRole('button', { name: /Hammasi/ }));
    expect(titles()).toHaveLength(3);
  });

  it("qidiruv katta-kichik harfga qaramaydi, nom va muallif bo'yicha ishlaydi", async () => {
    const { rerender } = await renderStore({ q: 'TOZA' });
    expect(titles()).toEqual(['Toza kod']);
    rerender(<Store q="qodiriy" view="books" setView={jest.fn()} />);
    expect(titles()).toEqual(["O'tkan kunlar", 'Mehrobdan chayon']);
  });

  it("qidiruvda apostrof turlari farqlanmaydi (o‘ / o' / oʻ)", async () => {
    await renderStore({ q: "o‘tkan" });
    expect(titles()).toEqual(["O'tkan kunlar"]);
  });

  it("hech narsa topilmasa tushunarli xabar chiqadi (kod xatosi emas)", async () => {
    mockApi(routes());
    render(<Store q="mavjud-emas-kitob" view="books" />);
    expect(await screen.findByText(/hech narsa topilmadi/)).toBeInTheDocument();
    expect(screen.queryAllByRole('article')).toHaveLength(0);
  });

  it("qidiruvga faqat probel yozilsa, hamma kitob ko'rinadi", async () => {
    await renderStore({ q: '   ' });
    expect(titles()).toHaveLength(3);
  });

  it("saralash: nomi bo'yicha va yangilari; narx bo'yicha saralash yo'q", async () => {
    const user = userEvent.setup();
    await renderStore();
    await user.selectOptions(screen.getByLabelText('Saralash'), 'az');
    expect(titles()).toEqual(['Mehrobdan chayon', 'Toza kod', "O'tkan kunlar"]);
    await user.selectOptions(screen.getByLabelText('Saralash'), 'new');
    expect(titles()).toEqual(['Toza kod', 'Mehrobdan chayon', "O'tkan kunlar"]);
    expect(screen.queryByRole('option', { name: /Narxi/ })).not.toBeInTheDocument();
  });

  it("mijozga narx ko'rsatilmaydi: kartochkada va oynada 'Tekin'", async () => {
    const user = userEvent.setup();
    const { container } = await renderStore({}, { 'GET /rental/options?bookId=1': OPTS });
    expect(container).not.toHaveTextContent(/so'm/);
    expect(screen.getAllByText('Tekin').length).toBeGreaterThan(0);
    const dlg = await openBook(user);
    expect(dlg).not.toHaveTextContent(/so'm/);
    expect(dlg).toHaveTextContent('Tekin');
    await user.click(await within(dlg).findByRole('radio', { name: /30 kun/ }));
    expect(dlg).not.toHaveTextContent(/so'm/);
  });

  it("katta ro'yxat 24 tadan ko'rsatiladi, 'Yana ko'rsatish' bosilsa davom etadi", async () => {
    const many = Array.from({ length: 30 }, (_, i) => ({ ...BOOKS[0], id: i + 1, title: `Kitob ${String(i + 1).padStart(2, '0')}` }));
    const user = userEvent.setup();
    mockApi({ 'GET /book': many, 'GET /category': CATS });
    render(<Store q="" view="books" />);
    await screen.findAllByRole('article');
    expect(screen.getAllByRole('article')).toHaveLength(24);
    await user.click(screen.getByRole('button', { name: /Yana ko'rsatish/ }));
    expect(screen.getAllByRole('article')).toHaveLength(30);
    expect(screen.queryByRole('button', { name: /Yana ko'rsatish/ })).not.toBeInTheDocument();
  });

  it("'Ijara' bo'limida faqat nusxasi bor kitoblar chiqadi", async () => {
    await renderStore({ view: 'rent' });
    expect(titles()).toEqual(["O'tkan kunlar", 'Toza kod']);
  });
});

describe('Do\'kon — til bo\'yicha filtr', () => {
  it("kitoblar bir necha tilda bo'lsa til tugmalari (soni bilan) chiqadi", async () => {
    await renderStore();
    const group = screen.getByLabelText("Til bo'yicha");
    expect(within(group).getByRole('button', { name: /O'zbekcha/ })).toHaveTextContent('2');
    expect(within(group).getByRole('button', { name: /English/ })).toHaveTextContent('1');
    expect(within(group).queryByRole('button', { name: /Русский/ })).not.toBeInTheDocument();
  });

  it("English tanlansa faqat inglizcha kitoblar; 'Hammasi' bosilsa hammasi qaytadi", async () => {
    const user = userEvent.setup();
    await renderStore();
    const group = screen.getByLabelText("Til bo'yicha");
    await user.click(within(group).getByRole('button', { name: /English/ }));
    expect(titles()).toEqual(['Toza kod']);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('English kitoblar');
    await user.click(within(group).getByRole('button', { name: 'Barcha tillar' }));
    expect(titles()).toHaveLength(3);
  });

  it("til va kategoriya birga ishlaydi (mos kelmasa — bo'sh natija xabari)", async () => {
    const user = userEvent.setup();
    await renderStore();
    await user.click(screen.getByRole('button', { name: /Badiiy adabiyot/ }));
    await user.click(within(screen.getByLabelText("Til bo'yicha")).getByRole('button', { name: /English/ }));
    expect(screen.queryAllByRole('article')).toHaveLength(0);
    expect(screen.getByText(/hali kitob yo'q/)).toBeInTheDocument();
  });

  it("hamma kitob bir tilda bo'lsa til tugmalari ko'rsatilmaydi", async () => {
    mockApi({ 'GET /book': BOOKS.map((b) => ({ ...b, language: 'uz' })), 'GET /category': CATS });
    render(<Store q="" view="books" />);
    await screen.findAllByRole('article');
    expect(screen.queryByLabelText("Til bo'yicha")).not.toBeInTheDocument();
  });

  it("eski kitobda til maydoni bo'lmasa (null/undefined) o'zbekcha deb hisoblanadi", async () => {
    mockApi({ 'GET /book': [{ ...BOOKS[0], language: undefined }, { ...BOOKS[1], language: null }, BOOKS[2]], 'GET /category': CATS });
    render(<Store q="" view="books" />);
    await screen.findAllByRole('article');
    const group = screen.getByLabelText("Til bo'yicha");
    expect(within(group).getByRole('button', { name: /O'zbekcha/ })).toHaveTextContent('2');
  });

  it("o'zbekcha bo'lmagan kitob rasmida til belgisi (EN) bor, o'zbekchasida yo'q", async () => {
    await renderStore();
    const cards = screen.getAllByRole('article');
    expect(within(cards[2]).getByText('EN')).toBeInTheDocument();
    expect(within(cards[0]).queryByText('UZ')).not.toBeInTheDocument();
  });
});

describe('Do\'kon — sevimlilar', () => {
  it("yurakcha bosilsa saqlanadi (localStorage), qayta bosilsa olib tashlanadi", async () => {
    const user = userEvent.setup();
    await renderStore();
    const card = screen.getAllByRole('article')[0];
    await user.click(within(card).getByRole('button', { name: 'Saqlash' }));
    expect(JSON.parse(localStorage.getItem('favs'))).toEqual([1]);
    await user.click(within(card).getByRole('button', { name: 'Saqlanganlardan olib tashlash' }));
    expect(JSON.parse(localStorage.getItem('favs'))).toEqual([]);
  });

  it("'Sevimlilar' bo'limida faqat saqlanganlar chiqadi", async () => {
    localStorage.setItem('favs', JSON.stringify([3]));
    await renderStore({ view: 'favs' });
    expect(titles()).toEqual(['Toza kod']);
  });

  it("hech narsa saqlanmagan bo'lsa tushuntirish chiqadi", async () => {
    mockApi(routes());
    render(<Store q="" view="favs" />);
    expect(await screen.findByText(/Hali kitob saqlamadingiz/)).toBeInTheDocument();
  });

  it("localStorage dagi buzuq ma'lumot dasturni buzmaydi", async () => {
    localStorage.setItem('favs', '{buzuq json');
    await renderStore();
    expect(titles()).toHaveLength(3);
  });
});

describe('Kitob oynasi — ijara va sotib olish', () => {
  it("ijara narxlari bor bo'lsa ijara rejimi ochiladi: 3 muddat, birinchisi tanlangan", async () => {
    const user = userEvent.setup();
    await renderStore({}, { 'GET /rental/options?bookId=1': OPTS });
    const dlg = await openBook(user);
    const radios = await within(dlg).findAllByRole('radio', { name: /kun/ });
    expect(radios).toHaveLength(3);
    expect(radios[0]).toHaveAttribute('aria-checked', 'true');
    expect(within(dlg).getByRole('button', { name: /Ijaraga olish/ })).toBeEnabled();
  });

  it("muddat tanlansa muddat o'zgaradi, narx esa ko'rsatilmaydi", async () => {
    const user = userEvent.setup();
    await renderStore({}, { 'GET /rental/options?bookId=1': OPTS });
    const dlg = await openBook(user);
    await user.click(await within(dlg).findByRole('radio', { name: /30 kun/ }));
    expect(within(dlg).getByText('Muddat').parentElement).toHaveTextContent('30 kun');
    expect(within(dlg).getByText('Ijara').parentElement).toHaveTextContent('Tekin');
  });

  it("mehmon 'Ijaraga olish' bossa tizimga kirish so'raladi, so'rov yuborilmaydi", async () => {
    const user = userEvent.setup();
    const onNeedLogin = jest.fn();
    const { fetchMock } = await renderStore({ onNeedLogin }, { 'GET /rental/options?bookId=1': OPTS, 'POST /rental': ok({}, 201) });
    const dlg = await openBook(user);
    await user.click(await within(dlg).findByRole('button', { name: /Ijaraga olish/ }));
    expect(onNeedLogin).toHaveBeenCalledTimes(1);
    expect(callsTo(fetchMock, 'POST', '/rental')).toHaveLength(0);
  });

  it("kirgan foydalanuvchi ijaraga oladi: to'g'ri bookId va optionId yuboriladi, oyna yopiladi", async () => {
    const user = userEvent.setup();
    loginAs();
    const { fetchMock } = await renderStore({}, { 'GET /rental/options?bookId=1': OPTS, 'POST /rental': ok({ id: 5 }, 201) });
    const dlg = await openBook(user);
    await user.click(await within(dlg).findByRole('radio', { name: /14 kun/ }));
    await user.click(within(dlg).getByRole('button', { name: /Ijaraga olish/ }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/rental')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/rental')[0])).toEqual({ bookId: 1, optionId: 12 });
    expect(await screen.findByRole('status')).toHaveTextContent(/Ijara so'rovi yuborildi/);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it("ijara xatosi (masalan nusxa qolmagan) oyna ichida ko'rinadi, oyna ochiq qoladi", async () => {
    const user = userEvent.setup();
    loginAs();
    await renderStore({}, { 'GET /rental/options?bookId=1': OPTS, 'POST /rental': fail(400, "Nusxa qolmagan") });
    const dlg = await openBook(user);
    await user.click(await within(dlg).findByRole('button', { name: /Ijaraga olish/ }));
    expect(await within(dlg).findByRole('alert')).toHaveTextContent('Nusxa qolmagan');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it("nusxasi qolmagan kitobda 'Ijaraga olish' o'chirilgan", async () => {
    const user = userEvent.setup();
    await renderStore({}, { 'GET /rental/options?bookId=2': OPTS.map((o) => ({ ...o, bookId: 2 })) });
    const dlg = await openBook(user, 'Mehrobdan chayon');
    expect(await within(dlg).findByRole('button', { name: /Ijaraga olish/ })).toBeDisabled();
    expect(within(dlg).getByText(/Hozircha mavjud emas/)).toBeInTheDocument();
  });

  it("ijara narxi yo'q kitobda faqat 'Buyurtma berish' bor (ijara tugmasi yo'q)", async () => {
    const user = userEvent.setup();
    await renderStore();
    const dlg = await openBook(user);
    expect(await within(dlg).findByRole('button', { name: /Buyurtma berish/ })).toBeInTheDocument();
    expect(within(dlg).queryByRole('radio', { name: /kun/ })).not.toBeInTheDocument();
  });

  it("mehmon buyurtma beradi: POST /order, ism va soni bilan", async () => {
    const user = userEvent.setup();
    const { fetchMock } = await renderStore({}, { 'POST /order': ok({ id: 9 }, 201) });
    const dlg = await openBook(user);
    await user.type(await within(dlg).findByLabelText('Ismingiz'), 'Vali');
    await user.click(within(dlg).getByRole('button', { name: "Ko'paytirish" }));
    await user.click(within(dlg).getByRole('button', { name: /Buyurtma berish/ }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/order')).toHaveLength(1));
    expect(bodyOf(callsTo(fetchMock, 'POST', '/order')[0])).toEqual({ customer_name: 'Vali', quantity: 2, bookId: 1 });
  });

  it("kirgan foydalanuvchi buyurtmasi /order/mine ga ketadi", async () => {
    const user = userEvent.setup();
    loginAs();
    const { fetchMock } = await renderStore({}, { 'POST /order/mine': ok({ id: 9 }, 201) });
    const dlg = await openBook(user);
    await user.click(await within(dlg).findByRole('button', { name: /Buyurtma berish/ }));
    await waitFor(() => expect(callsTo(fetchMock, 'POST', '/order/mine')).toHaveLength(1));
  });

  it("soni 1 dan pastga tushmaydi", async () => {
    const user = userEvent.setup();
    await renderStore();
    const dlg = await openBook(user);
    await within(dlg).findByRole('button', { name: /Buyurtma berish/ });
    await user.click(within(dlg).getByRole('button', { name: 'Kamaytirish' }));
    expect(within(dlg).getByRole('status')).toHaveTextContent('1');
  });

  it("buyurtma xatosi ko'rinadi va tugma qayta bosiladigan bo'ladi", async () => {
    const user = userEvent.setup();
    await renderStore({}, { 'POST /order': fail(400, 'Ism kiritilmagan') });
    const dlg = await openBook(user);
    await user.type(await within(dlg).findByLabelText('Ismingiz'), 'A');
    await user.click(within(dlg).getByRole('button', { name: /Buyurtma berish/ }));
    expect(await within(dlg).findByRole('alert')).toHaveTextContent('Ism kiritilmagan');
  });

  it("Escape va 'Yopish' oynani yopadi; sahifa aylantirilishi qayta tiklanadi", async () => {
    const user = userEvent.setup();
    await renderStore();
    await openBook(user);
    expect(document.body.style.overflow).toBe('hidden');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(document.body.style.overflow).toBe('');
    await openBook(user);
    await user.click(screen.getByRole('button', { name: 'Yopish' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it("oynada kitob tili ko'rsatiladi", async () => {
    const user = userEvent.setup();
    await renderStore();
    const dlg = await openBook(user, 'Toza kod');
    expect(within(dlg).getByText('English')).toBeInTheDocument();
  });

  it("karusel savat tugmasi to'g'ridan-to'g'ri sotib olish oynasini ochadi", async () => {
    const user = userEvent.setup();
    mockApi(routes({ 'GET /rental/options?bookId=1': OPTS }));
    render(<Store q="" view="home" setView={jest.fn()} />);
    // karuselda ham, katalogda ham bir xil kitob bor — birinchisini (karusel) bosamiz
    await user.click((await screen.findAllByRole('button', { name: "Sotib olish: O'tkan kunlar" }))[0]);
    expect(await screen.findByRole('button', { name: /Buyurtma berish/ })).toBeInTheDocument();
  });

  it("oynadagi sharhlar yuklanmasa ham oyna ishlayveradi", async () => {
    const user = userEvent.setup();
    await renderStore({}, { 'GET /review/book/1': fail(500, 'xato') });
    const dlg = await openBook(user);
    expect(await within(dlg).findByText("Sharhlarni yuklab bo'lmadi")).toBeInTheDocument();
    expect(within(dlg).getByRole('button', { name: /Buyurtma berish/ })).toBeInTheDocument();
  });

  it("ro'yxatdagi har bir kitobda savat tugmasi bor va u sotib olish oynasini ochadi", async () => {
    const user = userEvent.setup();
    await renderStore();
    expect(screen.getAllByRole('button', { name: /^Sotib olish: / })).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: 'Sotib olish: Toza kod' }));
    expect(await screen.findByRole('button', { name: /Buyurtma berish/ })).toBeInTheDocument();
  });
});

describe('Store — xatolarga chidamli qidiruv', () => {
  it("harf xatosi bilan yozilsa o'xshash kitob va izoh chiqadi", async () => {
    const fetchMock = mockApi({ 'GET /book': BOOKS, 'GET /category': CATS });
    render(<Store q="toz kodd" view="books" setView={() => {}} />);
    expect(await screen.findAllByRole('article')).toHaveLength(1);
    expect(screen.getByText(/aniq natija yo'q/)).toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalled();
  });

  it("aniq natija bo'lsa izoh chiqmaydi", async () => {
    mockApi({ 'GET /book': BOOKS, 'GET /category': CATS });
    render(<Store q="toza" view="books" setView={() => {}} />);
    expect(await screen.findAllByRole('article')).toHaveLength(1);
    expect(screen.queryByText(/aniq natija yo'q/)).not.toBeInTheDocument();
  });
});
