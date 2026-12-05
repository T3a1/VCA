# Audit de sécurité final

## Secrets
- Historique Git (toutes branches) : seul `.env.example` a été ajouté ; aucun motif de clé connu (Supabase, Google, Anthropic, Voyage, Resend, webhook Discord).
- Aucune valeur de `.env.local` (poste de dev) présente dans l'historique, ni les clés serveur dans le JavaScript envoyé au navigateur.

## En-têtes HTTP (build local)
`Content-Security-Policy` (frame-ancestors, base-uri, object-src), `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, HSTS ; `X-Powered-By` absent.
La CSP ne limite pas les sources de scripts : amélioration possible après la démo.

## Routes sans session
| Route | Réponse |
|---|---|
| `/api/sante` | 200, seulement `{"ok":true}` (diagnostic réservé à l'admin d'espace) |
| `/api/discord/rappels` | 401 sans `CRON_SECRET` |
| `POST /api/discord` | 401 sans signature Discord valide |
| exports iCal, trésorerie, wiki, inscrits | redirection vers la connexion |
| `/connexion/confirmer` avec faux code | redirection « lien expiré » |

Exports CSV : formules neutralisées. `npm audit --omit=dev` : 0 vulnérabilité.

## Corrigé
Cookie de récupération de mot de passe marqué `Secure` en production.

## Non couvert
Server Actions une par une, configuration Supabase et Vercel (consoles non consultées). Droits en base : voir T224.
