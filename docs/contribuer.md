# Contribuer

[← Sommaire](../README.md)

## Coordination

Les tâches et le tableau d'équipe vivent sur la branche `coord`, jamais sur `main`. On ne les édite pas à la main : `bash scripts/coord.sh` (`status`, `claim`, `set`, `board`, `add`, `sync`, `tasks`).

## Flux de travail

1. `bash scripts/coord.sh status <pseudo>` puis `claim <ID> <pseudo>`.
2. `git checkout -b <ID> origin/main` : une branche par tâche, nommée par son identifiant.
3. Modifier uniquement la zone de la tâche.
4. Vérifier : `npm run typecheck`, `npm test`, `npm run build`.
5. Pousser, ouvrir une PR vers `main`, puis `coord.sh set <ID> r`.
6. Une personne relit et fusionne en squash. On ne pousse pas de code directement sur `main`, sauf petit fix qui compile.

## Commits et PR

Conventional Commits en français, impératif, 72 caractères maximum, sans point final : `type(zone): description`, avec `feat`, `fix`, `style`, `refactor`, `docs`, `test` ou `chore`.

Exemple : `feat(frontend): ajouter l'écran de révision des cartes`. Titre de PR : même format suivi de l'identifiant, `feat(backend): exposer GET /api/cards (T03)`.

## Règles

- Jamais de secret ni de `.env` dans un commit.
- Interface : composants de `src/components/ui` uniquement, charte dans [Design et mobile](design-et-mobile.md).
- Le produit est entièrement codé pendant l'événement : aucun code d'anciens projets.
