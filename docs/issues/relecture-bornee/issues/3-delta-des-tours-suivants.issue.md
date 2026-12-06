# À partir du deuxième tour, les axes relisent le delta, la session vérifie les bloquants d'avant

Status: Fait (plugin 9.15.0)
Type: task
Modèle: opus — un geste neuf dans `gestes.sh` qui décide de ce que les axes lisent (un fichier oublié serait un fichier jamais relu), ses replis, l'étape 7 de `relecture`, le gabarit du verdict, et l'ADR du socle ; plusieurs skills et un script délicat à la fois.
Blocked by: 2
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/scripts/gestes.sh` (en-tête l. 12-30, `liste` l. 201-235, `diff` l. 242-326, `lots` l. 356-413, `empreinte` l. 143-147, `lus` l. 642-670, l'aiguillage l. 909-928), `skills/chaine/relecture/SKILL.md` (étape 1 l. 44-55, étape 4, étape 6 l. 117-127, étape 7 l. 145-155, « Au tour suivant » l. 170, « Ne jamais » l. 184-186), `skills/chaine/relecture/references/gestes.md`, `skills/chaine/relecture/references/verdict.md` (l. 14, 39, 65-74, l'exemple), `skills/chaine/relecture/references/cas-limites.md` (table « Par étape »), `skills/chaine/relecture/references/CONTENU.md` (l. 11, 15), `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` (point 11, l. 24), `CONTEXT.md` (l. 61-63), `scripts/relecture.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../relecture-bornee.spec.md`](../relecture-bornee.spec.md) (faits 9 à 12, décision 2 du produit, A-15 à A-25). Part de `main` après le ticket 2.

## Le besoin

Un tour k ≥ 2 ne paie plus la relecture de toute la PR. Les axes relisent le diff entre le sommet refusé au tour précédent et le sommet actuel. La session relit elle-même les bloquants du verdict précédent pour dire s'ils sont levés. Une PR relue par deux sessions (règle haute) se relit en entier à chaque tour. Dans chaque cas où une partie de la PR n'aurait pas été relue contre le bon état, la session revient au diff entier et le verdict dit pourquoi.

## Décisions (spec)

- **Le delta (A-15)** : les fichiers d'`attendus.txt` que `git diff --name-only --no-renames <P> <sommet>` nomme, et leur diff de `P` au sommet, sans attribut git.
- **Le geste (A-16)** : `delta '<brouillons>' '<sommet précédent>'`, après `axes`, avant `c1` ; le dossier `<brouillons>/delta/` et `delta.fait` ; sorties 0 (delta, delta vide, ou repli) et 12.
- **Les replis (A-17)** : cinq vus par le geste, six vus par la session à l'étape 1, plus le premier tour, relu en entier sans cause, chacun mot pour mot.
- **La règle haute (A-17, cas 13, décision de l'architecte du 2026-12-05)** : une PR relue par deux sessions ne passe jamais en mode delta ; le verdict écrit `Diff relu : entier — règle haute`. La session le voit, le geste non.
- **Les bloquants d'avant (A-18)** : vérifiés par la session, jamais donnés à un axe.
- **Les axes (A-19)** : les mêmes qu'au diff entier ; prompts inchangés ; un delta vide n'en lance aucun.
- **Les contrôles (A-20)** : `C1`, `C3`, `C4` inchangés, sur toute la PR.
- **La borne (A-21)** joue comme avant ; **le verdict (A-22)** gagne deux lignes de corps.

## Ce qui est à faire

1. **`gestes.sh delta '<brouillons>' '<sommet précédent>'`.** Une fonction `delta`, une ligne d'en-tête (`#   delta '<brouillons>' '<sommet précédent>'  à partir du deuxième tour : le diff relu depuis le sommet du tour précédent, ou la cause d'un repli`), une entrée dans l'aiguillage et dans la liste de « sous-commande inconnue ». Dans l'ordre :
   1. `lire_pr`, `cd "$S"` ; un argument exactement (sinon sortie 12, `usage : delta '<brouillons>' '<sommet précédent>'`) ; sa forme `^[0-9a-f]{40}$` (sinon sortie 12, `sommet précédent hors de sa forme : 40 caractères hexadécimaux`) ; `diff.fait` présent (sinon sortie 12, `diff relu absent : jouer diff d'abord`).
   2. Retirer `delta.fait`, `delta/` et `lots/delta-*` d'un passage d'avant.
   3. Les replis, dans cet ordre ; chacun écrit sa ligne et sort en 0 sans rien écrire d'autre :
      - `maj` présent : `repli : PR de mise à jour` ;
      - `git cat-file -e "$P^{commit}"` en échec : `repli : sommet précédent introuvable dans le clone` ;
      - `git merge-base --is-ancestor "$P" "$sommet"` sort en 1 : `repli : sommet précédent hors de l'histoire du sommet (push forcé ou rebase)` ; une autre sortie non nulle : sortie 12, `merge-base en échec` ;
      - `git merge-base "$P" "origin/$base"` ou `git merge-base "$sommet" "origin/$base"` en échec : `repli : base commune illisible` ;
      - les deux bases communes diffèrent, et `git diff --name-only --no-renames <base commune de P> <base commune du sommet>` nomme un fichier d'`attendus.txt`, ou un fichier de `git diff --name-only --no-renames <base commune de P> "$P"` : `repli : la base fusionnée depuis le sommet précédent touche des fichiers de la PR :`, puis ces fichiers, un par ligne, triés. Les chemins se comparent tels que git les écrit avec `core.quotePath=false`, comme `attendus.txt`.
   4. Le delta : `git -c core.quotePath=false diff --name-only --no-renames "$P" "$sommet"`, trié, croisé avec `attendus.txt` (`comm -12`) : `delta/attendus.txt`. Vide : `delta/sommet.txt`, `delta/attendus.txt` vide, `delta.fait`, la ligne `delta vide : aucun axe`, sortie 0.
   5. Sinon `delta/diff.patch` : `git diff --no-renames --no-ext-diff "$P" "$sommet" -- ":(literal)<fichier>"…`, chaque chemin réel lu comme le fait `chemin_reel`, avec `GIT_ATTR_SOURCE` à l'arbre vide comme `diff` ; `delta/relus.txt` par `relus_de` ; il doit égaler `delta/attendus.txt` (sinon sortie 12, `delta : manquent au diff :` et les fichiers) ; `delta/sommet.txt` porte `P`.
   6. Les lots : `lots "$B/delta/diff.patch" "$B/delta/relus.txt" delta`, qui écrit `lots/delta-<j>/` au-delà de 2 000 lignes (la fonction `lots` reçoit le nom `delta` : sa ligne de tête dit « le delta », ses lignes « lot delta-<j> : … », la dernière « lots du delta : <n> »).
   7. `delta.fait` ; les lignes `delta : <n> fichiers, <l> lignes, depuis <P>` et `{{DIFF}} : <B>/delta/diff.patch` (sans lots), puis « delta : sortie 0 ».
