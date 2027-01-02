# Le pré-contrôle voit les discussions de revue ouvertes

Status: Fait — PR #439
Type: défaut
Modèle: opus — une lecture de GitHub de plus dans le passage du capitaine ; une erreur renvoie des PR saines ou arrête la file.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/` (`github.sh`, `passer.sh`, `pre-controle.test.mjs`, `github.test.mjs`, `fusionner.test.mjs`, `lots.test.mjs`, `sujet-fusionner.test.mjs`), `skills/chaine/sujet/scripts/` (`sujet.sh`, `faux-gh.mjs`), `skills/chaine/fusionner/SKILL.md`, `skills/chaine/tickets/scripts/empreintes.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../defauts-capitaine-precontrole.spec.md`](../defauts-capitaine-precontrole.spec.md). Quatrième défaut, relevé après les trois premiers.

## Le défaut

Un dépôt peut exiger que toute discussion de revue soit résolue avant une fusion. Aucun script du plugin ne lit ces discussions.

- `pre-controle.sh` rend « vert » à une PR qui en a une ouverte.
- Le capitaine met la PR à jour et attend toute sa CI. GitHub refuse ensuite la fusion.
- `passer.sh` (étape 6) range ce refus parmi les refus durables : sortie 3, et la boucle s'arrête. Une seule discussion oubliée arrête donc toute la file.

Lu dans le code, pas rejoué : la règle est éteinte sur les dépôts consultés.

## Où

- **La règle** se lit à deux endroits que GitHub cumule : `rules/branches/<base>`, type `pull_request`, `parameters.required_review_thread_resolution` ; et `branches/<base>/protection`, `required_conversation_resolution.enabled`.
- **Les discussions.** L'API REST ordinaire ne dit pas si une discussion est résolue. Deux lectures le disent :
  - dans une session cloud, `GET repos/{owner}/{repo}/pulls/<n>/ccr/review_threads`. Essayée : elle rend un tableau de `{ resolved, outdated, path, line, comment_ids }` et ignore `page` et `per_page` ;
  - ailleurs, GraphQL (`reviewThreads`, `isResolved`), refusé en 403 dans une session cloud.

## Décisions

1. **Une seule fonction dans `github.sh`**, `discussions_ouvertes <n> <base>`, sur le modèle d'`exige_branche_a_jour`. Toute lecture passe par `lire_github`.
2. **La règle d'abord.** Si la base ne l'exige pas, aucune discussion n'est lue et rien ne change. Raison : un projet sans cette règle ne doit voir ni appel ni renvoi de plus.
3. **Les deux sources se cumulent comme dans `exige_branche_a_jour`** : l'une exige, c'est oui ; les deux lues et aucune n'exige, c'est non ; aucune n'exige et l'une n'a pas pu être lue, c'est illisible. Le 404 « Branch not protected » est une réponse, non ; tout autre 404 est une lecture en panne. **Une règle illisible compte comme exigée.** Raison : lire l'ancienne protection demande souvent un droit d'administrateur ; un renvoi de trop coûte un geste à l'auteur, un refus manqué arrête la file.
4. **La route de la session cloud d'abord, GraphQL ensuite** si elle rend 404, et dans ce seul cas : toute autre erreur est une lecture en panne (décision 7). La première se lit une fois, jamais avec `--paginate` : elle rendrait la même liste sans fin. La seconde se pagine par curseur. Une première lecture qui rend 100 discussions ou plus, toutes résolues, est peut-être tronquée : sortie 4, avec un motif qui le dit, pour qu'une personne regarde. Raison : une sortie 5 se répéterait à chaque tour.
5. **Toute discussion non résolue compte**, même `outdated`. Raison : la règle de GitHub porte sur la résolution, pas sur l'âge de la ligne.
6. **Le motif** sort en 4. Il nomme chaque discussion par `fichier:ligne`, ou par le fichier seul quand GitHub ne rend pas de ligne, et dit le geste : répondre ou corriger, puis marquer la discussion comme résolue. Le capitaine n'en résout jamais une lui-même. Le contenu d'un commentaire n'est pas recopié.
7. **Discussions illisibles alors que la règle les exige ou est illisible** : sortie 5, comme toute lecture en panne.
8. **Le moment.** Dans `passer.sh`, avant le verrou : le pré-contrôle, `--eligibilite` et donc les lots en héritent. Une seconde fois juste avant l'appel de fusion (étape 5 ter), dans les deux régimes, car une discussion peut s'ouvrir pendant la CI. Un lot relit déjà l'éligibilité de chacune de ses PR juste avant d'entrer : une discussion ouverte sur l'une d'elles pendant la CI le ferme. Dans `sujet.sh fusionner`, aux deux mêmes moments, avec la base de la sous-PR : avant `verrouiller`, puis juste avant l'appel de fusion.
9. **`SKILL.md` de `fusionner`**, « Appels GitHub : REST seulement », dit cette exception de lecture, et elle seule.
10. **La version** : la mineure suivante de `main`, avec sa note. Le pré-contrôle joue les scripts de la base (A-3) : un projet n'en profite qu'une fois les scripts reposés sur `develop`.

## Surfaces

Le faux GitHub (`faux-gh.mjs`) apprend la règle, sous ses deux formes, et les deux lectures. Dans les bancs, chaque cas est un test neuf.

| Surface | Preuve |
| --- | --- |
| Règle exigée, une discussion ouverte : le pré-contrôle sort en 4, nomme `fichier:ligne`, dit le geste, et ne recopie pas le texte du commentaire | `pre-controle.test.mjs` |
| Deux discussions ouvertes : le motif nomme les deux | `pre-controle.test.mjs` |
| 100 discussions toutes résolues par la route de la session cloud : sortie 4, le motif dit la liste peut-être tronquée | `pre-controle.test.mjs` |
| Une discussion sans ligne : le fichier seul est nommé | `pre-controle.test.mjs` |
| Règle exigée, tout est résolu : vert | `pre-controle.test.mjs` |
| Règle non exigée, une discussion ouverte : vert, et aucune lecture des discussions au journal | `pre-controle.test.mjs` |
| Discussion `outdated` non résolue : refusée | `pre-controle.test.mjs` |
| Règle lue par ruleset, par ancienne protection ; « Branch not protected » (non) ; un autre 404 (illisible) ; une source qui n'exige pas et l'autre illisible ; une qui exige et l'autre illisible | `github.test.mjs`, un cas par forme |
| Route de la session cloud absente : GraphQL prend le relais, sur deux pages | `github.test.mjs` |
| La route de la session cloud se lit en un seul appel, sans `--paginate` | `github.test.mjs`, lu au journal du faux GitHub |
| Cette route en erreur autre que 404 : sortie 5, GraphQL n'est pas appelé | `github.test.mjs` |
| Route absente, puis GraphQL en panne : sortie 5, aucun renvoi | `github.test.mjs` |
| Discussion ouverte pendant la CI : aucun appel de fusion, sortie 4, la boucle continue | `fusionner.test.mjs` |
| Une PR à discussion ouverte n'entre pas dans un lot | `lots.test.mjs` |
| Une discussion ouverte sur une PR du lot pendant sa CI : le lot se ferme, rien n'entre | `lots.test.mjs` |
| Une sous-PR à discussion ouverte n'entre pas dans son sujet, et aucune écriture n'a lieu | `sujet-fusionner.test.mjs` |
| Une discussion ouverte sur une sous-PR pendant sa CI : aucun appel de fusion, sortie 4 | `sujet-fusionner.test.mjs` |
| La réponse du vrai GitHub aux deux lectures | sans test : aucun banc n'a le réseau ; lue à la main sur une PR d'essai et notée sous `## Comments` |

