# Passation

Le module de l'AssoHub qui transmet le BDE d'une année à l'autre : documents, comptes, événements et assistant sourcé pour que la nouvelle équipe ne reparte pas de zéro.

**Démo en ligne :** https://assohub.vercel.app
**Présentation :** `docs/pitch/slides.md` · **Script de démo :** `docs/pitch/demo.md`

## Le problème

À chaque renouvellement complet du bureau, le savoir (contacts, comptes, fournisseurs, procédures) part avec l'équipe sortante. Passation le garde, le structure et le rend interrogeable.

## Fonctionnalités

| Module | Rôle | Page |
|---|---|---|
| Passation guidée | Checklist, entretien et fiche de poste par rôle | `/passation` |
| Cloud | Dossiers et documents avec droits par rôle, données sensibles masquées | `/cloud` |
| Assistant | Questions en langage naturel, réponses sourcées sur les documents | `/assistant` |
| Wiki | Procédures, contacts, partenaires, décisions | `/wiki` |
| Calendrier et événements | Échéances, rappels J-7 / J-1, détection de conflits | `/calendrier`, `/evenements` |
| Trésorerie, contrats, adhésions, AG | Suivi du budget, des contrats, des membres, des assemblées | `/tresorerie`, `/contrats`, `/adhesions`, `/ag` |

Captures des écrans clés : plan et emplacements dans `docs/pitch/slides.md`.

## Architecture

- **Front et back :** Next.js (App Router) + React + Tailwind CSS, déployé sur Vercel.
- **Données :** Supabase (Postgres, authentification, RLS, pgvector pour les embeddings). Schéma dans `docs/schema.md`, migrations dans `supabase/migrations/`.
- **IA :** recherche vectorielle (`src/lib/ai/search.ts`) puis génération par Gemini avec citation des sources.
- **Discord :** rappels et bot dans `src/lib/discord`.
- **E-mail :** Resend.
- **Droits :** rôles `admin_espace`, `bureau`, `ancien`, `membre` ; RLS sur toutes les tables.

## Installation

Prérequis : Node.js 20+, un projet Supabase.

```bash
npm install
cp .env.example .env.local   # puis renseigner les clés (ne jamais commiter .env.local)
npm run dev
```

Puis ouvrir http://localhost:3000. Appliquer `supabase/migrations/` dans l'ordre, puis le seed de démo (`npm run demo:reset`).

En une commande (dépendances, tests, puis serveur) : `bash scripts/local.sh`. Avec `--check` : tests, build et types, sans serveur.

Variables d'environnement : voir `.env.example` (Supabase, Gemini, Discord, Resend, `CRON_SECRET`, `SEED_PASSWORD`).

## Limites

- Toutes les données de la démo sont fictives (espace « Campus Lille », BDE Les Beffrois).
- La qualité des réponses de l'assistant dépend des documents importés.
- Pas encore testé avec de vraies associations : pilote à prévoir.
- IA sur l'offre gratuite de Gemini : débit limité.

## Équipe

Projet de l'Epitech VCA (tek3), équipe de 6 : anael009, Artcrus, Léandre Fouret, Romane, sojourner.fr, Thomas.
