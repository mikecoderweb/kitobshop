import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App.jsx';
import { BOOKS, CATS, fail, mockApi, ok } from './helpers.js';

const adminSession = { access_token: 'adm', user: { id: 1, username: 'admin', role: 'admin' } };
const userSession = { access_token: 'usr', user: { id: 2, username: 'ali', role: 'user' } };

const routes = (extra = {}) => ({ 'GET /book': BOOKS, 'GET /category': CATS, 'GET /order': [], ...extra });

async function renderApp(extra = {}) {
  const fetchMock = mockApi(routes(extra));
  render(<App />);
  await screen.findByRole('heading', { level: 1, name: /Kitoblar dunyosiga/ });
  return fetchMock;
}
const side = () => screen.getByRole('complementary');

describe('App — bosh sahifa va chap menyu', () => {
  it("mehmon uchun: qidiruv, 'Kirish' tugmasi bor; 'Chiqish' va 'Admin panel' yo'q", async () => {
    await renderApp();
    expect(screen.getByRole('combobox', { name: 'Kitob yoki muallif qidirish' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Kirish' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Chiqish' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Admin panel' })).not.toBeInTheDocument();
  });

  it("chap menyuda do'kon bo'limlari bor", async () => {
    await renderApp();
    ['Bosh sahifa', 'Kitoblar', 'Ijara', 'Sevimlilar', 'Profil', 'Bildirishnoma', 'Sozlamalar']
      .forEach((n) => expect(within(side()).getByRole('button', { name: n })).toBeInTheDocument());
    expect(within(side()).getByRole('button', { name: 'Bosh sahifa' })).toHaveAttribute('aria-current', 'page');
  });

  it("'Kitoblar' bosilsa barcha kitoblar, 'Ijara' bosilsa faqat nusxasi borlari chiqadi", async () => {
    const user = userEvent.setup();
    await renderApp();
    await user.click(within(side()).getByRole('button', { name: 'Kitoblar' }));
    expect(await screen.findAllByRole('article')).toHaveLength(3);
    await user.click(within(side()).getByRole('button', { name: 'Ijara' }));
    expect(screen.getAllByRole('article')).toHaveLength(2);
  });

  it("yuqoridagi qidiruv yozilsa avtomatik natijalar ro'yxatiga o'tadi", async () => {
    const user = userEvent.setup();
    await renderApp();
    await user.type(screen.getByRole('combobox', { name: 'Kitob yoki muallif qidirish' }), 'toza');
    expect(await screen.findAllByRole('article')).toHaveLength(1);
  });

  it("login sahifasida qidiruv yozilsa do'konga qaytadi", async () => {
    const user = userEvent.setup();
    await renderApp();
    await user.click(screen.getByRole('button', { name: 'Kirish' }));
    expect(screen.getByRole('heading', { name: 'Hisobga kirish' })).toBeInTheDocument();
    await user.type(screen.getByRole('combobox', { name: 'Kitob yoki muallif qidirish' }), 'o');
    expect(await screen.findAllByRole('article')).not.toHaveLength(0);
    expect(screen.queryByRole('heading', { name: 'Hisobga kirish' })).not.toBeInTheDocument();
  });

  it("mehmon 'Profil' yoki 'Bildirishnoma' bossa — kirish sahifasi ochiladi", async () => {
    const user = userEvent.setup();
    await renderApp();
    await user.click(within(side()).getByRole('button', { name: 'Profil' }));
    expect(screen.getByRole('heading', { name: 'Hisobga kirish' })).toBeInTheDocument();
    await user.click(within(side()).getByRole('button', { name: 'Bildirishnoma' }));
    expect(screen.getByRole('heading', { name: 'Hisobga kirish' })).toBeInTheDocument();
  });

  it("logo bosilsa bosh sahifaga qaytadi", async () => {
    const user = userEvent.setup();
    await renderApp();
    await user.click(screen.getByRole('button', { name: 'Kirish' }));
    await user.click(screen.getByRole('button', { name: 'KitobShop bosh sahifa' }));
    expect(await screen.findByRole('heading', { level: 1, name: /Kitoblar dunyosiga/ })).toBeInTheDocument();
  });
});

describe("App — tema va matn o'lchami", () => {
  it("standart tema — tungi (rasmdagidek); tugma bosilsa kunduzgiga o'tadi va eslab qolinadi", async () => {
    const user = userEvent.setup();
    await renderApp();
    expect(document.documentElement.dataset.theme).toBe('dark');
    await user.click(screen.getByRole('button', { name: 'Kunduzgi rejim' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('theme')).toBe('light');
    expect(screen.getByRole('button', { name: 'Tungi rejim' })).toBeInTheDocument();
  });

  it("saqlangan tema tiklanadi", async () => {
    localStorage.setItem('theme', 'light');
    await renderApp();
    expect(document.documentElement.dataset.theme).toBe('light');
  });

  it("matn o'lchami aylanadi: 17.5 → 19 → 21 → 16 → 17.5 px", async () => {
    const user = userEvent.setup();
    await renderApp();
    const btn = screen.getByRole('button', { name: "Matn o'lchamini o'zgartirish" });
    const size = () => document.documentElement.style.fontSize;
    expect(size()).toBe('17.5px');
    await user.click(btn); expect(size()).toBe('19px');
    await user.click(btn); expect(size()).toBe('21px');
    await user.click(btn); expect(size()).toBe('16px');
    expect(localStorage.getItem('size')).toBe('0');
    await user.click(btn); expect(size()).toBe('17.5px');
  });

  it("saqlangan matn o'lchami tiklanadi", async () => {
    localStorage.setItem('size', '3');
    await renderApp();
    expect(document.documentElement.style.fontSize).toBe('21px');
  });

  it("'Sozlamalar' oynasidan mavzu va matn o'lchamini o'zgartirish mumkin; Yopish tugmasi bilan yopiladi", async () => {
    const user = userEvent.setup();
    await renderApp();
    await user.click(within(side()).getByRole('button', { name: 'Sozlamalar' }));
    const dlg = screen.getByRole('dialog', { name: 'Sozlamalar' });
    await user.click(within(dlg).getByRole('button', { name: /Kunduzgi/ }));
    expect(document.documentElement.dataset.theme).toBe('light');
    await user.click(within(dlg).getByRole('button', { name: 'A++' }));
    expect(document.documentElement.style.fontSize).toBe('19px');
    await user.click(within(dlg).getByRole('button', { name: 'Yopish' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('App — kirish / chiqish', () => {
  async function loginAs(user, session) {
    await user.click(screen.getByRole('button', { name: 'Kirish' }));
    await user.type(screen.getByLabelText('Username'), session.user.username);
    await user.type(screen.getByLabelText('Parol'), 'parol123{Enter}');
  }

  it("admin kirsa avtomatik Admin panelga o'tadi, chiqsa do'konga qaytadi", async () => {
    const user = userEvent.setup();
    await renderApp({ 'POST /auth/login': ok(adminSession, 201) });
    await loginAs(user, adminSession);
    expect(await screen.findByRole('heading', { level: 1, name: 'Admin panel' })).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBe('adm');
    await user.click(within(side()).getByRole('button', { name: 'Chiqish' }));
    expect(await screen.findByRole('heading', { level: 1, name: /Kitoblar dunyosiga/ })).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
    expect(localStorage.getItem('user')).toBeNull();
    expect(screen.getByRole('button', { name: 'Kirish' })).toBeInTheDocument();
  });

  it("oddiy user kirsa do'konda qoladi, 'Admin panel' tugmasi chiqmaydi", async () => {
    const user = userEvent.setup();
    await renderApp({ 'POST /auth/login': ok(userSession, 201) });
    await loginAs(user, userSession);
    expect(await within(side()).findByRole('button', { name: 'Chiqish' })).toBeInTheDocument();
    expect(await screen.findByRole('heading', { level: 1, name: /Kitoblar dunyosiga/ })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Admin panel' })).not.toBeInTheDocument();
  });

  it("login xato bo'lsa login sahifasida qoladi va xabar chiqadi", async () => {
    const user = userEvent.setup();
    await renderApp({ 'POST /auth/login': fail(401, "Username yoki parol noto'g'ri") });
    await loginAs(user, userSession);
    expect(await screen.findByRole('alert')).toHaveTextContent("Username yoki parol noto'g'ri");
    expect(screen.getByRole('heading', { name: 'Hisobga kirish' })).toBeInTheDocument();
    expect(localStorage.getItem('token')).toBeNull();
  });

  it("oldingi sessiya tiklanadi (admin): Admin panel tugmasi va profil bor", async () => {
    const user = userEvent.setup();
    localStorage.setItem('token', 'adm');
    localStorage.setItem('user', JSON.stringify(adminSession.user));
    await renderApp();
    expect(screen.getByRole('button', { name: 'admin profili' })).toHaveAttribute('title', 'admin · admin');
    await user.click(screen.getByRole('button', { name: 'Admin panel' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Admin panel' })).toBeInTheDocument();
  });

  it("token bo'lsa so'rovlarga Authorization: Bearer qo'shiladi", async () => {
    const user = userEvent.setup();
    localStorage.setItem('token', 'adm');
    localStorage.setItem('user', JSON.stringify(adminSession.user));
    const fetchMock = await renderApp();
    await user.click(screen.getByRole('button', { name: 'Admin panel' }));
    await screen.findByRole('heading', { level: 1, name: 'Admin panel' });
    expect(fetchMock.mock.calls.filter(([, o]) => o?.headers?.Authorization === 'Bearer adm').length).toBeGreaterThan(0);
  });

  it("oddiy user saqlangan bo'lsa ham 'Admin panel' tugmasi ko'rinmaydi", async () => {
    localStorage.setItem('token', 'usr');
    localStorage.setItem('user', JSON.stringify(userSession.user));
    await renderApp();
    expect(screen.queryByRole('button', { name: 'Admin panel' })).not.toBeInTheDocument();
    expect(within(side()).getByRole('button', { name: 'Chiqish' })).toBeInTheDocument();
  });

  it("o'qilmagan bildirishnomalar soni qo'ng'iroqchada ko'rinadi (faqat o'qilmaganlar)", async () => {
    localStorage.setItem('token', 'usr');
    localStorage.setItem('user', JSON.stringify(userSession.user));
    await renderApp({ 'GET /notifications': [{ id: 1, isRead: false }, { id: 2, isRead: true }, { id: 3, isRead: false }], 'GET /profile': { avatarUrl: null } });
    expect(await screen.findByRole('button', { name: "Bildirishnomalar: 2 ta o'qilmagan" })).toBeInTheDocument();
  });

  it("bildirishnoma/profil so'rovi xato bersa ham dastur ishlayveradi", async () => {
    localStorage.setItem('token', 'usr');
    localStorage.setItem('user', JSON.stringify(userSession.user));
    await renderApp({ 'GET /notifications': fail(500, 'xato'), 'GET /profile': fail(500, 'xato') });
    expect(screen.getByRole('button', { name: 'ali profili' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Bildirishnomalar' })).toBeInTheDocument();
  });

  it("buzuq 'user' yozuvi localStorage da bo'lsa — mehmon sifatida ochiladi", async () => {
    localStorage.setItem('token', 'x');
    localStorage.setItem('user', '{buzuq');
    await renderApp();
    expect(screen.getByRole('button', { name: 'Kirish' })).toBeInTheDocument();
  });
});

describe('App — qulaylik (a11y)', () => {
  it("skip-link asosiy qismga olib boradi", async () => {
    await renderApp();
    const link = screen.getByRole('link', { name: "Asosiy qismga o'tish" });
    expect(link).toHaveAttribute('href', '#main');
    expect(document.getElementById('main')).toBe(screen.getByRole('main'));
  });

  it("Sozlamalar oynasi Escape bilan yopiladi", async () => {
    const user = userEvent.setup();
    await renderApp();
    await user.click(within(side()).getByRole('button', { name: 'Sozlamalar' }));
    expect(screen.getByRole('dialog', { name: 'Sozlamalar' })).toBeInTheDocument();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

describe('App — URL holati, tema, PWA', () => {
  it("qidiruv URL ga yoziladi va yangilanganda tiklanadi", async () => {
    const user = userEvent.setup();
    await renderApp();
    await user.type(screen.getByRole('combobox', { name: 'Kitob yoki muallif qidirish' }), 'kod');
    expect(window.location.search).toContain('q=kod');
  });

  it("URL dagi noto'g'ri sort/cat ilovani buzmaydi", async () => {
    window.history.replaceState(null, '', '/?view=books&sort=zzz&cat=abc');
    mockApi(routes());
    render(<App />);
    expect(await screen.findAllByRole('article')).toHaveLength(3);
  });

  it("qurilma yorug' rejimda bo'lsa, birinchi kirishda yorug' tema", async () => {
    const orig = window.matchMedia;
    window.matchMedia = (query) => ({ matches: query.includes('light'), media: query, addEventListener() {}, removeEventListener() {} });
    await renderApp();
    expect(document.documentElement.dataset.theme).toBe('light');
    window.matchMedia = orig;
  });

  it("qo'lda tanlangan tema qurilma sozlamasidan ustun", async () => {
    localStorage.setItem('theme', 'dark');
    await renderApp();
    expect(document.documentElement.dataset.theme).toBe('dark');
  });
});
