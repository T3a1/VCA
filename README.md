# Passation

Le module de l'AssoHub qui transmet le BDE d'une année à l'autre : documents, comptes, événements et assistant sourcé pour que la nouvelle équipe ne reparte pas de zéro.

**Démo en ligne :** https://assohub.vercel.app
**Présentation :** `docs/pitch/slides.md`

## Lancer en local

```bash
npm install
cp .env.example .env.local   # puis renseigner les clés (ne jamais commiter .env.local)
npm run dev
```

Puis ouvrir http://localhost:3000. Le script de démo est dans `docs/pitch/demo.md`.

En une commande (dépendances, tests, puis serveur) : `bash scripts/local.sh`. Avec `--check` : tests, build et types, sans serveur.

## Équipe

Projet de l'Epitech VCA (tek3), équipe de 6.
