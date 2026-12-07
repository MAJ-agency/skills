# SPEC_ALL_SOC-1.02 — Choisir l'hébergement, puis régler `trust proxy`

Status: needs-info
Type: research

L'hébergement n'est pas décidé, et `trust proxy` est **délibérément non configuré** dans `main.ts` en conséquence.

## Pourquoi les deux vont ensemble

Derrière un proxy, la connexion TCP vient du proxy : `req.ip` serait identique pour tout le monde. D'où l'en-tête `X-Forwarded-For` — que le client peut écrire lui-même, le proxy se contentant d'ajouter sa ligne en dessous. `trust proxy: N` dit « j'ai N intermédiaires à moi, remonte de N crans ».

Se tromper coûte cher, dans les deux sens :

- **Trop haut** (`true`, ou 2 alors qu'il n'y en a qu'un) → le client choisit son IP, la change à chaque requête, **tout comptage par IP est contourné**.
- **Trop bas** → tout le monde partage l'IP du proxy, le premier bruyant fait **bloquer les autres**.

Le nombre dépend donc de la topologie réelle (CDN ? load balancer ? routeur du PaaS ?), qui dépend de l'hébergeur.

## À trancher

1. Quel hébergeur, et combien d'intermédiaires devant l'app ?
2. Contraintes de souveraineté : où les données peuvent-elles vivre ? Un CDN qui termine le TLS est-il acceptable ?
3. PostgreSQL managé : sauvegarde à un instant donné (PITR) chiffrée ? Peut-on créer un rôle applicatif distinct du propriétaire ?
<!-- ══ TENANT-B ══ -->
4. Le rôle applicatif doit pouvoir être créé **`NOBYPASSRLS`** : c'est une exigence de `ADR_ALL_ARC-2` (isolation par RLS). Un hébergeur qui ne le permet pas est **éliminatoire**.
<!-- ══ /TENANT-B ══ -->
5. Les clients (`ADR_ALL_ARC-3`) : l'origine du client web déployé devient `CORS_ORIGIN` de l'API ; une application mobile doit joindre l'API publiquement (`EXPO_PUBLIC_API_URL`).

## À faire ensuite

Poser `app.set("trust proxy", N)` dans `main.ts`, puis **le vérifier** : depuis une IP connue, envoyer un `X-Forwarded-For` bidon et comparer à ce que l'app journalise. Ne pas le deviner.

Brancher la vérification « configuration contre déploiement » de l'API : chaque variable que la configuration exige en production doit atteindre **chaque** conteneur ou job qui lance l'API (le job de migrations compris). Déclarer le format, les fichiers et l'image de l'API dans `apps/api/src/config/deployment.ts` ; le `todo` de `apps/api/src/config/deployment-env.spec.ts` devient un test. Déclarer ces fichiers comme entrées de la tâche `test` de l'API (`apps/api/turbo.json`, `$TURBO_ROOT$/<chemin>`), pour que le cache de Turborepo ne rejoue pas un vert. Un format sans lecteur : en écrire un, selon `apps/api/src/utils/tests/deployment/production-variables.ts`.

## Comments
