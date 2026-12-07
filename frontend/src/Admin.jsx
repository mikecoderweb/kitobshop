import { useEffect, useState } from 'react';
import { api, upload } from './api.js';
import Cover from './Cover.jsx';
import { LANGS } from './lang.js';
import { FORMATS, isDigitalBook, isShown } from './book-format.js';
import AdminOverview from './AdminOverview.jsx';
import AdminRequests from './AdminRequests.jsx';
import AdminImport from './AdminImport.jsx';
import { AdminAnnounce, AdminRentalOptions, AdminReviews, AdminRentals, AdminStats, AdminUsers } from './AdminExtras.jsx';

const TABS = [
  ['dashboard', 'Boshqaruv paneli'], ['requests', "So'rovlar"],
  ['book', 'Kitoblar'], ['import', 'Import'], ['category', 'Kategoriyalar'], ['order', 'Buyurtmalar'], ['rentals', 'Ijaralar'],
  ['options', 'Ijara narxlari'], ['users', 'Foydalanuvchilar'], ['reviews', 'Sharhlar'], ['announce', "E'lonlar"], ['stats', 'Statistika'],
];

export default function Admin({ tab: tabProp, setTab: setTabProp, embedded = false } = {}) {
  const [localTab, setLocalTab] = useState('dashboard');
  const tab = tabProp ?? localTab;
  const setTab = setTabProp ?? setLocalTab;
  return (
    <div className="admin-shell">
      <h1 className="page-h">Admin panel</h1>
      {!embedded && (
      <div className="tabs" role="tablist">
        {TABS.map(([k, l]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'on' : ''} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>
      )}
      {tab === 'dashboard' && <AdminOverview />}
      {tab === 'requests' && <AdminRequests />}
      {tab === 'import' && <AdminImport goBooks={() => setTab('book')} />}
      {tab === 'book' && <Books goCategories={() => setTab('category')} />}
      {tab === 'category' && <Categories />}
      {tab === 'order' && <Orders />}
      {tab === 'rentals' && <AdminRentals />}
      {tab === 'options' && <AdminRentalOptions />}
      {tab === 'users' && <AdminUsers />}
      {tab === 'reviews' && <AdminReviews />}
      {tab === 'announce' && <AdminAnnounce />}
      {tab === 'stats' && <AdminStats />}
    </div>
  );
}

function useList(path) {
  const [items, setItems] = useState([]);
  const [err, setErr] = useState('');
  const load = () => api(path).then(setItems).catch((e) => setErr(e.message));
  useEffect(() => { load(); }, [path]);
  const run = async (fn) => { setErr(''); try { await fn(); await load(); } catch (e) { setErr(e.message); } };
  return { items, err, setErr, run };
}

function Categories() {
  const { items, err, run } = useList('/category');
  const [name, setName] = useState('');
  return (
    <section>
      <form className="inline" onSubmit={(e) => { e.preventDefault(); run(async () => { await api('/category', { method: 'POST', body: { name } }); setName(''); }); }}>
        <input placeholder="Yangi kategoriya nomi" value={name} onChange={(e) => setName(e.target.value)} required />
        <button className="btn primary">Qo'shish</button>
      </form>
      {err && <p className="err" role="alert">{err}</p>}
      <div className="scroll">
        <table>
          <thead><tr><th>ID</th><th>Nomi</th><th /></tr></thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td><td>{c.name}</td>
                <td><button className="btn danger" onClick={() => confirm("O'chirilsinmi?") && run(() => api(`/category/${c.id}`, { method: 'DELETE' }))}>O'chirish</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const empty = { title: '', author: '', price: '', is_featured: true, categoryId: '', availableCopies: 0, language: 'uz', format: 'physical' };
const CONTENT_ACCEPT = { ebook: 'application/pdf,.pdf', audiobook: 'audio/mpeg,audio/mp4,audio/ogg,.mp3,.m4a,.ogg', interactive: 'text/html,.html' };

function Books({ goCategories }) {
  const { items, err, setErr, run } = useList('/book/admin/all');
  const [cats, setCats] = useState([]);
  const [f, setF] = useState(empty);
  const [file, setFile] = useState(null);
  const [contentFile, setContentFile] = useState(null);
  const [fileKey, setFileKey] = useState(0);
  const [filter, setFilter] = useState('');
  useEffect(() => { api('/category').then(setCats); }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!f.categoryId) { setErr('Avval kategoriyani tanlang.'); return; }
    run(async () => {
      const b = await api('/book', { method: 'POST', body: { ...f, price: +f.price, categoryId: +f.categoryId, availableCopies: +f.availableCopies } });
      if (file) await upload(`/book/${b.id}/cover`, file);
      if (contentFile && isDigitalBook(b)) await upload(`/book/${b.id}/content`, contentFile);
      setF(empty); setFile(null); setContentFile(null); setFileKey(fileKey + 1);
    });
  };

  const t = filter.toLowerCase();
  const shown = items.filter((b) => !t || b.title.toLowerCase().includes(t) || b.author.toLowerCase().includes(t));

  return (
    <section>
      <form className="panel form" onSubmit={submit}>
        <h2>Yangi kitob</h2>
        <div className="fields">
          <label>Nomi<input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} required /></label>
          <label>Muallif<input value={f.author} onChange={(e) => setF({ ...f, author: e.target.value })} required /></label>
          <label>Narxi (so'm)<input type="number" min="0" value={f.price} onChange={(e) => setF({ ...f, price: e.target.value })} required /></label>
          <label>Kategoriya
            <select value={f.categoryId} onChange={(e) => setF({ ...f, categoryId: e.target.value })}>
              <option value="">Tanlang</option>
              {cats.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Til
            <select value={f.language} onChange={(e) => setF({ ...f, language: e.target.value })}>
              {Object.entries(LANGS).map(([k, [n]]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </label>
          <label>Turi
            <select value={f.format} onChange={(e) => setF({ ...f, format: e.target.value })}>
              {Object.entries(FORMATS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}
            </select>
          </label>
          {isDigitalBook(f) && (
            <label>{f.format === 'ebook' ? 'E-book fayli (PDF)' : f.format === 'interactive' ? 'Interaktiv kitob (HTML fayl)' : 'Audio fayl (MP3, M4A, OGG)'}
              <input key={`c${fileKey}`} type="file" accept={CONTENT_ACCEPT[f.format]} onChange={(e) => setContentFile(e.target.files[0] || null)} />
            </label>
          )}
          <label>Muqova rasmi (jpg, png, webp)
            <input key={fileKey} type="file" accept="image/jpeg,image/png,image/webp" onChange={(e) => setFile(e.target.files[0] || null)} />
          </label>
          <label>Ijara nusxalari (soni)<input type="number" min="0" value={f.availableCopies} onChange={(e) => setF({ ...f, availableCopies: e.target.value })} /></label>
          <label className="check"><input type="checkbox" checked={f.is_featured} onChange={(e) => setF({ ...f, is_featured: e.target.checked })} /> Top kitob</label>
        </div>
        {cats.length === 0 && (
          <p className="msg">Kategoriya yo'q. <button type="button" className="btn link" onClick={goCategories}>Kategoriya qo'shish</button></p>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary">Kitobni qo'shish</button>
      </form>

      <div className="toolbar">
        <h2>Kitoblar <small>· {shown.length} / {items.length}</small></h2>
        <input className="filter" type="search" placeholder="Nom yoki muallif bo'yicha" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      <div className="scroll">
        <table>
          <thead><tr><th>Muqova</th><th>Nomi</th><th>Muallif</th><th>Turi</th><th>Kategoriya</th><th>Til</th><th>Nusxa</th><th>Top</th><th>Holat</th><th /></tr></thead>
          <tbody>
            {shown.map((b) => (
              <tr key={b.id}>
                <td><Cover book={b} size="sm" /></td>
                <td>{b.title}</td><td>{b.author}</td><td>{FORMATS[b.format || 'physical']}</td><td>{b.category?.name}</td><td>{(b.language || 'uz').toUpperCase()}</td>
                <td>
                  <input type="number" min="0" aria-label={`${b.title} nusxalari`} defaultValue={b.availableCopies ?? 0} key={`${b.id}-${b.availableCopies}`}
                    style={{ width: '5rem' }}
                    onBlur={(e) => { const v = Number(e.target.value); if (v !== (b.availableCopies ?? 0)) run(() => api(`/book/${b.id}`, { method: 'PATCH', body: { availableCopies: v } })); }} />
                </td>
                <td><input type="checkbox" aria-label="Top kitob" checked={b.is_featured} onChange={(e) => run(() => api(`/book/${b.id}`, { method: 'PATCH', body: { is_featured: e.target.checked } }))} /></td>
                <td>
                  {isShown(b)
                    ? <span className="pill-ok">Do'konda</span>
                    : <span className="pill-warn">{!b.coverUrl || /\.svg$/i.test(b.coverUrl) ? 'Muqova yo\'q' : 'Fayl yo\'q'}</span>}
                </td>
                <td className="acts">
                  <label className="btn">Muqova
                    <input type="file" hidden accept="image/jpeg,image/png,image/webp" onChange={(e) => { const x = e.target.files[0]; if (x) run(() => upload(`/book/${b.id}/cover`, x)); }} />
                  </label>
                  {isDigitalBook(b) && (
                    <label className="btn">{b.contentFile ? 'Faylni almashtirish' : 'Fayl yuklash'}
                      <input type="file" hidden accept={CONTENT_ACCEPT[b.format]} onChange={(e) => { const x = e.target.files[0]; if (x) run(() => upload(`/book/${b.id}/content`, x)); }} />
                    </label>
                  )}
                  <button className="btn danger" onClick={() => confirm("O'chirilsinmi?") && run(() => api(`/book/${b.id}`, { method: 'DELETE' }))}>O'chirish</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

const PAY = { unpaid: "To'lanmagan", paid: "To'langan", refunded: 'Qaytarilgan' };

function Orders() {
  const { items, err, run } = useList('/order');
  return (
    <section>
      {err && <p className="err" role="alert">{err}</p>}
      {items.length === 0 && <p className="msg">Hozircha buyurtma yo'q.</p>}
      <div className="scroll">
        <table>
          <thead><tr><th>№</th><th>Mijoz</th><th>Kitob</th><th>Soni</th><th>To'lov</th><th>Vaqti</th><th /></tr></thead>
          <tbody>
            {items.map((o) => (
              <tr key={o.id}>
                <td>{o.id}</td><td>{o.customer_name}</td><td>{o.book?.title}</td><td>{o.quantity}</td>
                <td>{PAY[o.paymentStatus] ?? '—'}</td>
                <td>{new Date(o.createdAt).toLocaleString('uz-UZ')}</td>
                <td className="acts">
                  {o.paymentStatus !== 'paid' && o.status !== 'cancelled' && (
                    <button className="btn primary" onClick={() => run(() => api(`/order/${o.id}`, { method: 'PATCH', body: { paymentStatus: 'paid' } }))}>To'landi</button>
                  )}
                  {o.status !== 'cancelled' && (
                    <button className="btn danger" onClick={() => confirm('Buyurtma bekor qilinsinmi?') && run(() => api(`/order/${o.id}`, { method: 'PATCH', body: { status: 'cancelled' } }))}>Bekor qilish</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
