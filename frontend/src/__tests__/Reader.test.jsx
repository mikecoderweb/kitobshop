import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import DigitalReader from '../DigitalReader.jsx';
import { loadPrefs, pdfHash, resumeTime, savePrefs } from '../reader-prefs.js';
import { mockApi } from './helpers.js';

beforeAll(() => { global.URL.createObjectURL = jest.fn(() => 'blob:fake'); global.URL.revokeObjectURL = jest.fn(); });
beforeEach(() => { localStorage.setItem('token', 't'); });

const blob = (type) => ({ ok: true, status: 200, json: async () => ({}), blob: async () => new Blob(['x'], { type }) });

describe('reader-prefs', () => {
  it('standart qiymatlar; saqlangan qiymat qaytadi; buzuq JSON xavfsiz', () => {
    expect(loadPrefs(1)).toMatchObject({ page: 1, zoom: 'page-width', night: false, time: 0, rate: 1 });
    savePrefs(1, { page: 12 });
    expect(loadPrefs(1).page).toBe(12);
    expect(loadPrefs(2).page).toBe(1); // kitoblar alohida
    localStorage.setItem('reader:3', '{buzuq');
    expect(loadPrefs(3).page).toBe(1);
  });

  it('savePrefs: xotira yopiq bo\'lsa ham yiqilmaydi', () => {
    const spy = jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('quota'); });
    expect(() => savePrefs(1, { page: 2 })).not.toThrow();
    spy.mockRestore();
  });

  it('pdfHash: sahifa kamida 1 va butun son', () => {
    expect(pdfHash({ page: 7, zoom: '125' })).toBe('#page=7&zoom=125&toolbar=1');
    expect(pdfHash({ page: 0, zoom: 'page-fit' })).toContain('page=1');
    expect(pdfHash({ page: 3.9, zoom: '100' })).toContain('page=3');
    expect(pdfHash({ page: NaN, zoom: '100' })).toContain('page=1');
  });

  it('resumeTime: boshida va oxirida 0, o\'rtada saqlangan joy', () => {
    expect(resumeTime(3, 600)).toBe(0);
    expect(resumeTime(300, 600)).toBe(300);
    expect(resumeTime(595, 600)).toBe(0);
    expect(resumeTime(300, 0)).toBe(0);
  });
});

