# Une CI dont tous les jobs sont sautés n'est pas une CI verte

État : défaut relevé en exploitation le 2026-12-30, corrigé dans un projet, porté ici. Part de `main` (10.10.0).

## Le problème

Une PR sort du brouillon. Son run est annulé par un second run du même sommet, dont tous les jobs sont sautés. Le plus récent l'emporte pour chaque contrôle : le capitaine lit une PR verte, alors que rien n'a été vérifié.

## Faits établis

- `checks_commit` (`skills/chaine/fusionner/scripts/github.sh`) garde, par nom de contrôle, le check-run au plus grand identifiant.
- `SKIPPED` et `NEUTRAL` sont lus comme verts en trois lieux : `etat_ci_des_lignes` et `attendre_ci` de `github.sh`, et `fusionner` de `sujet.sh`.
- Un contrôle exigé sauté est légitime quand le périmètre des changements l'écarte, par exemple la couverture d'une PR de documentation seule. Refuser tout contrôle sauté bloquerait ces PR.

## Décisions de conception

- **A-1** — 2026-12-30, architecte. Le contrôle qui calcule le périmètre sert de témoin de la CI : son état décide si les contrôles sautés comptent. Écrit dans le ticket 1.
- **A-2** — 2026-12-30, architecte. La PR est renvoyée avec quoi faire, sans relance automatique du run. Écrit dans le ticket 1.

## Tickets

1. [Le témoin de la CI sauté ou absent n'est jamais lu vert](issues/1-temoin-saute-jamais-vert.issue.md) — Fait, PR #407

## Hors périmètre

- La cause du second run dans la CI d'un projet.
