#!/usr/bin/env bash
# Zaxira nusxa: ma'lumotlar bazasi (pg_dump) + yuklangan fayllar (muqovalar, kitob fayllari).
# Ishlatish:  ./scripts/backup.sh [papka]     (standart: ./backups)
# Tiklash:    ./scripts/restore.sh backups/<sana>
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-backups}/$(date +%Y%m%d-%H%M%S)"
mkdir -p "$OUT"
DC="docker compose"
[ -n "${COMPOSE_FILE:-}" ] || true

echo "→ Baza..."
$DC exec -T db sh -c 'pg_dump -U "$POSTGRES_USER" "$POSTGRES_DB"' | gzip > "$OUT/db.sql.gz"

for v in uploads content; do
  echo "→ $v..."
  $DC exec -T backend sh -c "tar -C /app -cf - $v 2>/dev/null || true" | gzip > "$OUT/$v.tar.gz"
done

# Bo'sh yoki buzuq nusxani aniqlash
gunzip -t "$OUT/db.sql.gz" || { echo "XATO: baza nusxasi buzuq" >&2; exit 1; }
[ "$(gunzip -c "$OUT/db.sql.gz" | wc -c)" -gt 1000 ] || { echo "XATO: baza nusxasi juda kichik" >&2; exit 1; }
echo "Tayyor: $OUT ($(du -sh "$OUT" | cut -f1))"
