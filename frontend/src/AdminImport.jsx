import { useEffect, useMemo, useState } from 'react';
import { api } from './api.js';
import { parseCsv, rowsToItems } from './csv.js';
import { isShown } from './book-format.js';

const SAMPLE = `title,author,category,language,format,price,featured,copies
O'tkan kunlar,Abdulla Qodiriy,O'zbek adabiyoti,uz,ebook,0,ha,
Dune,Frank Herbert,Fantastika,en,physical,0,,3`;

export default function AdminImport({ goBooks = () => {} }) {
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [result, setResult] = useState(null);
  const [todo, setTodo] = useState(null);

  const parsed = useMemo(() => (text.trim() ? rowsToItems(parseCsv(text)) : null), [text]);
  const canSend = parsed && parsed.missing.length === 0 && parsed.items.length > 0 && parsed.items.length <= 200;

  const loadTodo = () => api('/book/admin/all').then((all) => setTodo(all.filter((b) => !isShown(b)))).catch(() => setTodo(null));
  useEffect(() => { loadTodo(); }, []);

  const pick = async (e) => {
    const f = e.target.files?.[0];
    if (f) setText(await f.text());
  };

  const send = async () => {
    setBusy(true); setErr(''); setResult(null);
    try {
      setResult(await api('/book/import', { method: 'POST', body: { items: parsed.items } }));
      setText('');
      loadTodo();
    } catch (e) { setErr(e.message); } finally { setBusy(false); }
  };

  return (
    <section aria-labelledby="imp-h">
      <h2 id="imp-h">Kitoblarni ommaviy import</h2>
      <p className="msg">CSV faylni tanlang yoki jadvalni shu yerga joylang. Birinchi qator — ustun nomlari. Majburiy: <b>title, author, category</b> (kategoriya mavjud bo'lishi kerak).
        Ixtiyoriy: language (uz/ru/en/tr/kk), format (physical/ebook/audiobook/interactive), price, featured, copies. Bir martada 200 tagacha.</p>
      <div className="imp-tools">
        <label className="btn soft">CSV fayl tanlash<input type="file" accept=".csv,.txt,text/csv,text/plain" onChange={pick} hidden /></label>
        <button type="button" className="btn soft" onClick={() => setText(SAMPLE)}>Namuna</button>
      </div>
      <textarea className="imp-text" rows={7} value={text} onChange={(e) => setText(e.target.value)} aria-label="CSV matni" placeholder={SAMPLE} />
      {parsed && parsed.missing.length > 0 && <p className="err" role="alert">Ustun topilmadi: {parsed.missing.join(', ')}</p>}
      {parsed && parsed.missing.length === 0 && (
        <>
          <p className="msg">{parsed.items.length} ta qator tayyor{parsed.items.length > 200 ? ' — 200 tadan oshmasin' : ''}.</p>
          <div className="scroll"><table>
            <thead><tr><th>Nomi</th><th>Muallif</th><th>Kategoriya</th><th>Til</th><th>Tur</th></tr></thead>
            <tbody>{parsed.items.slice(0, 8).map((r, i) => <tr key={i}><td>{r.title}</td><td>{r.author}</td><td>{r.category}</td><td>{r.language || 'uz'}</td><td>{r.format || 'physical'}</td></tr>)}</tbody>
          </table></div>
          {parsed.items.length > 8 && <small>… va yana {parsed.items.length - 8} ta</small>}
        </>
      )}
      {err && <p className="err" role="alert">{err}</p>}
      <button type="button" className="btn primary" disabled={!canSend || busy} onClick={send}>{busy ? 'Yuklanmoqda…' : 'Import qilish'}</button>

      {result && (
        <div className="panel imp-result" role="status">
          <strong>{result.created} ta kitob yaratildi.</strong>
          {result.skipped.length > 0 && (
            <>
              <p>{result.skipped.length} ta qator o'tkazib yuborildi:</p>
              <ul>{result.skipped.map((s) => <li key={s.row}>{s.row}-qator{s.title ? ` «${s.title}»` : ''}: {s.reason}</li>)}</ul>
            </>
          )}
        </div>
      )}

      <h3>Tugallanmagan kitoblar {todo && <small>· {todo.length} ta</small>}</h3>
      <p className="msg">Muqovasi (yoki raqamli kitobning fayli) yo'q kitoblar do'konda ko'rinmaydi. Ularni «Kitoblar» bo'limida to'ldiring.</p>
      {todo && todo.length === 0 && <p className="msg">Hammasi to'liq ✅</p>}
      {todo && todo.length > 0 && (
        <>
          <ul className="plain imp-todo">
            {todo.slice(0, 15).map((b) => (
              <li key={b.id}><strong>{b.title}</strong> <small>{b.author} · {!b.coverUrl || /\.svg$/i.test(b.coverUrl) ? 'muqova yo\'q' : ''}{b.format !== 'physical' && !b.contentFile ? ' fayl yo\'q' : ''}</small></li>
            ))}
          </ul>
          {todo.length > 15 && <small>… va yana {todo.length - 15} ta</small>}
          <div><button type="button" className="btn soft" onClick={goBooks}>Kitoblar bo'limiga o'tish</button></div>
        </>
      )}
    </section>
  );
}
