import { useEffect, useId, useRef, useState } from 'react';
import { getBooks } from './books-cache.js';
import { searchBooks } from './search.js';
import Cover from './Cover.jsx';
import { Icon } from './Shell.jsx';
import { t, useUiLang } from './i18n.js';

const MAX = 6;

/** Qidiruv maydoni + takliflar ro'yxati (combobox). Tanlansa onPick(book) chaqiriladi. */
export default function SearchSuggest({ value, onChange, onPick, placeholder, ariaLabel }) {
  useUiLang();
  const id = useId();
  const [books, setBooks] = useState(null);
  const [focus, setFocus] = useState(false);
  const [active, setActive] = useState(-1);
  const box = useRef(null);

  useEffect(() => {
    if (!focus || books) return;
    getBooks().then(setBooks).catch(() => setBooks([]));
  }, [focus, books]);

  const q = value.trim();
  const items = books && q.length >= 2 ? searchBooks(books, q).items.slice(0, MAX) : [];
  const open = focus && items.length > 0;
  useEffect(() => setActive(-1), [value]);

  const pick = (b) => { setFocus(false); onPick(b); };
  const onKey = (e) => {
    if (!open) return;
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % items.length); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a <= 0 ? items.length - 1 : a - 1)); }
    else if (e.key === 'Enter' && active >= 0) { e.preventDefault(); pick(items[active]); }
    else if (e.key === 'Escape') setFocus(false);
  };

  return (
    <div className="search-wrap" ref={box} onBlur={(e) => { if (!box.current?.contains(e.relatedTarget)) setFocus(false); }}>
      <label className="search-box">
        <Icon name="search" size={20} />
        <input
          className="search" type="search" value={value} onChange={(e) => { setFocus(true); onChange(e.target.value); }} onFocus={() => setFocus(true)} onClick={() => setFocus(true)} onKeyDown={onKey}
          placeholder={placeholder} aria-label={ariaLabel} role="combobox" aria-expanded={open} aria-controls={`${id}-list`} aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${id}-${active}` : undefined} autoComplete="off"
        />
      </label>
      {open && (
        <ul className="suggest plain" id={`${id}-list`} role="listbox" aria-label={t("Takliflar")}>
          {items.map((b, i) => (
            <li key={b.id} id={`${id}-${i}`} role="option" aria-selected={i === active}>
              <button type="button" className={`suggest-item${i === active ? ' on' : ''}`} tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(b)}>
                <span className="suggest-cover"><Cover book={b} /></span>
                <span className="suggest-text"><strong>{b.title}</strong><small>{b.author}</small></span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
