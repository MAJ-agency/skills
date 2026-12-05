# Le gabarit pose `documentationSimple: true` et le couple `sensible` en effort élevé ; leurs textes

Status: ready-for-agent
Type: task
Modèle: sonnet — deux valeurs d'un gabarit, des phrases à reprendre à des lignes nommées, deux bancs à suivre ; tout est tranché par la spec.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/chaine.json` (l. 2, 17, 18), `skills/chaine/socle-chaine-de-production/references/CONTENU.md` (l. 5), `skills/chaine/socle-chaine-de-production/SKILL.md` (l. 23), `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (l. 23, 42), `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` (l. 22, 25), `skills/chaine/relecteur/references/CONTENU.md` (l. 13), `skills/chaine/relecteur/scripts/relecteur.mjs` (commentaire au-dessus de l. 121), `scripts/bascule.test.mjs` (l. 305, 309, 311), `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/`

Spec : [`../cout-relecture.spec.md`](../cout-relecture.spec.md) (faits 1 à 5, décision 1 du produit, A-1 à A-4, A-11, A-12). Suite : ticket [2](2-un-axe-pour-la-documentation.issue.md). Part de `main` (9.10.1).

## Le besoin

Un projet posé avec ce gabarit relit ses PR de pure documentation en une session ordinaire, et ses PR sensibles en effort élevé. `securityReview` reste `pr`, et la documentation dit quand passer à `livraison`. Un projet déjà posé ne change pas ; la note de version lui dit comment adopter les valeurs.

## Décisions (spec)

- **Le gabarit (A-1).** `chaine.json` l. 17 : `"sensible": { "modele": "opus", "effort": "high" }`. l. 18 : `"documentationSimple": true`. l. 19 (`"securityReview": "pr"`) inchangée.
- **Les défauts du code ne changent pas (A-2).** `DEFAUTS` de `relecteur.mjs` (l. 121) reste mot pour mot. `lireCleRelecture` (`revue-exigee.mjs` l. 436-453) ne change pas. Raison : un projet posé avant la 9.6.0 n'a pas la sous-clé `documentationSimple` ; changer le défaut du code changerait sa relecture sans PR. Un commentaire d'une ligne au-dessus de `DEFAUTS` le dit : « Les valeurs du gabarit d'avant la 9.11.0 : un contrat sans la sous-clé garde son comportement (spec `cout-relecture`, A-2). »
- **Quand passer `securityReview` à `livraison` (A-4).** La même phrase partout : « à passer à `livraison` une fois un outil d'analyse externe (Aikido, par exemple) branché sur le dépôt et lancé sur chaque PR ; d'ici là, `pr` ».
- **Un projet posé adopte par une PR de son contrat (A-3).** C'est la note de version qui le dit, rien d'autre.

## Ce qui est à faire

1. **Le gabarit.** `chaine.json` l. 17 et 18 (A-1). Dans son `$comment` (l. 2) :
   - à `documentationSimple` : « `true` dans le gabarit ; sans la sous-clé, `false` » ;
   - à `securityReview` : après « `pr` (le défaut) ou `livraison` », la phrase de A-4 ;
   - aucune autre phrase ne change.
2. **`socle-chaine-de-production/references/CONTENU.md` l. 5.**
   - « Opus en effort moyen et Opus en effort extra » devient « Opus en effort moyen et Opus en effort élevé (`high`) ; sans ces sous-clés, le Relecteur prend Opus en effort moyen et Opus en effort extra, les valeurs d'avant la 9.11.0 » ;
   - « `documentationSimple`, `false` dans le gabarit : à `true`, » devient « `documentationSimple`, `true` dans le gabarit (`false` sans la sous-clé) : à `true`, » ;
   - à `securityReview`, après « `pr` dans le gabarit », la phrase de A-4.
3. **`socle-chaine-de-production/SKILL.md` l. 23.** « relu en régime sensible (effort extra, `/security-review`) » devient « relu en régime sensible (le couple `relecture.sensible`, effort élevé dans le gabarit, et `/security-review`) ».
4. **`chaine-de-production.md`.**
   - l. 23 (tableau des rôles, ligne « Session de relecture ») : « Opus, effort moyen ; effort extra pour une PR sensible » devient « Opus, effort moyen ; effort élevé pour une PR sensible (valeurs du gabarit) ». Garder l'alignement du tableau (prettier).
   - l. 42 (§ 5, point 4 bis), après « Une règle de criticité haute veut deux verdicts validés de deux sessions, et le produit en est informé. » : « Avec `relecture.documentationSimple` à `true` (le gabarit le pose), une PR de pure documentation a une session, même sur une règle haute ; seule la descente d'une règle haute en garde deux. `/security-review` se lance sur chaque PR sensible (`relecture.securityReview` à `pr`) ; » puis la phrase de A-4.
