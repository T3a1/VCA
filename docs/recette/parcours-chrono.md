# Parcours de démo chronométré (local, dernier main)

Build propre (`tsc` + `next build`) puis `npm run test:e2e` : 5 tests en ~15 s (connexion, modules, conflit gymnase, trésorerie avec justificatif, Cloud).

## Corrigé
- Visite guidée « Bienvenue » bloquait les clics des tests e2e : marquée comme vue avant les tests.
- Erreur serveur « more than one relationship » sur `evenements`/`assos` (notifications, agenda public, billetterie, API publique, lieux) depuis la co-organisation : jointure précisée par `assos!evenements_asso_id_fkey(nom)`.

## Restant
| Gravité | Constat |
|---|---|
| poste de dev | `qrcode` absent de `node_modules` : lancer `npm install` après un pull. |
| poste de dev | Copies « nom 2.ts / nom 3.ts » du Bureau à supprimer, elles cassent `npm run build`. |
