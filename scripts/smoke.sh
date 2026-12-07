#!/usr/bin/env bash
# Tutun sinovi: ishga tushgan tizim to'g'ri javob beryaptimi? Ishlatish: bash scripts/smoke.sh http://localhost:8080
set -u
BASE="${1:-http://localhost:8080}"
fail() { echo "XATO: $1"; exit 1; }

echo "Backend tayyor bo'lishini kutyapman (eng ko'pi bilan 3 daqiqa)…"
for i in $(seq 1 90); do
  code=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/v1/book" || true)
  [ "$code" = "200" ] && break
  sleep 2
done
[ "$code" = "200" ] || fail "/api/v1/book javob bermadi (oxirgi status: $code)"

# Muqovalar fonda yuklanadi va ro'yxatga muqovasi tayyor kitoblar kiradi: soni yetarli bo'lguncha kutamiz
MIN_BOOKS="${MIN_BOOKS:-100}"
echo "Kitoblar ro'yxati to'lishini kutyapman (kamida $MIN_BOOKS ta, eng ko'pi bilan 5 daqiqa)…"
count=0
for i in $(seq 1 100); do
  books=$(curl -s "$BASE/api/v1/book")
  count=$(echo "$books" | grep -o '"title"' | wc -l | tr -d ' ')
  [ "$count" -ge "$MIN_BOOKS" ] && break
  sleep 3
done
[ "$count" -ge "$MIN_BOOKS" ] || fail "kitoblar soni kam: $count (kamida $MIN_BOOKS bo'lishi kerak)"
echo "OK: $count ta kitob"

echo "$books" | grep -q '"language":"ru"' || fail "ruscha kitoblar topilmadi"
echo "$books" | grep -q '"language":"en"' || fail "inglizcha kitoblar topilmadi"
echo "OK: ko'p tilli kitoblar bor"

curl -s "$BASE/api/v1/category" | grep -q '"name"' || fail "kategoriyalar yo'q"
echo "OK: kategoriyalar"

# Noto'g'ri kirish rad etilishi kerak (xato holat)
bad=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/v1/auth/login" -H 'Content-Type: application/json' -d '{"username":"yoq","password":"xato"}')
[ "$bad" = "401" ] || fail "noto'g'ri login 401 qaytarishi kerak, keldi: $bad"
echo "OK: noto'g'ri login rad etildi"

# Admin ruxsatsiz joyga kirmasligi kerak
noauth=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/v1/analytics")
[ "$noauth" = "401" ] || [ "$noauth" = "403" ] || fail "tokensiz /analytics yopiq bo'lishi kerak, keldi: $noauth"
echo "OK: admin yo'llari himoyalangan"

# Frontend va favicon
curl -s "$BASE/" | grep -q 'id="root"' || fail "frontend ochilmadi"
ct=$(curl -s -o /dev/null -w '%{http_code}' "$BASE/favicon.svg")
[ "$ct" = "200" ] || fail "favicon.svg topilmadi ($ct)"
echo "OK: frontend va favicon"

# Sog'liq tekshiruvi va xavfsizlik sarlavhalari
curl -s "$BASE/api/v1/health" | grep -q '"status":"ok"' || fail "/api/v1/health ok qaytarmadi"
echo "OK: health"
curl -sI "$BASE/api/v1/book" | grep -qi '^x-content-type-options: nosniff' || fail "helmet sarlavhalari yo'q"
echo "OK: xavfsizlik sarlavhalari"

# Parolni tiklash: noma'lum emailga ham bir xil javob (email bor-yo'qligi sezdirilmaydi)
fp=$(curl -s -o /dev/null -w '%{http_code}' -X POST "$BASE/api/v1/auth/forgot-password" -H 'Content-Type: application/json' -d '{"email":"yoq@example.uz"}')
[ "$fp" = "201" ] || fail "forgot-password 201 qaytarishi kerak, keldi: $fp"
echo "OK: parolni tiklash so'rovi"

# PWA fayllari
for f in manifest.webmanifest sw.js icon-192.png icon-512.png; do
  [ "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/$f")" = "200" ] || fail "$f topilmadi"
done
echo "OK: PWA fayllari"

# Yangi imkoniyatlar: reyting maydonlari, himoyalangan yo'llar
curl -s "$BASE/api/v1/book" | grep -q '"reviewCount"' || fail "kitoblarda reviewCount yo'q"
echo "OK: reyting maydonlari"
for spec in "GET reading/1" "POST book/import" "PUT reading/1/progress" "GET reading/lists" "PUT reading/lists/1" "GET analytics/reading"; do
  set -- $spec
  code=$(curl -s -o /dev/null -w '%{http_code}' -X "$1" -H 'Content-Type: application/json' -d '{}' "$BASE/api/v1/$2")
  [ "$code" = "401" ] || fail "$1 $2 tokensiz 401 qaytarishi kerak, keldi: $code"
done
echo "OK: qaydlar va import tokensiz yopiq"

# Xavfsizlik: sarlavhalar, yopiq yo'llar, zaif parol
h=$(curl -sI "$BASE/")
for hd in "content-security-policy" "x-frame-options: DENY" "x-content-type-options: nosniff" "referrer-policy" "permissions-policy"; do
  echo "$h" | grep -qi "^$hd" || fail "sarlavha yo'q: $hd"
done
echo "$h" | grep -qi '^server: nginx/' && fail "nginx versiyasi sarlavhada ochiq"
echo "OK: xavfsizlik sarlavhalari (CSP, X-Frame-Options, ...)"
[ "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/api/docs")" = "404" ] || fail "/api/docs tashqariga ochiq"
[ "$(curl -s -o /dev/null -w '%{http_code}' "$BASE/.env")" = "404" ] || fail "/.env ochiq"
[ "$(curl -s -o /dev/null -w '%{http_code}' -X TRACE "$BASE/")" = "405" ] || fail "TRACE metodi yopiq emas"
echo "OK: Swagger, .env va TRACE tashqariga yopiq"
curl -sI "$BASE/api/v1/book" | grep -qi '^cache-control: no-store' || fail "API javoblari no-store emas"
wp=$(curl -s -X POST "$BASE/api/v1/auth/register" -H 'Content-Type: application/json' -d '{"username":"smoke_weak_pw","password":"password"}')
echo "$wp" | grep -q '"statusCode":400' || fail "zaif parol qabul qilindi: $wp"
echo "OK: zaif parol rad etiladi, API keshlanmaydi"

echo "Hammasi joyida ✅"
