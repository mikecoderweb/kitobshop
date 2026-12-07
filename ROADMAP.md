# KitobShop — haftalik kichik relizlar rejasi

Tamoyil: har bo'lak **haftaga sig'adi** (5 ish kuni) va hafta oxirida **odam ishlata oladi**.
Haftalarga bo'lish `backend/src/common/split-weeks.ts` dagi `splitWeeks(tasks, 5)` bilan hisoblangan (tartib saqlanadi).

## Qilingan (1-reliz)
Do'kon va ijara, sharhlar, admin panel, e-kitob/audiokitob, harf xatosiga chidamli qidiruv, parolni tiklash,
PWA, telefon uchun pastki menyu, xavfsizlik (rate limit, helmet, production tekshiruvi), `/health`, CI/CD, testlar.

## Keyingi haftalar

| Hafta | Bo'laklar | Kunlar | Hafta oxirida odam nima qila oladi |
| --- | --- | --- | --- |
| 1 | Git repo + GitHub, CI birinchi marta ishga tushadi (1); serverga joylash: HTTPS + haqiqiy SMTP (2); xatolarni kuzatish va uptime ogohlantirishi (1) | 4 | Sayt haqiqiy manzilda ochiladi, parolni tiklash xati keladi |
| 2 | Buyurtma/ijara holati haqida email xabarlar (2); Playwright E2E: xarid va ijara oqimi (3) | 5 | Buyurtma holati o'zgarsa email oladi |
| 3 | To'lov, 1-bosqich: Click (4) | 4 | Buyurtmani Click orqali to'laydi |
| 4 | To'lov, 2-bosqich: Payme + admin panelida to'lov holati (3); kitob tavsiyalari "buni o'qiganlar…" (2) | 5 | Payme bilan to'laydi, tavsiyalarni ko'radi |

**To'lov uchun** Click/Payme merchant hisobi va kalitlari kerak (men ularni yarata olmayman). Hisob ochilgach 3-haftani boshlash mumkin.

## Tekshiruv savoli
Hafta oxirida odam bossa nima bo'ladi? Javob chiqmasa, bo'lak hali ish emas, uni kichraytiring.
