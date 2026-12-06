# Installation

[← Sommaire](../README.md)

## Prérequis

Node.js 20+, un projet Supabase (Postgres avec l'extension `vector`), Docker pour les tests de droits (facultatif).

## Lancer en local

```bash
npm install
cp .env.example .env.local
npm run dev            # http://localhost:3000
```

Tout-en-un : `bash scripts/local.sh` (dépendances, tests, puis serveur) ; avec `--check` : tests, build et types, sans serveur.

## Variables d'environnement

Voir `.env.example`. Ne jamais commiter `.env.local`.

| Variable | Rôle |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Accès Supabase côté navigateur |
| `SUPABASE_SERVICE_ROLE_KEY` | Accès administrateur, serveur seulement |
| `GEMINI_API_KEY` | Assistant et agents |
| `RESEND_API_KEY`, `RESEND_FROM` | E-mails (récapitulatif, invitations) |
| `DISCORD_WEBHOOK_URL`, `DISCORD_BOT_TOKEN`, `DISCORD_GUILD_ID` | Rappels et bot Discord |
| `CRON_SECRET` | Protège les routes appelées par les tâches planifiées |
| `SEED_PASSWORD` | Mot de passe des comptes de démonstration |

## Base de données

1. Appliquer `supabase/migrations/` dans l'ordre des noms de fichiers.
2. Charger le jeu de démo : `npm run demo:reset` (espace « Campus Lille », BDE Les Beffrois, données fictives).

Les pages tolèrent une migration pas encore appliquée (fonction `schemaAbsent`) : elles affichent « pas encore activé » au lieu de planter. Schéma : [`schema.md`](schema.md).

## Tests et vérifications

| Commande | Vérifie |
|---|---|
| `npm test` | Tests unitaires de `src/lib` |
| `npm run typecheck` | Types TypeScript |
| `npm run build` | Compilation de production |
| `npm run test:e2e` | Parcours complet dans un navigateur (Playwright, `SEED_PASSWORD` requis) |
| `npm run test:droits` | Droits RLS dans un Postgres jetable (Docker) |
| `npm run test:isolation` | Isolation entre associations |
| `npm run eval:ia` | Qualité des réponses de l'assistant |

## Déploiement

Hébergement Vercel. `vercel.json` déclare deux tâches planifiées : rappels Discord chaque jour à 8 h (`/api/discord/rappels`) et récapitulatif chaque lundi à 8 h (`/api/recap`). Le déploiement automatique par Git est désactivé : on déploie à la main. Exploitation : [`exploitation/README.md`](exploitation/README.md).

## Comptes de démonstration

La page de connexion propose cinq comptes sans mot de passe (ancienne présidente, nouveau président, trésorière, admin de l'espace, président d'un club). Ce mode est réservé aux données fictives.