## Vérification

Chaque banc de refus échoue sur le code d'avant. Puis `pnpm test`, et `node scripts/empreintes-des-scripts.mjs` après la montée de version.

## Hors périmètre

- Résoudre une discussion depuis un script, et la garde des mutations GraphQL (A-13 de `strategie-de-ci`).
- `integration.sh`, qui ne joue pas l'éligibilité.

## Comments

- Non vérifié à l'écriture : la réponse de la route de la session cloud hors d'une telle session (404 supposé), son plafond au-delà de 100 discussions, et le refus d'une discussion `outdated` par GitHub.
- 2027-01-01 — Relu seul avant le code, deux passages par deux agents neufs : sept bloquants, puis deux, et deux doutes ; tous corrigés dans le ticket. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Sonnet
- 2027-01-02 — Lu à la main sur ce dépôt, depuis une session cloud. `rules/branches/main` rend `required_review_thread_resolution: false` ; `branches/main/protection` répond 404 « Branch not protected ». La route `ccr/review_threads` rend `[]` sur une PR sans discussion, et sept discussions sur une autre, toutes `outdated`, avec `line: null`. Sur une PR qui n'existe pas, elle répond 404. GraphQL y répond 403.
- 2027-01-02 — Toujours non vérifié : la requête GraphQL contre le vrai GitHub, la réponse de la route hors d'une session cloud, son plafond au-delà de 100 discussions, et le refus d'une discussion `outdated` par GitHub.
- 2027-01-02 — Choix pris en codant :
  - La lecture des deux sources est sortie d'`exige_branche_a_jour` dans `_exigence_de_la_base`, que les deux fonctions appellent. Raison : deux copies de la même règle de cumul divergeraient. Les bancs d'`exige_branche_a_jour` n'ont pas changé.
  - `lire_github` accepte les champs `-f` et `-F` sur la route `graphql` seulement. Ailleurs, `gh` ferait de la lecture une écriture.
  - Quand la règle n'a pas pu être lue, le motif le dit, au lieu d'affirmer que la base exige la résolution.
  - Une PR de mise à jour d'un sujet, qui entre par avance rapide et sans appel de fusion, passe aux deux mêmes moments.
  - La réponse d'une forme inattendue, d'une règle ou d'une discussion, se lit comme une panne.
  - La règle est écrite au `SKILL.md` de `fusionner`, « Pré-contrôle de la session auteur », en plus de l'exception de la décision 9 : la fiche de documentation range là une règle de méthode.
  - Fichiers touchés que la ligne « Fichiers chauds » ne nomme pas : `depot-jouet.mjs`, qui rend les lectures du faux GitHub, `faux-gh.test.mjs`, les commentaires de `pre-controle.sh`, et les deux `CONTENU.md`.
- 2027-01-02 — Pages de GitHub lues pour ces appels : `docs.github.com/en/rest/repos/rules` (`required_review_thread_resolution`, booléen requis de la règle `pull_request`), `docs.github.com/en/rest/branches/branch-protection` (`required_conversation_resolution.enabled`), `docs.github.com/en/graphql/reference/pulls` (`reviewThreads`, `isResolved`, `path`, `line` qui peut être nul), `docs.github.com/en/graphql/guides/using-pagination-in-the-graphql-api` (100 éléments au plus par page) et `cli.github.com/manual/gh_api` (`{owner}` et `{repo}` remplacés dans un champ `-F`). La route `ccr/review_threads` n'est pas de GitHub : elle est propre aux sessions cloud, et n'a été jugée que sur ses réponses.
