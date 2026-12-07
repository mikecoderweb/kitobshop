# KitobShop

Online book store and rental platform: e-books, audiobooks, an in-browser reader, reading streaks and shelves, and an admin panel. Over 500 books, free to read.

**Live demo:** https://kitobshop-tau.vercel.app

![KitobShop home page](docs/screenshot.jpg)

## Features

- Catalog of 500+ books in Uzbek, English, Russian and Turkish, with search suggestions and filters
- E-books (PDF), audiobooks and interactive books, read or played in the browser; offline reading
- Reading progress, notes, reading streaks, and "read later" / "finished" shelves synced to the account
- Rental requests with admin approval; notifications
- Admin panel: books, categories, requests, CSV import, reading statistics
- Light and dark theme, three interface languages (Uzbek, Russian, English), installable PWA

## Security

Rate limiting and brute-force lockout, short-lived token revocation, strict Content-Security-Policy and other headers, file signature checks on uploads, password policy, and a production config guard that refuses to start with weak secrets. Details and known limits: [SECURITY.md](SECURITY.md).

## Stack

- **Frontend:** React 18, Vite, custom i18n
- **Backend:** NestJS 10, TypeScript, TypeORM, JWT, Throttler, Helmet
- **Data:** PostgreSQL (Neon in production), book files in S3-compatible storage (Backblaze B2)
- **Tests:** Jest and Testing Library, about 820 tests
- **Hosting:** Vercel (frontend and serverless API); Docker Compose with nginx for local and self-hosted use

## Run locally

```bash
cp .env.example .env      # set JWT_SECRET and ADMIN_PASSWORD
docker compose up --build
```

Site: http://localhost:8080. The `.env` file is never committed; use `scripts/gen-secrets.sh` to generate strong production secrets.

## Tests

```bash
cd backend && npm ci && npm test
cd frontend && npm ci && npm test
```

## Notes

Book covers are shown for demonstration. All books are free to read in this demo; prices are intentionally hidden.

---

# O'zbekcha hujjat

NestJS + PostgreSQL + React, hammasi Docker'da.

## Ishga tushirish
```bash
cp .env.example .env     # parol va JWT_SECRET ni o'zgartiring
docker compose up --build
```
| Nima | Manzil |
|---|---|
| Frontend (React) | http://localhost:8080 |
| API | http://localhost:3000/api/v1 |
| Swagger | http://localhost:3000/api/docs (yoki http://localhost:8080/api/docs) |

Admin: `.env` dagi `ADMIN_USERNAME` / `ADMIN_PASSWORD` (default: `admin` / `admin12345`) — birinchi ishga tushishda avtomatik yaratiladi.
Ro'yxatdan o'tgan oddiy foydalanuvchi roli: `user`.

## Agar backend ishlamasa
- `docker compose down` → `docker compose up --build`. Eski bazani butunlay tozalash kerak bo'lsa: `docker compose down -v`.
- Portlar band bo'lsa `.env` da `WEB_PORT`, `API_PORT`, `DB_HOST_PORT` ni o'zgartiring (db endi 5433 da ochiladi).
- Loglar: `docker compose logs -f backend`.
- Sxema endi default **avtomatik sinxronlanadi** (`DB_SYNCHRONIZE=true`), shuning uchun eski bazada ham migration to'qnashuvi bo'lmaydi.

## Docker'siz (lokal) ishga tushirish
```bash
cd backend && npm i
npm run db:reset      # eski/buzilgan bazani tozalaydi (faqat dev!)
npm run start:dev     # http://localhost:3000/api/v1
# boshqa terminalda:
cd frontend && npm i && npm run dev   # http://localhost:5173
```
Lokal Postgres'da `kitob` / `kitob123` / `kitobshop` bo'lishi kerak (`psql -U postgres -f database/create-db.sql`).
Boshqa port/parol bo'lsa: `DB_PORT=5433 DB_PASSWORD=... npm run start:dev`.

