# Recette par rôle (6 comptes)

Faite en local (`next start`, base de démo) : la connexion en ligne répondait 500. À rejouer en ligne.

## Pages
Les 16 pages connectées répondent 200, sans écran d'erreur, pour les 6 comptes. Les actions (formulaires, assistant, génération du wiki) ne sont pas couvertes.

## Données visibles (RLS)

| Compte | Dossiers | Documents | Accès | Passations | Événements |
|---|---|---|---|---|---|
| admin | 0 | 0 | 0 | 1 | 4 |
| sarah (ancienne) | 4 | 10 | 3 | 1 | 4 |
| mehdi, louise, tom (bureau) | 4 | 10 | 3 | 1 | 4 |
| membre | 0 | 0 | 0 | 0 | 4 |

## Bugs et manques

| # | Gravité | Constat |
|---|---|---|
| 1 | bloquant | En ligne : `POST /connexion` répond 500 (variables Supabase sur Vercel à vérifier). |
| 2 | majeur | Compte `membre` : Cloud et wiki vides (seed à relancer). |
| 3 | majeur | Wiki vide et aucune obligation enregistrée (seed T51 à relancer). |

## Grille à rejouer à l'écran
Connexion, dépôt d'un document, masquage, question à l'assistant, création d'un événement en conflit (22/01/2027), case cochée dans la passation, déconnexion.
