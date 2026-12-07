import { useEffect, useState } from 'react';
import { getUiLang, useUiLang } from './i18n.js';
import { MORE_QUOTES } from './quotes-data.js';

/**
 * Kitoblardan qisqa, mashhur iqtiboslar (uz/ru/en tarjimasi bilan).
 * `book` — katalogdagi kitob nomi: iqtibos kartochkasi shu kitobni ochadi.
 */
export const QUOTES = [
  { book: 'Kichik shahzoda', author: 'Antuan de Sent-Ekzyuperi',
    uz: "Muhim narsa ko'zga ko'rinmaydi.", ru: 'Самое главное невидимо для глаз.', en: 'What is essential is invisible to the eye.' },
  { book: 'Telba', author: 'Fyodor Dostoyevskiy',
    uz: "Go'zallik dunyoni qutqaradi.", ru: 'Красота спасёт мир.', en: 'Beauty will save the world.' },
  { book: '1984', author: 'Jorj Oruell',
    uz: 'Erkinlik — ikki karra ikki to\'rt deb ayta olish erkinligidir.',
    ru: 'Свобода — это свобода говорить, что дважды два — четыре.', en: 'Freedom is the freedom to say that two plus two make four.' },
  { book: 'Chol va dengiz', author: 'Ernest Xeminguey',
    uz: "Odamni yo'q qilish mumkin, lekin mag'lub etib bo'lmaydi.",
    ru: 'Человека можно уничтожить, но не победить.', en: 'A man can be destroyed but not defeated.' },
  { book: 'Anna Karenina', author: 'Lev Tolstoy',
    uz: "Barcha baxtli oilalar bir-biriga o'xshaydi; har bir baxtsiz oila o'zicha baxtsiz.",
    ru: 'Все счастливые семьи похожи друг на друга, каждая несчастливая семья несчастлива по-своему.',
    en: 'All happy families are alike; each unhappy family is unhappy in its own way.' },
  { book: 'Garri Potter va falsafa toshi', author: 'Dj. K. Rouling',
    uz: "Orzular haqida o'ylab, yashashni unutish yaxshi emas.",
    ru: 'Не стоит зацикливаться на мечтах и забывать жить.', en: 'It does not do to dwell on dreams and forget to live.' },
  { book: 'Dyuna', author: 'Frenk Gerbert',
    uz: "Qo'rquv — aqlni o'ldiruvchi.", ru: 'Страх — убийца разума.', en: 'Fear is the mind-killer.' },
];

/** Barcha iqtiboslar (asosiy 7 ta + katalog bo'yicha ko'plari) */
export const ALL_QUOTES = [...QUOTES, ...MORE_QUOTES];

// Til bo'yicha matn; tarjimasi yo'q bo'lsa asl (inglizcha) matn, so'ng o'zbekcha
export const quoteText = (q) => q[getUiLang()] ?? q.en ?? q.uz;

/** Sidebar'dagi aylanuvchi iqtibos: har 9 soniyada keyingisi */
export function RotatingQuote() {
  useUiLang();
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setI((x) => (x + 1) % ALL_QUOTES.length), 9000);
    return () => clearInterval(id);
  }, []);
  const q = ALL_QUOTES[i];
  return (
    <span className="rot-quote" aria-live="polite">
      “{quoteText(q)}”<em> — {q.author}</em>
    </span>
  );
}

