const WEAK_SECRETS = ['', 'dev-secret', 'change-me-in-production', 'test-secret'];
const WEAK_ADMIN_PASSWORDS = ['', 'admin12345', 'admin', 'password', '12345678'];
const WEAK_DB_PASSWORDS = ['', 'kitob123', 'postgres', 'password', '12345678'];

/** Production'da zaif/standart maxfiy qiymatlar bilan ishga tushishni to'xtatadi. Muammolar ro'yxatini qaytaradi. */
export function configProblems(env: NodeJS.ProcessEnv = process.env): string[] {
  const problems: string[] = [];
  if (WEAK_SECRETS.includes(env.JWT_SECRET ?? '') || (env.JWT_SECRET ?? '').length < 16) {
    problems.push("JWT_SECRET standart yoki juda qisqa (kamida 16 belgi, tasodifiy bo'lsin)");
  }
  if (WEAK_ADMIN_PASSWORDS.includes(env.ADMIN_PASSWORD ?? '') || (env.ADMIN_PASSWORD ?? '').length < 10) {
    problems.push("ADMIN_PASSWORD standart yoki qisqa (kamida 10 belgi) — almashtiring");
  }
  if (!env.DATABASE_URL && WEAK_DB_PASSWORDS.includes(env.DB_PASSWORD ?? '')) {
    problems.push("DB_PASSWORD standart (kitob123) — almashtiring");
  }
  // Parolni tiklash xatidagi havola shu manzilga boradi: https bo'lmasa token ochiq tarmoqda ketadi, bo'sh bo'lsa localhost'ga
  const app = env.APP_URL ?? '';
  if (!/^https:\/\//i.test(app)) problems.push("APP_URL https:// bilan boshlanishi kerak (parolni tiklash havolasi uchun)");
  return problems;
}

export function assertProductionConfig(env: NodeJS.ProcessEnv = process.env): void {
  if (env.NODE_ENV !== 'production' || env.ALLOW_WEAK_SECRETS === 'true') return;
  const problems = configProblems(env);
  if (problems.length) {
    throw new Error(`Production sozlamasi xavfsiz emas:\n - ${problems.join('\n - ')}\n(Vaqtincha o'tkazish uchun ALLOW_WEAK_SECRETS=true)`);
  }
}
