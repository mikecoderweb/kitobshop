import { LANGS, langName, langTag } from '../lang.js';

describe('lang — til nomlari', () => {
  it("5 ta til: uz, ru, en, tr, kk", () => {
    expect(Object.keys(LANGS)).toEqual(['uz', 'ru', 'en', 'tr', 'kk']);
  });
  it("kod bo'yicha to'liq nom va qisqa belgi qaytaradi", () => {
    expect(langName('ru')).toBe('Русский');
    expect(langTag('tr')).toBe('TR');
  });
  it("noma'lum kod buzilmaydi: nomi kodning o'zi, belgisi katta harfli", () => {
    expect(langName('fr')).toBe('fr');
    expect(langTag('fr')).toBe('FR');
  });
  it("bo'sh qiymat (null/undefined) o'zbekcha deb olinadi, belgi bo'sh qator", () => {
    expect(langName(undefined)).toBe("O'zbekcha");
    expect(langName(null)).toBe("O'zbekcha");
    expect(langTag(undefined)).toBe('');
  });
});
