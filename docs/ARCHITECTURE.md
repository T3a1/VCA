# Architecture

## Stack

- Next.js 16 (App Router, React 19, TypeScript), Tailwind CSS 4.
- Supabase : Postgres + RLS, Auth, pgvector (embeddings 1024 dimensions), client `@supabase/ssr`.
- IA : Gemini (assistant, agents) et embeddings, appelés côté serveur seulement.
- Hébergement : Vercel (crons inclus, déploiement Git désactivé dans `vercel.json`).

## Registre de modules : `src/lib/modules`

- `index.ts` exporte `MODULES` : source unique pour le store, le menu (`navigation`), la palette et l'accueil.
- Chaque module : `id` stable (enregistré en base, ne jamais le renommer), `categorie`, `routes` (la première est l'entrée, chaque préfixe couvre ses sous-pages), `roles` optionnels, `requiert` optionnel.
- Le socle (accueil, recherche, cloud, annonces, aide, modules...) est toujours actif. Les autres s'installent par asso.
- `installes.ts` : `modulesInstalles(assoId)` lit la table `asso_modules`. Renvoie `null` si aucun module n'est enregistré (démo ou table absente) : tout reste visible.

## Cadre et layout par module

- `src/app/<module>/layout.tsx` enveloppe les pages du module.
- `src/app/accueil/Cadre.tsx` (serveur) est le cadre des pages connectées : navigation filtrée par rôle et modules installés, en-tête, palette Ctrl+K, visite guidée. Il utilise `getContexte()` pour l'espace et l'asso actifs.
- Le rôle effectif est `admin_espace` s'il l'est pour son espace, sinon son rôle dans l'asso active.
- Les pages publiques sont dans `src/app/(public)/` (ex. `confidentialite`), plus `connexion`, `inscription`, `invitation`, `partage`, `fonctionnalites` et `api/public/*`.

## Schéma absent : `schemaAbsent`

- `src/lib/supabase/absent.ts` : `schemaAbsent(error)` est vrai pour les codes `42P01`, `42703`, `PGRST205`, `PGRST204` (table ou colonne pas encore migrée).
- Une fonctionnalité dont le schéma manque se masque ou affiche un état vide, sans planter. Ne jamais traiter ces erreurs comme fatales.

## Supabase et droits

- Clients : `src/lib/supabase/server.ts` (session utilisateur), `admin.ts` (service role, contourne la RLS).
- La RLS est activée sur les tables (migrations `*.sql`, appliquées dans l'ordre des noms).
- `requireMember(assoId?)` (`src/lib/auth/index.ts`) vérifie le membre courant. À appeler avant toute action service role.
- Détail des règles : `docs/schema.md`.

## IA : `appelerIA` et `QuotaError`

- `src/lib/ai/limites.ts` : `appelerIA(requete)` met la requête en file (au plus 2 appels simultanés par processus) et réessaie sur 429/503 (délais `Retry-After`, sinon 2 s, 6 s, 15 s).
- Si la limite persiste, il lève `QuotaError`. L'UI affiche `MESSAGE_QUOTA`, sans détail technique.
- Modules IA dans `src/lib/ai/` : assistant (`stream.ts`, `search.ts`, `memory.ts`), résumé de documents (`resume.ts`), quiz, rapport, wiki, vision, embeddings.
- La recherche mémoire passe par la fonction SQL `match_chunks`, appelée avec le rôle du lecteur.

## Crons Vercel

- `/api/discord` : commandes du bot, lecture seule, asso trouvée par `assos.discord_guild_id` : `/prochains` (3 événements), `/obligations` (retard ou sous 30 j), `/question` (assistant sourcé, quota respecté, réponse ≤ 1900 car.), `/evenements`, `/echeances`. Enregistrement : `enregistrerCommande` (bot.ts).
- `/api/discord/rappels` : tous les jours à 08:00 (rappels J-7 et J-1 vers Discord).
- `/api/recap` : chaque lundi à 08:00 (récapitulatif).
- Configurés dans `vercel.json`.

## Pages publiques et API

- `src/app/api/assistant` (chat IA), `api/discord`, `api/recap`, `api/sante` (état des variables d'env et du bot), `api/public` (agenda public).
- Les routes de cron vérifient `Authorization: Bearer $CRON_SECRET` ; sans secret configuré, elles refusent.
