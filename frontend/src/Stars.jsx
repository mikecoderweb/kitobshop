import { t } from './i18n.js';
import { useState } from 'react';

const clamp = (v) => Math.max(0, Math.min(5, Number(v) || 0));

/** Faqat ko'rsatish uchun yulduzchalar (kasr qiymatlar ham: 3.5 → yarim yulduz) */
export function StarRating({ value = 0, className = '' }) {
  const v = clamp(value);
  return (
    <span className={`stars ${className}`.trim()} role="img" aria-label={`${v} yulduz`}>
      <span className="stars-bg" aria-hidden="true">★★★★★</span>
      <span className="stars-fg" aria-hidden="true" style={{ width: `${(v / 5) * 100}%` }}>★★★★★</span>
    </span>
  );
}

const WORDS = ['', 'Juda yomon', 'Yomon', "O'rtacha", 'Yaxshi', "A'lo"];

/** Yulduz tanlash: bosish, sichqoncha ustiga olib borish va klaviatura (← → ↑ ↓, Home, End) bilan */
export function StarInput({ value, onChange, label = t("Baho") }) {
  const [hover, setHover] = useState(0);
  const v = clamp(value);
  const shown = hover || v;

  const onKey = (e) => {
    const step = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[e.key];
    if (step) { e.preventDefault(); onChange(clamp(Math.max(1, (v || 0) + step))); }
    else if (e.key === 'Home') { e.preventDefault(); onChange(1); }
    else if (e.key === 'End') { e.preventDefault(); onChange(5); }
  };

  return (
    <div className="star-input" role="radiogroup" aria-label={label} onKeyDown={onKey} onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n} type="button" role="radio" aria-checked={v === n} aria-label={`${n} yulduz`}
          tabIndex={v === n || (!v && n === 1) ? 0 : -1}
          className={`star-btn${n <= shown ? ' on' : ''}`}
          onMouseEnter={() => setHover(n)} onFocus={() => setHover(0)} onClick={() => onChange(n)}
        >★</button>
      ))}
      <span className="star-word" aria-live="polite">{WORDS[shown] ?? ''}</span>
    </div>
  );
}
