# Fonctionnalités

[← Sommaire](../README.md)

Chaque module s'active par association depuis le store (`/modules`). Le socle (accueil, cloud, annonces, aide, options) est toujours actif.

## Mémoire

| Module | Page | Rôle |
|---|---|---|
| Assistant | `/assistant` | Questions en langage naturel, réponses sourcées, conversations enregistrées |
| Cloud | `/cloud` | Dossiers et documents, droits par rôle, données sensibles masquées |
| Wiki | `/wiki` | Procédures, contacts, partenaires, décisions |
| Passation | `/passation` | Checklist, entretien de sortie, fiche de poste, diaporama de passation |

| Cloud | Passation |
|---|---|
| ![Cloud](img/cloud-bureau.png) | ![Passation](img/passation-bureau.png) |

## Organisation

| Module | Page | Rôle |
|---|---|---|
| Événements | `/evenements` | Fiche, inscriptions publiques, billetterie à tarifs, QR code |
| Calendrier | `/calendrier` | Échéances, rappels J-7 / J-1, détection de conflits, export ICS |
| Réunions | `/reunions` | Ordre du jour, visio intégrée, notes en direct, compte rendu, création des tâches |
| Tâches | `/taches` | Suivi par responsable, liens avec les réunions |
| Matériel | `/materiel` | Prêts et inventaire |

![Événements](img/evenements-bureau.png)

## Gestion

| Module | Page | Rôle |
|---|---|---|
| Trésorerie | `/tresorerie` | Budgets, dépenses, justificatifs, graphiques, export CSV |
| Notes de frais, subventions | `/tresorerie/frais`, `/tresorerie/subventions` | Validation, suivi des dossiers et des comptes rendus dus |
| Contrats, adhésions, AG | `/contrats`, `/adhesions`, `/ag` | Préavis, membres, assemblées |
| Impact | `/impact` | Indicateurs et graphiques par mois |

![Trésorerie](img/tresorerie-bureau.png)

## Transversal

- **Recherche** `Ctrl + K` sur tout l'espace (désactivable dans Options).
- **Notifications** par catégorie, rappels Discord, récapitulatif hebdomadaire par e-mail (lundi 8 h).
- **Statistiques d'usage** anonymes par espace (totaux uniquement, jamais de contenu).
- **Options** : thème, langue, accessibilité. Voir [Design et mobile](design-et-mobile.md).
- **Mode hors ligne** : page de repli et service worker (`public/sw.js`).
