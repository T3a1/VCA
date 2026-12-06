# AssoHUB

**La mémoire de ton asso, transmise d'un bureau à l'autre.**
Documents, comptes, événements, contacts et un assistant qui répond d'après les documents de l'asso, pour que la nouvelle équipe ne reparte pas de zéro.

**Démo en ligne :** https://assohub.vercel.app · **Dépôt :** https://github.com/T3a1/VCA

| Ordinateur | Mobile |
|---|---|
| ![Connexion et démo sans mot de passe](docs/img/connexion-bureau.png) | <img src="docs/img/accueil-mobile.png" alt="Accueil sur mobile" width="260"> |

## Sommaire

| Document | Contenu |
|---|---|
| [Présentation](docs/presentation.md) | Le problème, la solution, les rôles, le parcours type |
| [Fonctionnalités](docs/fonctionnalites.md) | Tous les modules, avec captures |
| [Agents IA](docs/agents-ia.md) | Assistant, agents par poste, confirmation avant écriture |
| [Design et mobile](docs/design-et-mobile.md) | Charte graphique, composants, version mobile, accessibilité |
| [Installation](docs/installation.md) | Lancer le projet, variables d'environnement, base de données, démo |
| [Architecture](docs/ARCHITECTURE.md) · [Schéma](docs/schema.md) | Stack, modules, tables et droits |
| [Sécurité](docs/securite/audit.md) | Audit, droits par rôle, RLS |
| [Contribuer](docs/contribuer.md) | Branches, commits, PR, coordination de l'équipe |
| [Pitch](docs/pitch/slides.md) · [Script de démo](docs/pitch/demo.md) | Présentation orale et démo |

## En bref

- **Passation guidée :** checklist, fiches de poste, entretien de sortie.
- **Cloud et wiki :** documents avec droits par rôle, données sensibles masquées.
- **Assistant IA :** réponses sourcées, et agents qui préparent le travail (budgets, billetterie, publications) que l'humain valide.
- **Vie de l'asso :** événements, réunions avec visio, tâches, trésorerie, contrats, adhésions, assemblées générales.
- **Options :** thème clair, sombre ou automatique, anglais, accessibilité.

## Stack

Next.js 16 (App Router, React 19), TypeScript, Tailwind CSS 4, Supabase (Postgres, authentification, RLS, pgvector), Gemini pour l'IA, Resend pour les e-mails, Discord pour les rappels, Vercel pour l'hébergement. Détail dans [Architecture](docs/ARCHITECTURE.md).

## Démarrer

```bash
npm install
cp .env.example .env.local   # renseigner les clés, ne jamais commiter ce fichier
npm run dev                  # http://localhost:3000
```

Étapes complètes (migrations, jeu de démo, tests) : [Installation](docs/installation.md).

## Limites

- Toutes les données de la démo sont fictives (espace « Campus Lille », BDE Les Beffrois).
- La qualité des réponses de l'assistant dépend des documents importés.
- Pas encore testé avec de vraies associations : pilote à prévoir.
- IA sur l'offre gratuite de Gemini : débit limité.
- L'anglais couvre le menu, les titres, les onglets et la page Options ; le reste des pages est en français.

## Équipe

Projet de l'Epitech VCA (tek3), équipe de 6 : anael009, Artcrus, Léandre Fouret, Romane, sojourner.fr, Thomas.
