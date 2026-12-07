# Xavfsizlik

Bu hujjat saytdagi himoya qatlamlarini va ishga tushirishdan oldingi majburiy qadamlarni tavsiflaydi.

## Qatlamlar

**1. Tarmoq (nginx, `frontend/nginx.conf`)**
- So'rov tezligi: umumiy API 20 so'rov/soniya (burst 60), kirish/ro'yxatdan o'tish/parol tiklash 10 so'rov/daqiqa, sayt 30/soniya. Oshsa — `429`.
- Bir IP'dan bir vaqtda 40 ulanishgacha (`limit_conn`).
- Sekin-so'rov (slowloris) himoyasi: sarlavha 10 s, tana 60 s, `keepalive` 15 s, kichik sarlavha buferlari.
- Standart so'rov hajmi 1 MB. Faqat admin yuklash yo'llari kengaytirilgan (kitob fayli 310 MB, rasm 6 MB).
- Faqat GET/HEAD/POST/PUT/PATCH/DELETE/OPTIONS (TRACE va boshqalar — `405`). Yashirin fayllar (`/.env`, `/.git`) — `404`. `server_tokens off`.
- `/api/docs` (Swagger) tashqaridan yopiq; faqat `127.0.0.1:API_PORT` orqali.
- `X-Forwarded-For` mijozdan olinmaydi (IP soxtalashtirib cheklovni aylanib o'tib bo'lmaydi).
- Sarlavhalar: qat'iy **CSP** (`script-src 'self'` — XSS skriptlari bajarilmaydi), `X-Frame-Options: DENY` (clickjacking), `nosniff`, `Referrer-Policy`, `Permissions-Policy`, COOP/CORP, **HSTS** (HTTPS orqali kelganda).
- `/uploads` fayllari `sandbox` CSP bilan: yuklangan fayl hech qachon skript sifatida bajarilmaydi.

**2. Docker**
- Postgres va backend portlari faqat `127.0.0.1` ga bog'langan: nginx himoyasini aylanib o'tib bo'lmaydi.
- Backend `node` (root emas) foydalanuvchisi bilan ishlaydi; `no-new-privileges`.

**3. Backend (NestJS)**
- **Brute-force:** (foydalanuvchi+IP) 5 xato → 15 daqiqa blok; IP bo'yicha 30; foydalanuvchi bo'yicha 50 (taqsimlangan hujum). Begona IP haqiqiy foydalanuvchini bloklay olmaydi.
- Foydalanuvchi bor-yo'qligi javob xabari va vaqtidan sezilmaydi.
- **Parol siyosati:** kamida 8 belgi, oddiy parollar va foydalanuvchi nomini o'z ichiga olgan parollar rad etiladi. Parol `bcrypt` bilan saqlanadi.
- **Sessiya:** token har so'rovda bazadagi holat bilan tekshiriladi (15 s kesh): bloklangan, o'chirilgan yoki roli o'zgargan foydalanuvchi darrov (≤15 s) ta'sir ko'radi. Parol o'zgargach (almashtirish yoki tiklash) barcha eski tokenlar tugaydi. JWT algoritmi `HS256` bilan cheklangan (`alg=none` ishlamaydi).
- **Parol tiklash:** token 256 bit, bazada faqat hash, 30 daqiqa, bir martalik. Havola manzili `APP_URL` dan olinadi (so'rov sarlavhasidan emas — host-header phishing yo'q); production'da `https://` majburiy.
- **Yuklash:** MIME'ga ishonilmaydi — fayl boshidagi baytlar (magic bytes) tekshiriladi (rasm/PDF/audio/HTML), mos kelmasa fayl o'chiriladi. Fayl nomi/kengaytmasi serverda yaratiladi. Raqamli kitoblar ochiq papkadan tashqarida.
- CORS production'da yopiq (`CORS_ORIGIN` bilan ochiladi), Swagger production'da o'chiq (`ENABLE_SWAGGER=true`), API javoblari `Cache-Control: no-store`.
- `ValidationPipe` (`whitelist`) ortiqcha maydonlarni kesadi (mass-assignment yo'q); TypeORM parametrli so'rovlar (SQL injection yo'q).
- Server vaqt chegaralari: `headersTimeout` 20 s, `requestTimeout` 15 daqiqa.

**4. Frontend**
- React matnni avtomatik escape qiladi; `dangerouslySetInnerHTML` faqat ichki ikonkalar uchun.
- Interaktiv kitoblar `sandbox="allow-scripts"` iframe ichida (sayt ma'lumotlariga kira olmaydi).

## Production'ga chiqarishdan oldin (majburiy)

1. `./scripts/gen-secrets.sh https://sizning-domen.uz` — kuchli `JWT_SECRET`, `DB_PASSWORD`, `ADMIN_PASSWORD` yaratadi. Qiymatlarni `.env` ga ko'chiring.
2. `NODE_ENV=production`, `APP_URL=https://...`. Zaif sozlama bo'lsa backend **ishga tushmaydi**.
3. **HTTPS** majburiy: nginx oldiga TLS (Caddy, Cloudflare, load balancer) qo'ying va `X-Forwarded-Proto: https` uzating. Shunda HSTS yoqiladi.
4. Agar nginx oldida yana proksi bo'lsa, `frontend/nginx.conf` boshidagi `set_real_ip_from` / `real_ip_header` ni sozlang (aks holda hamma foydalanuvchi bitta IP bo'lib ko'rinadi va limit hammaga birdan ta'sir qiladi).
5. Katta hajmli (volumetrik) DDoS ni ilova darajasida to'xtatib bo'lmaydi — buning uchun CDN/WAF (Cloudflare va h.k.) kerak. Bu qatlam ilova hujumlarini (flood, brute-force, slowloris) kesadi.
6. Zaxira nusxa: `./scripts/backup.sh` ni cron'ga qo'ying.
7. Qaramliklarni muntazam tekshiring: `npm audit` (backend va frontend), keyin `npm update`.

## Ma'lum cheklovlar
- Brute-force hisoblagichi bitta backend jarayoni xotirasida (qayta ishga tushsa nolga tushadi; ko'p nusxada ishlatilsa Redis kerak).
- Token `localStorage` da saqlanadi (CSP XSS xavfini kamaytiradi, lekin cookie `HttpOnly` kabi mutlaq himoya emas).
- Admin yuklagan interaktiv HTML kitobdagi inline skriptlar CSP sabab bajarilmaydi (hozirgi kitoblar skriptsiz).
- Ikki bosqichli autentifikatsiya (2FA) yo'q.
