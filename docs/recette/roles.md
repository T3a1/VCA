# Recette par rôle (6 comptes), en ligne

Sur https://assohub.vercel.app, dans un navigateur. `npm run test:e2e` passe en local et en ligne (`E2E_BASE_URL=https://assohub.vercel.app`).

## Résultat
- Connexion : OK pour admin, sarah, mehdi, louise, tom, membre.
- 24 pages ouvertes par compte : aucune erreur, page introuvable ou module inactif détecté.
- Assistant (mehdi, traiteur du gala) : répond Maison Delattre, 38 € par couvert, avec le devis 2026 en source.
- Conflit d'événement au gymnase le 22/01/2027 : alerte affichée.

## À corriger
| Gravité | Constat |
|---|---|
| majeur | Wiki vide pour tous les comptes : générer ou relancer le seed avant la démo. |
| majeur | Cloud vide pour `membre` (seed à relancer). `admin` aussi : à confirmer comme voulu. |
| majeur | Entrée « démo » sans compte : renvoie `erreur=demo` (clé service role absente sur Vercel, signalé par le chef). |

## Non couvert
Dépôt de document, masquage, formulaires des nouveaux modules en ligne (vérifiés en local, T208).
