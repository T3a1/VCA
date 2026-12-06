# Présentation

[← Sommaire](../README.md)

## Le problème

Une association étudiante change tout son bureau chaque année. Les contacts, les comptes, les fournisseurs et les procédures partent avec l'équipe sortante. La nouvelle équipe repart de zéro, refait les mêmes erreurs et perd des mois.

## La solution

AssoHUB garde ce savoir dans l'association : il est structuré, rangé par rôle et interrogeable en langage naturel. Les anciens transmettent, les nouveaux retrouvent le contexte dès le premier jour.

![Page de connexion avec la démo sans mot de passe](img/connexion-bureau.png)

La page de connexion propose cinq comptes de démonstration, sans mot de passe, pour essayer chaque rôle.

## Les rôles

| Rôle | Ce qu'il fait |
|---|---|
| **Admin de l'espace** | Voit toutes les associations d'un campus, gère les accès |
| **Bureau** | Dirige l'asso : budget, événements, réunions, agents IA |
| **Ancien** | Transmet : documents, entretien de sortie, fiche de poste |
| **Membre** | Consulte, pose des questions, participe aux événements |

Les droits sont appliqués par la base de données (RLS) sur chaque table, pas seulement par l'interface.

## Parcours type

1. L'ancienne présidente dépose ses documents et passe l'entretien de transmission.
2. Le nouveau président ouvre l'**accueil** : une liste de premiers pas et les chiffres clés.
3. Il pose une question à l'**assistant** et obtient une réponse avec ses sources.
4. Il lance un événement : l'**agent** prépare le rétroplanning, la billetterie et le post, il valide.
5. Les rappels partent seuls (Discord, e-mail, récapitulatif du lundi).

![Accueil de l'espace](img/accueil-bureau.png)
