# Scénario de démo minuté (5 min) avec plan B

Avant de commencer : `npm run demo:reset` la veille, wiki généré, 4 onglets (ou fenêtres privées) déjà connectés : Sarah, Mehdi, Louise, Tom.

| Temps | Compte | Action | Résultat attendu | Plan B |
|---|---|---|---|---|
| 0:00 | aucun | Page d'accueil publique | Constat : le savoir part avec le bureau | Première diapo |
| 0:30 | Sarah | Passation : checklist et fiche de poste | Passation Sarah → Mehdi en cours | Capture d'écran de la checklist |
| 1:15 | Mehdi | Assistant : « Quel traiteur pour le gala et à quel prix ? » | Maison Delattre, 38 € par couvert, source citée | Si quota IA : ouvrir le devis 2026 dans le Cloud |
| 2:00 | Mehdi | Assistant : « Pourquoi avoir changé de salle ? » | Salle des Tanneurs : fermeture à 1h, 150 € l'heure sup | CR d'AG 2025 dans le Cloud |
| 2:30 | Mehdi | Wiki : « Organiser le gala » | Étapes numérotées | Document `procedure_gala.md` |
| 3:00 | Louise | Calendrier → Obligations | Échéances et statut | Capture d'écran |
| 3:40 | Tom | Nouvel événement au Gymnase le soir du tournoi (voir la date affichée par le reseed, 22/01/2027 sinon) | Alerte de conflit, autre date proposée | Montrer les deux événements au calendrier |
| 4:20 | Tom | Conclusion | « Tout le BDE, au même endroit » | Dernière diapo |

## Pannes générales
- Connexion ou site en panne : lancer en local (`npm run build && npm start`, `.env.local`).
- Pas de réseau : vidéo de secours (T34).
- Ne jamais taper de mot de passe à l'écran : se connecter avant.
