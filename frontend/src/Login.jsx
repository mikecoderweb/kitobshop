import { t } from './i18n.js';
import { useState } from 'react';
import { api, auth } from './api.js';
import { BookMark, Icon } from './Shell.jsx';
import { readParams, writeParams } from './url-state.js';

const TITLES = {
  login: () => t("Hisobga kirish"),
  register: () => t("Ro'yxatdan o'tish"),
  forgot: () => t("Parolni tiklash"),
  reset: () => t("Yangi parol o'rnatish"),
};
const SUBMIT = {
  login: () => t("Kirish"),
  register: () => t("Ro'yxatdan o'tish"),
  forgot: () => t("Havola yuborish"),
  reset: () => t("Parolni saqlash"),
};

export default function Login({ onLogin }) {
  const resetToken = useState(() => readParams().get('reset') || '')[0];
  const [mode, setMode] = useState(resetToken ? 'reset' : 'login'); // login | register | forgot | reset
  const [f, setF] = useState({ username: '', password: '', email: '' });
  const [err, setErr] = useState('');
  const [info, setInfo] = useState('');

  const switchMode = (m) => { setMode(m); setErr(''); setInfo(''); };

  const submit = async (e) => {
    e.preventDefault();
    setErr(''); setInfo('');
    try {
      if (mode === 'forgot') {
        const d = await api('/auth/forgot-password', { method: 'POST', body: { email: f.email } });
        setInfo(d.message);
        return;
      }
      if (mode === 'reset') {
        const d = await api('/auth/reset-password', { method: 'POST', body: { token: resetToken, password: f.password } });
        writeParams({ reset: '' });
        setF({ username: '', password: '', email: '' });
        setMode('login');
        setInfo(d.message);
        return;
      }
      const body = mode === 'register'
        ? { username: f.username, password: f.password, ...(f.email.trim() ? { email: f.email.trim() } : {}) }
        : { username: f.username, password: f.password };
      const d = await api(`/auth/${mode}`, { method: 'POST', body });
      auth.save(d);
      onLogin(d.user);
    } catch (e2) { setErr(e2.message); }
  };

  return (
    <div className="login-card">
      <div className="login-art">
        <BookMark size={56} />
        <h2>{t("Kitob o'qing —")}<br />bilim oling!</h2>
        <p>{t("“Kitob — qo'lingizdagi tush.”")}</p>
        <ul>
          <li><Icon name="book" size={18} /> {t("Minglab kitoblar")}</li>
          <li><Icon name="cal" size={18} /> {t("Akkaunt oching — hammasi tekin, admin tasdig'i shart emas")}</li>
          <li><Icon name="shield" size={18} /> {t("Xavfsiz va ishonchli xizmat")}</li>
        </ul>
      </div>
      <form className="login-form" onSubmit={submit}>
        <h2>{TITLES[mode]()}</h2>
        {info && <p className="ok" role="status">{info}</p>}
        {(mode === 'login' || mode === 'register') && (
          <label>Username
            <span className="field"><Icon name="user" size={18} />
              <input value={f.username} onChange={(e) => setF({ ...f, username: e.target.value })} required autoFocus />
            </span>
          </label>
        )}
        {(mode === 'register' || mode === 'forgot') && (
          <label>{mode === 'forgot' ? 'Email' : t("Email (ixtiyoriy — parolni tiklash uchun)")}
            <span className="field"><Icon name="info" size={18} />
              <input type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} required={mode === 'forgot'} autoFocus={mode === 'forgot'} />
            </span>
          </label>
        )}
        {mode !== 'forgot' && (
          <label>{mode === 'reset' ? t("Yangi parol") : 'Parol'}
            <span className="field"><Icon name="shield" size={18} />
              <input type="password" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} required minLength={mode === 'login' ? 1 : 8} autoFocus={mode === 'reset'} />
            </span>
          </label>
        )}
        {err && <p className="err" role="alert">{err}</p>}
        <button className="btn primary wide cta">{SUBMIT[mode]()} <Icon name="chevr" size={18} /></button>
        {mode === 'login' && (
          <button type="button" className="btn link" onClick={() => switchMode('forgot')}>{t("Parolni unutdingizmi?")}</button>
        )}
        {mode === 'reset' ? (
          <button type="button" className="btn link" onClick={() => { writeParams({ reset: '' }); switchMode('login'); }}>{t("Hisobingiz bormi? Kiring")}</button>
        ) : (
          <button type="button" className="btn link" onClick={() => switchMode(mode === 'register' || mode === 'forgot' ? 'login' : 'register')}>
            {mode === 'login' ? t("Hisobingiz yo'qmi? Ro'yxatdan o'ting") : t("Hisobingiz bormi? Kiring")}
          </button>
        )}
      </form>
    </div>
  );
}
