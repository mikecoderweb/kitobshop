import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Store from '../Store.jsx';
import { BOOKS, CATS, callsTo, fail, mockApi } from './helpers.js';

const login = () => { localStorage.setItem('token', 't'); localStorage.setItem('user', JSON.stringify({ id: 2, username: 'ali', role: 'user' })); };
const routes = {
  'GET /book': BOOKS, 'GET /category': CATS,
  'GET /wishlist': [{ id: 1, bookId: 1 }],
  'POST /wishlist/3': { id: 2, bookId: 3 },
  'DELETE /wishlist/1': { removed: true },
};

describe('Sevimlilar — serverdagi ro\'yxat bilan bir xil', () => {
  afterEach(() => localStorage.clear());

  it("kirgan foydalanuvchi: mehmon tanlaganlari serverga ko'chadi, olib tashlash ham serverga ketadi", async () => {
    login();
    localStorage.setItem('favs', '[3]');
    const fetchMock = mockApi(routes);
    render(<Store view="favs" />);
    await waitFor(() => expect(screen.getAllByRole('article')).toHaveLength(2));
    expect(callsTo(fetchMock, 'POST', '/wishlist/3')).toHaveLength(1);
    expect(localStorage.getItem('favs')).toBe('[]');

    await userEvent.setup().click(screen.getAllByRole('button', { name: 'Saqlanganlardan olib tashlash' })[0]);
    await waitFor(() => expect(callsTo(fetchMock, 'DELETE', '/wishlist/1')).toHaveLength(1));
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });

  it("server rad etsa o'zgarish qaytariladi", async () => {
    login();
    mockApi({ ...routes, 'DELETE /wishlist/1': fail(500, 'Server xatosi') });
    render(<Store view="favs" />);
    await userEvent.setup().click(await screen.findByRole('button', { name: 'Saqlanganlardan olib tashlash' }));
    expect(await screen.findByText('Server xatosi')).toBeInTheDocument();
    expect(screen.getAllByRole('article')).toHaveLength(1);
  });
});
