# Le témoin de la CI sauté ou absent n'est jamais lu vert

Status: Fait — PR #407
Type: défaut
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/github.sh`, `skills/chaine/fusionner/scripts/file.sh` (en-tête), `skills/chaine/fusionner/scripts/boucle.sh` (`traiter_rouges`), `skills/chaine/sujet/scripts/sujet.sh` (`fusionner`), `skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs`, `scripts/bancs-lisent.json`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../temoin-de-la-ci.spec.md`](../temoin-de-la-ci.spec.md), décisions `A-1` et `A-2`.

## Le besoin

Le capitaine ne fusionne jamais une PR dont la CI n'a rien vérifié, et la session de la PR sait quoi faire.

## Décisions

- Le témoin est le contrôle dont le nom finit par « Périmètre des changements » ou « perimetre » (CI GitHub Actions et CI de repli).
- Il est refusé quand il est sauté ou neutre, ou quand il est exigé et absent alors que tous les autres contrôles exigés sont verts. Absent pendant que la CI court, la PR reste « CI en cours ».
- Les témoins exigés sont jugés ; sans eux, ceux du sommet. Sans aucun témoin, rien ne change.
- `attendre_ci` laisse 5 minutes au bon run pour arriver, puis rend rouge. Le délai repart de zéro si le témoin revient.
- `boucle.sh` renvoie la PR une fois ses runs finis depuis 5 minutes. Sans aucun run, elle attend que tous les autres contrôles exigés soient verts.

## Surfaces

| Surface | Preuve |
| --- | --- |
| `file.sh` dit la PR rouge, avec quoi faire | `skills/chaine/fusionner/scripts/temoin-de-ci.test.mjs`, tests « file.sh : … » |
| `attendre_ci` attend le délai, puis refuse | même banc, tests « attendre_ci : … » |
| `sujet.sh fusionner` n'intègre pas la sous-PR et ne la renvoie pas lui-même | même banc, test « sujet.sh fusionner : … » |
| `boucle.sh` renvoie sans relancer aucun run | même banc, tests « boucle.sh : … » |
| Une PR de documentation seule passe toujours | même banc, test « documentation seule : … » |

## Vérification

`node --test skills/chaine/fusionner/scripts/temoin-de-ci.test.mjs`, puis `pnpm test`.