5. **L'ADR `relecture-independante`.**
   - Point 9 (l. 22) : « sur option (`relecture.documentationSimple` à `true`) » devient « posée par le gabarit du contrat (`relecture.documentationSimple` à `true` ; un contrat sans la sous-clé ne l'a pas) ».
   - Point 12 (l. 25) : après « (`relecture.securityReview`, `pr` par défaut) », la phrase de A-4.
6. **`relecteur/references/CONTENU.md` l. 13.** « (`opus`/`medium` et `opus`/`xhigh` par défaut, `A-128`). Le lot 6c la pose dans le gabarit du socle avec ces valeurs. » devient « (`opus`/`medium` et `opus`/`xhigh` sans la sous-clé, `A-128`). Le gabarit du socle pose `opus`/`medium` et `opus`/`high` depuis la 9.11.0 (P-7 de la carte `chaine-aikido`) ; les défauts du script ne changent pas, pour qu'un contrat posé avant garde son comportement. »
7. **`relecteur.mjs`.** Le commentaire de A-2, au-dessus de la ligne `DEFAUTS`, sans toucher à cette ligne.
8. **Bancs.** `scripts/bascule.test.mjs` :
   - l. 305 : le gabarit attendu porte `sensible: { modele: "opus", effort: "high" }` et `documentationSimple: true` ;
   - l. 309 : `lireCleRelecture` du gabarit rend `documentationSimple: true` ;
   - l. 311 : le commentaire devient « Les valeurs par défaut du Relecteur sont celles du gabarit d'avant la 9.11.0 (P-64) : un contrat sans la sous-clé garde son comportement (spec `cout-relecture`, A-2). » ;
   - l. 312 inchangée ;
   - un `assert` de plus : la phrase de A-4 dans le `$comment` du gabarit et dans `socle-chaine-de-production/references/CONTENU.md`.

   `relecteur/scripts/relecteur.test.mjs` ne change pas : son contrat n'a pas `sensible` (l. 19) et attend `xhigh` des `DEFAUTS` (l. 153 et suivantes).

9. **Version.** La mineure suivante de `main` (9.11.0 si rien ne passe avant) dans `.claude-plugin/plugin.json`, sa note en tête de `NOTES-DE-VERSION.md`.
   - « Ce qui change » : le gabarit pose `documentationSimple: true` et `sensible` en `opus`/`high` ; `securityReview` reste `pr`, et la documentation dit quand passer à `livraison` ; les défauts du Relecteur ne changent pas.
   - « Ce qu'un projet fait pour en profiter » : rien n'est d'office, un contrat posé ne se réécrit pas. Pour adopter les valeurs, une PR vers `develop` qui change `.claude/chaine.json` : `relecture.documentationSimple` à `true`, `relecture.sensible.effort` à `"high"`. `.claude/**` est un chemin sensible : un ticket dont la ligne `Sensibles:` couvre `.claude/chaine.json`, l'accord du produit, `/security-review`. Les PR ouvertes ensuite sont relues aux nouvelles valeurs ; un sujet ouvert les prend quand le capitaine lui reporte `develop`. `depuis` ne change pas. Reposer `docs/agents/chaine-de-production.md` et l'ADR « relecture indépendante » du projet pour leurs phrases neuves (facultatif).

   Puis `graphify update .`.

## Critères d'acceptation

| Critère                                                                                                                                | Preuve                                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Le gabarit porte `sensible` en `opus`/`high` et `documentationSimple: true`, `securityReview: "pr"` ; il se lit par `lireCleRelecture` | `scripts/bascule.test.mjs` (l. 305, 309)                                                                                                                         |
| `DEFAUTS` du Relecteur reste mot pour mot ; ses bancs passent sans changement                                                          | `scripts/bascule.test.mjs` (l. 312, inchangée) ; `node --test skills/chaine/relecteur/scripts/relecteur.test.mjs`, inchangé                                      |
| La phrase de A-4 est dans le `$comment` du gabarit et dans `CONTENU.md` du socle                                                       | `scripts/bascule.test.mjs`, l'`assert` neuf                                                                                                                      |
| Plus aucun texte du plugin ne dit l'effort extra du gabarit, ni `documentationSimple` à `false` dans le gabarit                        | `grep -rn --exclude='*.test.mjs' -e 'effort extra' -e 'false. dans le gabarit' skills/ CONTEXT.md README.md` ne rend que la phrase des défauts d'avant (point 2) |
| `pnpm test` vert, aucun banc sauté ni assoupli                                                                                         | `pnpm test`                                                                                                                                                      |

## Vérification

`node --test scripts/bascule.test.mjs skills/chaine/relecteur/scripts/relecteur.test.mjs skills/chaine/fusionner/scripts/revue-exigee.test.mjs`, puis `pnpm test`.

## Hors périmètre

- L'axe unique d'une PR de documentation : ticket 2.
- Changer `DEFAUTS` ou `lireCleRelecture` (A-2) ; poser `securityReview: "livraison"` dans le gabarit.
- Changer le contrat d'un projet déjà posé (A-3).

## Comments

- 2026-12-05 — Ticket ouvert au découpage de la spec `cout-relecture`.
