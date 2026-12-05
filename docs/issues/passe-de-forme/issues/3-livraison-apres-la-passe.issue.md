# `livrer-prets` attend la passe de forme

Status: Fait — branche claude/livraison-apres-la-passe
Type: task
Modèle: opus — une garde dans la boucle du capitaine, en shell, sur un chemin sensible des projets, avec ses cas au banc du dépôt jouet et du faux `gh`.
Blocked by: 2
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/sujet/scripts/sujet.sh` (`livrer_prets`, l. 1709-1725 ; en-tête l. 53-54 ; `ici`, l. 166), `skills/chaine/sujet/scripts/sujet.test.mjs` (cas `livrer-prets`, l. 349-400), `skills/chaine/sujet/SKILL.md` (« Livrer », l. 94), `skills/chaine/sujet/references/CONTENU.md` (l. 5), `skills/chaine/fusionner/scripts/boucle.sh` (commentaire d'en-tête, l. 52-53), `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/`

Spec : [`../passe-de-forme.spec.md`](../passe-de-forme.spec.md) (fait 7, décision du produit 4, A-15, A-17). Précédents : tickets [1](1-passe-de-forme.issue.md) (le script) et [2](2-skill-passe-de-forme.issue.md) (le conducteur lance la passe après la dernière vague). Bloqué par 2 : sans le conducteur qui lance la passe, cette garde retiendrait les sujets sans fin. Part de `main` après le ticket 2.

## Le besoin

La dernière vague fusionnée, le capitaine livre le sujet à son tour suivant (`livrer-prets`), avant que le conducteur ait la main. Le produit veut la passe de forme toujours avant la livraison : le capitaine ne livre pas un sujet de chantier tant qu'une correction de forme y est en attente.

## Décisions (spec, A-15)

- Dans `livrer_prets`, pour chaque sujet « prêt à livrer » **qu'une carte de chantier nomme**, après le test `sujet-manuel` et avant la livraison. La lecture exacte : `carte_fichier "origin/sujet/$nom" "$nom"` (l. 364-371) rend un chemin non vide, soit un fichier `docs/**/*.map.md` hors `/gabarits/`, sur `origin/sujet/<nom>`, dont une ligne `Sujet:` (forme `^(- )?\**Sujet ?:`) nomme `sujet/<nom>`, seule ou parmi plusieurs valeurs (`carte_nomme_le_sujet`, l. 307-310). Ce n'est pas `carte_sujets` de `livrer_prets` : cette variable vient de `carte`, qui lit les lignes `Sujet:` des specs et des tickets (`carte_lue`, l. 225-234), pas des cartes. Pour ce sujet : `node "$forme" compter "sujet/$nom" --seuil 1`, le chemin pris comme pour les scripts voisins (l. 1015-1016, 1363-1364) : `forme="$ici/corrections-de-forme.mjs"`, puis `[ -f "$forme" ] || forme="$ici/../../fusionner/scripts/corrections-de-forme.mjs"` (`$ici`, l. 166 : le dossier de `sujet.sh` ; dans un projet, `scripts/chaine/`, où l'étape 0 de `fusionner` pose le script ; dans le plugin, le skill `fusionner`). Ni l'un ni l'autre : le cas « script absent » ci-dessous.
  - `passe non due` : la livraison continue, comme aujourd'hui.
  - `passe due` : `echo "sujet/$nom prêt, mais passe de forme due : livraison après sa fusion"`, et `continue`.
  - Sortie non nulle du compte : `echo "sujet/$nom prêt, mais corrections de forme illisibles (<dernière ligne de la sortie du compte>) : livraison reprise au tour suivant"`, et `continue`. Jamais lu « 0 ».
  - Script absent : `echo "sujet/$nom prêt, mais corrections de forme illisibles (corrections-de-forme.mjs introuvable : reposer l'étape 0 de fusionner) : livraison reprise au tour suivant"`, et `continue`.
- Un sujet sans carte n'est pas gardé et se livre comme avant : déclaré par une spec ou des tickets seuls, ou né d'un regroupement (`sujet-auto`). C'est le cas hors chantier de A-20 : aucun conducteur ne lancerait la passe.
- `livrer` à la main n'est pas gardé (réponse par défaut de Q-1 de la spec).
- `--dry-run` annonce le même refus, sans rien ouvrir.
- `etat` ne change pas : sa colonne reste « prêt à livrer ». Le refus se lit dans la sortie de `livrer-prets`, comme celui de `sujet-manuel`.

## Ce qui est à faire

1. `sujet.sh` : la garde ci-dessus ; l'en-tête de `livrer-prets` (l. 53-54) et le commentaire de `livrer_prets` (l. 1709-1712) la disent.
2. `sujet/SKILL.md` « Livrer » (l. 94) : une phrase, « un sujet de chantier avec des corrections de forme en attente n'est pas livré : le conducteur lance la passe de forme, et la livraison suit sa fusion ». `sujet/references/CONTENU.md` l. 5 (le geste `livrer-prets`) et le commentaire d'en-tête de `fusionner/scripts/boucle.sh` l. 52-53 (« sauf label `sujet-manuel` sur une de ses sous-PR ») nomment aussi ce refus. `fusionner/SKILL.md` ne décrit pas les refus de `livrer-prets` : rien à y changer.
3. Bancs dans `sujet.test.mjs`. Le banc lance `sujet.sh` depuis le plugin (`SCRIPT = script("sujet", "sujet.sh")`, l. 11) : le repli trouve `fusionner/scripts/corrections-de-forme.mjs` et ses voisins (`github.sh`, `verdict.mjs`, `revue-exigee.mjs`, `double-relecture.mjs`) dans le plugin, rien à copier dans le jouet. Les cas neufs partent de `sujetsALivrer()` (l. 291) ; le sujet `pret` y reçoit une carte de chantier (`docs/features/demo/all/SPEC_ALL_DEM-5-demo.map.md`, ligne `Sujet: sujet/pret`), un contrat `.claude/chaine.json` avec la clé `relecture` (`depuis` avant la sous-PR #60), et le faux `gh` un verdict sur #60 (marque, `OWNER`, jamais modifié) dont la rubrique « Pour la passe de forme » porte une correction. **Script absent** : une copie isolée, dans un dossier temporaire du banc `<tmp>`, lancée à la place de `SCRIPT` : `<tmp>/chaine/` porte `sujet.sh`, `github.sh` (que `sujet.sh` charge, l. 166-167) et `identifiant.mjs` (que `github.sh` appelle à côté de lui, l. 60-61) ; la grammaire `identifiants.mjs` (source : `skills/monorepo/socle-monorepo/references/scripts/docs/identifiants.mjs`) est copiée en `<tmp>/docs/identifiants.mjs`, le premier endroit où `identifiant.mjs` la cherche (`../docs/identifiants.mjs`, l. 31). Ni `$ici/corrections-de-forme.mjs` ni `$ici/../../fusionner/scripts/corrections-de-forme.mjs` n'existent. Le cas vérifie la ligne exacte : `sujet/pret prêt, mais corrections de forme illisibles (corrections-de-forme.mjs introuvable : reposer l'étape 0 de fusionner) : livraison reprise au tour suivant`, et qu'aucune écriture n'est journalisée. **Cas existants**, et pourquoi la garde les laisse passer, assertions inchangées : l. 349 et 374 (`sujetsALivrer()`) : leurs sujets n'ont pas de carte `*.map.md` (déclarés par des specs et des tickets), la garde ne joue pas. l. 810 et 823 (`sujetIndexPerime`, l. 775, sur `sujetAvecCarte`) : le sujet `demo` a une carte, la garde joue, mais le jouet n'a pas de `.claude/chaine.json` : `compter` rend 0, `passe non due`, sans lecture de GitHub. l. 823 remplace `git` par un faux qui refuse `switch -C` : le compte n'appelle **aucun** `git switch` (ni fetch, ni checkout : `git show` et `git ls-tree` seulement, ticket 1), pour que le refus attendu reste celui de `livrer`. l. 1069 : le sujet `gele` a une carte, mais il est gelé : `etat` ne le dit pas « prêt à livrer » (le gel prime), `livrer_prets` ne l'examine pas ; `pret` n'a pas de carte. La PR joue ces cas avant et après le changement.
4. **Version.** La mineure suivante de `main`, sa note : « Ce qui change » (la livraison automatique attend la passe de forme), « Ce qu'un projet fait pour en profiter » (reposer `sujet` et l'étape 0 de `fusionner`). Puis `graphify update .`.

