#!/bin/sh
# Root sifatida faqat volume egaligini to'g'rilaydi, so'ng ilovani oddiy "node" foydalanuvchisi bilan ishga tushiradi.
# (Ilova buzilsa ham hujumchi konteynerda root huquqiga ega bo'lmaydi.)
set -e
mkdir -p /app/uploads /app/content
# Faqat egasi boshqa bo'lgan fayllar o'zgartiriladi (har ishga tushganda butun papkani aylanib chiqmaslik uchun)
find /app/uploads /app/content ! -user node -exec chown node:node {} + 2>/dev/null || true
exec su-exec node "$@"
