# Design et mobile

[← Sommaire](../README.md)

Référence graphique : [`DA.md`](DA.md) et le PDF `docs/da/Pitch AssoHub.pdf`. Les composants partagés sont dans `src/components/ui` : toute page les utilise, aucune couleur n'est écrite en dur.

## Palette

![Palette AssoHUB](img/palette.svg)

Pas d'autres couleurs, pas de dégradés. Le mode sombre redéfinit les mêmes jetons (`html[data-theme="sombre"]` dans `src/app/globals.css`) avec des contrastes vérifiés.

## Typographie et formes

- **Titres :** Oswald Bold. **Texte :** Open Sauce One (300, 400, 600).
- **Mot clé d'un titre :** surligné en moutarde (classe `surligne`).
- **Cartes :** fond papier, bordure brune fine, coins très arrondis, ombre décalée en option.
- **Mascottes :** trois gélules aux yeux ronds (terracotta, moutarde, sauge), posées en bas des écrans vides et du menu.
- **Listes :** barres verticales épaisses aux trois couleurs d'accent, en alternance.

| Connexion | Accueil |
|---|---|
| ![Connexion](img/connexion-bureau.png) | ![Accueil](img/accueil-bureau.png) |

## Mode sombre

Choix dans **Options** : clair, sombre ou automatique (suit le système). Appliqué avant l'affichage par un petit script dans `<head>`, donc sans flash.

![Accueil en mode sombre](img/accueil-sombre-bureau.png)

## Version mobile

La version mobile suit les codes des applications : moins d'éléments à l'écran, une navigation au pouce, des cibles larges.

| Accueil | Menu « Plus » | Assistant |
|---|---|---|
| <img src="img/accueil-mobile.png" width="220"> | <img src="img/menu-mobile.png" width="220"> | <img src="img/agents-mobile.png" width="220"> |

- **Barre du haut :** titre de la rubrique, flèche de retour sur les sous-pages.
- **Barre du bas :** quatre accès fréquents (accueil, assistant, événements, réunions) et « Plus ». Trait jaune sur l'onglet actif, zone sûre respectée (encoche, barre de gestes).
- **Menu « Plus » :** grille de tuiles icône + libellé par groupe, avec compte et déconnexion en bas.
- **En-tête de page :** recherche et notifications en icônes.
- **Tactile :** champs à 16 px (pas de zoom automatique sur iPhone), boutons d'au moins 2,5 rem, tableaux défilables, pas de surbrillance au toucher.
- **Allégé :** certaines cartes secondaires (activité récente de l'accueil) sont masquées.

Le code est dans `src/components/ui/AppLayout.tsx` (navigation) et la section `@media (max-width: 767px)` de `globals.css`.

## Options et accessibilité

Page `/options` (« Settings » en anglais) :

![Options](img/options-bureau.png)

- thème clair, sombre ou automatique ; langue français / English ;
- taille du texte (normale, grande, très grande) ;
- animations réduites, contraste renforcé, interligne large, police lisible (utile en cas de dyslexie), liens toujours soulignés ;
- raccourcis clavier (`Ctrl + K`) activables ou non ;
- liens vers les notifications, le compte et l'export des données.

Les choix sont enregistrés dans le navigateur (`localStorage`, clé `options`) et dans le profil (colonne `profiles.options`), reprise sur un nouvel appareil. Logique pure testée dans `src/lib/options.ts`. Audit détaillé : [`recette/accessibilite.md`](recette/accessibilite.md).

## Langue

Le dictionnaire français → anglais est dans `src/i18n/index.ts` (`traduire`). Il couvre le menu, les titres, les onglets et la page Options. Pour traduire une page, ajouter ses textes au dictionnaire.
