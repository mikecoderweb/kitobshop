/** Bosh sahifa banneri: kutubxona va nur sochayotgan ochiq kitob (SVG, tashqi rasm kerak emas) */
const SPINES = ['#3b2a63', '#51367f', '#2a2150', '#6b4aa8', '#4a3a8f', '#35286b', '#5d3f96', '#2f2a66'];

function Shelf({ x, y, w, seed = 0 }) {
  const books = [];
  let cx = x;
  let i = seed;
  while (cx < x + w - 10) {
    const bw = 9 + ((i * 7) % 9);
    const bh = 46 + ((i * 13) % 26);
    books.push(<rect key={cx} x={cx} y={y - bh} width={bw} height={bh} rx="1.5" fill={SPINES[i % SPINES.length]} opacity={0.55 + ((i * 3) % 4) * 0.1} />);
    cx += bw + 2;
    i += 3;
  }
  return <g>{books}<rect x={x - 4} y={y} width={w + 8} height="5" rx="2" fill="#241a4a" opacity=".9" /></g>;
}

export function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 760 300" preserveAspectRatio="xMaxYMid slice" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="ha-glow" cx="62%" cy="62%" r="55%">
          <stop offset="0" stopColor="#ffd98a" stopOpacity=".95" />
          <stop offset=".25" stopColor="#ffb44d" stopOpacity=".55" />
          <stop offset=".6" stopColor="#7c5cff" stopOpacity=".22" />
          <stop offset="1" stopColor="#0d0b22" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="ha-page" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff6dc" />
          <stop offset="1" stopColor="#e9c98a" />
        </linearGradient>
        <linearGradient id="ha-cover" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#3a2a78" />
          <stop offset="1" stopColor="#5b3df5" />
        </linearGradient>
      </defs>
      <rect width="760" height="300" fill="#100d28" />
      <Shelf x={20} y={92} w={300} seed={1} />
      <Shelf x={20} y={180} w={300} seed={4} />
      <Shelf x={20} y={268} w={300} seed={7} />
      <Shelf x={430} y={72} w={320} seed={2} />
      <Shelf x={460} y={150} w={290} seed={5} />
      <rect width="760" height="300" fill="url(#ha-glow)" />
      {/* nur */}
      <g opacity=".5" stroke="#ffd98a" strokeWidth="1.2">
        {[-70, -48, -26, -6, 14, 34, 56].map((a) => (
          <line key={a} x1="470" y1="176" x2={470 + Math.sin((a * Math.PI) / 180) * 150} y2={176 - Math.cos((a * Math.PI) / 180) * 150} />
        ))}
      </g>
      {/* ochiq kitob */}
      <ellipse cx="470" cy="236" rx="190" ry="16" fill="#000" opacity=".35" />
      <path d="M470 232 C420 214 340 208 270 222 L270 206 C340 190 420 196 470 214z" fill="url(#ha-cover)" />
      <path d="M470 232 C520 214 600 208 670 222 L670 206 C600 190 520 196 470 214z" fill="url(#ha-cover)" />
      <path d="M470 214 C420 190 350 184 282 198 L282 150 C350 134 420 142 470 170z" fill="url(#ha-page)" />
      <path d="M470 214 C520 190 590 184 658 198 L658 150 C590 134 520 142 470 170z" fill="url(#ha-page)" />
      <path d="M470 170 V214" stroke="#b78a3c" strokeWidth="2" />
      <g stroke="#c9a15a" strokeWidth="1.4" opacity=".7" fill="none">
        <path d="M300 170c40-8 100-6 150 10M300 184c40-8 100-6 150 10M492 180c50-16 110-18 150-10M492 194c50-16 110-18 150-10" />
      </g>
      {/* uchqunlar */}
      <g fill="#ffe3a3">
        {[[420, 120, 2.4], [510, 96, 1.8], [560, 130, 2.6], [380, 90, 1.6], [610, 80, 1.8], [470, 60, 2.2], [530, 52, 1.5], [350, 140, 1.7], [640, 120, 1.5]].map(([x, y, r]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r={r} opacity=".85" />
        ))}
      </g>
    </svg>
  );
}

/** Chap menyu pastidagi reklama: kitoblar stopkasi */
export function BookStack() {
  return (
    <svg className="stack-art" viewBox="0 0 110 80" aria-hidden="true" focusable="false">
      <rect x="14" y="56" width="86" height="14" rx="3" fill="#cfc4ff" />
      <rect x="14" y="56" width="86" height="4" rx="2" fill="#fff" opacity=".55" />
      <rect x="20" y="40" width="76" height="14" rx="3" fill="#8f6bff" />
      <rect x="20" y="40" width="76" height="4" rx="2" fill="#fff" opacity=".35" />
      <rect x="26" y="24" width="64" height="14" rx="3" fill="#6b46f5" />
      <rect x="26" y="24" width="64" height="4" rx="2" fill="#fff" opacity=".3" />
      <rect x="32" y="10" width="52" height="12" rx="3" fill="#a78bff" />
    </svg>
  );
}

/** Yuqoriga o'sayotgan ustunlar: admin reklama kartochkasi */
export function GrowArt() {
  return (
    <svg className="stack-art" viewBox="0 0 110 80" aria-hidden="true" focusable="false">
      <rect x="22" y="48" width="14" height="26" rx="3" fill="#a78bff" />
      <rect x="44" y="36" width="14" height="38" rx="3" fill="#8f6bff" />
      <rect x="66" y="22" width="14" height="52" rx="3" fill="#6b46f5" />
      <path d="M18 40L48 22l16 8 32-22" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M84 8h12v12" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
