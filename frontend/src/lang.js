/** Kitob tillari: kod → [to'liq nomi, qisqa belgi] (backend: src/common/languages.ts bilan bir xil kodlar) */
export const LANGS = {
  uz: ["O'zbekcha", 'UZ'],
  ru: ['Русский', 'RU'],
  en: ['English', 'EN'],
  tr: ['Türkçe', 'TR'],
  kk: ['Қазақша', 'KK'],
};
export const langName = (code) => LANGS[code]?.[0] ?? code ?? LANGS.uz[0];
export const langTag = (code) => LANGS[code]?.[1] ?? String(code || '').toUpperCase();
