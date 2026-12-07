#!/usr/bin/env bash
# Kuchli maxfiy qiymatlar yaratadi va .env.production.generated fayliga yozadi (mavjud .env ga TEGMAYDI).
# Ishlatish: ./scripts/gen-secrets.sh https://sizning-domen.uz
set -euo pipefail
cd "$(dirname "$0")/.."
APP_URL="${1:-}"
[ -n "$APP_URL" ] || { echo "Ishlatish: $0 https://sizning-domen.uz" >&2; exit 1; }
case "$APP_URL" in https://*) ;; *) echo "APP_URL https:// bilan boshlanishi kerak" >&2; exit 1;; esac
OUT=".env.production.generated"
[ ! -e "$OUT" ] || { echo "$OUT allaqachon bor — avval ko'rib chiqing yoki o'chiring" >&2; exit 1; }
rnd() { openssl rand -base64 "$1" | tr -d '/+=\n' | cut -c1-"$2"; }
umask 077
cat > "$OUT" <<EOT
NODE_ENV=production
APP_URL=$APP_URL
JWT_SECRET=$(openssl rand -hex 32)
DB_PASSWORD=$(rnd 36 28)
ADMIN_USERNAME=admin
ADMIN_PASSWORD=$(rnd 36 20)
EOT
echo "Yozildi: $OUT (faqat sizga o'qish ruxsati). Ichidagi qiymatlarni .env ga ko'chiring va faylni xavfsiz joyda saqlang."
echo "Diqqat: DB_PASSWORD ni mavjud bazada o'zgartirish uchun baza foydalanuvchisi parolini ham yangilash kerak."
