# Direction artistique

Référence stricte : `docs/da/Pitch AssoHub.pdf` (seul le nom change : **Passation**).

## Couleurs (classes Tailwind `bg-*`, `text-*`, `border-*`)
| Token | Hex | Usage |
|---|---|---|
| `fond` | #F4EADD | fond de page |
| `papier` | #FCF4ED | cartes, champs |
| `brun` | #3B2A20 | texte, bordures, fond des sections sombres |
| `terracotta` | #B9532F | accent principal, sous-titres, bouton primaire |
| `moutarde` | #EDB052 | surlignage, accent sur fond brun |
| `sauge` | #7C8455 | accent secondaire, succès |
| `sable` | #E2C0A0 | aplats doux, mascottes |

Pas d'autres couleurs, pas de dégradés, pas de violet/bleu (la capture d'écran du PDF n'est pas une référence).

## Typo
- Titres : `font-titre` (Oswald Bold, MAJUSCULES), appliqué d'office à `h1`-`h3`.
- Texte : `font-texte` (Open Sauce One 300/400/600), police par défaut.
- Mot clé d'un titre : classe `surligne` (aplat moutarde).

## Formes
- Cartes : `bg-papier border border-brun rounded-carte`, ombre décalée `shadow-carte` en option.
- Listes à puces : barre verticale épaisse terracotta / moutarde / sauge en alternance.
- Étapes : pastilles rondes numérotées reliées par un trait brun.
- Mascottes : gélules (haut arrondi, bas droit) de hauteurs croissantes, deux yeux ronds blancs à pupilles brunes, posées en bas à droite.
