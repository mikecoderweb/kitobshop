import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import SearchSuggest from '../SearchSuggest.jsx';
import { resetBooksCache } from '../books-cache.js';
import { BOOKS, callsTo, fail, mockApi } from './helpers.js';

function Host({ onPick }) {
  const [v, setV] = useState('');
  return <SearchSuggest value={v} onChange={setV} onPick={onPick} placeholder="qidiruv" ariaLabel="Qidiruv" />;
}

beforeEach(() => resetBooksCache());

describe('<SearchSuggest>', () => {
  it("kitoblar faqat fokus bo'lganda yuklanadi; 2 harfdan keyin takliflar chiqadi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({ 'GET /book': BOOKS });
    render(<Host onPick={() => {}} />);
    expect(callsTo(fetchMock, 'GET', '/book')).toHaveLength(0);
    const input = screen.getByRole('combobox', { name: 'Qidiruv' });
    await user.click(input);
    await waitFor(() => expect(callsTo(fetchMock, 'GET', '/book')).toHaveLength(1));
    await user.type(input, 'o');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await user.type(input, "'tk");
    const list = await screen.findByRole('listbox');
    expect(list).toHaveTextContent("O'tkan kunlar");
  });

  it("klaviatura: pastga, Enter bilan tanlaydi; Escape yopadi", async () => {
    const user = userEvent.setup();
    const onPick = jest.fn();
    mockApi({ 'GET /book': BOOKS });
    render(<Host onPick={onPick} />);
    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.type(input, 'qodiriy');
    await screen.findByRole('listbox');
    await user.keyboard('{ArrowDown}');
    expect(input).toHaveAttribute('aria-activedescendant');
    await user.keyboard('{Enter}');
    expect(onPick).toHaveBeenCalledTimes(1);
    expect(onPick.mock.calls[0][0].author).toBe('Abdulla Qodiriy');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it("Escape ro'yxatni yopadi; sichqoncha bilan bosish tanlaydi", async () => {
    const user = userEvent.setup();
    const onPick = jest.fn();
    mockApi({ 'GET /book': BOOKS });
    render(<Host onPick={onPick} />);
    const input = screen.getByRole('combobox');
    await user.click(input);
    await user.type(input, 'toza');
    await screen.findByRole('listbox');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await user.click(input);
    await user.click(await screen.findByRole('button', { name: /Toza kod/ }));
    expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ title: 'Toza kod' }));
  });

  it("server xatosida yiqilmaydi, taklif chiqmaydi", async () => {
    const user = userEvent.setup();
    mockApi({ 'GET /book': fail(500, 'xato') });
    render(<Host onPick={() => {}} />);
    await user.click(screen.getByRole('combobox'));
    await user.type(screen.getByRole('combobox'), 'kitob');
    await waitFor(() => expect(screen.queryByRole('listbox')).not.toBeInTheDocument());
  });
});
