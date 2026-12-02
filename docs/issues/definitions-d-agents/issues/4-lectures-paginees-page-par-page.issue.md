# Les lectures GitHub des scripts paginent page par page, sans `--paginate` (correctif)

Status: ready-for-agent
Type: task
Modèle: opus — une fonction de lecture centrale à paginer sans changer son contrat, un faux GitHub à rendre fidèle aux pages, une dizaine de bancs qui en dépendent.
Blocked by: 3
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/github.sh` (`lire_github`, l. 543-586 ; l. 38), `skills/chaine/sujet/scripts/sujet.sh` (l. 1503, 1593, 1837-1838), `skills/chaine/sujet/scripts/faux-gh.mjs` (l. 49-50, 128, 288-297, 360-367, 526) et `faux-gh.test.mjs`, `skills/chaine/fusionner/scripts/github.test.mjs`, `skills/chaine/relecteur/scripts/relecteur.test.mjs`, `skills/chaine/fusionner/scripts/verdict-du-capitaine.test.mjs` (l. 510), `skills/chaine/fusionner/references/CONTENU.md` (l. 5), `skills/monorepo/socle-monorepo/references/scripts/docs/pr-ouvertes.mjs` (l. 27, 44, 69) et `pr-ouvertes.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Programme : « définitions d'agents », suite du 2026-12-02 (ticket [3](3-github-par-gh-api.issue.md)). Part de `main` (9.4.0).

## Le besoin

`avancement.mjs` (`tickets/references/scripts/docs/`, l. 112) pagine déjà à la main, avec cette raison : « `--paginate` suit des liens que le proxy des sessions cloud refuse ». Les scripts de `fusionner`, `sujet`, du Relecteur et `pr-ouvertes.mjs` lisent encore par `gh api --paginate`. Une file de plus de cent PR ou une PR de plus de cent commentaires y est donc lue en partie ou pas du tout : un ordre ou un renvoi peut être manqué.

## Ce qui est à faire

