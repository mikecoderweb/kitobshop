/** Kitob turi: real kitob, e-book (PDF), audiokitob, interaktiv kitob. Backend `format` maydoni bilan bir xil. */
export const FORMATS = {
  physical: 'Real kitob',
  ebook: 'E-book (PDF)',
  audiobook: 'Audiokitob',
  interactive: 'Interaktiv kitob',
};

/** Filtr tugmalari: '' = hammasi */
export const KIND_TABS = [
  ['', 'Barcha turlar'], ['physical', 'Real kitob'], ['ebook', 'E-book (PDF)'], ['audiobook', 'Audiokitob'], ['interactive', 'Interaktiv'],
];

export const formatOf = (b) => b?.format || 'physical';
export const isDigitalBook = (b) => formatOf(b) !== 'physical';

/** Do'konda ko'rinadimi: haqiqiy muqova bor (soxta .svg emas) va raqamli bo'lsa fayli yuklangan */
export const isShown = (b) => !!b?.coverUrl && !/\.svg$/i.test(b.coverUrl) && (!isDigitalBook(b) || !!b.contentFile);