## Critères d'acceptation

| Critère                                                                                                                                                                                                                                                                                                                                                                 | Preuve                           |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| Un sujet de chantier prêt, une correction en attente : pas de PR de livraison, la ligne « passe de forme due »                                                                                                                                                                                                                                                          | `sujet.test.mjs`, cas neuf       |
| Le même sujet, la sous-PR marquée `Forme — passe #<p>` et `<p>` fusionnée : la PR de livraison s'ouvre, étiquetée `à-fusionner`                                                                                                                                                                                                                                         | `sujet.test.mjs`, cas neuf       |
| Un compte illisible (GitHub en échec, ou script absent) : pas de livraison, la ligne exacte de la garde                                                                                                                                                                                                                                                                 | `sujet.test.mjs`, deux cas neufs |
| Un sujet sans carte de chantier (déclaré par une spec seule) avec une correction en attente se livre ; de même un sujet `sujet-auto`                                                                                                                                                                                                                                    | `sujet.test.mjs`, deux cas neufs |
| `--dry-run` annonce le refus et n'ouvre rien                                                                                                                                                                                                                                                                                                                            | `sujet.test.mjs`, cas neuf       |
| Les cas `livrer-prets` existants restent verts sans changement de leurs assertions : l. 349 et 374 (et les suivants jusqu'à l. 400) ; l. 810 (« le titre compte les sous-PR sans le commit de régénération ») et l. 823 (« un git switch en échec dans livrer arrête tout ») ; l. 1069 (« livrer refuse un sujet gelé ; livrer-prets livre le sujet prêt qui le suit ») | `sujet.test.mjs`                 |
| `pnpm test` vert, aucun banc sauté ni assoupli                                                                                                                                                                                                                                                                                                                          | `pnpm test`                      |

## Vérification

`node --test skills/chaine/sujet/scripts/sujet.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Garder `livrer` à la main (réponse par défaut de Q-1) ; garder un sujet sans carte de chantier (A-20).
- Le script et le skill : tickets 1 et 2.

## Comments

- 2026-12-04 — Ticket ouvert au découpage de la spec `passe-de-forme`.
- 2026-12-05 — Réalisé en 9.10.0. Choix par défaut, prudemment :
  - La garde se place après le test « ni tickets déclarés ni sujet-auto » (donc après `sujet-manuel`, comme le ticket le dit) et avant le calcul du titre : un sujet que ces tests retiennent déjà ne lit pas ses corrections sur GitHub.
  - La sortie du compte est lue stdout et stderr ensemble (`2>&1`), dernière ligne gardée. Sortie 0 mais ligne qui ne finit ni par ` : passe due` ni par ` : passe non due` : lue illisible (même ligne que la sortie non nulle), jamais « 0 ».
  - Les cas existants `livrer-prets` (l. 349 et suivantes, 810, 823, 1069) passent avant et après le changement, assertions inchangées : 63 verts sur `origin/main`, 63 verts avec la garde, puis 70 avec les 7 cas neufs.
