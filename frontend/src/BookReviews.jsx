import { t } from './i18n.js';
import { useCallback, useEffect, useState } from 'react';
import { api, auth } from './api.js';
import { StarInput, StarRating } from './Stars.jsx';

/** Kitob sahifasidagi sharhlar: o'rtacha baho, ro'yxat, yangi sharh (bitta kitobga bitta sharh). */
export default function BookReviews({ bookId }) {
  const [data, setData] = useState(null);
  const [err, setErr] = useState('');
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);

  // Sharhlar yuklanmasa ham kitob oynasi ishlayveradi — bu muhim xabar emas, shuning uchun alert emas
  const load = useCallback(() => api(`/review/book/${bookId}`).then(setData).catch(() => setErr("Sharhlarni yuklab bo'lmadi")), [bookId]);
  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setErr('');
    try {
      await api('/review', { method: 'POST', body: { bookId, rating: Number(rating), body: body.trim() || undefined } });
      setBody('');
      await load();
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  const remove = async (id) => {
    setErr('');
    try { await api(`/review/${id}`, { method: 'DELETE' }); await load(); } catch (x) { setErr(x.message); }
  };

  if (!data) return err ? <p className="msg">{err}</p> : null;
  const mine = auth.token && data.items.some((i) => i.userId === auth.user?.id);

  return (
    <section className="reviews" aria-label={t("Sharhlar")}>
      <h3>Sharhlar{data.count > 0 && <small className="avg"> <StarRating value={data.average} /> {data.average} ({data.count})</small>}</h3>
      {data.count === 0 && <p className="msg">{t("Hali sharh yo'q.")}</p>}
      <ul className="plain">
        {data.items.map((i) => (
          <li key={i.id}>
            <strong>{i.username}</strong> <StarRating value={i.rating} />
            {i.verified && <span className="badge paid"> {t("Tasdiqlangan xaridor")}</span>}
            {i.body && <p>{i.body}</p>}
            {auth.token && i.userId === auth.user?.id && (
              <button type="button" className="btn danger" onClick={() => remove(i.id)}>{t("O'chirish")}</button>
            )}
          </li>
        ))}
      </ul>
      {!auth.token && <p className="msg">{t("Sharh yozish uchun tizimga kiring.")}</p>}
      {auth.token && mine && <p className="msg">{t("Sharhingiz bor. Uni \"Hisobim → Sharhlarim\" bo'limida tahrirlashingiz mumkin.")}</p>}
      {auth.token && !mine && (
        <form className="review-form" onSubmit={submit}>
          <div className="field-row"><span className="lbl">{t("Baho")}</span><StarInput value={rating} onChange={setRating} /></div>
          <label>Sharhingiz
            <textarea maxLength={2000} value={body} onChange={(e) => setBody(e.target.value)} rows={3} />
          </label>
          <button className="btn primary" disabled={busy}>{busy ? 'Yuborilmoqda…' : t("Sharh qoldirish")}</button>
        </form>
      )}
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}
