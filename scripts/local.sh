#!/usr/bin/env bash
# Lance l'application en local en une commande : bash scripts/local.sh  (ou : npm run local)
# Options : --check (tests, build et types, sans lancer le serveur)
set -euo pipefail
cd "$(dirname "$0")/.."

if [ ! -f .env.local ]; then
  cp .env.example .env.local
  echo "J'ai créé .env.local : remplis-le (valeurs à demander à t3a1, en privé), puis relance."
  exit 1
fi

manquantes=""
for v in NEXT_PUBLIC_SUPABASE_URL NEXT_PUBLIC_SUPABASE_ANON_KEY SUPABASE_SERVICE_ROLE_KEY GEMINI_API_KEY SEED_PASSWORD; do
  # Vérifie la présence sans jamais afficher la valeur.
  grep -Eq "^$v=[\"']?[^\"'[:space:]]" .env.local || manquantes="$manquantes $v"
done
if [ -n "$manquantes" ]; then
  echo "Variables vides ou absentes dans .env.local :$manquantes"
  exit 1
fi

echo "== Dépendances"
npm install --no-audit --no-fund --silent

echo "== Tests"
npm test

if [ "${1:-}" = "--check" ]; then
  echo "== Build et types"
  npm run build
  npm run typecheck
  exit 0
fi

echo "== Application : http://localhost:3000 (Ctrl+C pour arrêter)"
echo "   La base est partagée avec la démo : ne lance ni seed ni demo:reset."
exec npm run dev
