# Un seul axe, « Documentation simple », pour une PR de pure documentation en relecture simple

Status: ready-for-agent
Type: task
Modèle: opus — un geste shell à étendre sans casser ses sorties, un prompt et une liste fermée à écrire sur le modèle des trois autres, le tri et le verdict à reprendre sans rien perdre des exceptions, des bancs à suivre.
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/SKILL.md` (l. 3, étape 4 l. 77-93, étape 6 l. 113-127, étape 7 l. 139, 142, 147, 150), `skills/chaine/relecture/scripts/gestes.sh` (en-tête l. 15, `axes` l. 415-475), `skills/chaine/relecture/references/gestes.md` (l. 46-48), `skills/chaine/relecture/references/verdict.md` (l. 16-22, 95), `skills/chaine/relecture/references/CONTENU.md` (l. 17-23), `skills/chaine/relecture/references/cas-limites.md` (l. 62), `skills/chaine/relecture/references/prompt-documentation-simple.md` et `criteres-documentation-simple.md` (neufs), `skills/chaine/socle-chaine-de-production/references/chaine.json` (l. 2), `skills/chaine/socle-chaine-de-production/references/CONTENU.md` (l. 5), `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` (point 9, l. 22), `CONTEXT.md` (l. 41-43, 76), `README.md` (l. 87), `scripts/relecture.test.mjs` (l. 34-35, 211-216, 284-299, 485-524, test l. 897), `scripts/agents.test.mjs` (l. 142-165), `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/`

Spec : [`../cout-relecture.spec.md`](../cout-relecture.spec.md) (faits 5 à 11, décision 2 du produit, A-5 à A-12, Q-1 et Q-2). Précédent : ticket [1](1-valeurs-du-gabarit.issue.md) (mêmes phrases du `$comment`, de `CONTENU.md` l. 5 et du point 9 de l'ADR). Part de `main` après le ticket 1.

## Le besoin

Quand le contrat de la base porte `relecture.documentationSimple` à `true`, une PR de pure documentation n'a qu'un axe au lieu de trois (Documentation, Tickets, Règles métier). Cet axe ne bloque que ce qui ferait coder un agent de travers ; la forme part en corrections, sous « Pour la passe de forme ». Une PR à deux verdicts exigés (descente d'une règle haute, en-tête illisible) garde tous ses axes.

## Décisions (spec)

- **« relecture simple », dit par `axes` (A-5).** Seulement quand `axes` écrit « revue exigée : non » (aucun fichier hors de la table), une ligne de plus, juste après : « relecture simple : oui », ou « relecture simple : non, <cause> ». « oui » exige les trois calculs, dans cet ordre, depuis le dossier de la session (`$S`), les scripts de la base :
  1. le contrat de `origin/<base>` lu par `lireCleRelecture` rend un objet dont `documentationSimple` vaut `true` ; lu dans le même appel `node --input-type=module -e` que `securityReview` (l. 440-452), le premier argument restant un mot, jamais le chemin du module (correctif 9.10.1) ; ce même appel rend aussi si `relectureSimple` existe et rend vrai, `relectureSimple({ documentationSimple: true, fichiers, base: lireBase('origin/<base>') })`, `fichiers` lus dans `fichiers.txt` ;
  2. `node "$S/scripts/chaine/double-relecture.mjs" --base "$base" --tete "$sommet" --titre "$(cat "$B/titre.txt")" --branche "$tete" --documentation-simple < "$B/fichiers.txt"` sort en 0.

  Les causes de « non », mot pour mot : `documentationSimple absent ou false`, `contrat sans clé relecture ou illisible`, `revue-exigee.mjs sans relectureSimple`, `deux verdicts exigés` (sortie 20 de `double-relecture.mjs`), `double-relecture.mjs en échec (sortie <n>)` (toute autre sortie). Jamais « oui » sur un échec ; `axes` ne sort pas en 12 pour ces causes (dans le doute, tous les axes se jouent). Le titre ne passe jamais par une commande tapée : `gestes.sh` le lit dans `titre.txt` et le donne en argument, comme à `identifiant.mjs` (l. 457).

- **L'axe « Documentation simple » (A-6).** Sur « relecture simple : oui », il remplace Documentation, Tickets et Règles métier. `C1` se joue toujours ; `C3` et `C4` sont sans objet. Même agent, `maj-skills:axe-de-relecture`, même repli. Il reçoit `<critères>` (le bloc de `criteres-documentation-simple.md`), `<criticité>` et `<périmètre>`, comme l'axe Documentation. Son prompt lit, pour vérifier un point, ce que lisent les trois prompts de documentation réunis : le glossaire, les registres de règles, les ADR, README.md, docs/agents/, l'index anchorpost/anchorpost.json, les specs, les tickets et les cartes.
- **Les critères (A-7).** `criteres-documentation-simple.md`, titre « (liste fermée) », un bloc ` ```text ` de `S1` à `S6`, numérotés sans trou :
  - `S1  Contradiction` : le diff écrit une chose que contredit un autre texte du dépôt (spec, ticket, règle, ADR, glossaire, méthode), ou deux de ses textes se contredisent.
  - `S2  Décision manquante` : un ticket ou une spec laisse ouvert un choix qu'un agent devrait trancher en codant ; une décision structurante écrite sans ADR ni décision qui la couvre (le sens de `K3` et de `D3`).
  - `S3  Preuve sans sa surface` : une surface sans preuve, ou une preuve (un banc, une commande) qui n'exerce pas la surface qu'elle prétend prouver (le sens de `K5`).
  - `S4  Règle haute` : un écart à une règle de criticité haute, son niveau lu sur la base et sur la tête, le plus haut l'emportant : énoncé contredit, cas perdu, criticité changée sans sa trace dans la section « Criticité » (le sens de `M1` à `M4`, pour les seules règles hautes).
  - `S5  Périmètre` : le texte de `D9`, appliqué à tout le diff (décision, fait ou ADR que la déclaration ne nomme pas ; sa correction est le retrait). Seulement si la PR porte une déclaration. Réponse par défaut de Q-1 de la spec.
  - `S6  Forme` : un défaut de pure rédaction. Jamais bloquant : un doute, rendu avec sa correction mot pour mot, `` remplacer `<ancien>` par `<nouveau>` `` ou `` ajouter après `<ancre>` la ligne `<nouvelle>` ``, `<ancien>` et `<ancre>` recopiés de la ligne citée.

  Un écart hors de cette liste n'est pas rendu (réponse par défaut de Q-2 de la spec : la trace de criticité d'une règle qui n'est pas haute ne bloque plus). Le format de sortie est celui des autres axes ; pour `S6`, la dernière colonne porte la correction.

