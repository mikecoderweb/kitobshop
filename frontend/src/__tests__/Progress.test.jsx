import { fmtTime, progressOf, savePrefs } from '../reader-prefs.js';

describe('Javon progressi', () => {
  it('vaqt formatlanadi', () => {
    expect(fmtTime(65)).toBe('1:05');
    expect(fmtTime(3725)).toBe('1:02:05');
    expect(fmtTime(-3)).toBe('0:00');
  });
  it("boshlanmagan kitobda progress yo'q", () => {
    expect(progressOf({ id: 1, format: 'audiobook' })).toBeNull();
    savePrefs(1, { time: 2, dur: 100 });
    expect(progressOf({ id: 1, format: 'audiobook' })).toBeNull();
  });
  it('audio: foiz va vaqt', () => {
    savePrefs(2, { time: 300, dur: 1200 });
    expect(progressOf({ id: 2, format: 'audiobook' })).toMatchObject({ pct: 25, label: '25%', detail: '5:00 / 20:00' });
  });
  it('audio: davomiylik noma\'lum bo\'lsa faqat vaqt', () => {
    savePrefs(3, { time: 90 });
    expect(progressOf({ id: 3, format: 'audiobook' })).toMatchObject({ pct: null, label: '1:30' });
  });
  it('100% dan oshmaydi', () => {
    savePrefs(4, { time: 500, dur: 100 });
    expect(progressOf({ id: 4, format: 'audiobook' }).pct).toBe(100);
  });
  it("PDF: 1-sahifadan keyin sahifa ko'rsatiladi", () => {
    savePrefs(5, { page: 1 });
    expect(progressOf({ id: 5, format: 'ebook' })).toBeNull();
    savePrefs(5, { page: 12 });
    expect(progressOf({ id: 5, format: 'ebook' })).toMatchObject({ label: 'p. 12', page: 12 });
  });
});
