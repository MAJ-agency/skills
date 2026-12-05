# Au premier plafond, le Relecteur pose lui-même le régime restreint

Status: prêt pour agent
Type: task
Modèle: opus — la décision du Relecteur et du capitaine (`fusionner`), le Relecteur (`relecteur`), la session de relecture (`relecture`), l'architecte, le conducteur et le socle changent ensemble ; une marque lue autrement par l'un d'eux arrête une PR en lecture illisible.
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/decision-relecteur.mjs` (en-tête l. 19-25, constantes l. 74-81, `MARQUES` l. 219, `causeDesCalculs` l. 478-480, règle 1 l. 606-631), `skills/chaine/fusionner/scripts/decision-relecteur.test.mjs`, `skills/chaine/relecteur/scripts/relecteur.mjs` (commentaire l. 441-448), `skills/chaine/relecteur/scripts/relecteur.test.mjs`, `skills/chaine/relecteur/SKILL.md` (l. 40, 43), `skills/chaine/relecture/SKILL.md` (l. 51, 153, 170), `skills/chaine/relecture/references/verdict.md` (l. 72), `skills/chaine/architecte/SKILL.md` (l. 78), `skills/chaine/chantier/SKILL.md` (l. 119), `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` (points 5 et 8, l. 18, 21), `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (l. 22, 42, 135), `skills/chaine/fusionner/references/CONTENU.md` (l. 71), `CONTEXT.md` (l. 75-81), `scripts/relecture.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../relecture-bornee.spec.md`](../relecture-bornee.spec.md) (faits 5 à 8, 12, décision 1 du produit, A-8 à A-14, A-23 à A-25). Suite : ticket [3](3-delta-des-tours-suivants.issue.md). Part de `main` après le ticket 1.

## Le besoin

Au troisième tour refusé d'une PR, la relecture n'attend plus personne pour avancer, et ne rouvre plus de tour plein. Le Relecteur écrit lui-même un commentaire qui pose le régime restreint : seuls la sécurité et les règles hautes bloquent encore. L'auteur corrige ce qui bloque, recopie le reste en suite, et redemande la relecture. L'architecte garde le second plafond, les arbitrages et le découpage.

## Décisions (spec)

- **Quoi (A-8).** Au premier plafond d'une PR (aucun commentaire `Plafond — ` ni `Décision de plafond` avant), le commentaire du geste `plafonner` est `Plafond — régime restreint — tour <k> — sommet <sha>`, au lieu de `Plafond — décision attendue`. Il vaut plafond, décision de plafond et décision de plafond finale.
- **Par qui (A-9).** Le Relecteur, par `jouer <n>` sur le geste `plafonner` de la règle 1. Lignes : à l'auteur, le refus puis « ; plafond au troisième tour refusé : régime restreint, seuls la sécurité et les règles hautes bloquent encore » ; au conducteur et à l'architecte, « PR <n> : plafond au troisième tour refusé, régime restreint posé d'office ».
- **L'auteur (A-10)** redemande la relecture : sans push, un tour non compté au même sommet ; avec un push, un tour neuf, restreint.
- **Ce qui reste (A-11).** Le second plafond (`Plafond — décision attendue`, décision ordinaire comme aujourd'hui), les arbitrages, le suivi des suites ; aucun geste pour rouvrir le régime plein ; le produit n'est pas prévenu à chaque PR, l'architecte le note au journal de sa carte.
- **La lecture (A-12)**, **toutes les PR (A-13)**, **aucune clé de contrat (A-14)**.

## Ce qui est à faire

1. **`decision-relecteur.mjs`.**
   - Une constante exportée, `PREFIXE_RESTREINT = 'Plafond — régime restreint — '`, et une forme non exportée, `FORME_RESTREINT = new RegExp(\`^Plafond — régime restreint — tour ([1-9][0-9]*) — sommet (${SHA})$\`)`, à côté de `TEXTE_PLAFOND` (l. 75) et de `FORME_FINALE` (l. 96). Une fonction exportée, `ecrireRestreint({ tour, sommet })`, rend le commentaire ; elle lève `TypeError` sur un tour qui n'est pas un entier de 1 ou plus, ou un sommet qui n'a pas 40 caractères hexadécimaux en minuscules.
   - L'entrée `Plafond — ` de `MARQUES` (l. 219) lit le corps entier : `TEXTE_PLAFOND` rend `{ plafonds: {} }` ; `FORME_RESTREINT` rend `{ plafonds: {}, decisions: {}, finales: { tour, sommet, auteur: null, office: true } }` ; tout autre corps rend `null` (lecture illisible, comme aujourd'hui).
   - `causeDesCalculs` (l. 479) : `p.rang < f.rang` devient `p.rang <= f.rang`, avec un commentaire d'une ligne : « Le plafond d'office est à la fois plafond et décision finale, au même rang. »
   - La règle 1 (l. 628-631), au geste `plafonner` : quand `marques.plafonds` et `marques.decisions` sont vides, `commentaire` vaut `ecrireRestreint({ tour, sommet })`, `tour` et `sommet` ceux du dernier tour compté (`lesTours.filter((t) => t.compte).at(-1)`) ; les lignes valent `ligne('auteur', \`${refus} ; plafond au troisième tour refusé : régime restreint, seuls la sécurité et les règles hautes bloquent encore\`)`, puis `ligne('conducteur', t)` et `ligne('architecte', t)` avec `t` = `` `PR ${numero} : plafond au troisième tour refusé, régime restreint posé d'office` ``. Sinon, le geste d'aujourd'hui, mot pour mot.
   - L'en-tête (l. 19-25) : une puce de plus après celle de la décision finale, « le plafond d'office : `Plafond — régime restreint — tour <k> — sommet <sha>`, le corps entier, écrit par le Relecteur au premier plafond d'une PR ; il vaut plafond, décision de plafond et décision de plafond finale ; un second plafond reste `Plafond — décision attendue` ». La puce de `Plafond — décision attendue` (l. 19) dit « au second plafond, ou quand une décision le précède ».