describe('DigitalReader — e-kitob', () => {
  it('oxirgi sahifa va masshtab saqlanadi, qayta ochilganda tiklanadi', async () => {
    mockApi({ 'GET /book/2/content': blob('application/pdf') });
    const user = userEvent.setup();
    const book = { id: 2, title: 'Kitob', format: 'ebook' };
    const first = render(<DigitalReader book={book} />);
    await user.click(screen.getByRole('button', { name: "O'qishni boshlash" }));
    const page = await screen.findByLabelText('Sahifa raqami');
    fireEvent.change(page, { target: { value: '42' } });
    await user.selectOptions(screen.getByLabelText('Masshtab'), '150');
    expect(screen.getByTitle("Kitob — o'qish").getAttribute('src')).toMatch(/#page=42&zoom=150/);
    first.unmount();

    mockApi({ 'GET /book/2/content': blob('application/pdf') });
    render(<DigitalReader book={book} />);
    await user.click(screen.getByRole('button', { name: "O'qishni boshlash" }));
    expect((await screen.findByTitle("Kitob — o'qish")).getAttribute('src')).toMatch(/#page=42&zoom=150/);
  });

  it('tungi rejim almashadi va saqlanadi', async () => {
    mockApi({ 'GET /book/2/content': blob('application/pdf') });
    const user = userEvent.setup();
    render(<DigitalReader book={{ id: 2, title: 'Kitob', format: 'ebook' }} />);
    await user.click(screen.getByRole('button', { name: "O'qishni boshlash" }));
    const frame = await screen.findByTitle("Kitob — o'qish");
    expect(frame).not.toHaveClass('night');
    await user.click(screen.getByRole('button', { name: /Tungi rejim/ }));
    expect(frame).toHaveClass('night');
    expect(loadPrefs(2).night).toBe(true);
  });

  it('noto\'g\'ri sahifa raqami 1 ga tushadi; to\'liq ekran tugmasi mavjud', async () => {
    mockApi({ 'GET /book/2/content': blob('application/pdf') });
    const user = userEvent.setup();
    render(<DigitalReader book={{ id: 2, title: 'Kitob', format: 'ebook' }} />);
    await user.click(screen.getByRole('button', { name: "O'qishni boshlash" }));
    const page = await screen.findByLabelText('Sahifa raqami');
    fireEvent.change(page, { target: { value: '-5' } });
    expect(loadPrefs(2).page).toBe(1);
    const frame = screen.getByTitle("Kitob — o'qish");
    frame.requestFullscreen = jest.fn();
    await user.click(screen.getByRole('button', { name: "To'liq ekran" }));
    expect(frame.requestFullscreen).toHaveBeenCalled();
  });
});

describe('DigitalReader — audiokitob', () => {
  const book = { id: 3, title: 'Audio', format: 'audiobook' };
  const open = async (user) => {
    mockApi({ 'GET /book/3/content': blob('audio/mpeg') });
    const view = render(<DigitalReader book={book} />);
    await user.click(screen.getByRole('button', { name: 'Tinglashni boshlash' }));
    await waitFor(() => expect(view.container.querySelector('audio')).not.toBeNull());
    return view.container.querySelector('audio');
  };

  it('tezlik tanlanadi, saqlanadi va pleerga qo\'llanadi', async () => {
    const user = userEvent.setup();
    const audio = await open(user);
    await user.selectOptions(screen.getByLabelText('Tezlik'), '1.5');
    expect(audio.playbackRate).toBe(1.5);
    expect(loadPrefs(3).rate).toBe(1.5);
  });

  it('metadata yuklanganda saqlangan joydan davom etadi', async () => {
    savePrefs(3, { time: 120, rate: 1.25 });
    const user = userEvent.setup();
    const audio = await open(user);
    Object.defineProperty(audio, 'duration', { value: 600, configurable: true });
    fireEvent.loadedMetadata(audio);
    expect(audio.currentTime).toBe(120);
    expect(audio.playbackRate).toBe(1.25);
    expect(screen.getByText(/Oxirgi joy: 2:00/)).toBeInTheDocument();
  });

  it('pauza qilinganda va vaqt o\'tganda joy saqlanadi', async () => {
    const user = userEvent.setup();
    const audio = await open(user);
    audio.currentTime = 75;
    fireEvent.pause(audio);
    expect(loadPrefs(3).time).toBe(75);
    audio.currentTime = 90;
    fireEvent.timeUpdate(audio);
    expect(loadPrefs(3).time).toBe(90);
  });
});

describe('DigitalReader — autoStart', () => {
  it('autoStart bo\'lsa tugma bosilmasdan fayl yuklanadi va o\'quvchi ochiladi', async () => {
    const fetchMock = mockApi({ 'GET /book/2/content': blob('application/pdf') });
    render(<DigitalReader book={{ id: 2, title: 'Kitob', format: 'ebook' }} autoStart />);
    expect(await screen.findByTitle("Kitob — o'qish")).toBeInTheDocument();
    expect(fetchMock.mock.calls.filter(([u]) => String(u).includes('/content'))).toHaveLength(1);
    expect(screen.queryByRole('button', { name: "O'qishni boshlash" })).not.toBeInTheDocument();
  });

  it('autoStart xato bo\'lsa (masalan 403) xabar ko\'rsatiladi', async () => {
    mockApi({ 'GET /book/2/content': { ok: false, status: 403, json: async () => ({ message: "Bu kitob sizga ochiq emas" }) } });
    render(<DigitalReader book={{ id: 2, title: 'Kitob', format: 'ebook' }} autoStart />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
  });
});
