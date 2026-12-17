#!/usr/bin/env bash
# Base Supabase éphémère pour les tests e2e (CI, ou en local sans toucher à ta
# base de dev). Monte un projet Supabase jetable dans .e2e-supabase/ à partir de
# supabase/setup.sql (schéma complet), le démarre, puis exporte les variables
# attendues par l'app :
#   SUPABASE_URL, SUPABASE_KEY (publishable), NUXT_SUPABASE_SECRET_KEY (secret)
# En CI (GITHUB_ENV défini), elles sont ajoutées à l'environnement du job.
# Sinon elles sont écrites dans .e2e-supabase/.env.
#
# Notes :
#  - `set check_function_bodies = off` : setup.sql déclare une fonction avant
#    la table popular_tracks qu'elle lit ; sans ça, l'init d'une base neuve échoue.
#  - Les migrations de supabase/migrations supposent le schéma déjà en place
#    (setup.sql les inclut déjà) : on ne les rejoue pas.
#  - Services inutiles aux tests coupés (studio, storage, edge…) : démarrage
#    plus rapide.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIR="$ROOT/.e2e-supabase"
SUPABASE="npx -y supabase@2"

rm -rf "$DIR"
mkdir -p "$DIR/supabase/migrations"
sed 's/^project_id = .*/project_id = "platine-e2e"/' "$ROOT/supabase/config.toml" > "$DIR/supabase/config.toml"
{
  echo 'set check_function_bodies = off;'
  cat "$ROOT/supabase/setup.sql"
} > "$DIR/supabase/migrations/00000000000000_setup.sql"

cd "$DIR"
$SUPABASE start -x studio,imgproxy,mailpit,inbucket,logflare,vector,edge-runtime,postgres-meta,storage-api,supavisor

eval "$($SUPABASE status -o env)"

OUT="${GITHUB_ENV:-$DIR/.env}"
{
  echo "SUPABASE_URL=$API_URL"
  echo "SUPABASE_KEY=$PUBLISHABLE_KEY"
  echo "NUXT_SUPABASE_SECRET_KEY=$SECRET_KEY"
} >> "$OUT"
echo "Supabase e2e prêt sur $API_URL (variables écrites dans $OUT)"
