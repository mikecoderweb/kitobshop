import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DigitalReader from '../DigitalReader.jsx';
import { getOffline, hasOffline, removeOffline, saveOffline } from '../offline.js';
import { fail, mockApi } from './helpers.js';

/** Cache API ning kichik soxta nusxasi */
function fakeCaches() {
  const store = new Map();
  const cache = {
    put: async (u, r) => { store.set(u, r); },
    match: async (u) => store.get(u),
    delete: async (u) => store.delete(u),
  };
  global.caches = { open: async () => cache };
  global.Response = class { constructor(b) { this.b = b; } async blob() { return this.b; } };
  return store;
}

beforeEach(() => { localStorage.setItem('token', 't'); fakeCaches(); global.URL.createObjectURL = jest.fn(() => 'blob:fake'); global.URL.revokeObjectURL = jest.fn(); });
afterEach(() => { delete global.caches; delete global.Response; });

const pdf = () => new Blob(['pdf'], { type: 'application/pdf' });

describe('offline.js', () => {
  it("saqlaydi, topadi va o'chiradi", async () => {
    expect(await hasOffline(1)).toBe(false);
    expect(await saveOffline(1, pdf())).toBe(true);
    expect(await hasOffline(1)).toBe(true);
    expect((await getOffline(1)).type).toBe('application/pdf');
    expect(await removeOffline(1)).toBe(true);
    expect(await getOffline(1)).toBeNull();
  });
  it("Cache API yo'q bo'lsa jim o'tadi", async () => {
    delete global.caches;
    expect(await saveOffline(1, pdf())).toBe(false);
    expect(await getOffline(1)).toBeNull();
    expect(await hasOffline(1)).toBe(false);
  });
});

describe('DigitalReader — oflayn', () => {
  const book = { id: 5, title: 'Kitob', format: 'ebook' };
  const okBlob = { ok: true, status: 200, json: async () => ({}), blob: async () => pdf() };

  it("server ishlamasa saqlangan nusxadan ochadi", async () => {
    await saveOffline(5, pdf());
    mockApi({ 'GET /book/5/content': fail(500, 'Server xatosi') });
    render(<DigitalReader book={book} autoStart />);
    expect(await screen.findByTitle("Kitob — o'qish")).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Oflayn saqlangan/ })).toBeInTheDocument();
  });

  it("server ishlamasa va nusxa ham bo'lmasa xato chiqadi", async () => {
    mockApi({ 'GET /book/5/content': fail(500, 'Server xatosi') });
    render(<DigitalReader book={book} autoStart />);
    expect(await screen.findByRole('alert')).toHaveTextContent('Server xatosi');
  });

  it("'Oflayn saqlash' tugmasi kitobni saqlaydi va qayta bosilsa o'chiradi", async () => {
    const user = userEvent.setup();
    mockApi({ 'GET /book/5/content': okBlob });
    global.fetch = jest.fn((u, o) => (String(u).startsWith('blob:') ? Promise.resolve({ blob: async () => pdf() }) : global.fetch.orig(u, o)));
    global.fetch.orig = jest.fn().mockResolvedValue(okBlob);
    render(<DigitalReader book={book} autoStart />);
    const btn = await screen.findByRole('button', { name: 'Oflayn saqlash' });
    await user.click(btn);
    await waitFor(() => expect(screen.getByRole('button', { name: /Oflayn saqlangan/ })).toBeInTheDocument());
    expect(await hasOffline(5)).toBe(true);
    await user.click(screen.getByRole('button', { name: /Oflayn saqlangan/ }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Oflayn saqlash' })).toBeInTheDocument());
    expect(await hasOffline(5)).toBe(false);
  });
});
