# Recette du scénario de démo (local, dernier main)

Copie propre du dépôt, base de démo, comptes mehdi, membre, admin, sarah, tom.

## OK
- 42 pages par rôle sans écran d'erreur ni module inactif ; liens internes suivis ; export iCal téléchargé.
- Identifiants inconnus : page 404. Mauvais mot de passe, fin avant début : message clair.
- Assistant (traiteur, salle, question hors sujet), conflit au gymnase, brief, frise, cohérence, manques.

## Corrigé
- `/cloud/acces` débordait sur petit écran.
- Brief et assistant affichaient le markdown brut.

## Restant
| Gravité | Constat |
|---|---|
| majeur | Wiki vide : cliquer « Générer depuis les documents » avant la démo. |
| mineur | Limite de 20 affichages par minute et par adresse IP sur les pages IA : au-delà, page 429 en texte brut. |
| poste de dev | Les copies « nom 4.ts » créées par la synchro du Bureau font échouer `npm run build`. |

Non couvert : dépôt de fichiers et formulaires des modules (déjà vérifiés en partie en T208).
