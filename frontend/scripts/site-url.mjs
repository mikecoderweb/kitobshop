// Saytning asosiy manzili (canonical, sitemap, Open Graph uchun). Ustuvorlik: SITE_URL > Vercel production domeni > localhost.
export function siteUrl(env = process.env) {
  const raw = env.SITE_URL || (env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:8080');
  return raw.replace(/\/+$/, '');
}
