import { useEffect, useState } from 'react';
import { addNote, loadNotes, removeNote } from './notes.js';
import { dropNote, pullReading, pushNote, syncOn } from './reading-sync.js';
import { fmtTime } from './reader-prefs.js';
import { t, useUiLang } from './i18n.js';
import { Icon } from './Shell.jsx';

/**
 * Xatcho'plar va qaydlar paneli.
 * kind: 'time' (audio) | 'page' (PDF) | 'free' (joysiz qayd). getPos — hozirgi joy, onJump — joyga o'tish.
 */
export default function Notes({ bookId, kind = 'free', getPos = () => null, onJump = () => {} }) {
  useUiLang();
  const [list, setList] = useState(() => loadNotes(bookId));
  const [text, setText] = useState('');

  // Kirgan foydalanuvchida server asosiy manba; mahalliy (avval saqlangan) qaydlar bir marta serverga ko'chiriladi
  useEffect(() => {
    if (!syncOn()) return undefined;
    let alive = true;
    (async () => {
      const data = await pullReading(bookId);
      if (!data || !alive) return;
      const local = loadNotes(bookId);
      let server = data.notes;
      for (const l of local) {
        try { server = [...server, await pushNote(bookId, l)]; removeNote(bookId, l.id); } catch { break; }
      }
      server = [...server].sort((a, b) => (a.pos ?? Infinity) - (b.pos ?? Infinity));
      if (alive) setList(server);
    })();
    return () => { alive = false; };
  }, [bookId]);

  const where = (n) => (n.pos == null ? '' : kind === 'time' ? fmtTime(n.pos) : `${t('Sahifa')} ${n.pos}`);
  const add = async (e) => {
    e.preventDefault();
    const pos = kind === 'free' ? null : Math.floor(getPos() ?? 0);
    if (kind === 'free' && !text.trim()) return;
    const value = text;
    setText('');
    if (syncOn()) {
      try {
        const saved = await pushNote(bookId, { pos, text: value });
        setList((l) => [...l, saved].sort((a, b) => (a.pos ?? Infinity) - (b.pos ?? Infinity)));
        return;
      } catch { /* oflayn: brauzerga saqlaymiz */ }
    }
    setList(addNote(bookId, { pos, text: value }));
  };

  const remove = (id) => {
    if (typeof id === 'number') {
      setList((l) => l.filter((x) => x.id !== id));
      dropNote(id).catch(() => {});
    } else setList(removeNote(bookId, id));
  };

  return (
    <section className="notes" aria-label={t("Xatcho'plar va qaydlar")}>
      <h4><Icon name="bookmark" size={16} /> {t("Xatcho'plar va qaydlar")} <small>({list.length})</small></h4>
      <form className="notes-form" onSubmit={add}>
        <input value={text} maxLength={500} onChange={(e) => setText(e.target.value)}
          placeholder={t("Qayd (ixtiyoriy)")} aria-label={t("Qayd matni")} />
        <button type="submit" className="btn soft">
          <Icon name="plus" size={15} /> {kind === 'free' ? t("Qayd qo'shish") : t("Shu joyga xatcho'p")}
        </button>
      </form>
      {list.length === 0 ? <p className="notes-empty">{t("Hali xatcho'p yo'q.")}</p> : (
        <ul className="plain notes-list">
          {list.map((n) => (
            <li key={n.id}>
              {n.pos != null
                ? <button type="button" className="note-go" onClick={() => onJump(n.pos)} aria-label={`${t("O'tish")}: ${where(n)}`}>{where(n)}</button>
                : <span className="note-go static">•</span>}
              <span className="note-text">{n.text || <em>{t("Qaydsiz xatcho'p")}</em>}</span>
              <button type="button" className="note-del" aria-label={t("O'chirish")} onClick={() => remove(n.id)}><Icon name="x" size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
