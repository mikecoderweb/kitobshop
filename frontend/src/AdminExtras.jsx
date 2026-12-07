import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

const fmt = (d) => (d ? new Date(d).toLocaleDateString('uz-UZ') : '—');
const HISTORY_STATUS = { pending: 'Kutilmoqda', active: 'Faol', overdue: "Muddati o'tgan", returned: 'Qaytarilgan', cancelled: 'Bekor qilingan' };
const RENTAL_FILTERS = [
  ['', 'Barchasi'], ['pending', 'Kutilmoqda'], ['active', 'Faol'], ['overdue', "Muddati o'tgan"],
  ['returned', 'Qaytarilgan'], ['cancelled', 'Bekor qilingan'],
];

/** Ijaralar + uzaytirish so'rovlari */
export function AdminRentals() {
  const [status, setStatus] = useState('');
  const [items, setItems] = useState([]);
  const [exts, setExts] = useState([]);
  const [err, setErr] = useState('');

  const load = useCallback(async () => {
    try {
      const [r, e] = await Promise.all([
        api(`/rental${status ? `?status=${status}` : ''}`),
        api('/rental/extensions?status=pending'),
      ]);
      setItems(r); setExts(e); setErr('');
    } catch (x) { setErr(x.message); }
  }, [status]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn) => { setErr(''); try { await fn(); await load(); } catch (x) { setErr(x.message); } };

  return (
    <section>
      {err && <p className="err" role="alert">{err}</p>}

      <h2>Uzaytirish so'rovlari <small>· {exts.length}</small></h2>
      {exts.length === 0 ? <p className="msg">Kutilayotgan so'rov yo'q.</p> : (
        <div className="scroll"><table>
          <thead><tr><th>Ijara №</th><th>Kitob</th><th>Qo'shiladi</th><th /></tr></thead>
          <tbody>
            {exts.map((e) => (
              <tr key={e.id}>
                <td>{e.rentalId}</td><td>{e.rental?.book?.title}</td><td>+{e.days} kun</td>
                <td className="acts">
                  <button className="btn primary" onClick={() => act(() => api(`/rental/extensions/${e.id}/confirm`, { method: 'POST' }))}>Tasdiqlash</button>
                  <button className="btn danger" onClick={() => act(() => api(`/rental/extensions/${e.id}/reject`, { method: 'POST' }))}>Rad etish</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}

      <div className="toolbar">
        <h2>Ijaralar <small>· {items.length} ta</small></h2>
        <label className="sort">Holat
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {RENTAL_FILTERS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
          </select>
        </label>
      </div>
      {items.length === 0 ? <p className="msg">Ijaralar yo'q.</p> : (
        <div className="scroll"><table>
          <thead><tr><th>№</th><th>Kitob</th><th>Foydalanuvchi</th><th>Holat</th><th>Muddat</th><th>Qolgan kun</th><th /></tr></thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id}>
                <td>{r.id}</td><td>{r.book?.title}</td><td>{r.user?.username}</td>
                <td><span className={`badge ${r.status}`}>{HISTORY_STATUS[r.status] ?? r.status}</span></td>
                <td>{r.days} kun · {fmt(r.dueAt)}</td>
                <td>{r.remainingDays ?? '—'}</td>
                <td className="acts">
                  {r.status === 'pending' && (
                    <button className="btn primary" onClick={() => act(() => api(`/rental/${r.id}/confirm`, { method: 'POST' }))}>To'lov qabul qilindi</button>
                  )}
                  {r.status === 'pending' && (
                    <button className="btn danger" onClick={() => confirm("So'rov rad etilsinmi?") && act(() => api(`/rental/${r.id}/reject`, { method: 'POST' }))}>So'rovni rad etish</button>
                  )}
                  {(r.status === 'active' || r.status === 'overdue') && (
                    <button className="btn" onClick={() => confirm('Kitob qaytarildimi?') && act(() => api(`/rental/${r.id}/return`, { method: 'POST' }))}>Qaytarildi</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </section>
  );
}

/** Ijara muddatlari va narxlari — har bir kitob uchun */
export function AdminRentalOptions() {
  const [books, setBooks] = useState([]);
  const [bookId, setBookId] = useState('');
  const [opts, setOpts] = useState([]);
  const [f, setF] = useState({ days: '', price: '' });
  const [prices, setPrices] = useState({});
  const [err, setErr] = useState('');
  const [msg, setMsg] = useState('');

  useEffect(() => { api('/book/admin/all').then((b) => { setBooks(b); if (b[0]) setBookId(String(b[0].id)); }).catch((e) => setErr(e.message)); }, []);

  const load = useCallback(async () => {
    if (!bookId) return;
    try { const o = await api(`/rental/options?bookId=${bookId}`); setOpts(o); setPrices({}); setErr(''); }
    catch (x) { setErr(x.message); }
  }, [bookId]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn, ok) => { setErr(''); setMsg(''); try { await fn(); setMsg(ok); await load(); } catch (x) { setErr(x.message); } };

  const add = (e) => {
    e.preventDefault();
    act(async () => {
      await api('/rental/options', { method: 'POST', body: { bookId: Number(bookId), days: Number(f.days), price: Number(f.price) } });
      setF({ days: '', price: '' });
    }, "Muddat qo'shildi");
  };

  return (
    <section>
      <div className="toolbar">
        <h2>Ijara narxlari</h2>
        <label className="sort">Kitob
          <select value={bookId} onChange={(e) => setBookId(e.target.value)}>
            {books.map((b) => <option key={b.id} value={b.id}>{b.title}</option>)}
          </select>
        </label>
      </div>
      {err && <p className="err" role="alert">{err}</p>}
      {msg && <p className="msg" role="status">{msg}</p>}

      {opts.length === 0 ? <p className="msg">Bu kitob uchun ijara muddati yo'q.</p> : (
        <div className="scroll"><table>
          <thead><tr><th>Kun</th><th>Narxi (so'm)</th><th /></tr></thead>
          <tbody>
            {opts.map((o) => (
              <tr key={o.id}>
                <td>{o.days}</td>
                <td>
                  <input type="number" min="0" aria-label={`${o.days} kunlik narx`}
                    value={prices[o.id] ?? o.price} onChange={(e) => setPrices({ ...prices, [o.id]: e.target.value })} />
                </td>
                <td className="acts">
                  <button className="btn" disabled={prices[o.id] === undefined}
                    onClick={() => act(() => api(`/rental/options/${o.id}`, { method: 'PATCH', body: { price: Number(prices[o.id]) } }), 'Narx saqlandi')}>
                    Saqlash
                  </button>
                  <button className="btn danger" onClick={() => confirm("O'chirilsinmi?") && act(() => api(`/rental/options/${o.id}`, { method: 'DELETE' }), "Muddat o'chirildi")}>O'chirish</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}

      <form className="panel form" onSubmit={add}>
        <h3>Yangi muddat</h3>
        <div className="fields">
          <label>Kunlar<input type="number" min="1" max="365" value={f.days} required onChange={(e) => setF({ ...f, days: e.target.value })} /></label>
          <label>Narxi (so'm)<input type="number" min="0" value={f.price} required onChange={(e) => setF({ ...f, price: e.target.value })} /></label>
        </div>
        <button className="btn primary" disabled={!bookId}>Qo'shish</button>
      </form>
    </section>
  );
}

/** Foydalanuvchilar: ro'yxat, rol, bloklash, tarix */
export function AdminUsers() {
  const [items, setItems] = useState([]);
  const [q, setQ] = useState('');
  const [err, setErr] = useState('');
  const [hist, setHist] = useState(null);
  const load = useCallback(() => api('/user').then(setItems).catch((e) => setErr(e.message)), []);
  useEffect(() => { load(); }, [load]);

  const toggle = async (u) => {
    setErr('');
    try { await api(`/user/${u.id}/status`, { method: 'PATCH', body: { isActive: !u.isActive } }); await load(); }
    catch (x) { setErr(x.message); }
  };

  const setRole = async (u, role) => {
    setErr('');
    try { await api(`/user/${u.id}/role`, { method: 'PATCH', body: { role } }); await load(); }
    catch (x) { setErr(x.message); }
  };

  const showHistory = async (u) => {
    setErr('');
    try { setHist(await api(`/user/${u.id}/history`)); } catch (x) { setErr(x.message); }
  };

  const t = q.toLowerCase();
  const shown = items.filter((u) => !t || u.username.toLowerCase().includes(t)
    || `${u.firstName ?? ''} ${u.lastName ?? ''}`.toLowerCase().includes(t) || (u.email ?? '').toLowerCase().includes(t));

  return (
    <section>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="toolbar">
        <h2>Foydalanuvchilar <small>· {shown.length} / {items.length}</small></h2>
        <input className="filter" type="search" placeholder="Username, ism yoki email" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="scroll"><table>
        <thead><tr><th>Username</th><th>Ism</th><th>Email</th><th>Rol</th><th>Holat</th><th>Sana</th><th /></tr></thead>
        <tbody>
          {shown.map((u) => (
            <tr key={u.id}>
              <td>{u.username}</td>
              <td>{[u.firstName, u.lastName].filter(Boolean).join(' ') || '—'}</td>
              <td>{u.email || '—'}</td>
              <td>{u.role}</td>
              <td>{u.isActive ? 'Faol' : 'Bloklangan'}</td>
              <td>{fmt(u.createdAt)}</td>
              <td className="acts">
                <button className="btn" onClick={() => setRole(u, u.role === 'admin' ? 'user' : 'admin')}>
                  {u.role === 'admin' ? "Oddiy qilish" : 'Admin qilish'}
                </button>
                <button className={`btn ${u.isActive ? 'danger' : 'primary'}`} onClick={() => toggle(u)}>
                  {u.isActive ? 'Bloklash' : 'Faollashtirish'}
                </button>
                <button className="btn ghost" onClick={() => showHistory(u)}>Tarix</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table></div>

      {hist && (
        <section className="panel" aria-label="Foydalanuvchi tarixi">
          <div className="row">
            <h2>{hist.user.username} — tarix</h2>
            <button type="button" className="btn ghost" onClick={() => setHist(null)}>Yopish</button>
          </div>
          <h3>Buyurtmalar ({hist.orders.length})</h3>
          {hist.orders.length === 0 ? <p className="msg">Yo'q</p> : (
            <ul className="plain">{hist.orders.map((o) => (
              <li key={o.id}>{o.bookTitle} · {o.quantity} dona · {o.paymentStatus === 'paid' ? "to'langan" : "to'lanmagan"} · {fmt(o.createdAt)}</li>
            ))}</ul>
          )}
          <h3>Ijaralar ({hist.rentals.length})</h3>
          {hist.rentals.length === 0 ? <p className="msg">Yo'q</p> : (
            <ul className="plain">{hist.rentals.map((r) => (
              <li key={r.id}>{r.bookTitle} · {r.days} kun · {HISTORY_STATUS[r.status] ?? r.status} · {fmt(r.createdAt)}</li>
            ))}</ul>
          )}
          <h3>Sharhlar ({hist.reviews.length})</h3>
          {hist.reviews.length === 0 ? <p className="msg">Yo'q</p> : (
            <ul className="plain">{hist.reviews.map((r) => (
              <li key={r.id}>{r.bookTitle} · {'★'.repeat(r.rating)} {r.status === 'hidden' ? '(yashirilgan)' : ''} {r.body ? `— ${r.body}` : ''}</li>
            ))}</ul>
          )}
        </section>
      )}
    </section>
  );
}

/** Sharhlar moderatsiyasi: yashirish / ko'rsatish / o'chirish */
export function AdminReviews() {
  const [status, setStatus] = useState('');
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');
  const load = useCallback(() => api(`/review${status ? `?status=${status}` : ''}`).then(setItems).catch((e) => setErr(e.message)), [status]);
  useEffect(() => { load(); }, [load]);

  const act = async (fn) => { setErr(''); try { await fn(); await load(); } catch (x) { setErr(x.message); } };

  return (
    <section>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="toolbar">
        <h2>Sharhlar <small>· {items.length} ta</small></h2>
        <label className="sort">Holat
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Barchasi</option><option value="visible">Ko'rinadi</option><option value="hidden">Yashirilgan</option>
          </select>
        </label>
      </div>
      {items.length === 0 ? <p className="msg">Sharhlar yo'q.</p> : (
        <div className="scroll"><table>
          <thead><tr><th>Kitob</th><th>Foydalanuvchi</th><th>Baho</th><th>Matn</th><th>Holat</th><th /></tr></thead>
          <tbody>
            {items.map((r) => (
              <tr key={r.id}>
                <td>{r.bookTitle}</td><td>{r.username}</td><td>{r.rating}</td><td>{r.body || '—'}</td>
                <td>{r.status === 'hidden' ? 'Yashirilgan' : 'Ko\'rinadi'}</td>
                <td className="acts">
                  <button className="btn" onClick={() => act(() => api(`/review/${r.id}/moderate`, { method: 'PATCH', body: { status: r.status === 'hidden' ? 'visible' : 'hidden' } }))}>
                    {r.status === 'hidden' ? "Ko'rsatish" : 'Yashirish'}
                  </button>
                  <button className="btn danger" onClick={() => confirm("O'chirilsinmi?") && act(() => api(`/review/${r.id}`, { method: 'DELETE' }))}>O'chirish</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table></div>
      )}
    </section>
  );
}

/** Bildirishnoma e'loni: hammaga yoki tanlangan foydalanuvchilarga */
export function AdminAnnounce() {
  const [f, setF] = useState({ title: '', body: '', ids: '' });
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    setMsg(''); setErr('');
    const ids = f.ids.split(',').map((s) => s.trim()).filter(Boolean);
    if (ids.some((s) => !/^\d+$/.test(s))) { setErr("Foydalanuvchi ID'lari raqam bo'lishi kerak (vergul bilan)"); return; }
    try {
      const res = await api('/notifications/announce', {
        method: 'POST',
        body: { title: f.title, body: f.body, ...(ids.length ? { userIds: ids.map(Number) } : {}) },
      });
      setMsg(`Yuborildi: ${res.sent} ta foydalanuvchiga`);
      setF({ title: '', body: '', ids: '' });
    } catch (x) { setErr(x.message); }
  };

  return (
    <form className="panel form" onSubmit={submit}>
      <h2>E'lon yuborish</h2>
      <div className="fields">
        <label>Sarlavha<input value={f.title} maxLength={150} required onChange={(e) => setF({ ...f, title: e.target.value })} /></label>
        <label>Matn<textarea value={f.body} maxLength={2000} required rows={4} onChange={(e) => setF({ ...f, body: e.target.value })} /></label>
        <label>Foydalanuvchi ID'lari (bo'sh — hammaga)
          <input value={f.ids} placeholder="masalan: 2, 5, 9" onChange={(e) => setF({ ...f, ids: e.target.value })} />
        </label>
      </div>
      {msg && <p className="msg" role="status">{msg}</p>}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn primary">Yuborish</button>
    </form>
  );
}

const FORMAT_NAME = { physical: "Qog'oz", ebook: 'E-kitob', audiobook: 'Audiokitob', interactive: 'Interaktiv' };

/** Statistika: umumiy ko'rsatkichlar va top kitoblar */
export function AdminStats() {
  const [s, setS] = useState(null);
  const [rd, setRd] = useState(null);
  const [err, setErr] = useState('');
  useEffect(() => {
    api('/analytics').then(setS).catch((e) => setErr(e.message));
    api('/analytics/reading').then(setRd).catch(() => setRd(null)); // qo'shimcha blok: xato bo'lsa asosiy statistika ko'rinaveradi
  }, []);

  if (err) return <p className="err" role="alert">{err}</p>;
  if (!s) return <p className="msg" aria-busy="true">Yuklanmoqda…</p>;

  const list = (title, rows) => (
    <div className="panel">
      <h3>{title}</h3>
      {rows.length === 0 ? <p className="msg">Ma'lumot yo'q.</p> : (
        <ol>{rows.map((r) => <li key={r.bookId}>{r.title} <small>· {r.count}</small></li>)}</ol>
      )}
    </div>
  );

  return (
    <section>
      <div className="stats">
        <div className="panel stat"><strong>{s.totalUsers}</strong><small>Foydalanuvchilar</small></div>
        <div className="panel stat"><strong>{s.activeRentals}</strong><small>Faol ijaralar</small></div>
      </div>
      <div className="grid">
        {list('Eng ko\'p ijaraga olingan', s.mostRented)}
        {list('Eng ko\'p sotib olingan', s.mostPurchased)}
        {list('Eng mashhur', s.mostPopular)}
      </div>
      {rd && (
        <>
          <h3 className="stat-h">O'qish</h3>
          <div className="stats">
            <div className="panel stat"><strong>{rd.readers}</strong><small>O'quvchilar</small></div>
            <div className="panel stat"><strong>{rd.readers7d}</strong><small>Oxirgi 7 kunda faol</small></div>
            <div className="panel stat"><strong>{rd.notes}</strong><small>Qaydlar</small></div>
            <div className="panel stat"><strong>{rd.later}</strong><small>Keyin o'qiyman</small></div>
            <div className="panel stat"><strong>{rd.done}</strong><small>O'qib bo'ldim</small></div>
          </div>
          <div className="grid">
            {list("Eng ko'p o'qilgan", rd.topRead)}
            <div className="panel">
              <h3>Eng yuqori baholangan</h3>
              {rd.topRated.length === 0 ? <p className="msg">Ma'lumot yo'q.</p> : (
                <ol>{rd.topRated.map((r) => <li key={r.bookId}>{r.title} <small>· ★ {r.avg} ({r.count})</small></li>)}</ol>
              )}
            </div>
            <div className="panel">
              <h3>Kitob turlari</h3>
              <ul className="plain">{rd.formats.map((f) => <li key={f.format}>{FORMAT_NAME[f.format] ?? f.format} <small>· {f.count}</small></li>)}</ul>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

