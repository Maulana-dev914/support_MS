#!/usr/bin/env sh
set -eu
cd "$(dirname "$0")/.."
stamp="$(date -u +%Y%m%d%H%M%S)"
dir="prisma/migrations/$stamp_initial"
mkdir -p "$dir"
npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > "$dir/migration.sql"
test -s "$dir/migration.sql"
printf 'Migration SQL gerada em %s\n' "$dir/migration.sql"
printf 'Revise o SQL e versione a pasta migrations antes de executar migrate deploy.\n'