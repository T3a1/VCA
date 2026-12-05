# Tâches
`[ ]` libre · `[~]` en cours · `[r]` PR ouverte · `[x]` mergée (modifié uniquement via scripts/coord.sh)
Format : - [ ] ID | titre | pour: pseudo ou - | modèle: haiku/sonnet/opus | skill: nom ou - | zone: dossier | dep: IDs ou -
- [ ] T01 | Init Next.js+TS+Tailwind, tokens DA (couleurs, Oswald/Open Sauce One, rayons) + docs/DA.md + .gitignore | pour: t3a1 | modèle: sonnet | skill: - | zone: racine | dep: -
- [ ] T02 | Schéma BDD Supabase (espaces, assos, membres+rôles, documents, chunks pgvector, wiki, événements, obligations, passations, accès) + RLS de base | pour: t3a1 | modèle: opus | skill: - | zone: supabase/migrations | dep: -
- [ ] T03 | Déployer sur Vercel : URL publique stable, redéploiement auto à chaque merge main, variables d'env | pour: Anoelle | modèle: sonnet | skill: - | zone: racine | dep: T01
- [ ] T04 | Kit UI dans la DA : Button, Card, Badge, Input, Modal, layout avec sidebar, mascottes SVG | pour: rorolalcolo | modèle: sonnet | skill: - | zone: src/components/ui | dep: T01
- [ ] T05 | Auth Supabase (email+mot de passe) + middleware + helper getCurrentMember (asso, rôle) | pour: t3a1 | modèle: sonnet | skill: - | zone: src/lib/auth | dep: T01, T02
- [ ] T06 | Espaces et assos : page espace, annuaire des assos, page asso, sélecteur d'asso | pour: t3a1 | modèle: sonnet | skill: - | zone: src/app/espaces | dep: T04, T05
- [ ] T07 | Dashboard admin d'espace (assos, membres, passations en cours, événements à venir) | pour: t3a1 | modèle: sonnet | skill: - | zone: src/app/espaces | dep: T06
- [ ] T08 | Lib IA serveur : client Claude, embeddings Voyage, recherche vectorielle (RPC match_chunks) | pour: MrLeMaire | modèle: sonnet | skill: - | zone: src/lib/ai | dep: T01, T02
- [ ] T09 | Cloud : dossiers par poste, upload vers Supabase Storage, liste des fichiers, droits par rôle | pour: Gin_Thomas | modèle: sonnet | skill: - | zone: src/app/cloud | dep: T04, T05
- [ ] T10 | Parsers d'import : PDF, DOCX, MD, export Discord JSON, WhatsApp .txt -> texte normalisé | pour: Gin_Thomas | modèle: sonnet | skill: - | zone: src/lib/cloud | dep: T01
- [ ] T11 | Masquage auto (IBAN, téléphones, emails, mots de passe, secrets) + rapport des éléments masqués | pour: Gin_Thomas | modèle: sonnet | skill: - | zone: src/lib/cloud | dep: T10
- [ ] T12 | Pipeline d'ingestion : upload -> parse -> masque -> chunks + embeddings en base | pour: Gin_Thomas | modèle: sonnet | skill: - | zone: src/lib/cloud | dep: T08, T09, T11
- [ ] T13 | Liste « accès à transmettre » (service, détenteur, jamais de mot de passe) + bouton transférer au nouveau bureau | pour: Gin_Thomas | modèle: sonnet | skill: - | zone: src/app/cloud | dep: T09
- [ ] T14 | Génération IA des fiches wiki (procédures, contacts, partenaires, décisions) depuis les chunks, avec sources | pour: MrLeMaire | modèle: sonnet | skill: - | zone: src/lib/ai | dep: T08
- [ ] T15 | Pages wiki : liste par catégorie, fiche éditable, sources cliquables | pour: MrLeMaire | modèle: sonnet | skill: - | zone: src/app/wiki | dep: T04, T14
- [ ] T16 | Assistant Q&A sourcé (RAG) : chat, réponse avec citations vers les documents | pour: MrLeMaire | modèle: sonnet | skill: - | zone: src/app/assistant | dep: T08
- [ ] T17 | Événements : formulaire de création, liste, page événement | pour: Anoelle | modèle: sonnet | skill: - | zone: src/app/evenements | dep: T04, T05
- [ ] T18 | Publication Discord : message via webhook + événement programmé via bot | pour: Anoelle | modèle: sonnet | skill: - | zone: src/lib/discord | dep: T17
- [ ] T19 | Posts Instagram/LinkedIn générés par IA, boutons copier/partager (pas de publication auto) | pour: Anoelle | modèle: sonnet | skill: - | zone: src/app/evenements | dep: T17, T08
- [ ] T20 | (P2) Rappels J-7/J-1 par email (Resend) + Discord via cron Vercel | pour: Anoelle | modèle: sonnet | skill: - | zone: src/lib/discord | dep: T18
- [ ] T21 | (P2) Calendrier partagé de l'espace : vue mois, événements de toutes les assos | pour: sojournerfr | modèle: sonnet | skill: - | zone: src/app/calendrier | dep: T17
- [ ] T22 | Détection de conflits entre assos (même soir/lieu) : fonction checkConflicts + alerte + suggestion de date | pour: sojournerfr | modèle: sonnet | skill: - | zone: src/lib/calendrier | dep: T02, T05
- [ ] T23 | (P2) Obligations par type d'asso (AG, préfecture, assurance, comptes, subventions) : référentiel + échéances | pour: sojournerfr | modèle: sonnet | skill: - | zone: src/app/calendrier | dep: T21
- [ ] T24 | (P2) Mode passation : checklist par poste (président, trésorier, secrétaire, respo event) | pour: t3a1 | modèle: sonnet | skill: - | zone: src/app/passation | dep: T06
- [ ] T25 | (P2) Entretien guidé IA avec le sortant -> fiche de poste + infos à transmettre | pour: t3a1 | modèle: sonnet | skill: - | zone: src/app/passation | dep: T24, T08
- [ ] T26 | (P2) Clôturer la passation : rôles actuel/ancien basculés + accès transférés (via T13) | pour: t3a1 | modèle: sonnet | skill: - | zone: src/app/passation | dep: T25, T13
- [ ] T27 | Contenu fictif Campus Lille : BDE, club de foot, asso caritative, 3 ans de docs (CR d'AG, devis traiteur gala, procédures) + export Discord JSON + WhatsApp .txt | pour: sojournerfr | modèle: sonnet | skill: - | zone: seed/docs | dep: -
