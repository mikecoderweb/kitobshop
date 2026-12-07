// Iqtibosni rasm sifatida saqlash: muqova fonida, matn ustida (ijtimoiy tarmoqqa ulashish uchun).
const W = 1080;
const H = 1350;

function wrap(ctx, text, maxWidth) {
  const lines = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) { lines.push(line); line = word; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

function loadImage(src) {
  return new Promise((resolve) => {
    if (!src) return resolve(null);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

/** Matn o'lchamini sig'adigan eng katta qiymatga moslaydi */
export function fitFont(ctx, text, maxWidth, maxHeight, { max = 76, min = 34, family = 'Georgia, serif' } = {}) {
  for (let size = max; size >= min; size -= 2) {
    ctx.font = `italic 600 ${size}px ${family}`;
    const lines = wrap(ctx, text, maxWidth);
    if (lines.length * size * 1.3 <= maxHeight) return { size, lines };
  }
  ctx.font = `italic 600 ${min}px ${family}`;
  return { size: min, lines: wrap(ctx, text, maxWidth) };
}

export async function renderQuoteImage({ text, author, bookTitle, coverUrl }) {
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  const img = await loadImage(coverUrl);
  if (img) {
    const k = Math.max(W / img.width, H / img.height);
    ctx.filter = 'blur(6px)';
    ctx.drawImage(img, (W - img.width * k) / 2, (H - img.height * k) / 2, img.width * k, img.height * k);
    ctx.filter = 'none';
  } else {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#5b3df5'); g.addColorStop(1, '#14112f');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  }
  const shade = ctx.createLinearGradient(0, 0, 0, H);
  shade.addColorStop(0, 'rgba(10,8,30,.62)'); shade.addColorStop(1, 'rgba(10,8,30,.86)');
  ctx.fillStyle = shade; ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = 'rgba(255,255,255,.18)';
  ctx.font = '700 260px Georgia, serif';
  ctx.fillText('“', 70, 330);

  const pad = 110;
  const { size, lines } = fitFont(ctx, text, W - pad * 2, 760);
  ctx.fillStyle = '#fff';
  ctx.font = `italic 600 ${size}px Georgia, serif`;
  const top = (H - lines.length * size * 1.3) / 2 - 40;
  lines.forEach((l, i) => ctx.fillText(l, pad, top + (i + 1) * size * 1.3));

  ctx.fillStyle = '#ffd27a';
  ctx.font = '700 44px Inter, system-ui, sans-serif';
  ctx.fillText(`— ${author}`, pad, H - 190);
  ctx.fillStyle = 'rgba(255,255,255,.75)';
  ctx.font = '500 34px Inter, system-ui, sans-serif';
  if (bookTitle) ctx.fillText(bookTitle, pad, H - 135);
  ctx.fillStyle = 'rgba(255,255,255,.55)';
  ctx.font = '600 28px Inter, system-ui, sans-serif';
  ctx.fillText('KitobShop', pad, H - 70);
  return new Promise((resolve) => canvas.toBlob((b) => resolve(b), 'image/png'));
}

export async function downloadQuoteImage(q) {
  const blob = await renderQuoteImage(q);
  if (!blob) return false;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = `iqtibos-${(q.author || 'kitob').toLowerCase().replace(/[^a-z0-9]+/g, '-')}.png`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return true;
}
