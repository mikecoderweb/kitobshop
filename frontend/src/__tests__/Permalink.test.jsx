import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Store from '../Store.jsx';
import { BOOKS, CATS, mockApi } from './helpers.js';

const routes = { 'GET /book': BOOKS, 'GET /category': CATS, 'GET /rental/options?bookId=3': [], 'GET /review/book/3': { items: [], count: 0, average: null } };

describe("Kitobga havola (?book=ID)", () => {
  it("havola orqali kelganda kitob oynasi darrov ochiladi", async () => {
    window.history.replaceState(null, '', '/?book=3');
    mockApi(routes);
    render(<Store q="" view="books" />);
    expect(await screen.findByRole('heading', { name: 'Toza kod', level: 2 })).toBeInTheDocument();
  });

  it("mavjud bo'lmagan id e'tiborsiz qoldiriladi", async () => {
    window.history.replaceState(null, '', '/?book=99999');
    mockApi(routes);
    render(<Store q="" view="books" />);
    await screen.findAllByRole('article');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it("oyna ochilganda URL ga id yoziladi, yopilganda olib tashlanadi; 'Ulashish' havolani nusxalaydi", async () => {
    const user = userEvent.setup();
    const writeText = jest.fn().mockResolvedValue();
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    mockApi({ ...routes, 'GET /rental/options?bookId=1': [], 'GET /review/book/1': { items: [], count: 0, average: null } });
    render(<Store q="" view="books" />);
    await user.click(await screen.findByRole('button', { name: "O'tkan kunlar" }));
    await waitFor(() => expect(window.location.search).toContain('book=1'));
    await user.click(screen.getByRole('button', { name: /Ulashish/ }));
    expect(writeText).toHaveBeenCalledWith(expect.stringMatching(/\/\?book=1$/));
    expect(await screen.findByRole('button', { name: /Havola nusxalandi/ })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Yopish' }));
    await waitFor(() => expect(window.location.search).not.toContain('book='));
  });
});
