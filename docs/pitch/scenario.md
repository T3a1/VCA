# Scénario de démo minuté (5 min) avec plan B

Avant de commencer : wiki généré (bouton « Générer depuis les documents », compte Mehdi), `npm run demo:reset` seulement avec l'accord de t3a1 (il efface l'espace de démo), 4 onglets (ou fenêtres privées) déjà connectés : Sarah, Mehdi, Louise, Tom.

| Temps | Compte | Action | Résultat attendu | Plan B |
|---|---|---|---|---|
| 0:00 | aucun | Page d'accueil publique | Constat : le savoir part avec le bureau | Première diapo |
| 0:30 | Sarah | Passation : checklist et entretien avec le sortant | Checklist Président 1/3, bouton « Commencer l'entretien » | Capture d'écran de la checklist |
| 1:15 | Mehdi | Assistant : « Quel traiteur pour le gala et à quel prix ? » | Maison Delattre, 38 € par couvert, source citée | Si quota IA : ouvrir le devis 2026 dans le Cloud |
| 2:00 | Mehdi | Assistant : « Pourquoi avoir changé de salle ? » | Tanneurs fermant à 1h (150 € l'heure sup), Orangerie jusqu'à 4h, sources citées | CR d'AG 2025 dans le Cloud |
| 2:30 | Mehdi | Wiki : « Organiser le gala » | Étapes numérotées | Document `procedure_gala.md` |
| 3:00 | Louise | Calendrier → Obligations | Échéances et statut (certaines « en retard » : à présenter comme l'alerte) | Capture d'écran |
| 3:40 | Tom | Nouvel événement au Gymnase le soir du tournoi (22/01/2027, 19:00–22:00 ; après reseed, voir la date affichée) | Lieu déjà pris, créneau du 29/01/2027 proposé | Montrer les deux événements au calendrier |
| 4:20 | Tom | Conclusion | « Tout le BDE, au même endroit » | Dernière diapo |

## Pannes générales
- Connexion ou site en panne : lancer en local (`npm run build && npm start`, `.env.local`).
- Pas de réseau : vidéo de secours (T34).
- Ne jamais taper de mot de passe à l'écran : se connecter avant.

## Dernière répétition automatique
En ligne, en lecture seule : passation, question sur la salle, obligations, conflit et `/contrats` (vide, formulaire présent) OK. Le wiki était vide : tant qu'il l'est, appliquer le plan B à 2:30.
