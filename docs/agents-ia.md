# Agents IA

[← Sommaire](../README.md)

## Assistant

`/assistant` répond d'après les documents de l'association : recherche vectorielle (pgvector), puis génération par Gemini avec citation des sources. Sans source pertinente, il le dit au lieu d'inventer. Les questions restées sans réponse sont listées pour que le bureau complète la base.

Dans le chat, une commande comme `@Créer une tâche…` prépare une action : une carte de confirmation s'affiche, rien n'est écrit tant que l'humain n'a pas validé.

## Agents par poste

`/assistant/agents` (réservé au bureau). Un agent par poste prépare le travail, l'humain relit puis confirme.

| Agent | Prépare |
|---|---|
| Trésorier | Demande de subvention, tarifs de billetterie |
| Communication | Post pour les réseaux (texte, hashtags, description du visuel), annonce |
| Secrétaire | Compte rendu, résumé de réunion |
| Organisation | Rétroplanning d'événement |
| Partenariats | Message de sponsoring |
| Président | Résumé de l'activité |
| Passation | Dossier de passation |

Le pack **Lancer l'événement** enchaîne rétroplanning, billetterie et post en un clic.

![Agents](img/agents-bureau.png)

## Garde-fous

- **Confirmation avant écriture :** chaque livrable est un brouillon (table `agent_brouillons`, visible par son auteur seulement). L'écriture se fait avec les droits de l'utilisateur, donc sous RLS.
- **Réponses JSON validées :** les sorties du modèle passent par des validateurs purs et testés (`src/lib/agents`, `src/lib/assistant`).
- **Journal :** chaque action confirmée est tracée.
- **Pas d'image générée :** le post fournit une description du visuel à créer.
- **Clé API :** `GEMINI_API_KEY`, côté serveur uniquement.
- Évaluation des réponses : `npm run eval:ia` (jeu de questions dans `docs/eval-ia.json`).