## Haqiqiy muqovalar va ko'p tilli kitoblar
- Birinchi ishga tushishda backend **fonda** kitoblarning haqiqiy muqovasini Open Library'dan (bepul, kalitsiz) topib, bazani yangilaydi. Internet bo'lmasa yoki topilmasa — avvalgi muqova qoladi; xato bermaydi.
- O'zbek klassikalari (O'tkan kunlar va h.k.) Open Library'da deyarli yo'q, ularning muqovasini admin paneldan "Muqova" tugmasi bilan yuklang.
- Oflayn/CI uchun o'chirish: `DISABLE_REAL_COVERS=true`.
- Kitoblar tillari: `uz`, `ru`, `en`, `tr`, `kk`. Do'konda "Til" tugmalari bilan filtrlanadi, adminda kitob qo'shishda tanlanadi.

## CI/CD (GitHub Actions)
- `.github/workflows/ci.yml` — har push/PR da: backend va frontend testlari + build, so'ng Docker bilan hammasini ko'tarib `scripts/smoke.sh` bilan tekshiradi.
- `.github/workflows/cd.yml` — CI o'tgach `main` dan image'larni GHCR ga yuklaydi. Serverga avtomatik o'rnatish uchun GitHub Secrets: `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY` (ixtiyoriy `DEPLOY_PATH`). Secret yo'q bo'lsa deploy bosqichi o'tkazib yuboriladi.
- Serverda: `docker-compose.prod.yml` + `.env` (DB_PASSWORD, JWT_SECRET, ADMIN_PASSWORD majburiy).
- Repozitoriy ildizi shu `kitobshop/` papkasi bo'lishi kerak (`.github` shu yerda).

## Eshiklar
| Endpoint | Kim |
|---|---|
| GET /category, GET /book, GET /book/featured, GET /book/:id | 🌐 hamma |
| POST /order | 🌐 hamma (mijoz) |
| POST/PATCH/DELETE /category, /book | 🔒 admin |
| GET /order | 🔒 admin |
| POST /auth/register, /auth/login | 🌐 hamma |
| GET /auth/me | 🔒 admin yoki user |

Swagger'da: `POST /auth/login` → `access_token` ni nusxalang → **Authorize** tugmasi → yopishtiring.

## Lokal rivojlantirish (Docker'siz)
```bash
docker compose up db -d
cd backend && npm i && npm run start:dev
cd frontend && npm i && npm run dev   # http://localhost:5173
```
(Lokal backend uchun DB_HOST=localhost default bo'lib turadi; compose'da db porti tashqariga ochilmagan — kerak bo'lsa `ports: ["5432:5432"]` qo'shing.)

## Eslatma
`synchronize: true` faqat o'qish/rivojlantirish uchun. Productionda TypeORM migration ishlating.