1. **L'essai, d'abord.** Dans la session, lire une liste de plus de cent éléments par `gh api --paginate` puis page par page (par exemple `repos/MAJ-agency/skills/pulls?state=closed&per_page=100`). Noter sous `## Comments` les deux nombres et toute erreur. Quel qu'en soit le résultat, les points 2 à 4 se font : la raison d'`avancement.mjs` suffit, et une lecture qui réussit une fois ne prouve pas qu'elle réussit toujours.
2. **`lire_github <route> --paginate` garde son option et sa sortie** (les pages écrites l'une après l'autre) : aucun appelant ne change. À l'intérieur, la fonction lit `page=1, 2, …` avec `per_page` de la route (100 par défaut) jusqu'à une page plus courte. La longueur d'une page est celle du tableau, ou de `.check_runs` quand la page est un objet. Une page illisible fait échouer toute la lecture, comme aujourd'hui. Une page vide finale (après une page pleine) ne s'écrit pas, sauf si c'est la page 1. Plafond de 50 pages, comme `avancement.mjs` (l. 118) : au-delà, sortie 5. `CONTENU.md` l. 5 dit la nouvelle forme.
3. **Les `gh api --paginate` directs** (`github.sh` l. 38, `sujet.sh` l. 1503, 1593, 1837-1838, `pr-ouvertes.mjs` l. 27, 44, 69) passent par `lire_github`, ou par une pagination de même forme dans le langage du fichier. Chacun garde son contrat d'échec d'aujourd'hui (`renvois_de`, l. 38 : compte 0 et « commentaires illisibles » ; l. 1837-1839 : `sortir 11`). `relecteur.mjs` l. 158 appelle déjà `lire_github` : il ne change pas, seul son banc suit. `relecture/SKILL.md` l. 44 est au ticket 5.
4. **Le faux GitHub** (`faux-gh.mjs`) refuse `--paginate` (sortie non nulle), perd `pageCommentaires` (la taille d'une page devient `per_page`, comme sur GitHub ; `verdict-du-capitaine.test.mjs` l. 510 passe à `per_page`), et respecte `page` et `per_page` sur `pulls`, `issues/<n>/comments`, `issues/<n>/events` et `commits/<sha>/check-runs` (pages en objet). Les bancs qui découpent des pages (`faux-gh.test.mjs` l. 351-366, `github.test.mjs` l. 227-233, `relecteur.test.mjs` l. 929, 1270-1272, `pr-ouvertes.test.mjs` l. 43) suivent : chacun a un cas sur plusieurs pages, et une lecture qui ne lirait que la première page le fait rougir.
5. **Preuve** : les deux nombres de l'essai sous `## Comments` ; `pnpm test` vert ; `git grep -n -- '--paginate' -- skills/` ne rend que l'option de `lire_github`, ses appelants, le refus du faux et la ligne d'`avancement.mjs`.
6. **Version** : le correctif suivant de `main`, avec sa note ; « Ce qu'un projet fait pour en profiter » : reposer les scripts de `fusionner`, de `sujet`, du Relecteur et `pr-ouvertes.mjs` (`socle-monorepo`).

## Hors périmètre

- Les textes de la procédure du capitaine sans chaîne : ticket 3.

## Comments

**Essai (point 1), 2026-12-02, session cloud.** `gh api --paginate 'repos/MAJ-agency/skills/pulls?state=closed&per_page=100'` : code 0, 217 PR, aucune erreur. Page par page (`page=1, 2, 3`, `per_page=100`) : 217 PR en trois pages, aucune erreur. Ce jour, le proxy n'a pas refusé les liens de `--paginate` ; les points 2 à 4 sont faits quand même, comme le ticket le prévoit.

**Choix pris pendant le ticket (2026-12-02).**

- `lire_github --paginate` écrit ses pages à la fin de la lecture, pas au fil des pages : une panne sur la page 2 ne laisse ainsi rien sur la sortie standard, comme le contrat de la fonction l'exige pour tout refus. Le banc multi-page l'a révélé.
- Une lecture sans `--paginate` refuse désormais une sortie de plusieurs valeurs JSON (`[1,2]` puis `[3]`) : une seule page est attendue.
- `--absent` ne vaut que pour la page 1 d'une lecture paginée.
- Une page qui n'est ni un tableau ni un objet à `.check_runs` est refusée (sortie 5) : sa longueur ne se mesure pas.
- Le faux GitHub applique `per_page` 30 par défaut, comme GitHub ; aucune route lue par la chaîne n'en dépend, toutes portent `per_page=100`.
- Les bancs du Relecteur (N12, événements de la contre-relecture 147) et du verdict du capitaine (A-108) placent cent commentaires ou événements sans effet devant ceux qui décident : la décision se lit sur la seconde page. Avec une `lire_github` mutée pour ne lire que la page 1, ces bancs et celui de `github.test.mjs` rougissent.
- Comportement de GitHub sur lequel la pagination s'appuie : « Using pagination in the REST API » (docs.github.com/en/rest/using-the-rest-api/using-pagination-in-the-rest-api) pour `page` et `per_page` (100 au plus, 30 par défaut) ; « List check runs for a Git reference » (docs.github.com/en/rest/checks/runs) pour `check_runs` paginé et `total_count`. La fin de liste se lit à une page plus courte que `per_page`, et non dans l'en-tête `Link`, comme `avancement.mjs` le fait déjà.
- Trois bancs hors de la liste des fichiers chauds ont changé parce que leur faux ou leur motif supposait `gh api --paginate` : `une-sous-pr-a-la-fois.test.mjs` (sa panne visait la lecture des commentaires « sans `--jq` » ; `renvois_de` lit désormais de la même façon, la panne exclut donc les appels de `file.sh`), `sujet-clore.test.mjs` (il cherchait `gh api` dans `clore()` ; il cherche maintenant les deux lectures par `lire_github` et refuse `gh api`) et `next-id.test.mjs` (son faux `gh` lisait la route à une position fixe des arguments).
- Le `git grep` du point 5 rend aussi des commentaires et des bancs qui expliquent ou vérifient le refus de `gh api --paginate` (`pr-ouvertes.mjs`, `github.test.mjs`, `faux-gh.test.mjs`). Aucun n'est une lecture par `--paginate`.
