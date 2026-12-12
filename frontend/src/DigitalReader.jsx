import { useEffect, useRef, useState } from 'react';
import { RATES, ZOOMS, loadPrefs, pdfHash, resumeTime, savePrefs } from './reader-prefs.js';
import { fetchBlob } from './api.js';
import { t, useUiLang } from './i18n.js';
import { Icon } from './Shell.jsx';
import Notes from './Notes.jsx';
import { newerProgress, pullReading, pushProgress } from './reading-sync.js';
import { getOffline, hasOffline, offlineSupported, removeOffline, saveOffline } from './offline.js';

/**
 * Raqamli kitob (akkaunt ochgan har bir foydalanuvchi uchun): PDF (e-book), audio pleer yoki interaktiv HTML.
 * Fayl faqat token bilan olinadi. Interaktiv HTML sandbox iframe ichida ochiladi (sayt ma'lumotlariga kirolmaydi).
 */
export default function DigitalReader({ book, autoStart = false }) {
  useUiLang();
  const fmt = book.format;
  const [src, setSrc] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [prefs, setPrefs] = useState(() => loadPrefs(book.id));
  const frame = useRef(null);
  const audio = useRef(null);
  const lastSave = useRef(0);
  const update = (patch) => {
    const next = savePrefs(book.id, patch);
    setPrefs(next);
    if ('page' in patch || 'time' in patch || 'dur' in patch) pushProgress(book.id, next);
  };

  // Boshqa qurilmada o'qilgan bo'lsa, o'sha joydan davom etamiz
  useEffect(() => {
    let alive = true;
    pullReading(book.id).then((data) => {
      const patch = alive && newerProgress(data?.progress, loadPrefs(book.id).at || 0);
      if (patch) setPrefs(savePrefs(book.id, patch));
    });
    return () => { alive = false; };
  }, [book.id]);

  useEffect(() => () => { if (src) URL.revokeObjectURL(src); }, [src]);

  const [saved, setSaved] = useState(false);
  const [offBusy, setOffBusy] = useState(false);
  useEffect(() => { hasOffline(book.id).then(setSaved); }, [book.id]);

  const open = async () => {
    setBusy(true); setErr('');
    try {
      // Internet yo'q bo'lsa — qurilmada saqlangan nusxadan ochamiz
      if (typeof navigator !== 'undefined' && navigator.onLine === false) {
        const b = await getOffline(book.id);
        if (b) { setSrc(URL.createObjectURL(b)); return; }
      }
      try { setSrc(await fetchBlob(`/book/${book.id}/content`)); }
      catch (e) {
        const b = await getOffline(book.id);
        if (!b) throw e;
        setSrc(URL.createObjectURL(b));
      }
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  };

  const toggleOffline = async () => {
    setOffBusy(true); setErr('');
    try {
      if (saved) { await removeOffline(book.id); setSaved(false); }
      else { const blob = await (await fetch(src)).blob(); setSaved(await saveOffline(book.id, blob)); }
    } catch { setErr(t("Oflayn saqlab bo'lmadi")); }
    finally { setOffBusy(false); }
  };
  const offlineBtn = offlineSupported() && src && (
    <button type="button" className={`btn soft${saved ? ' on' : ''}`} aria-pressed={saved} disabled={offBusy} onClick={toggleOffline}>
      {saved ? t("Oflayn saqlangan ✓") : t("Oflayn saqlash")}
    </button>
  );

  // Javondan kitob tanlanganda o'qish darrov boshlanadi (qo'shimcha bosish shart emas)
  useEffect(() => { if (autoStart) open(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const label = fmt === 'audiobook' ? t('dlg.startListen', t("Tinglashni boshlash")) : t('dlg.startRead', t("O'qishni boshlash"));

  return (
    <section className="reader" aria-label={fmt === 'audiobook' ? t("Audio pleer") : t("Kitob o'quvchisi")}>
      {!src ? (
        <button type="button" className="btn primary wide cta" disabled={busy} onClick={open}>
          <Icon name={fmt === 'audiobook' ? 'bars' : 'book'} size={18} /> {busy ? t('dlg.loading', t("Yuklanmoqda…")) : label}
        </button>
      ) : fmt === 'audiobook' ? (
        <>
          <audio
            ref={audio} controls preload="metadata" src={src} className="reader-audio"
            onLoadedMetadata={(e) => {
              e.currentTarget.playbackRate = prefs.rate;
              if (Number.isFinite(e.currentTarget.duration)) update({ dur: Math.floor(e.currentTarget.duration) });
              e.currentTarget.currentTime = resumeTime(prefs.time, e.currentTarget.duration);
            }}
            onTimeUpdate={(e) => {
              const now = Date.now();
              if (now - lastSave.current > 4000) { lastSave.current = now; update({ time: Math.floor(e.currentTarget.currentTime) }); }
            }}
            onPause={(e) => update({ time: Math.floor(e.currentTarget.currentTime) })}
          />
          <div className="reader-bar">
            <label>{t("Tezlik")}
              <select value={prefs.rate} onChange={(e) => { const rate = Number(e.target.value); update({ rate }); if (audio.current) audio.current.playbackRate = rate; }}>
                {RATES.map((r) => <option key={r} value={r}>{r}×</option>)}
              </select>
            </label>
            {offlineBtn}
            {prefs.time > 5 && <small>{t("Oxirgi joy")}: {Math.floor(prefs.time / 60)}:{String(prefs.time % 60).padStart(2, '0')}</small>}
          </div>
          <Notes bookId={book.id} kind="time" getPos={() => audio.current?.currentTime ?? prefs.time}
            onJump={(s) => { if (audio.current) { audio.current.currentTime = s; audio.current.play?.().catch(() => {}); } }} />
        </>
      ) : fmt === 'interactive' ? (
        <>
          <iframe className="reader-frame" title={`${book.title} — interaktiv`} src={src} sandbox="allow-scripts" />
          {offlineBtn && <div className="reader-bar">{offlineBtn}</div>}
          <Notes bookId={book.id} kind="free" />
        </>
      ) : (
        <>
          <div className="reader-bar">
            <label>{t("Sahifa")}
              <input type="number" min="1" value={prefs.page} aria-label={t("Sahifa raqami")}
                onChange={(e) => update({ page: Math.max(1, Number(e.target.value) || 1) })} />
            </label>
            <label>{t("Masshtab")}
              <select value={prefs.zoom} onChange={(e) => update({ zoom: e.target.value })}>
                {ZOOMS.map(([v, n]) => <option key={v} value={v}>{t(n)}</option>)}
              </select>
            </label>
            <button type="button" className={`btn soft${prefs.night ? ' on' : ''}`} aria-pressed={prefs.night} onClick={() => update({ night: !prefs.night })}>
              <Icon name="moon" size={16} /> {t("Tungi rejim")}
            </button>
            <button type="button" className="btn soft" onClick={() => frame.current?.requestFullscreen?.()}>{t("To'liq ekran")}</button>
            {offlineBtn}
          </div>
          <iframe
            ref={frame} className={`reader-frame${prefs.night ? ' night' : ''}`} title={`${book.title} — o'qish`}
            src={`${src}${pdfHash(prefs)}`}
          />
          <Notes bookId={book.id} kind="page" getPos={() => prefs.page} onJump={(p) => update({ page: p })} />
        </>
      )}
      {err && <p className="err" role="alert">{err}</p>}
    </section>
  );
}