## Top kitoblar va muqovalar
- Birinchi ishga tushishda backend **116 ta top kitobni** (8 kategoriya) muqovalari bilan bazaga o'zi yozadi (`backend/src/seed`). Qayta ishga tushirganda takrorlamaydi.
- Muqova rasmlari `backend/uploads/covers/` (Docker'da `uploads` volume) papkasida saqlanadi va `/uploads/...` orqali beriladi.
- Admin panelda kitob qo'shayotganda muqova yuklash mumkin; mavjud kitobga "Muqova" tugmasi bilan almashtiriladi. Swagger: `POST /book/{id}/cover` (multipart, `file`).

## Testlar (Jest)
Backend ham, frontend ham **Jest** bilan sinalgan. Testlar bazasiz va serversiz ishlaydi (hammasi mock).

```bash
# Backend (NestJS + ts-jest)
cd backend && npm install && npm test        # npm run test:cov — qamrov hisoboti bilan

# Frontend (React + Testing Library + jsdom)
cd frontend && npm install && npm test
```

### Backend (`backend/src/**/*.spec.ts`)
| Fayl | Nima sinaladi |
|---|---|
| `order/order.spec.ts` | `orderTotal()` sof funksiyasi |
| `common/base.service.spec.ts` | umumiy CRUD (find/create/update/remove, 404 holatlari) |
| `common/roles.guard.spec.ts` | token yo'q / yaroqsiz / rol yetarli emas / `public` |
| `common/response.interceptor.spec.ts` | javob `{ statusCode, data }` shaklida |
| `common/cover-upload.spec.ts` | faqat jpg/png/webp, 5 MB, tasodifiy fayl nomi |
| `auth/*.spec.ts` | admin yaratish, register/login, parol hash, token payload |
| `book/*.spec.ts`, `category/*.spec.ts`, `order/order.{service,controller}.spec.ts` | service va controller mantig'i |
| `seed/*.spec.ts` | seed ma'lumotlari butunligi, muqova SVG, takror yozmaslik |
| `dto.spec.ts` | class-validator qoidalari (narx ≥ 0, quantity ≥ 1, ...) |
| `permissions.spec.ts` | har bir endpoint kimga ochiq ekani (README jadvali bilan bir xil) |
| `e2e/api.e2e.spec.ts` | haqiqiy HTTP (supertest): guard + validatsiya + multer + javob formati |

### Frontend (`frontend/src/__tests__/*.test.js(x)`)
| Fayl | Nima sinaladi |
|---|---|
| `api.test.js` | `money`, `auth`, `api()` (token, xato xabarlari, 401), `upload()` |
| `Cover.test.jsx` | rasm / zaxira muqova |
| `Login.test.jsx` | kirish, ro'yxatdan o'tish, xato xabarlari |
| `Store.test.jsx` | qidiruv, kategoriya, saralash, ♥ saqlanganlar, sahifalash, buyurtma oynasi |
| `Admin.test.jsx` | kitob/kategoriya CRUD, muqova yuklash, buyurtmalar jadvali |
| `App.test.jsx` | tema, matn o'lchami, kirish/chiqish, admin tugmasi faqat adminga |

`__tests__/helpers.js` — `fetch` ni soxtalashtiruvchi `mockApi()`; testlarga haqiqiy backend kerak emas.

### Eslatma
- Test tuzilishi: `import → describe → it → expect` (Tayyorlash → Chaqirish → Tekshirish).
- `npm run build` spec fayllarni kompilyatsiya qilmaydi (`tsconfig.build.json`).
- Backend testlari muqovalarni haqiqiy `uploads/` ga emas, vaqtinchalik papkaga yozadi (`backend/jest.setup.js`).

## Foydalanuvchi hisobi (yangi)
Ro'yxatdan o'tgan foydalanuvchi (`user` yoki `admin`) uchun. Frontend'da: **Hisobim** tugmasi.

| Endpoint | Nima qiladi |
|---|---|
| GET /profile | O'z profilini olish (parolsiz) |
| PATCH /profile | Ism, familiya, email, telefon (`null` — tozalash). Email takrorlanmas |
| POST /profile/password | Joriy parolni tekshirib, yangisini o'rnatish (bcrypt) |
| POST /profile/avatar | Profil rasmi (multipart `file`, jpg/png/webp, 5 MB) |
| DELETE /profile/avatar | Profil rasmini o'chirish |
| GET /wishlist · POST /wishlist/:bookId · DELETE /wishlist/:bookId | Saqlangan kitoblar (takrorlanmaydi) |
| GET /notifications · PATCH /notifications/:id/read · POST /notifications/read-all | Bildirishnomalar |
| POST /notifications/announce | 🔒 admin: barchaga yoki `userIds` bo'yicha e'lon |
| GET /dashboard | Profil, saqlangan/o'qilmagan soni, so'nggi faollik |

Eslatma: `users` jadvaliga yangi ustunlar (nullable) qo'shilgan. Dev'da `synchronize` ularni o'zi qo'shadi; productionda migration kerak.

## Buyurtma va ijara (yangi)
Ijara: kitobda `availableCopies` (nusxalar soni) bor; nusxa so'rov paytida atomik band qilinadi, bekor qilinsa yoki qaytarilsa qaytariladi. Bir foydalanuvchi bir kitobga bir vaqtda faqat bitta ochiq (pending/active) ijara oladi — bu DB darajasida (partial unique index) ham kafolatlangan.

| Endpoint | Kim | Nima qiladi |
|---|---|---|
| POST /order/mine | 🔒 user/admin | Ro'yxatdan o'tgan foydalanuvchi buyurtmasi (narx bazadan olinadi) |
| GET /order/mine | 🔒 user/admin | O'z buyurtmalari |
| PATCH /order/:id | 🔒 admin | `status` / `paymentStatus` ni o'zgartirish (to'lov — hozircha qo'lda) |
| GET /rental/options?bookId= | 🌐 hamma | Kitob ijara muddatlari va narxlari |
| POST/PATCH/DELETE /rental/options[/:id] | 🔒 admin | Muddat va narxlarni boshqarish |
| POST /rental | 🔒 user/admin | Ijara so'rovi (`bookId`, `optionId`) → `pending` |
| GET /rental/mine | 🔒 user/admin | O'z ijaralari (`remainingDays`, `overdue`) |
| POST /rental/:id/cancel | 🔒 egasi | Faqat `pending` ni bekor qilish |
| GET /rental?status= | 🔒 admin | Barcha ijaralar (`pending`, `active`, `overdue`, `returned`, `cancelled`) |
| POST /rental/:id/confirm | 🔒 admin | To'lov tasdiqlangach ijarani faollashtirish (muddat hisoblanadi) |
| POST /rental/:id/return | 🔒 admin | Qaytarish, nusxa qaytadi |

Eslatmalar: to'lov provayderi (Click/Payme) hali ulanmagan — admin to'lovni `PATCH /order/:id` yoki `confirm` orqali tasdiqlaydi. Ijara `overdue` holati saqlanmaydi, muddat o'tganda ko'rinishda hisoblanadi. "expired" (raqamli kontent uchun) hozircha yo'q, chunki raqamli kitoblar yo'q.

## 2-bosqich: uzaytirish, sharhlar, moderatsiya, statistika
| Endpoint | Kim | Nima qiladi |
|---|---|---|
| POST /rental/:id/extend | 🔒 user | Faol (muddati o'tmagan) ijarani uzaytirish so'rovi (`optionId`) |
| GET /rental/extensions?status= | 🔒 admin | Uzaytirish so'rovlari |
| POST /rental/extensions/:id/confirm · /reject | 🔒 admin | Tasdiqlash (muddat qo'shiladi) yoki rad etish |
| GET /review/book/:bookId | 🌐 hamma | Ko'rinadigan sharhlar, o'rtacha baho, soni |
| GET /review/mine · POST /review · PATCH /review/:id · DELETE /review/:id | 🔒 user | O'z sharhlari (bitta kitobga bitta). Sotib olgan/ijaraga olgan — "tasdiqlangan xaridor" |
| GET /review · PATCH /review/:id/moderate | 🔒 admin | Barcha sharhlar; yashirish/ko'rsatish. DELETE istalgan sharhni o'chiradi |
| GET /user · PATCH /user/:id/status | 🔒 admin | Foydalanuvchilar ro'yxati (parolsiz); hisobni bloklash/faollashtirish. O'zini bloklay olmaydi |
| GET /analytics | 🔒 admin | Foydalanuvchilar, faol ijaralar, ijara daromadi, eng ko'p ijara/sotib olingan/mashhur kitoblar |

**Eslatmalar**
- Bloklangan hisobga kirish rad etiladi (403). Mavjud token muddati (1 kun) tugaguncha ishlashda davom etadi.
- Muddat eslatmalari: ertaga tugaydi va muddati o'tdi. Har biri bir marta yuboriladi. `REMINDER_INTERVAL_MS` (default 1 soat), `DISABLE_REMINDERS=true` bilan o'chiriladi.

## Productionga o'tish (migration)
- Dev'da (`NODE_ENV` production emas): sxema `synchronize` bilan avtomatik yangilanadi.
- Productionda (`NODE_ENV=production`): sxema faqat migration orqali o'zgaradi (`src/database/migrations`). Boshlang'ich migration `Baseline1764633600000` — barcha entity'lardan yaratilgan, bo'sh bazaga ishlaydi (verifikatsiya qilingan).
- Agar productionda allaqachon `synchronize` bilan yaratilgan baza bo'lsa va u joriy sxemaga mos bo'lsa, baseline'ni bajarilgan deb belgilang:
  `INSERT INTO migrations (timestamp, name) VALUES (1764633600000, 'Baseline1764633600000');`
  Eski sxemadan (yangi ustunlar yo'q) ko'chirishda avval ALTER migration kerak bo'ladi.
- Yangi migration yaratish: `npx ts-node ./node_modules/typeorm/cli-ts-node-commonjs.js migration:generate -d src/database/data-source.ts src/database/migrations/NomiKerak` (dist build'dan oldin).

## Admin: rol, tarix, ijara narxlari, nusxalar
| Endpoint | Kim | Nima qiladi |
|---|---|---|
| PATCH /user/:id/role | 🔒 admin | `admin` / `user` rolini o'zgartirish. O'z rolini pasaytira olmaydi. Yangi rol keyingi kirishda kuchga kiradi |
| GET /user/:id/history | 🔒 admin | Foydalanuvchining buyurtmalari, ijaralari va sharhlari (parolsiz) |
| PATCH /rental/options/:id | 🔒 admin | Muddat yoki narxni o'zgartirish |
| PATCH /book/:id | 🔒 admin | `availableCopies` — ijara nusxalari soni (manfiy bo'lmaydi) |

Admin panelda: **Kitoblar** jadvalida "Nusxa" ustuni, **Ijara narxlari** bo'limi (muddat qo'shish, narxni o'zgartirish, o'chirish), **Foydalanuvchilar** bo'limida rol, bloklash va "Tarix" tugmalari.


## Kitob turlari: qog'oz, e-kitob, audiokitob
- Do'konda faqat **haqiqiy muqovasi** bor kitoblar ko'rinadi. Generatsiya qilingan (SVG) soxta muqovalar yo'q. Muqovasi topilmagan kitob do'konda chiqmaydi, admin panelda "Muqova yo'q" deb belgilanadi.
- **Qog'oz kitob:** ijara va sotib olish.
- **E-kitob (PDF)** va **audiokitob (MP3/M4A/OGG):** faqat sotib olish. Admin paneldan kitob turini tanlab, faylni yuklang. Fayl faqat `CONTENT_DIR` (Docker'da `content` volume) ichida saqlanadi va ochiq URL orqali berilmaydi.
- Raqamli kitob faqat tizimga kirgan foydalanuvchi uchun, to'lov tasdiqlangandan keyin ochiladi (`GET /book/:id/content`, token bilan). To'lov tasdiqlanishi: admin buyurtmani `paid` qiladi (`PATCH /order/:id`). Avtomatik to'lov provayderi hali ulanmagan.
- Productionda sxema migration orqali o'zgaradi: `1764806400000-DigitalBooks` (`format`, `contentFile` ustunlari).
- Eslatma: EPUB o'quvchisi hali yo'q, faqat PDF ochiladi.


## Xavfsizlik, parolni tiklash va monitoring (yangi)
- **Production himoyasi:** `NODE_ENV=production` da `JWT_SECRET` (kamida 16 belgi) va `ADMIN_PASSWORD` standart bo'lsa backend
  ishga tushmaydi. Docker image `NODE_ENV=production` bilan yig'iladi; lokal `docker-compose.yml` uni `development` qiladi.
  Vaqtincha chetlab o'tish: `ALLOW_WEAK_SECRETS=true` (tavsiya etilmaydi).
- **Rate limit:** IP boshiga daqiqasiga 300 so'rov (`RATE_LIMIT`), login/register — 10, forgot-password — 5. Oshsa `429`.
  nginx `X-Forwarded-For` ni uzatadi, shuning uchun limit haqiqiy foydalanuvchi IP si bo'yicha ishlaydi.
- **helmet** sarlavhalari va `CORS_ORIGIN` (production compose'da `APP_URL` ga o'rnatiladi).
- **Parolni tiklash:** `POST /auth/forgot-password {email}` → xatda havola `APP_URL/?reset=TOKEN` (30 daqiqa, bir martalik) →
  `POST /auth/reset-password {token, password}`. Email ro'yxatdan o'tishda yoki profilda kiritiladi.
  `SMTP_URL` bo'sh bo'lsa xat yuborilmaydi, havola backend logiga chiqadi: `docker compose logs backend | grep reset=`.
- **Health:** `GET /api/v1/health` (baza ham tekshiriladi). Docker healthcheck shuni ishlatadi.

## Frontend yangiliklari
- Telefonda pastki tab-bar, skeleton yuklanish, harf xatosiga chidamli qidiruv, URL'da holat (`?view=books&cat=3&q=kod`),
  qurilma rejimiga qarab avtomatik tema, PWA (telefonga o'rnatish, PNG ikonkalar, oflayn qobiq).
- E-kitob: oxirgi sahifa, masshtab va tungi rejim saqlanadi. Audiokitob: tezlik va oxirgi joy saqlanadi.

## Haftalik reja
Qarang: `ROADMAP.md` (`splitWeeks()` bilan haftalarga bo'lingan).

## Yangi imkoniyatlar
- **Iqtiboslar** (chap menyu): 133 ta iqtibos muqova rasmi ustida, kun iqtibosi, qidiruv, rasm sifatida saqlash.
- **Narxsiz model:** mijozga narx ko'rsatilmaydi ("Tekin"); so'rov yuboriladi, **admin tasdiqlagach** kitob ochiladi (email ham ketadi).
- **Admin → So'rovlar:** kitob, ijara va uzaytirish so'rovlari bitta ro'yxatda, tasdiqlash/rad etish.
- **Admin → Import:** CSV orqali 200 tagacha kitob, tugallanmagan (muqovasiz) kitoblar ro'yxati.
- **O'quvchi:** progress, xatcho'plar va qaydlar (kirgan foydalanuvchida serverda, qurilmalar orasida), oflayn saqlash, o'qish ketma-ketligi.
- **Katalog:** reyting va "Reyting bo'yicha" saralash, "O'xshash kitoblar", `?book=ID` havolasi va "Ulashish".
- **Zaxira nusxa:** `./scripts/backup.sh` (baza + fayllar), `./scripts/restore.sh backups/<sana>`.
- **To'plamlar:** "Keyin o'qiyman" / "O'qib bo'ldim" (kirgan foydalanuvchida serverda, `/reading/lists`).
- **Qidiruv takliflari:** muqova bilan, klaviatura bilan boshqariladi.
- **Admin → Statistika → O'qish:** o'quvchilar, eng ko'p o'qilgan va eng yuqori baholangan kitoblar (`/analytics/reading`).
- **Kontrast:** asosiy sahifalar ikkala mavzuda WCAG AA (4.5:1) bo'yicha tekshirilgan.
- **Xavfsizlik:** brute-force/DDoS himoyasi, CSP, parol siyosati, sessiyani bekor qilish va boshqalar — qarang `SECURITY.md`.