- **Le tri (A-8).** `S1` à `S5` passent le tri comme un autre axe. `S6` va sous « Pour la passe de forme », la correction recopiée telle quelle ; illisible aux deux formes, il reste un doute du tableau. Partout où l'étape 7 garde bloquant « un constat de l'axe Règles métier sur une règle de criticité haute » (l. 142, 147, 150), elle garde aussi « un constat `S4` de l'axe Documentation simple ».
- **Le verdict (A-9).** `verdict.md` l. 21, après `- Règles métier : …` : `- Documentation simple : <joué | non exécuté, et la cause | sans objet>`. En relecture simple, Documentation, Tickets et Règles métier valent `sans objet (relecture simple)` ; sinon Documentation simple vaut `sans objet`. L'exemple (l. 95) gagne `- Documentation simple : sans objet`. L'en-tête ne change pas.
- **Rien d'autre (A-10).** `relecteur.mjs`, `revue-exigee.mjs`, `double-relecture.mjs`, `verdict.mjs`, `agents/axe-de-relecture.md` et le capitaine ne changent pas.

## Ce qui est à faire

1. **`gestes.sh axes`** (l. 415-475) : la ligne de A-5, dans le cas `0)` sans fichier hors table (l. 426-436, la branche qui écrit « revue exigée : non », l. 434). L'en-tête (l. 15) : « ce qui choisit les axes : revue exigée, relecture simple, chemins sensibles, ticket, binaires ». La sortie des PR de code ne change pas (l. 1012 du banc, assertions inchangées).
2. **`gestes.md`** l. 46-48 : la ligne, ses trois calculs, ses causes, « jamais « oui » sur un échec ».
3. **`relecture/SKILL.md`.**
   - Description (l. 3) : « (Règles, Ticket, Documentation, Tickets, Règles métier, ou le seul axe Documentation simple d'une PR de pure documentation en relecture simple, plus les fichiers sensibles et `/security-review`) ».
   - Étape 4, après la table (l. 83-91) et sans y ajouter de ligne (le banc l. 494 en compte huit) : un paragraphe **« Relecture simple »** : sur « relecture simple : oui », un seul axe, Documentation simple, à la place des axes Documentation, Tickets et Règles métier ; la phrase de l'union (l. 93) ne s'applique pas. Sur « relecture simple : non », la table.
   - Étape 6 (l. 119-125) : une ligne de table `| Documentation simple | [`prompt-documentation-simple.md`](references/prompt-documentation-simple.md) | [`criteres-documentation-simple.md`](references/criteres-documentation-simple.md) | `<criticité>`et`<périmètre>`, comme l'axe Documentation |`. Les « trois axes de documentation » qui reçoivent la déclaration de périmètre (l. 49, l. 81, « Ne jamais » l. 181) nomment aussi l'axe Documentation simple.
   - Étape 7 : A-8 (l. 139 pour `S6`, l. 142, 147, 150 pour `S4`).
4. **Les deux fichiers neufs**, sur le modèle de `prompt-documentation.md` et `criteres-documentation.md` (A-6, A-7). Le prompt dit sa mission en une phrase : « trouver ce qui ferait coder un agent de travers ».
5. **`verdict.md`** (A-9). **`relecture/references/CONTENU.md`** l. 17-23 : le prompt et la liste neufs, « six listes fermées ». **`cas-limites.md`**, table de l'étape 4 (après l. 62) : « `axes` écrit « relecture simple : non, <cause> » sur un calcul en échec | tous les axes de la table se jouent | le verdict ne change pas ».
6. **Le contrat et l'ADR** (mêmes phrases que le ticket 1). À `documentationSimple`, dans le `$comment` de `chaine.json` (l. 2) et dans `socle-chaine-de-production/references/CONTENU.md` (l. 5) : « et un seul axe de relecture (skill `relecture`, axe Documentation simple), qui ne bloque qu'une contradiction, une décision manquante, une preuve qui ne teste pas sa surface, un écart à une règle haute ou au périmètre déclaré ; la forme part à la passe de forme ». ADR, point 9 (l. 22) : la même phrase.
7. **`CONTEXT.md`.** Une entrée « Relecture simple » : la relecture d'une PR de pure documentation quand le contrat le règle, une session au couple `ordinaire` et un seul axe, sauf deux verdicts exigés ; `_Avoid_: relecture légère`. l. 76 : « seul un constat de sécurité, de l'axe Règles métier ou de l'axe Documentation simple sur une règle haute bloque encore ».
8. **`README.md`** l. 87 : « les axes choisis selon le diff (règles, ticket, documentation, tickets, règles métier, ou un seul axe pour une PR de pure documentation en relecture simple, fichiers sensibles) ».
9. **Bancs.**
   - `scripts/relecture.test.mjs` : `PROMPTS` et `AXES` (l. 34-35) gagnent le prompt et l'axe neufs ; la liste fermée (l. 212) gagne `["criteres-documentation-simple.md", "S", 6]` ; les marqueurs (l. 288-292) : `"prompt-documentation-simple.md": ["<critères>", "<criticité>", "<périmètre>"]`.
   - Un test neuf, sur le jouet `projetJouet()` (l. 784) et `PR(...)` (l. 886), comme le test l. 897 : une sous-PR qui ne change que des fichiers `.md` de documentation, `axes` joué avec quatre contrats de la base. `documentationSimple: true` : « relecture simple : oui ». `false` : « relecture simple : non, documentationSimple absent ou false ». Un `double-relecture.mjs` de la base remplacé par un talon qui sort en 20, puis en 3 : les causes exactes. Un `revue-exigee.mjs` sans `relectureSimple` (talon, comme l. 1024-1034) : sa cause. Un fichier `.sql` hors table : aucune ligne « relecture simple ». Chaque fois, `axes` sort en 0.
   - Le test de l. 897 garde sa sortie exacte (l. 1012).
   - Un test lit `criteres-documentation-simple.md` : `S5` reprend `D9` ; `S6` dit « jamais bloquant » et nomme les deux formes de la rubrique.
   - `scripts/agents.test.mjs` l. 142-165 : la boucle sur `PROMPTS` couvre le prompt neuf (règles lues d'abord) ; le titre dit « les six prompts ».
10. **Version.** La mineure suivante de `main` (9.12.0 si le ticket 1 est en 9.11.0), sa note.
    - « Ce qui change » : avec `relecture.documentationSimple` à `true`, une PR de pure documentation a un seul axe, Documentation simple, aux critères `S1` à `S6` ; la forme part sous « Pour la passe de forme » ; une PR à deux verdicts exigés garde tous ses axes.
    - « Ce qu'un projet fait pour en profiter » : rien à reposer (le geste, le prompt et les critères vivent dans le plugin ; `axes` joue `revue-exigee.mjs` et `double-relecture.mjs` déjà posés) ; un projet dont le contrat n'a pas `documentationSimple: true` ne change pas (note de la version du ticket 1).

    Puis `graphify update .`.

## Critères d'acceptation

| Critère                                                                                                                                                                      | Preuve                                                                         |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| `axes` écrit « relecture simple : oui » sur une PR de pure documentation, `documentationSimple` à `true`, un verdict exigé                                                   | `scripts/relecture.test.mjs`, test neuf                                        |
| `axes` écrit « relecture simple : non, <cause> », sortie 0, pour : `false`, deux verdicts exigés, `double-relecture.mjs` en échec, `revue-exigee.mjs` sans `relectureSimple` | `scripts/relecture.test.mjs`, test neuf                                        |
| Aucune ligne « relecture simple » sur une PR de code ni sur un fichier hors table ; la sortie de l. 1012 est inchangée                                                       | `scripts/relecture.test.mjs` (test neuf, et l. 1012 inchangée)                 |
| `criteres-documentation-simple.md` est une liste fermée `S1` à `S6` ; `S5` reprend `D9` ; `S6` n'est jamais bloquant et nomme les deux formes                                | `scripts/relecture.test.mjs` (l. 212, et le test neuf des critères)            |
| Le prompt neuf porte ses marqueurs, lit les règles d'abord, finit par le diff et la liste des fichiers lus                                                                   | `scripts/relecture.test.mjs` (l. 284-299) ; `scripts/agents.test.mjs` (l. 142) |
| L'étape 6 a la ligne de l'axe ; la table de l'étape 4 garde ses huit lignes                                                                                                  | `scripts/relecture.test.mjs` (l. 485-524)                                      |
| L'étape 7 garde `S4` bloquant à tout tour et après décision finale ; `S6` va sous « Pour la passe de forme »                                                                 | `scripts/relecture.test.mjs`, phrases exigées dans le test neuf des critères   |
| Le gabarit du verdict a la ligne `Documentation simple` ; `controle` accepte toujours le gabarit rempli (l. 1775, assertions inchangées)                                     | `scripts/relecture.test.mjs` (l. 417, 1775)                                    |
| `pnpm test` vert, aucun banc sauté ni assoupli                                                                                                                               | `pnpm test`                                                                    |

## Vérification

`node --test scripts/relecture.test.mjs scripts/agents.test.mjs scripts/bascule.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Le Relecteur, le capitaine, `double-relecture.mjs`, `revue-exigee.mjs` et `verdict.mjs` (A-10).
- Les valeurs du gabarit : ticket 1.
- Une autre réponse à Q-1 ou Q-2 de la spec : un critère change (`S5` retiré, ou `S7` ajouté), sans ticket de plus.

## Comments

- 2026-12-05 — Ticket ouvert au découpage de la spec `cout-relecture`.
