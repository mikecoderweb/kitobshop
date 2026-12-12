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
    const { container } = await renderStore();
    expect(container).not.toHaveTextContent(/so'm/);
    expect(screen.getAllByText('Tekin').length).toBeGreaterThan(0);
    const dlg = await openBook(user);
    expect(dlg).not.toHaveTextContent(/so'm/);
    expect(dlg).toHaveTextContent('Tekin');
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

describe("Kitob oynasi — akkaunt ochib o'qish", () => {
  it("mehmon: ijara/sotib olish yo'q, 'akkaunt ochib o'qish' taklifi bor, kirish bosilsa onNeedLogin", async () => {
    const user = userEvent.setup();
    const onNeedLogin = jest.fn();
    await renderStore({ onNeedLogin });
    const dlg = await openBook(user);
    expect(dlg).not.toHaveTextContent(/ijara|sotib|buyurtma/i);
    await user.click(within(dlg).getByRole('button', { name: /Akkaunt ochib, o'qish/ }));
    expect(onNeedLogin).toHaveBeenCalled();
  });

  it("kirgan foydalanuvchi: admin tasdig'isiz o'quvchi ochiladi (buyurtma so'ralmaydi)", async () => {
    loginAs();
    const user = userEvent.setup();
    const { fetchMock } = await renderStore({}, { 'GET /book/1/access': { format: 'ebook', hasFile: true, owned: true, listed: true } });
    const dlg = await openBook(user);
    await waitFor(() => expect(callsTo(fetchMock, 'GET', '/book/1/access')).toHaveLength(1));
    expect(within(dlg).queryByRole('button', { name: /Akkaunt ochib/ })).not.toBeInTheDocument();
    expect(callsTo(fetchMock, 'POST', '/order/mine')).toHaveLength(0);
    expect(callsTo(fetchMock, 'POST', '/rental')).toHaveLength(0);
  });

  it("kartochkada savat emas, 'O'qish' tugmasi bor va u oynani ochadi", async () => {
    const user = userEvent.setup();
    await renderStore();
    expect(screen.queryByRole('button', { name: /^Sotib olish: / })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^O'qish: / })).toHaveLength(3);
    await user.click(screen.getByRole('button', { name: "O'qish: Toza kod" }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();
  });

  it("qog'oz kitoblar do'konda ko'rinmaydi", async () => {
    mockApi(routes({ 'GET /book': [...BOOKS, { ...BOOKS[0], id: 9, title: 'Qogoz kitob', format: 'physical', contentFile: null }] }));
    render(<Store q="" view="books" />);
    await screen.findAllByRole('article');
    expect(screen.queryByText('Qogoz kitob')).not.toBeInTheDocument();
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

  it("oynadagi sharhlar yuklanmasa ham oyna ishlayveradi", async () => {
    const user = userEvent.setup();
    await renderStore({}, { 'GET /review/book/1': fail(500, 'xato') });
    const dlg = await openBook(user);
    expect(await within(dlg).findByText("Sharhlarni yuklab bo'lmadi")).toBeInTheDocument();
    expect(within(dlg).getByRole('button', { name: /Akkaunt ochib/ })).toBeInTheDocument();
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
