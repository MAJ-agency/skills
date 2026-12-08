# Le Relecteur écrit le nombre exigé, le capitaine le lit

Status: Fait (plugin 9.36.0)
Type: task
Modèle: opus — la forme d'une marque lue par le Relecteur et le capitaine, et un calcul qui décide de ce qui entre dans develop.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/decision-relecteur.mjs` (`FORME_DISTRIBUTION`, `lireDistribution`, `ecrireDistribution`, `exigesEcrits`), `skills/chaine/fusionner/scripts/revue-exigee.mjs` (`verdictEnLigne`, `exigesSurLaBase`, `verdictDuCapitaine`), `skills/chaine/relecteur/scripts/relecteur.mjs` (`distribuer`), `skills/chaine/fusionner/SKILL.md`, `skills/chaine/relecteur/SKILL.md`, ADR de la relecture indépendante (point 13), `CONTEXT.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../relectures-exigees-une-source.spec.md`](../relectures-exigees-une-source.spec.md).

## Ce qui est fait

- **La marque.** La distribution accepte ` — exigés <n>` en dernier (un entier de 1 à 9). `lireDistribution` rend `exiges`, `null` sur une distribution écrite avant. Une forme voisine (`exigés 0`, la valeur avant ` (double)`, un mot) n'est pas une distribution : la PR se lit illisible.
- **Le Relecteur.** `relecteur.mjs distribuer` écrit le nombre qu'il a calculé (`faits.exiges`) dans chaque distribution : tour neuf, `completer`, `remplacer`, relance.
- **Le capitaine.** `revue-exigee.mjs` lit le nombre du tour qui juge (`exigesEcrits` de `decision-relecteur.mjs`), puis juge par `tourValide`. Sans tour qui juge, le motif reste « aucun tour de relecture validé ». Un tour sans la valeur : le calcul de `origin/<base>` (`exigesSurLaBase`). Le motif d'un renvoi dit d'où vient le nombre (« nombre de verdicts exigé : 2, distribution du tour 1 »). `double-relecture.mjs` n'est plus exigé à côté de `revue-exigee.mjs`.

## Preuves

- `fusionner/scripts/decision-relecteur.test.mjs`, test « relectures-exigees-une-source » : écriture et relecture, formes voisines illisibles, la dernière valeur du tour qui juge, même contenu propre, tour sans valeur.
- `fusionner/scripts/verdict-du-capitaine.test.mjs`, test « relectures-exigees-une-source » : une PR qui récrit `double-relecture.mjs` (toujours deux) entre sur « exigés 1 » et un verdict ; « exigés 2 » et un verdict : renvoyée, le motif dit la source ; deux avis doubles : elle entre ; un tour sans valeur : le calcul de la base, pas celui de la branche ; une mise à jour du capitaine garde la valeur du tour qui juge. Les bancs du lot 5a posent le calcul et la grammaire sur develop, comme un projet. Le calcul de la base sans grammaire sort en 69 (panne), un calcul de la base illisible en 21.
- `relecteur/scripts/relecteur.test.mjs` : chaque distribution écrite porte ` — exigés <n>`, deux avec ` (double)` ; une décision d'avant, sans le champ `double`, écrit le nombre calculé.

## Comments
