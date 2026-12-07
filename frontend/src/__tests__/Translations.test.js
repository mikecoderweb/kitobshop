import fs from 'fs';
import path from 'path';
import { TEXT_EN, TEXT_RU } from '../i18n-text.js';

const dir = path.join(__dirname, '..');
const files = fs.readdirSync(dir).filter((f) => /\.jsx?$/.test(f) && !/i18n/.test(f));

describe("Tarjimalar to'liqligi", () => {
  it("t('...') bilan o'ralgan har bir o'zbekcha matnning ru va en tarjimasi bor", () => {
    const missing = [];
    for (const f of files) {
      const s = fs.readFileSync(path.join(dir, f), 'utf8');
      for (const m of s.matchAll(/\bt\(\s*(["'`])((?:\\.|(?!\1).)*)\1/g)) {
        const k = m[2].replace(/\\'/g, "'").replace(/\\"/g, '"');
        if (/^[a-z]+\.[A-Za-z]+$/.test(k) || k.includes('${')) continue;
        if (!(k in TEXT_RU)) missing.push(`ru: ${f}: ${k}`);
        if (!(k in TEXT_EN)) missing.push(`en: ${f}: ${k}`);
      }
    }
    expect(missing).toEqual([]);
  });

  it('ru va en kalitlari bir xil', () => {
    expect(Object.keys(TEXT_RU).sort()).toEqual(Object.keys(TEXT_EN).sort());
  });
});
