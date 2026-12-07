#!/usr/bin/env bash
# Zaxira nusxadan tiklash (joriy bazaning USTIGA yozadi!). Ishlatish: ./scripts/restore.sh backups/<sana>
set -euo pipefail
cd "$(dirname "$0")/.."
DIR="${1:?Papkani ko'rsating: ./scripts/restore.sh backups/<sana>}"
[ -f "$DIR/db.sql.gz" ] || { echo "$DIR/db.sql.gz topilmadi" >&2; exit 1; }
read -r -p "Joriy baza va fayllar $DIR dagi nusxa bilan almashtiriladi. Davom etasizmi? (ha/yo'q) " ok
[ "$ok" = "ha" ] || { echo "Bekor qilindi"; exit 0; }
DC="docker compose"
$DC exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -c "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"'
gunzip -c "$DIR/db.sql.gz" | $DC exec -T db sh -c 'psql -U "$POSTGRES_USER" -d "$POSTGRES_DB" -q'
for v in uploads content; do
  [ -f "$DIR/$v.tar.gz" ] && gunzip -c "$DIR/$v.tar.gz" | $DC exec -T backend sh -c 'tar -C /app -xf -'
done
$DC restart backend
echo "Tiklandi ✅"
