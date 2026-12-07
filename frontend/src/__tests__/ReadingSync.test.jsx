import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Notes from '../Notes.jsx';
import { newerProgress, pushProgress } from '../reading-sync.js';
import { addNote, loadNotes } from '../notes.js';
import { bodyOf, callsTo, fail, mockApi, ok } from './helpers.js';

beforeEach(() => { localStorage.setItem('token', 't'); });

describe('newerProgress', () => {
  it("faqat mahalliydan yangi serverdagi joyni qaytaradi", () => {
    const server = { page: 9, time: 120, dur: 900, updatedAt: '2026-12-07T10:00:00Z' };
    expect(newerProgress(server, 0)).toEqual({ page: 9, time: 120, dur: 900 });
    expect(newerProgress(server, new Date('2026-12-07T11:00:00Z').getTime())).toBeNull();
    expect(newerProgress(null, 0)).toBeNull();
    expect(newerProgress({ page: 1 }, 0)).toBeNull();
  });
});

describe('pushProgress', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it("ketma-ket o'zgarishlarni bitta so'rovga birlashtiradi (oxirgisini)", () => {
    const fetchMock = mockApi({ 'PUT /reading/5/progress': ok({}) });
    pushProgress(5, { page: 2, time: 10.7, dur: 100 }, 1000);
    pushProgress(5, { page: 3, time: 20.2, dur: 100 }, 1000);
    expect(callsTo(fetchMock, 'PUT', '/reading/5/progress')).toHaveLength(0);
    act(() => { jest.advanceTimersByTime(1000); });
    const calls = callsTo(fetchMock, 'PUT', '/reading/5/progress');
    expect(calls).toHaveLength(1);
    expect(bodyOf(calls[0])).toEqual({ page: 3, time: 20, dur: 100 });
  });

  it("tizimga kirmagan bo'lsa hech narsa yubormaydi", () => {
    localStorage.removeItem('token');
    const fetchMock = mockApi({});
    pushProgress(6, { page: 2 }, 10);
    act(() => { jest.advanceTimersByTime(50); });
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('<Notes> — server bilan', () => {
  it("serverdagi qaydlarni ko'rsatadi va mahalliy qaydlarni serverga ko'chiradi", async () => {
    addNote(7, { pos: 30, text: 'eski mahalliy' });
    const fetchMock = mockApi({
      'GET /reading/7': { notes: [{ id: 11, pos: 10, text: 'serverdagi' }], progress: null },
      'POST /reading/7/notes': ok({ id: 12, pos: 30, text: 'eski mahalliy' }, 201),
    });
    render(<Notes bookId={7} kind="time" />);
    expect(await screen.findByText('serverdagi')).toBeInTheDocument();
    expect(screen.getByText('eski mahalliy')).toBeInTheDocument();
    expect(bodyOf(callsTo(fetchMock, 'POST', '/reading/7/notes')[0])).toEqual({ pos: 30, text: 'eski mahalliy' });
    expect(loadNotes(7)).toEqual([]); // ko'chirilgach mahalliy nusxa o'chadi
  });

  it("yangi qayd serverga yoziladi, o'chirish serverga boradi", async () => {
    const user = userEvent.setup();
    const fetchMock = mockApi({
      'GET /reading/8': { notes: [], progress: null },
      'POST /reading/8/notes': ok({ id: 21, pos: 5, text: 'yangi' }, 201),
      'DELETE /reading/notes/21': ok({ deleted: true }),
    });
    render(<Notes bookId={8} kind="page" getPos={() => 5} />);
    await waitFor(() => expect(callsTo(fetchMock, 'GET', '/reading/8')).toHaveLength(1));
    await user.type(screen.getByLabelText('Qayd matni'), 'yangi');
    await user.click(screen.getByRole('button', { name: /Shu joyga xatcho'p/ }));
    expect(await screen.findByText('yangi')).toBeInTheDocument();
    expect(loadNotes(8)).toEqual([]);
    await user.click(screen.getByRole('button', { name: "O'chirish" }));
    await waitFor(() => expect(callsTo(fetchMock, 'DELETE', '/reading/notes/21')).toHaveLength(1));
    expect(screen.queryByText('yangi')).not.toBeInTheDocument();
  });

  it("server ishlamasa qayd brauzerga saqlanadi (oflayn)", async () => {
    const user = userEvent.setup();
    mockApi({ 'GET /reading/9': fail(500, 'xato'), 'POST /reading/9/notes': fail(500, 'xato') });
    render(<Notes bookId={9} kind="time" getPos={() => 40} />);
    await user.type(screen.getByLabelText('Qayd matni'), 'oflayn');
    await user.click(screen.getByRole('button', { name: /Shu joyga xatcho'p/ }));
    expect(await screen.findByText('oflayn')).toBeInTheDocument();
    expect(loadNotes(9)).toHaveLength(1);
  });
});
