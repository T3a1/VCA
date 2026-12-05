# Pitch oral — Passation (5 min)

## Chronomètre (5 min)

| Temps | Partie | Contenu |
|---|---|---|
| 0:00 – 0:45 | Constat | Savoir perdu à chaque renouvellement complet du BDE. |
| 0:45 – 1:30 | Problème | Comment une nouvelle équipe reprend sans perdre l'historique. |
| 1:30 – 2:15 | Solution | Une plateforme unique, passation guidée par rôle. |
| 2:15 – 4:15 | Démo | Suivre `docs/pitch/demo.md` (Sarah, Mehdi, Louise, Tom). |
| 4:15 – 5:00 | Conclusion | Problème → solution → « Tout le BDE, au même endroit. » |

## Questions / réponses jury

1. **Pourquoi « Passation » et pas un simple drive ?** Un drive stocke, Passation guide : parcours par rôle et assistant qui répond avec les sources.
2. **Les données sont-elles réelles ?** Non, tout est fictif (espace « Campus Lille », BDE Les Beffrois).
3. **Comment l'assistant évite-t-il d'inventer ?** Il répond à partir des documents indexés et cite ses sources.
4. **Que devient une donnée sensible (IBAN, numéros) ?** Elle est masquée avant stockage (`masked_count`).
5. **Qui voit quels documents ?** Les droits sont par dossier (`roles_lecture`) : bureau et anciens par défaut.
6. **Et si le bureau sortant ne collabore pas ?** Le module reste utilisable : les documents déjà importés restent accessibles.
7. **Combien coûte le service ?** Un déploiement par association ou espace ; le coût dépend de l'usage IA.
8. **Pourquoi une plateforme et pas plusieurs outils ?** Pour éviter la fragmentation constatée (mails, drives, Discord).
9. **Quelle est la prochaine étape ?** Brancher les vraies assos pilotes et mesurer le temps de prise en main.
10. **Que se passe-t-il si la démo tombe ?** Vidéo de secours (T34) et captures des écrans clés.
