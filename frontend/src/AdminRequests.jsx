import { useEffect, useState } from 'react';
import { api } from './api.js';
import Cover from './Cover.jsx';
import { Icon } from './Shell.jsx';

const KIND = { order: "Kitob so'rovi", rental: "Ijara so'rovi", extension: 'Uzaytirish' };

/** Hamma kutilayotgan so'rovlarni bitta ro'yxatga yig'adi (yangisi birinchi) */
export function collectRequests({ orders = [], rentals = [], extensions = [] }) {
  const rows = [
    ...orders.filter((o) => o.paymentStatus !== 'paid' && o.status !== 'cancelled')
      .map((o) => ({ key: `o${o.id}`, kind: 'order', id: o.id, book: o.book, who: o.customer_name, note: `${o.quantity} dona`, at: o.createdAt })),
    ...rentals.map((r) => ({ key: `r${r.id}`, kind: 'rental', id: r.id, book: r.book, who: r.user?.username, note: `${r.days} kun`, at: r.createdAt })),
    ...extensions.map((e) => ({ key: `e${e.id}`, kind: 'extension', id: e.id, book: e.rental?.book, who: e.rental?.user?.username, note: `+${e.days} kun`, at: e.createdAt })),
  ];
  return rows.sort((a, b) => new Date(b.at || 0) - new Date(a.at || 0));
}

const ACTIONS = {
  order: {
    approve: (id) => api(`/order/${id}`, { method: 'PATCH', body: { paymentStatus: 'paid' } }),
    reject: (id) => api(`/order/${id}`, { method: 'PATCH', body: { status: 'cancelled' } }),
  },
  rental: {
    approve: (id) => api(`/rental/${id}/confirm`, { method: 'POST' }),
    reject: (id) => api(`/rental/${id}/reject`, { method: 'POST' }),
  },
  extension: {
    approve: (id) => api(`/rental/extensions/${id}/confirm`, { method: 'POST' }),
    reject: (id) => api(`/rental/extensions/${id}/reject`, { method: 'POST' }),
  },
};

export default function AdminRequests() {
  const [rows, setRows] = useState(null);
  const [err, setErr] = useState('');
  const [sure, setSure] = useState(null); // rad etishni tasdiqlash kutilayotgan qator
  const [busy, setBusy] = useState('');

  const load = () => Promise.all([api('/order'), api('/rental?status=pending'), api('/rental/extensions?status=pending')])
    .then(([orders, rentals, extensions]) => { setRows(collectRequests({ orders, rentals, extensions })); setErr(''); })
    .catch((e) => setErr(e.message));
  useEffect(() => { load(); }, []);

  const act = async (row, what) => {
    setBusy(row.key); setSure(null);
    try { await ACTIONS[row.kind][what](row.id); await load(); } catch (e) { setErr(e.message); } finally { setBusy(''); }
  };

  if (!rows && !err) return <p className="msg" aria-busy="true">Yuklanmoqda…</p>;
  return (
    <section aria-labelledby="req-h">
      <div className="sec-head slim"><h2 id="req-h">So'rovlar {rows && <small>· {rows.length} ta kutmoqda</small>}</h2>
        <button type="button" className="btn soft" onClick={load}>Yangilash</button></div>
      {err && <p className="err" role="alert">{err}</p>}
      {rows && rows.length === 0 && <p className="msg">Hammasi ko'rib chiqilgan: kutilayotgan so'rov yo'q. ✅</p>}
      <ul className="plain req-list">
        {(rows || []).map((r) => (
          <li key={r.key} className="panel req-item">
            <div className="mini-cover sm"><Cover book={r.book || { title: '?', author: '' }} /></div>
            <div className="req-info">
              <strong>{r.book?.title ?? '—'}</strong>
              <small><span className={`badge ${r.kind}`}>{KIND[r.kind]}</span> {r.who ?? '—'} · {r.note}{r.at ? ` · ${new Date(r.at).toLocaleString('uz-UZ')}` : ''}</small>
            </div>
            <div className="acts">
              <button type="button" className="btn approve" disabled={busy === r.key} onClick={() => act(r, 'approve')}><Icon name="check" size={15} /> Tasdiqlash</button>
              {sure === r.key
                ? <button type="button" className="btn danger" disabled={busy === r.key} onClick={() => act(r, 'reject')}>Ha, rad etilsin</button>
                : <button type="button" className="btn reject" disabled={busy === r.key} onClick={() => setSure(r.key)}>Rad etish</button>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
