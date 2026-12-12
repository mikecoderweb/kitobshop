import { useEffect, useState } from 'react';
import { api } from './api.js';
import Cover from './Cover.jsx';
import { Icon } from './Shell.jsx';

/** Admin boshqaruv paneli: foydalanuvchilar, o'qish ko'rsatkichlari va top kitoblar */
export default function AdminOverview() {
  const [s, setS] = useState(null);
  const [rd, setRd] = useState(null);
  const [err, setErr] = useState('');

  useEffect(() => {
    api('/analytics').then(setS).catch((e) => setErr(e.message));
    api('/analytics/reading').then(setRd).catch(() => setRd(null)); // qo'shimcha: xato bo'lsa ham panel ochiladi
  }, []);

  if (err && !s) return <p className="err" role="alert">{err}</p>;
  if (!s) return <p className="msg" aria-busy="true">Yuklanmoqda…</p>;

  const kpis = [
    ['Foydalanuvchilar', s.totalUsers, 'users', 'violet'],
    ["O'quvchilar", rd?.readers ?? 0, 'book', 'green'],
    ['Oxirgi 7 kunda faol', rd?.readers7d ?? 0, 'clock', 'blue'],
    ['Qaydlar', rd?.notes ?? 0, 'list', 'amber'],
  ];
  const board = (title, rows) => (
    <div className="panel">
      <div className="sec-head slim"><h3>{title}</h3></div>
      {!rows || rows.length === 0 ? <p className="msg">Ma'lumot yo'q.</p> : (
        <ol className="list-plain top-list">
          {rows.slice(0, 5).map((b, i) => (
            <li key={b.bookId}>
              <span className="rank">{i + 1}</span>
              <div className="mini-cover sm"><Cover book={{ title: b.title, author: '', coverUrl: b.coverUrl }} /></div>
              <div><strong>{b.title}</strong><small>{b.count} ta</small></div>
            </li>
          ))}
        </ol>
      )}
    </div>
  );

  return (
    <section className="overview">
      <div className="page-head">
        <div><h2 className="page-title">Admin Dashboard</h2><p className="sub">Do'kon umumiy holati</p></div>
      </div>
      <div className="stats">
        {kpis.map(([label, val, icon, tone]) => (
          <div key={label} className="panel stat">
            <span className={`stat-ico ${tone}`}><Icon name={icon} size={22} /></span>
            <strong>{val}</strong><small>{label}</small>
          </div>
        ))}
      </div>
      <div className="grid2 even">
        {board("Eng ko'p o'qilgan", rd?.topRead)}
        {board("Eng ko'p saqlangan", s.mostPopular)}
      </div>
    </section>
  );
}
