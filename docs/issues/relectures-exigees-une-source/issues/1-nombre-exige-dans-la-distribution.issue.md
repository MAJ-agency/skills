# Le Relecteur écrit le nombre exigé, le capitaine le lit

Status: Fait (plugin 9.37.0)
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

- **La ligne de validation** (`P-79`, 1). `decider`, règle 2 : le tour est validé et la dernière valeur qu'il porte diffère du nombre que le Relecteur calcule : le geste porte `validation`, et `relecteur.mjs jouer` écrit `Validation — tour <k> — sommet <sha> — exigés <n>` (`ecrireValidation`), avec l'étiquette ou seule (`noter`). `exigesEcrits` rend la plus récente des valeurs du tour.
- **Les scripts de la base** (`P-79`, 2). `outils_de_la_base` de `github.sh` extrait `scripts/chaine/` et la grammaire de `origin/<base>` dans un dossier temporaire ; `revue_du_capitaine`, `garde_des_sensibles`, `regime_de_la_pr` et `juger` de `sujet.sh fusionner` y jouent leur script. Une base sans `scripts/chaine/revue-exigee.mjs` (un banc du plugin) garde le script d'à côté.

## Preuves

- `fusionner/scripts/decision-relecteur.test.mjs`, test « relectures-exigees-une-source » : écriture et relecture, formes voisines illisibles, la dernière valeur du tour qui juge, même contenu propre, tour sans valeur.
- `fusionner/scripts/verdict-du-capitaine.test.mjs`, test « relectures-exigees-une-source » : une PR qui récrit `double-relecture.mjs` (toujours deux) entre sur « exigés 1 » et un verdict ; « exigés 2 » et un verdict : renvoyée, le motif dit la source ; deux avis doubles : elle entre ; un tour sans valeur : le calcul de la base, pas celui de la branche ; une mise à jour du capitaine garde la valeur du tour qui juge. Les bancs du lot 5a posent le calcul et la grammaire sur develop, comme un projet. Le calcul de la base sans grammaire sort en 69 (panne), un calcul de la base illisible en 21.
- `decision-relecteur.test.mjs`, test « P-79 (1) » : la validation écrite avec l'étiquette, seule quand l'étiquette est posée, plus rien une fois écrite ; la plus récente compte ; ni une autre valeur ni un tour d'avant n'en écrivent.
- `verdict-du-capitaine.test.mjs`, tests « P-79 » : le capitaine lit la validation (« exigés 2 » puis « exigés 1 », un verdict : la PR entre) ; `passer.sh` lancé depuis le worktree du capitaine, sur une PR qui récrit `revue-exigee.mjs` pour refuser, joue la version de la base et fusionne ; témoin, le même script sur develop refuse. Sans `outils_de_la_base`, le banc échoue : « refus écrit par la branche (contrôle juste avant la fusion) ».
- `relecteur/scripts/relecteur.test.mjs` : chaque distribution écrite porte ` — exigés <n>`, deux avec ` (double)` ; une décision d'avant, sans le champ `double`, écrit le nombre calculé.

## Comments
