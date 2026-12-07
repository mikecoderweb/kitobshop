import { INestApplication } from '@nestjs/common';

const isProd = (env = process.env) => env.NODE_ENV === 'production';

/** CORS: production'da faqat CORS_ORIGIN ro'yxatidagi manzillar (frontend nginx orqali bir origin'da — CORS kerak emas) */
export function corsOptions(env: NodeJS.ProcessEnv = process.env) {
  if (env.CORS_ORIGIN) return { origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()).filter(Boolean), credentials: false, maxAge: 600 };
  return isProd(env) ? { origin: false } : undefined; // dev: hammaga ochiq (Vite dev server)
}

/** Swagger production'da yopiq (API xaritasini begonalarga ko'rsatmaslik); ENABLE_SWAGGER=true bilan yoqiladi */
export const swaggerEnabled = (env: NodeJS.ProcessEnv = process.env) => !isProd(env) || env.ENABLE_SWAGGER === 'true';

/** Sekin-so'rov (slowloris) va ulanish hujumlariga qarshi server vaqt chegaralari */
export function hardenServer(app: INestApplication, env: NodeJS.ProcessEnv = process.env) {
  const server: any = app.getHttpServer();
  server.headersTimeout = 20_000;       // sarlavhalar 20 soniyada kelishi shart
  server.requestTimeout = Number(env.REQUEST_TIMEOUT_MS) || 15 * 60_000; // katta fayl yuklash uchun uzoq, lekin cheksiz emas
  server.keepAliveTimeout = 5_000;
  server.maxHeadersCount = 100;
  server.maxRequestsPerSocket = 1000;
}

/** Xavfsizlik sarlavhalari (API uchun qat'iy CSP: javobda skript/rasm ishlatilmaydi). Swagger sahifasi alohida yo'l. */
export function apiSecurityHeaders(req: any, res: any, next: () => void) {
  if (!req.path.startsWith('/api/docs')) {
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'; base-uri 'none'");
  }
  // API javoblari (shaxsiy ma'lumot, tokenlar) brauzer/proksi keshida qolmasin; /uploads statik fayllari keshlanadi
  if (req.path.startsWith('/api/v1/')) res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()');
  next();
}
