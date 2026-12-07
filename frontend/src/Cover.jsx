import { useState } from 'react';

/**
 * Kitob muqovasi. Faqat HAQIQIY rasm ko'rsatiladi. Soxta (generatsiya qilingan) muqova yo'q:
 * muqovasi bo'lmagan kitob do'konda umuman ko'rinmaydi (backend ham, frontend ham shu qoidani qo'llaydi).
 */
export default function Cover({ book, size = '' }) {
  const [bad, setBad] = useState(false);
  return (
    <div className={`cover ${size}`}>
      {book.coverUrl && !bad && (
        <img src={book.coverUrl} alt={`${book.title} muqovasi`} loading="lazy" decoding="async" onError={() => setBad(true)} />
      )}
    </div>
  );
}
