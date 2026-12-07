import { useEffect, useState } from 'react';
import { api } from './api.js';
import Cover from './Cover.jsx';
import { Icon } from './Shell.jsx';

const fmt = (d) => (d ? new Date(d).toLocaleDateString('uz-UZ') : '—');
const PAY = { unpaid: "To'lanmagan", paid: "To'langan", refunded: 'Qaytarilgan' };

/** Admin boshqaruv paneli: KPI, 14 kunlik grafik, top kitoblar, so'nggi buyurtmalar, ijara so'rovlari */
export default function AdminOverview() {
  const [s, setS] = useState(null);
  const [orders, setOrders] = useState([]);
  const [pending, setPending] = useState([]);
  const [daily, setDaily] = useState([]);
  const [err, setErr] = useState('');

  const load = () => Promise.all([
    api('/analytics'),
    api('/order'),
    api('/rental?status=pending'),
    api('/analytics/daily?days=14'),
  ])
    .then(([a, o, p, d]) => { setS(a); setOrders(o); setPending(p); setDaily(d); setErr(''); })
    .catch((e) => setErr(e.message));

  useEffect(() => { load(); }, []);

  const act = async (fn) => {
    setErr('');
    try { await fn(); await load(); } catch (e) { setErr(e.message); }
  };

  if (err && !s) return <p className="err" role="alert">{err}</p>;
  if (!s) return <p className="msg" aria-busy="true">Yuklanmoqda…</p>;

  const topBooks = (s.mostPurchased.length ? s.mostPurchased : s.mostPopular).slice(0, 3);
  const sum = (arr, k) => arr.reduce((t, d) => t + (d[k] || 0), 0);
  const delta = (k) => {
    if (daily.length < 14) return null;
    const prev = sum(daily.slice(0, 7), k);
    const cur = sum(daily.slice(7), k);
    if (!prev) return cur ? 100 : null;
    return Math.round(((cur - prev) / prev) * 100);
  };
  const kpis = [
    ['Foydalanuvchilar', s.totalUsers, 'users', 'violet', null],
    ['Buyurtmalar', orders.length, 'cart', 'green', delta('orders')],
    ['Faol ijaralar', s.activeRentals, 'book', 'blue', delta('rentals')],
    ['Kutilayotgan ijaralar', pending.length, 'bag', 'violet', null],
  ];

  return (
    <section className="overview">
      <div className="page-head">
        <div><h2 className="page-title">Admin Dashboard</h2><p className="sub">Do'kon umumiy holati</p></div>
        <span className="btn soft static">So'nggi 14 kun</span>
      </div>
      {err && <p className="err" role="alert">{err}</p>}

      <div className="stats">
        {kpis.map(([label, val, icon, tone, d]) => (
          <div key={label} className="panel stat">
            <span className={`stat-ico ${tone}`}><Icon name={icon} size={22} /></span>
            <strong>{val}</strong><small>{label}</small>
            {d !== null && <em className={`delta ${d < 0 ? 'down' : 'up'}`}>{d < 0 ? '↓' : '↑'} {d > 0 ? '+' : ''}{d}%</em>}
          </div>
        ))}
      </div>

      <div className="grid2">
        <div className="panel">
          <div className="row">
            <h3>Sotuv va ijaralar</h3>
            <span className="legend"><i className="dot orders" />Buyurtmalar <i className="dot rentals" />Ijaralar</span>
          </div>
          <Chart data={daily} />
        </div>
        <div className="panel">
          <div className="sec-head slim"><h3>Top kitoblar</h3></div>
          {topBooks.length === 0 ? <p className="msg">Ma'lumot yo'q.</p> : (
            <ol className="list-plain top-list">
              {topBooks.map((b, i) => (
                <li key={b.bookId}>
                  <span className="rank">{i + 1}</span>
                  <div className="mini-cover sm"><Cover book={{ title: b.title, author: '', coverUrl: b.coverUrl }} /></div>
                  <div><strong>{b.title}</strong><small>{b.count} ta</small></div>
                  <Icon name="chevr" size={16} />
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

      <div className="grid2 even">
        <div className="panel">
          <div className="sec-head slim"><h3>So'nggi buyurtmalar</h3></div>
          {orders.length === 0 ? <p className="msg">Buyurtma yo'q.</p> : (
            <ul className="list-plain">
              {orders.slice(0, 5).map((o) => (
                <li key={o.id}>
                  <span className="av">{(o.customer_name || '?')[0].toUpperCase()}</span>
                  <div><strong>{o.customer_name}</strong><small>#ORD-{String(o.id).padStart(6, '0')} · {o.book?.title ?? '—'} · {fmt(o.createdAt)}</small></div>
                  <span className={`badge ${o.paymentStatus}`}>{PAY[o.paymentStatus] ?? o.paymentStatus}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="panel">
          <div className="sec-head slim"><h3>Ijara so'rovlari</h3></div>
          {pending.length === 0 ? <p className="msg">Kutilayotgan so'rov yo'q.</p> : (
            <ul className="list-plain">
              {pending.slice(0, 5).map((r) => (
                <li key={r.id}>
                  <div className="mini-cover sm"><Cover book={r.book || { title: '?', author: '' }} /></div>
                  <div>
                    <strong>{r.book?.title}</strong>
                    <small>{r.days} kun · {r.user?.username}</small>
                  </div>
                  <div className="acts">
                    <button className="btn approve" onClick={() => act(() => api(`/rental/${r.id}/confirm`, { method: 'POST' }))}>Tasdiqlash</button>
                    <button className="btn reject" onClick={() => act(() => api(`/rental/${r.id}/reject`, { method: 'POST' }))}>Rad etish</button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

/** Silliq (egri chiziqli) grafik: buyurtmalar va ijaralar, ustiga olib borganda kichik izoh */
function Chart({ data }) {
  const [hi, setHi] = useState(null);
  if (!data.length) return <p className="msg">Ma'lumot yo'q.</p>;
  const W = 640, H = 230, PX = 34, PT = 16, PB = 28;
  const max = Math.max(1, ...data.map((d) => Math.max(d.orders, d.rentals)));
  const x = (i) => PX + (i * (W - PX - 12)) / Math.max(1, data.length - 1);
  const y = (v) => H - PB - (v / max) * (H - PB - PT);
  const path = (key) => {
    const pts = data.map((d, i) => [x(i), y(d[key])]);
    return pts.reduce((acc, [px, py], i) => {
      if (!i) return `M${px},${py}`;
      const [qx, qy] = pts[i - 1];
      const mx = (qx + px) / 2;
      return `${acc} C${mx},${qy} ${mx},${py} ${px},${py}`;
    }, '');
  };
  const area = (key) => `${path(key)} L${x(data.length - 1)},${H - PB} L${x(0)},${H - PB}Z`;
  const ticks = [...new Set([0, 0.5, 1].map((t) => Math.round(max * t)))]; // kichik sonlarda takrorlanmasin
  const h = hi === null ? null : data[hi];
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="chart" role="img" aria-label="14 kunlik buyurtmalar va ijaralar"
      onMouseLeave={() => setHi(null)}>
      <defs>
        <linearGradient id="ch-a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".28" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></linearGradient>
        <linearGradient id="ch-b" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#b9a5ff" stopOpacity=".3" /><stop offset="1" stopColor="#b9a5ff" stopOpacity="0" /></linearGradient>
      </defs>
      {ticks.map((t) => (
        <g key={t}><line x1={PX} x2={W - 8} y1={y(t)} y2={y(t)} className="grid-line" /><text x={PX - 8} y={y(t) + 4} textAnchor="end" className="axis">{t}</text></g>
      ))}
      <path d={area('rentals')} fill="url(#ch-b)" />
      <path d={area('orders')} fill="url(#ch-a)" />
      <path d={path('rentals')} className="line rentals" fill="none" />
      <path d={path('orders')} className="line orders" fill="none" />
      {data.map((d, i) => (
        <g key={d.day}>
          {i % 2 === 0 && <text x={x(i)} y={H - 8} textAnchor="middle" className="axis">{d.day.slice(5)}</text>}
          <rect x={x(i) - 14} y={PT} width="28" height={H - PB - PT} fill="transparent" onMouseEnter={() => setHi(i)} />
        </g>
      ))}
      {h && (
        <g pointerEvents="none">
          <line x1={x(hi)} x2={x(hi)} y1={PT} y2={H - PB} className="grid-line" />
          <circle cx={x(hi)} cy={y(h.orders)} r="5" className="pt orders" />
          <circle cx={x(hi)} cy={y(h.rentals)} r="5" className="pt rentals" />
          <g transform={`translate(${Math.min(Math.max(x(hi) - 62, PX), W - 134)},${PT - 4})`}>
            <rect width="124" height="42" rx="8" className="tip" />
            <text x="10" y="17" className="tip-t">{h.day.slice(5)} · buyurtma: {h.orders}</text>
            <text x="10" y="33" className="tip-t">ijara: {h.rentals}</text>
          </g>
        </g>
      )}
    </svg>
  );
}