2. **`relecteur.mjs`.** Le commentaire des l. 441-443 dit que le commentaire du plafond est celui que porte le geste, `Plafond — régime restreint — …` ou `Plafond — décision attendue`. Aucune ligne de code ne change.
3. **`relecteur/SKILL.md`.**
   - l. 40, dans la ligne du tableau : après la cause de `perimetre`, « `plafonner` : au premier plafond d'une PR, le commentaire `Plafond — régime restreint — tour <k> — sommet <sha>`, qui pose le régime restreint d'office (skill `relecture`, étape 7) ; ensuite `Plafond — décision attendue` ».
   - l. 43 : « quand une décision de plafond finale (`Décision de plafond finale — tour <k> — sommet <sha> — <auteur>`) est plus récente » devient « quand une décision de plafond finale (`Décision de plafond finale — tour <k> — sommet <sha> — <auteur>`, ou le plafond d'office `Plafond — régime restreint — tour <k> — sommet <sha>`) est plus récente ».
4. **`relecture/SKILL.md`.**
   - Étape 1, la puce de la décision de plafond finale (l. 51), à la fin de sa première phrase : « Le plafond d'office, un commentaire dont le corps entier est `Plafond — régime restreint — tour <k> — sommet <sha>`, d'un compte `OWNER`, `MEMBER` ou `COLLABORATOR`, jamais modifié, est aussi une décision finale retenue, sans condition de plafond avant lui : le Relecteur l'écrit au premier plafond d'une PR. »
   - Étape 7, « Après une décision de plafond finale » (l. 153) : « **Après une décision de plafond finale** (étape 1) » devient « **Après une décision de plafond finale ou le plafond d'office** (étape 1) ».
   - « Au tour suivant » (l. 170) : après la phrase de `(après décision finale, non compté)`, « Après le plafond d'office, de même. »
5. **`relecture/references/verdict.md` l. 72** : « Après une décision de plafond finale retenue (étape 1) » devient « Après une décision de plafond finale retenue, ou le plafond d'office (étape 1) ».
6. **`architecte/SKILL.md` § 5, l. 78.** Une puce neuve juste avant celle de la décision finale, mot pour mot : « - **Le plafond d'office** (décision du produit du 2026-12-05, `P-14` de la carte `chaine-aikido`). Au premier plafond d'une PR, le Relecteur écrit lui-même `Plafond — régime restreint — tour <k> — sommet <sha>` : il vaut décision de plafond finale, et personne n'a rien à décider pour que la PR avance. L'architecte le note au `## Journal` de sa carte, sans ligne au produit. Il garde les arbitrages, et le second plafond : trois tours comptés refusés après le régime restreint rendent `Plafond — décision attendue`, qu'il décide comme une décision ordinaire (découpage, ticket récrit, arbitrages). Rien ne rouvre le régime plein : ce qui doit être corrigé avant la fusion part en ticket de suite, ou il le demande à l'auteur, qui pousse. » Dans la puce de la décision finale, « Passé le troisième tour refusé d'une PR (après `Plafond — décision attendue`) » devient « Passé un plafond `Plafond — décision attendue` (le second plafond d'une PR, ou le premier d'une PR qui l'a atteint avant le plafond d'office) ».
7. **`chantier/SKILL.md` l. 119**, « Recevoir un plafond » : la puce commence par « **Recevoir un plafond** (trois tours refusés : une ligne du Relecteur). Au premier plafond d'une PR, `Plafond — régime restreint — …` : rien à décider ; le conducteur dit à la fille de corriger ce qui bloque encore (sécurité, règle haute), de recopier le reste en suite dans `## Comments` de son ticket, puis de redemander la relecture ; il le note dans la carte du chantier. Au second, `Plafond — décision attendue` : » puis la suite actuelle (« dans un programme, l'architecte décide… »).
8. **Le socle.**
   - L'ADR `relecture-independante`, point 5 (l. 18) : après « Trois tours refusés au plus. », « Au premier plafond, le Relecteur pose d'office le régime restreint de la décision finale (point 8), sans attendre personne (décision du produit du 2026-12-05). Au second, ». La suite du point (« la décision de plafond : l'architecte… ») ne change pas, sa majuscule de tête mise en minuscule. Point 8 (l. 21) : à la fin, « Le premier plafond d'une PR la pose d'office : `Plafond — régime restreint — tour <k> — sommet <sha>`, écrit par le Relecteur. »
   - `chaine-de-production.md` l. 22 (rôle du Relecteur, tableau) : « le plafond au troisième tour refusé » devient « le plafond au troisième tour refusé, le premier en régime restreint d'office ». Garder l'alignement du tableau (prettier).
   - l. 42 (§ 2, point 4 bis) : « Trois tours refusés au plus : au-delà, la décision de plafond (l'architecte ; sans programme, le conducteur pour une cause technique, le produit sinon). » devient « Trois tours refusés au plus : au premier plafond, le Relecteur pose d'office le régime restreint (seuls la sécurité et les règles hautes bloquent encore) ; au second, la décision de plafond (l'architecte ; sans programme, le conducteur pour une cause technique, le produit sinon). »
   - l. 135 (§ 5, point 6) : « Trois tours refusés : le plafond, que l'architecte décide (sans programme, le conducteur ou le produit) ; la fille attend la décision, » devient « Trois tours refusés : au premier plafond, le régime restreint d'office (`Plafond — régime restreint — …`) : la fille corrige ce qui bloque encore, recopie le reste en suite dans `## Comments` de son ticket, et redemande la relecture ; au second, le plafond que l'architecte décide (sans programme, le conducteur ou le produit) ; la fille attend la décision, ».
9. **`fusionner/references/CONTENU.md` l. 71** : une phrase de plus, à la fin : « Le plafond d'office (`Plafond — régime restreint — tour <k> — sommet <sha>`), écrit au premier plafond par le geste `plafonner`, vaut plafond, décision et décision finale au même rang. »
10. **`CONTEXT.md`.** Après l'entrée « Décision de plafond finale » (l. 79-81), une entrée neuve : « **Plafond d'office**: Le premier plafond d'une PR, que le Relecteur pose seul au troisième tour refusé : il vaut décision de plafond finale, et personne n'a rien à décider. Marque : `Plafond — régime restreint — tour <k> — sommet <sha>`. Le second plafond reste une décision de plafond. _Avoid_: plafond automatique, arrêt automatique ». L'entrée « Décision de plafond » (l. 76) : « après le troisième tour refusé d'une PR » devient « au second plafond d'une PR (le premier est un plafond d'office) ».
11. **Bancs**, rouges avant le changement, verts après :
    - `decision-relecteur.test.mjs` :
      - H11 (l. 195-230) : au troisième refus d'une PR sans plafond ni décision avant, le geste est `plafonner`, `commentaire` vaut `Plafond — régime restreint — tour 3 — sommet <V3>`, les trois lignes ont les textes de A-9 ; ce commentaire suivi d'une demande au même sommet rend `distribuer` règle 4, mention `après décision finale, non compté` ; suivi d'une demande à un sommet neuf, `distribuer` règle 6 ; le compte des tours repart de zéro (deux refus de plus : sous le plafond) ; trois tours comptés refusés de plus rendent `plafonner` avec `TEXTE_PLAFOND` et les lignes d'aujourd'hui. Les attentes de H11 qui suivent le premier plafond (`fil(...plafond, …)`) gardent un fil qui porte `TEXTE_PLAFOND` et une décision : elles testent le second plafond et ne changent pas.
      - A-110 (l. 379-395) : le refus tardif qui fait le troisième tour compté rend le commentaire du plafond d'office.
      - Un test neuf de lecture : `lireMarques` lit le plafond d'office dans `plafonds`, `decisions` et `finales` (`office: true`, `auteur: null`) ; il ne lève pas `CAUSE_FINALE_SANS_PLAFOND` ; un corps à la forme presque (sommet de 7 caractères, `tour 0`, un espace de fin, une ligne de plus) est une lecture illisible ; modifié ou d'un compte sans droit, il ne compte pas ; `ecrireRestreint` rend la forme et lève sur un tour ou un sommet hors de la sienne.
    - `relecteur.test.mjs` : les tests du plafond (l. 198, l. 1017, l. 1227, l. 1338) jouent une PR à son premier plafond et attendent le commentaire `Plafond — régime restreint — tour 3 — sommet <sha>` écrit après l'étiquette, et les lignes de A-9. Chacun garde sa variante avec un plafond et une décision avant, qui attend `Plafond — décision attendue` et les lignes d'aujourd'hui : rien ne s'assouplit, le cas d'aujourd'hui devient le second plafond.
    - `scripts/relecture.test.mjs` : un test de textes, `exigerDans` : la phrase de l'étape 1 et le titre « Après une décision de plafond finale ou le plafond d'office » dans `relecture/SKILL.md` ; la puce du point 6 dans `architecte/SKILL.md` ; le début de la puce du point 7 dans `chantier/SKILL.md` ; les phrases du point 8 dans l'ADR et `chaine-de-production.md` ; l'entrée du point 10 dans `CONTEXT.md`.
12. **Version.** Lire `.claude-plugin/plugin.json` sur `origin/main` juste avant de monter ; la mineure suivante, sa note en tête de `NOTES-DE-VERSION.md`.
    - « Ce qui change » : au premier plafond d'une PR, le Relecteur écrit `Plafond — régime restreint — tour <k> — sommet <sha>`, qui vaut décision de plafond finale ; l'auteur redemande la relecture sans attendre de décision ; le second plafond reste `Plafond — décision attendue` ; `decision-relecteur.mjs` lit la marque neuve.
    - « Ce qu'un projet fait pour en profiter » : reposer `scripts/chaine/decision-relecteur.mjs` et son banc (étape 0 du skill `fusionner`), par une PR vers `develop` dont le ticket couvre `scripts/chaine/**` par sa ligne `Sensibles:`, puis jouer `node --test scripts/chaine/decision-relecteur.test.mjs`. Le Relecteur et le capitaine lisent ce fichier sur `develop` : le plafond d'office vaut pour chaque PR qui atteint son premier plafond après la fusion. Une PR déjà au plafond garde sa décision attendue. Facultatif : reposer les lignes 22, 42 et 135 de `docs/agents/chaine-de-production.md`.

    Puis `graphify update .` si `graphify-out/` existe.

## Critères d'acceptation

| Critère | Preuve |
| --- | --- |
| Le premier plafond rend le commentaire `Plafond — régime restreint — tour <k> — sommet <sha>` et les lignes de A-9 ; le second rend `Plafond — décision attendue` | `decision-relecteur.test.mjs`, H11 et A-110 |
| Le plafond d'office vaut plafond, décision et décision finale : le compte repart, la reprise au même sommet est non comptée, un tour neuf est distribué | `decision-relecteur.test.mjs`, H11 |
| La marque se lit, presque à la forme elle est illisible, modifiée elle ne compte pas | `decision-relecteur.test.mjs`, le test neuf de lecture |
| Le Relecteur écrit la marque après l'étiquette, et ses lignes partent | `relecteur.test.mjs` (l. 198, 1017, 1227, 1338) |
| La session de relecture, l'architecte, le conducteur, le socle et le glossaire le disent | `scripts/relecture.test.mjs`, le test neuf de textes |
| `pnpm test` vert, aucun banc sauté ni assoupli | `pnpm test` |

## Vérification

`node --test skills/chaine/fusionner/scripts/decision-relecteur.test.mjs skills/chaine/relecteur/scripts/relecteur.test.mjs scripts/relecture.test.mjs skills/chaine/fusionner/scripts/verdict-du-capitaine.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Une clé de contrat pour le plafond d'office (A-14).
- Un geste qui rouvre le régime plein (A-11).
- Le delta : ticket 3.
- Changer les PR déjà au plafond chez un projet.

## Comments

- 2026-12-05 — Ticket ouvert au découpage de la spec `relecture-bornee`.
- 2026-12-05 — Décisions tranchées par l'architecte, gardées telles que proposées : A-8 (un commentaire vaut plafond, décision et décision finale), A-11 (aucun geste pour rouvrir le régime plein ; le second plafond reste à l'architecte), A-12 (la lecture du commentaire neuf), A-13 (toute PR, code compris), A-14 (aucune clé de contrat). Le ticket passe « prêt pour agent ».
