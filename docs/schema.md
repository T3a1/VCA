# Schéma technique

Source de vérité : `supabase/migrations/`, à appliquer dans l'ordre des noms de fichiers.

## Tables

| Table | Contenu |
|---|---|
| `espaces` | École, ville ou fédération |
| `assos` | Associations d'un espace (webhook et serveur Discord) |
| `profiles` | Utilisateurs, créés automatiquement à l'inscription |
| `membres` | Rôle d'un utilisateur dans une asso (`asso_id` nul = admin d'espace) |
| `dossiers` | Dossiers du Cloud, avec `roles_lecture` |
| `documents` | Fichiers déposés, texte stocké déjà masqué |
| `chunks` | Morceaux de texte et embeddings (pgvector, 1024 dimensions) |
| `acces` | Services à transmettre et leur détenteur, jamais de mot de passe |
| `wiki_fiches` | Procédures, contacts, partenaires, décisions |
| `evenements`, `rappels` | Calendrier partagé et rappels J-7 / J-1 |
| `obligations`, `obligations_asso` | Échéances types et échéances d'une asso |
| `passations` | Passation d'un poste : checklist, entretien, fiche de poste |

## Droits

Rôles : `admin_espace`, `bureau`, `ancien`, `membre`. La RLS est activée sur les tables.

- Le bureau lit et écrit les données de son asso.
- Un dossier est lisible par les rôles listés dans `roles_lecture`, et toujours par le bureau.
- Le calendrier est visible dans tout l'espace.
- La recherche mémoire passe par `match_chunks`, appelée côté serveur avec le rôle du lecteur.
- La clé service role contourne la RLS : vérifier le rôle (`requireMember`) avant de l'utiliser.

## Tests

- `npm test` : conflits de dates, masquage et import des documents de démo.
- `npm run test:droits` : droits RLS par rôle sur une base jetable (Docker requis).
