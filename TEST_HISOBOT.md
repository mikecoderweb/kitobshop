# KitobShop — testlar hisoboti

Oxirgi o'lchov: 2026-12-07.

| | Suite | Test | Natija | Statements | Branches | Lines |
|---|---|---|---|---|---|---|
| **Backend** (NestJS, ts-jest) | 50 | 490 | hammasi o'tdi | 90.1% | 83.2% | 92.3% |
| **Frontend** (React, Testing Library) | 36 | 326 | hammasi o'tdi | 84.0% | 80.5% | 87.9% |

Ishga tushirish: `cd backend && npm test`, `cd frontend && npm test` (qamrov bilan: `npm run test:cov`).

## Nimalar qamrab olingan
- **Frontend (yangi):** iqtiboslar sahifasi (133 ta, qidiruv, muallif filtri, rasm sifatida saqlash), bosh sahifa qatorlari,
  o'qish progressi, xatcho'plar va qaydlar, javon sozlamalari va ijara javoni, "Tekin" (narx ko'rsatilmaydi), reyting
  va o'xshash kitoblar, tarjimalar to'liqligi testi (`Translations.test.js`).
- **Backend:** auth (login, register, email, parolni tiklash), buyurtma, ijara hayot sikli va uzaytirish,
  sharhlar, analitika, eslatmalar (taymer), ruxsatlar matritsasi, DTO validatsiyasi, DB xatolari filtri,
  fayl yuklash qoidalari, seed, production sozlamalarini tekshirish (`config-guard`), email yuborish, `/health`
  va to'liq HTTP oqimi (`api.e2e.spec.ts`).
- **Frontend:** do'kon, qidiruv (harf xatosiga chidamli), kitob oynasi, login/ro'yxatdan o'tish/parolni tiklash,
  hisob, admin, i18n, e-kitob va audiokitob o'quvchisi (sahifa/joy saqlanishi), URL holati, tema, a11y.
- **splitWeeks()** (`backend/src/common/split-weeks.ts`): chegara holatlari (bo'sh ro'yxat, sig'imdan katta ish,
  0 kun, noto'g'ri qiymatlar).

## Chegara (edge) holatlariga misollar
- Poyga sharoitlari: ijara/buyurtma holati boshqa jarayonda o'zgargan bo'lsa → 409.
- Parolni tiklash: noma'lum email bilan ham bir xil javob; bloklangan hisobga havola yuborilmaydi;
  token bir martalik va 30 daqiqa amal qiladi; bazada faqat sha256 hash saqlanadi.
- URL'dagi noto'g'ri `sort`/`cat` qiymatlari ilovani buzmaydi.
- Buzuq `localStorage` (JSON) va yopiq xotira o'quvchi sozlamalarini buzmaydi.

## Tizim darajasidagi tekshiruv (Docker)
`scripts/smoke.sh` ishlayotgan tizimni tekshiradi: kitoblar soni, ko'p tillilik, kategoriyalar, noto'g'ri login,
admin yo'llari himoyasi, `/health`, xavfsizlik sarlavhalari (helmet), parolni tiklash so'rovi va PWA fayllari.
Qo'lda ham tekshirildi: ro'yxatdan o'tish → tiklash havolasi → yangi parol → eski parol rad etildi →
token qayta ishlatilmadi → login'ga 10 urinishdan keyin 429.

## Qamrov bo'shliqlari (ixtiyoriy yaxshilash)
- Backend funksiyalar qamrovi 66%: asosan migration fayllari va `database/reset.ts` (testlanmaydi).
- Brauzerda avtomatik (E2E) test yo'q: Playwright qo'shish mumkin.
- Eski eslatma: `Store.test.jsx` dagi saralash testi `Intl.Collator` bilan solishtiradi (Node/ICU farqiga chidamli).