2. **Les gestes voisins.**
   - `liste` et `diff` retirent aussi `delta.fait` et `delta/` en partant (ils défont ce qui se calcule sur eux).
   - `empreinte` hache `delta.fait` s'il existe et tout `delta/`, comme `lots/` (les lots `lots/delta-<j>/` y sont déjà).
   - `lus <i> [<lot>]` : sans lot, `d` vaut `$B/delta` quand `delta.fait` existe et que `delta/relus.txt` n'est pas vide ; un lot `delta-<j>` (`^delta-[0-9]+$`) se lit sous `lots/delta-<j>`, sortie de l'axe `axe-<i>-lot-delta-<j>.txt` ; le message d'usage nomme `delta-<j>`.
   - `depuis` et `tri` ne changent pas : ils lisent `attendus.txt`, le diff entier.
3. **`relecture/SKILL.md`.**
   - **Étape 1**, la phrase des deux exceptions (l. 55) : aux tours bornés, la session lit des verdicts `refusé` du tour précédent leurs lignes « bloquant », et aussi leur ligne `PR #<n> vers `<base>`` et leurs lignes « Axes et contrôles », pour les replis de l'étape 4 bis ; jamais leurs doutes ni leurs « Écartés au tri ». La même liste dans « Ne jamais » (l. 186).
   - **Une étape 4 bis neuve**, « ## Étape 4 bis — Le delta, à partir du deuxième tour », entre l'étape 4 et l'étape 5 : quand la session a un tour précédent (étape 7, « Le tour précédent »), elle joue `bash '<dossier du skill>/scripts/gestes.sh' delta '<brouillons>' '<sommet précédent>'`, le sommet de la première distribution de ce tour, sauf si la règle haute ou l'un des six replis de la session ou l'absence de tour précédent s'applique ; elle ne joue alors pas le geste. **La règle haute, d'abord** : la PR est relue par deux sessions quand son prompt de lancement porte la ligne « Seconde relecture : une autre session relit la même PR. », ou quand la distribution de son tour qui la nomme nomme deux sessions (`Relecture — tour <k> — sommet <sha> — sessions <s1>, <s2>`) ; l'une des deux suffit. Elle ne joue alors jamais `delta`, à aucun tour : les axes relisent le diff entier, et le verdict écrit `Diff relu : entier — règle haute`. Le geste ne le voit pas : il ne lit ni la PR ni le prompt. Raison écrite : « Une règle haute se relit en entier à chaque tour, par les deux sessions : le delta ne baisse pas ce qu'un vert prouve. » Sans tour précédent, aucun geste et `Diff relu : entier` (spec, A-17, point 6). Les six replis de la session, leurs causes mot pour mot (spec, A-17, points 7 à 12) : `repli : verdict précédent illisible`, `repli : un axe non exécuté au tour précédent`, `repli : axes changés depuis le tour précédent`, `repli : base changée depuis le tour précédent`, `repli : périmètre déclaré depuis le tour précédent`, `repli : delta en échec (sortie <n>)` (le geste sort autrement qu'en 0, rejoué une fois). Les cinq replis du geste (A-17, points 1 à 5). Ce que la session fait de chaque sortie : « delta : … », les axes reçoivent `delta/diff.patch` (étape 6) ; « delta vide : aucun axe », aucun axe ne se joue, la session vérifie les bloquants d'avant (étape 7) et joue ses contrôles ; « repli : … », le diff entier, comme au premier tour. Raison écrite : un tour suivant relit ce qui a changé ; tout ce qui ne se compare pas au sommet du tour précédent se relit en entier.
   - **Étape 8**, la relecture des commentaires avant de publier : si la distribution de son tour nomme désormais deux sessions (PR devenue double en cours de tour, `completer`) et que la session a relu un delta, elle ne publie pas ; elle rejoue les axes sur le diff entier (étape 6) et le tri, puis publie avec `Diff relu : entier — règle haute`.
   - **Étape 6** (l. 117) : « `{{DIFF}}` … par les chemins que le script a écrits » : en mode delta, `{{DIFF}}` est `delta/diff.patch`, ou celui de chaque lot `lots/delta-<j>/` (lot nommé `delta-<j>`, `lus <i> delta-<j>`). Les axes, la table et les prompts ne changent pas. La résolution d'une PR de mise à jour : sans objet, une PR de mise à jour se relit en entier.
   - **Étape 7**, un paragraphe neuf juste avant « **Les tours suivants sont bornés** » : « **Les bloquants du tour précédent.** À tout tour qui a un tour précédent, delta ou repli, la session relit chaque ligne « bloquant » des verdicts `refusé` de ce tour, à sa place dans l'arbre à part (`montrer` pour un fichier que l'arbre ne porte pas sur le disque) : levé, le texte ou le code ne porte plus l'écart ; écarté par un arbitrage plus récent que ce refus (étape 1) ; sinon non levé. Un bloquant non levé entre au tableau, comme un constat qui reprend un bloquant non levé, avec sa justification ; il passe le tri comme les autres, le régime d'une décision finale compris. Dans le doute, non levé. Aucun axe ne reçoit ces bloquants. »
   - l. 155 : « Les axes relisent toujours tout le diff : la borne joue au tri, jamais dans les prompts. » devient « Les axes relisent le diff que la session leur donne, entier ou delta (étape 4 bis), toujours entier quand deux sessions relisent la PR : la borne joue au tri, jamais dans les prompts. »
   - « Au tour suivant » (l. 170) : « des sous-agents neufs, le diff entier, et pas seulement ce qui a changé » devient « des sous-agents neufs, sur le delta depuis le sommet du tour précédent quand il se calcule, sur le diff entier sinon, et toujours quand deux sessions relisent la PR (étape 4 bis) ; la session vérifie elle-même les bloquants du tour précédent (étape 7) ». Une reprise au même sommet (après arbitrage, après décision finale ou plafond d'office) a un delta vide : elle ne relit que ces bloquants.
   - « Ne jamais » : une puce de plus, « Jouer les axes sur le delta quand deux sessions relisent la PR ou qu'un repli de l'étape 4 bis s'applique, ou donner à un axe les bloquants du tour précédent. »
4. **`relecture/references/gestes.md`.** La section `## \`delta '<brouillons>' '<sommet précédent>'\``, après celle d'`axes` : ce que le geste lit et écrit, ses cinq replis mot pour mot, ses sorties, et « Le diff entier n'est jamais touché : `axes`, `depuis`, `tri` et « Hors du diff relu » le lisent toujours ». La puce `lus` (l. 68) nomme `delta/relus.txt` et les lots `delta-<j>`. L'empreinte (l. 54) nomme `delta.fait` et `delta/`.
5. **`relecture/references/verdict.md`.**
   - Le gabarit, après la ligne `PR #<n> vers …` (l. 14) et une ligne vide : `Diff relu : <entier | entier — règle haute | delta depuis le sommet <sha> du tour <j> | delta vide depuis le sommet <sha> du tour <j> | entier, repli : <cause>>`, une ligne vide, puis `Bloquants du tour précédent : <<n>, levés <l>, repris <m> | sans objet>` et `` - `<fichier>:<ligne>` : <critère>, levé `` par bloquant levé.
   - Les règles du corps (après l. 65) : « « Diff relu » dit ce que les axes ont lu : `entier` au premier tour, `entier — règle haute` à tout tour d'une PR relue par deux sessions, `delta …` quand l'étape 4 bis l'a calculé, `entier, repli : <cause>` avec la cause mot pour mot. En mode delta, la ligne `PR #<n> vers …` compte les fichiers et les lignes du delta. » ; « « Bloquants du tour précédent » compte les lignes « bloquant » des verdicts `refusé` du tour précédent, ceux que la session a vus levés (une puce chacun) et ceux qu'elle reprend au tableau ; `sans objet` sans tour précédent. Un bloquant écarté par un arbitrage se compte sous « Écartés au tri », motif `arbitrage`. »
   - « Hors du diff relu » (l. 74) : en mode delta, la ligne ajoute « `<n>` fichiers inchangés depuis le sommet précédent, relus aux tours d'avant ».
   - L'exemple (tour 1) : `Diff relu : entier` et `Bloquants du tour précédent : sans objet`, sans point final.
6. **`relecture/references/cas-limites.md`, table « Par étape ».** Trois lignes, étape « 4 bis » : « `delta` écrit « repli : <cause> » | le diff entier, comme au premier tour | « Diff relu : entier, repli : <cause> » » ; « `delta` sort en 12 | le rejouer une fois ; encore, le diff entier | « Diff relu : entier, repli : delta en échec (sortie 12) » » ; « `delta` écrit « delta vide : aucun axe » | aucun axe ; les contrôles et la vérification des bloquants d'avant se jouent | « Diff relu : delta vide depuis le sommet <sha> du tour <j> » ». Une ligne, étape 4 bis : « Deux sessions relisent la PR (ligne « Seconde relecture » du prompt, ou distribution du tour qui nomme deux sessions) | jamais `delta` : le diff entier, à chaque tour | « Diff relu : entier — règle haute » ». Une ligne, étape 8 : « La distribution du tour nomme deux sessions après une relecture du delta | ne pas publier ; rejouer les axes sur le diff entier et le tri | « Diff relu : entier — règle haute » ». Une ligne, étape 7 : « Un bloquant du tour précédent porte sur un fichier que le sommet ne porte plus | levé si l'écart est parti avec lui ; non levé s'il est passé ailleurs, et il se reprend à sa nouvelle place | sa puce, ou sa ligne au tableau ».
7. **`relecture/references/CONTENU.md`** : l. 11 (le script) nomme le delta ; l. 15 (les gestes) dit « à partir du deuxième tour, le delta depuis le sommet du tour précédent, ses replis ».
8. **L'ADR `relecture-independante`, point 11** (l. 24), à la fin : « À partir du deuxième tour, les axes de la session neuve ne relisent que le diff depuis le sommet du tour précédent, et la session vérifie elle-même les bloquants du verdict précédent ; tout ce qui ne se compare pas à ce sommet (push forcé, base fusionnée sur un fichier de la PR, PR de mise à jour, axe non joué, axes ou base changés, périmètre déclaré depuis) se relit en entier, et une PR relue par deux sessions (règle haute) se relit en entier à chaque tour (décisions du produit et de l'architecte du 2026-12-05). »
9. **`CONTEXT.md`.** Après « Tour » (l. 61-63), une entrée neuve : « **Delta d'un tour**: Ce que relisent les axes d'un tour qui suit un tour refusé : les fichiers de la PR changés depuis le sommet de ce tour, et leur diff ; la session vérifie elle-même les bloquants du verdict refusé. Dans les cas où une partie de la PR ne se compare pas à ce sommet, et pour une PR relue par deux sessions, le diff entier. _Avoid_: diff incrémental, relecture partielle ».
10. **Bancs** (`scripts/relecture.test.mjs`), rouges avant le changement (`delta` est une sous-commande inconnue, sortie 12), verts après. Un test neuf, joué comme la session le joue, sur le dépôt jouet (`projetJouet`, `PR`, `p.joue`, comme le test de `depuis`, l. 2089) :
    - une PR vers `develop` de deux fichiers ; un premier sommet `P`, puis un commit qui ne change que l'un : `delta` sort en 0, écrit `delta : 1 fichiers, <l> lignes, depuis <P>` et `{{DIFF}} : …/delta/diff.patch` ; `delta/attendus.txt` et `delta/relus.txt` ne portent que ce fichier ; `delta/diff.patch` est `git diff P <sommet>` de ce fichier ; `diff.patch`, `attendus.txt` et `relus.txt` du diff entier n'ont pas changé ;
    - `lus 1` après `delta` : une sortie d'axe qui ne nomme que ce fichier sort en 0 ; une qui ne nomme rien sort en 1 ;
    - `P` égal au sommet : `delta vide : aucun axe`, `delta.fait` présent, `delta/attendus.txt` vide ;
    - les cinq replis, chacun sa ligne mot pour mot, sortie 0, ni `delta.fait` ni `delta/` : la PR de mise à jour (le jouet du test l. 1642) ; un `P` de 40 caractères absent du clone ; un `P` hors de l'histoire du sommet (une branche récrite) ; `develop` qui change un fichier de la PR, fusionné dans la branche (la ligne, puis ce fichier) ; un `origin/<base>` sans base commune avec `P` n'est pas constructible sans réécrire : ce cas se tient par un banc de texte (la cause écrite dans le script et dans `gestes.md`) ;
    - `develop` qui change un autre fichier, fusionné dans la branche : mode delta, et cet autre fichier n'est pas dans `delta/attendus.txt` ;
    - un delta de plus de 2 000 lignes sur deux zones : `lots/delta-1/` et `lots/delta-2/`, leur union égale `delta/relus.txt`, et `lus 1 delta-1` compare au lot ;
    - les sorties 12 : sans argument ; un `P` de 7 caractères ; avant `diff` ; chacune avec sa cause, mot pour mot ;
    - l'empreinte : `c1` après `delta`, puis `delta/diff.patch` modifié : `garde` sort en 14 ;
    - `liste` rejouée retire `delta.fait` et `delta/`.

    Un test neuf de la règle haute, rouge avant le changement (aucun des textes n'existe), vert après. Le cas se voit par la session, pas par le geste : il se tient par les textes que la session suit, `exigerDans` :
    - `relecture/SKILL.md`, étape 4 bis : « La règle haute, d'abord », les deux sources mot pour mot (« Seconde relecture : une autre session relit la même PR. » et `sessions <s1>, <s2>`), « Elle ne joue alors jamais `delta`, à aucun tour », `Diff relu : entier — règle haute` et sa raison écrite ; étape 8 : la reprise sur le diff entier d'une PR devenue double ;
    - `relecture/references/verdict.md` : `entier — règle haute` dans le gabarit et dans la règle du corps ;
    - `cas-limites.md` : ses deux lignes ;
    - et l'accord avec le Relecteur : la ligne « Seconde relecture : une autre session relit la même PR. » de `relecteur/references/prompt-session.md` est mot pour mot celle que cite `relecture/SKILL.md` (le test lit l'une dans l'autre) : un prompt récrit sans elle rend le test rouge.

    Trois assertions existantes de `scripts/relecture.test.mjs` exigent les phrases que ce ticket récrit ; elles exigent le texte neuf, rien ne s'assouplit :
    - l. 638 et l. 662, « le diff entier, et pas seulement ce qui a changé » : l. 638 exige « des sous-agents neufs, sur le delta depuis le sommet du tour précédent quand il se calcule, sur le diff entier sinon » ; l. 662 exige la phrase neuve de « Au tour suivant » entière jusqu'à « (étape 4 bis) ; la session vérifie elle-même les bloquants du tour précédent (étape 7) », suivie de « Sur toute PR, le tri borne ensuite ce qui bloque (étape 7). » ;
    - l. 647 : la phrase de l'étape 1 reste mot pour mot ; le ticket la complète après « pour savoir si un constat en reprend un » par la mention de la ligne `PR #<n> vers `<base>`` et des lignes « Axes et contrôles », et l'assertion garde son texte.

    Un test de textes, `exigerDans` : l'étape 4 bis (son titre, les six causes de la session, la phrase « Raison écrite »), le paragraphe « Les bloquants du tour précédent », la ligne 155 récrite et la puce de « Ne jamais » dans `relecture/SKILL.md` ; la section `delta` de `gestes.md` et ses cinq causes ; les lignes du gabarit et des règles dans `verdict.md` ; les six lignes de `cas-limites.md` ; la phrase de l'ADR ; l'entrée de `CONTEXT.md`. Le test l. 66 (« chaque sous-commande de `SKILL.md` dans le script ») couvre `delta`. Le test de la commande de contrôle (l. 2027) passe toujours sur l'exemple de `verdict.md`.
11. **Version.** Lire `.claude-plugin/plugin.json` sur `origin/main` juste avant de monter ; la mineure suivante, sa note en tête de `NOTES-DE-VERSION.md`.
    - « Ce qui change » : à partir du deuxième tour, les axes ne relisent que le delta depuis le sommet du tour précédent (geste `delta`), la session vérifie elle-même les bloquants du verdict précédent ; une PR relue par deux sessions (règle haute) se relit toujours en entier ; les replis vers le diff entier, et leurs causes au verdict ; deux lignes neuves au corps du verdict ; `C1`, `C3` et `C4` inchangés.
    - « Ce qu'un projet fait pour en profiter » : rien à reposer ; le geste est dans le plugin et ne joue que `git`. Les sessions de relecture le prennent à la mise à jour du plugin.

    Puis `graphify update .` si `graphify-out/` existe.

## Critères d'acceptation

| Critère | Preuve |
| --- | --- |
| `delta` écrit le diff des seuls fichiers de la PR changés depuis `P`, sans toucher au diff entier | `scripts/relecture.test.mjs`, le test neuf (mode delta) |
| Une PR relue par deux sessions ne passe jamais en mode delta, et le verdict écrit `Diff relu : entier — règle haute` | le test neuf de la règle haute, rouge avant, vert après |
| Un delta vide, et chacun des replis du geste, rendent leur ligne mot pour mot sans rien écrire | le test neuf (delta vide, replis) |
| Une base fusionnée qui ne touche aucun fichier de la PR reste en mode delta, sans ses fichiers | le test neuf |
| `lus`, les lots et l'empreinte suivent le delta | le test neuf (`lus`, lots, `garde` en 14) |
| La session, le gabarit, les cas limites, l'ADR et le glossaire disent le delta, ses replis et la vérification des bloquants d'avant | le test neuf de textes |
| Aucune autre sortie de `gestes.sh` ne change : les tests existants passent, hors les assertions l. 638 et l. 662 qui exigent le texte neuf | `node --test scripts/relecture.test.mjs` |
| `pnpm test` vert, aucun banc sauté ni assoupli | `pnpm test` |

## Vérification

`node --test scripts/relecture.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Un sous-agent qui vérifie les bloquants d'avant (A-18).
- Choisir les axes sur le delta seul (A-19) ; changer les prompts.
- `C4` sur le delta (A-20).
- Un delta depuis un tour validé, ou depuis un tour abandonné.
- Un argument du geste qui lui dirait le nombre de sessions : la règle haute se voit par la session (spec, A-17, cas 13).
- Une PR de pure documentation sur une règle haute relue par une seule session (`relecture.documentationSimple`) : elle suit le nombre de sessions (spec, « Hors périmètre »).

## Comments

- 2026-12-05 — Ticket ouvert au découpage de la spec `relecture-bornee`.
- 2026-12-05 — Décisions tranchées par l'architecte : A-19 et A-20 gardées ; A-17 changée, une PR relue par deux sessions ne passe jamais en mode delta (cas 13, vu par la session). Le ticket passe « prêt pour agent ».
- 2026-12-06 — Livré en 9.15.0. Choix tranchés au plus près du ticket. (1) `liste` retire aussi `lots/delta-*` en partant, en plus de `delta.fait` et `delta/` : un lot du delta d'avant ne doit pas survivre à une liste rejouée (`diff` retire déjà tout `lots/`). (2) Le geste vérifie le nombre d'arguments après `lire_pr`, dans l'ordre du ticket ; sa forme et `diff.fait` ensuite. (3) Le message d'usage de `lus` nomme les quatre formes de lot (un rang, `delta-<j>`, `resolution`, `resolution-<j>`). (4) Le test l. 66 attend désormais `delta` dans la liste des sous-commandes : la liste s'allonge, rien ne s'assouplit. (5) Le cas « un `origin/<base>` sans base commune avec `P` » se tient par un banc de texte : la cause est écrite dans le script et dans `gestes.md`. (6) `lots` reçoit le nom `delta` : « le delta », « lot delta-<j> : … », « lots du delta : <n> ».
