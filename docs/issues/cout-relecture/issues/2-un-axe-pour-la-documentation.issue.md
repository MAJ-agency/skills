# Un seul axe, « Documentation simple », pour une PR de pure documentation en relecture simple

Status: ready-for-agent
Type: task
Modèle: opus — un geste shell à étendre sans casser ses sorties, un prompt et une liste fermée à écrire sur le modèle des trois autres, une exception de tri redite à dix endroits, des bancs à suivre.
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/SKILL.md` (l. 3, 49, 81, étape 4 l. 77-93, étape 6 l. 113-127, étape 7 l. 139, 142, 147, 150, « Ne jamais » l. 181), `skills/chaine/relecture/scripts/gestes.sh` (en-tête l. 15, `axes` l. 415-475), `skills/chaine/relecture/references/gestes.md` (l. 46-48), `skills/chaine/relecture/references/verdict.md` (l. 16-22, 71, 95), `skills/chaine/relecture/references/CONTENU.md` (l. 17-23), `skills/chaine/relecture/references/cas-limites.md` (l. 62, 78), `skills/chaine/relecture/references/prompt-documentation-simple.md` et `criteres-documentation-simple.md` (neufs), `skills/chaine/socle-chaine-de-production/references/chaine.json` (l. 2), `skills/chaine/socle-chaine-de-production/references/CONTENU.md` (l. 5), `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` (points 8 et 9, l. 21-22), `skills/chaine/architecte/SKILL.md` (l. 78), `skills/chaine/chantier/SKILL.md` (l. 119), `skills/chaine/fusionner/scripts/decision-relecteur.mjs` (commentaire l. 24 seul), `CONTEXT.md` (l. 41-43, 76), `README.md` (l. 87), `scripts/relecture.test.mjs` (l. 34-35, 155-165, 211-216, 284-325, 485-524, test l. 897), `scripts/agents.test.mjs` (l. 7, 21, 32, 142-165), `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/`

Spec : [`../cout-relecture.spec.md`](../cout-relecture.spec.md) (faits 5 à 11, décision 2 du produit, A-5 à A-13). Précédent : ticket [1](1-valeurs-du-gabarit.issue.md), en série (mêmes phrases du `$comment`, de `CONTENU.md` l. 5 et de l'ADR). En parallèle possible : le ticket 4 de `passe-de-forme`, qui touche aussi `chantier/SKILL.md` (§ 7 point 1, l. 141 ; ici l. 119) : la seconde PR fusionnée reprend `main` (A-12). Part de `main` après le ticket 1.

## Le besoin

Quand le contrat de la base porte `relecture.documentationSimple` à `true`, une PR de pure documentation n'a qu'un axe au lieu de trois (Documentation, Tickets, Règles métier). Cet axe ne bloque que ce qui ferait coder un agent de travers, plus deux gardes du régime 8 (la validation et le périmètre) ; la forme part en corrections, sous « Pour la passe de forme ». Une PR à deux verdicts exigés (descente d'une règle haute, en-tête illisible) garde tous ses axes.

## Décisions (spec)

- **« relecture simple », dit par `axes` (A-5).** Seulement quand `axes` a écrit « revue exigée : non » (aucun fichier hors de la table), une ligne de plus, la dernière avant « axes : sortie 0 », après « binaires illisibles » : « relecture simple : oui », ou « relecture simple : non, <cause> ». Le calcul se place après l'appel `node` de `securityReview` (l. 441-454), dans un appel `node --input-type=module -e` à lui, le premier argument restant un mot, jamais le chemin du module (correctif 9.10.1). Il ne fait jamais sortir `axes` en erreur : chaque échec rend « non, <cause> ». « oui » exige trois calculs, dans cet ordre, depuis le dossier de la session (`$S`), les scripts de la base :
  1. le contrat de `origin/<base>` lu par `lireCleRelecture` rend un objet dont `documentationSimple` vaut `true` ;
  2. `relectureSimple` existe dans le `revue-exigee.mjs` de la base et rend vrai : `relectureSimple({ documentationSimple: true, fichiers, base: lireBase('origin/<base>') })`, `fichiers` lus dans `fichiers.txt` (les calculs 1 et 2 dans le même appel `node`) ;
  3. `node "$S/scripts/chaine/double-relecture.mjs" --base "$base" --tete "$sommet" --titre "$(cat "$B/titre.txt")" --branche "$tete" --documentation-simple < "$B/fichiers.txt"` sort en 0.

  Les causes de « non », mot pour mot : `contrat sans clé relecture ou illisible`, `documentationSimple absent ou false`, `revue-exigee.mjs sans relectureSimple`, `deux verdicts exigés` (sortie 20), `double-relecture.mjs en échec (sortie <n>)` (toute autre sortie, ou l'appel `node` des calculs 1 et 2 en échec). Jamais « oui » sur un échec. Le titre ne passe jamais par une commande tapée : `gestes.sh` le lit dans `titre.txt` et le donne en argument, comme à `identifiant.mjs` (l. 457).

- **L'axe « Documentation simple » (A-6).** Sur « relecture simple : oui », il remplace Documentation, Tickets et Règles métier. L'étape 5 ne change pas : `C1` se joue toujours ; `C3` et `C4` se jouent dès que `sensibles.txt` porte une ligne. Ils sont sans objet en pratique, parce qu'un fichier sous un chemin sensible exige la revue (la PR n'est alors pas « revue exigée : non ») ; c'est une conséquence, pas une règle de plus. Même agent, `maj-skills:axe-de-relecture`, même repli. Il reçoit `<critères>` (le bloc de `criteres-documentation-simple.md`), `<criticité>` et `<périmètre>`, comme l'axe Documentation. Son prompt lit, pour vérifier un point, ce que lisent les trois prompts de documentation réunis : le glossaire, les registres de règles, les ADR, README.md, docs/agents/, l'index anchorpost/anchorpost.json, les specs, les tickets et les cartes.
- **Le prompt et la forme (A-6, A-7).** Le paragraphe « Gravité, deux seulement : » et la ligne de format (`— <bloquant | doute> — <pour un bloquant : … ; pour un doute : « — »>`) restent identiques à ceux des autres prompts (`scripts/relecture.test.mjs` l. 155-165 et l. 315 les tiennent mot pour mot). L'exception de la forme s'écrit à deux endroits seulement : dans le critère `U7` du bloc de critères, et dans une phrase propre au prompt, juste après la ligne de format : « Pour `U7`, la gravité est doute, et la dernière colonne porte la correction, à l'une des deux formes : `` remplacer `<ancien>` par `<nouveau>` `` ou `` ajouter après `<ancre>` la ligne `<nouvelle>` ``, `<ancien>` et `<ancre>` recopiés de la ligne citée. » L'interdit « tout constat de style ou de reformulation » (`prompt-documentation.md` l. 29) ne se recopie pas dans le prompt neuf ; les deux autres interdits, si.
- **Les critères (A-7, A-13).** `criteres-documentation-simple.md`, titre « (liste fermée) », un bloc ` ```text ` de `U1` à `U7`, numérotés sans trou. La lettre `U` : aucune autre liste du plugin ne l'emploie (`S` est pris par `revue-adversariale/references/criteres-socle.md`).
  - `U1  Contradiction` : le diff écrit une chose que contredit un autre texte du dépôt (spec, ticket, règle, ADR, glossaire, méthode), ou deux de ses textes se contredisent.
  - `U2  Décision manquante` : un ticket ou une spec laisse ouvert un choix qu'un agent devrait trancher en codant ; une décision structurante écrite sans ADR ni décision qui la couvre (le sens de `K3` et de `D3`).
  - `U3  Preuve sans sa surface` : une surface sans preuve, ou une preuve (un banc, une commande) qui n'exerce pas la surface qu'elle prétend prouver (le sens de `K5`).
  - `U4  Règle haute` : un écart à une règle de criticité haute, son niveau lu sur la base et sur la tête, le plus haut l'emportant, et dans le doute haute : énoncé contredit, cas perdu, criticité changée sans sa trace dans la section « Criticité » (le sens de `M1` à `M4`, pour les seules règles hautes).
  - `U5  Validation` : la garde anti-falsification, quelle que soit la criticité. Dans la PR d'un agent, un `by` de criticité autre que `agent` (`D8`, `M1`) ; une validation `validated` (`validation.status`) écrite ou changée sans sa `date`, ou avec un `by` absent ou qui vaut `agent` (`M3`, `criteres-regles-metier.md` l. 53-54) : seule une personne valide.
  - `U6  Périmètre` : le texte de `D9`, appliqué à tout le diff (décision, fait ou ADR que la déclaration ne nomme pas ; sa correction est le retrait), seulement si la PR porte une déclaration.
  - `U7  Forme` : un défaut de pure rédaction. Jamais bloquant : un doute, rendu avec sa correction mot pour mot, aux deux formes de la rubrique.

  Un écart hors de cette liste n'est pas rendu ; en particulier, le manque de trace de criticité d'une règle qui n'est pas haute, hors `U5` (A-13).

- **Le tri (A-8).** `U1` à `U6` passent le tri comme un autre axe. `U7` va sous « Pour la passe de forme », la correction recopiée telle quelle ; illisible aux deux formes, il reste un doute du tableau. Partout où un texte garde bloquant « un constat de l'axe Règles métier sur une règle de criticité haute », il garde aussi « un constat `U4` de l'axe Documentation simple ».
- **Le verdict (A-9).** `verdict.md` l. 21, après `- Règles métier : …` : `- Documentation simple : <joué | non exécuté, et la cause | sans objet>`. En relecture simple, Documentation, Tickets et Règles métier valent `sans objet (relecture simple)` ; sinon Documentation simple vaut `sans objet`. L'exemple (l. 95) gagne `- Documentation simple : sans objet`. L'en-tête ne change pas.
- **Rien d'autre (A-10).** `relecteur.mjs`, `revue-exigee.mjs`, `double-relecture.mjs`, `verdict.mjs`, `agents/axe-de-relecture.md` et le capitaine ne changent pas. Exception : le seul commentaire de `decision-relecteur.mjs` l. 24, sans une ligne de code.

## Ce qui est à faire

1. **`gestes.sh axes`** (l. 415-475) : un drapeau posé dans le cas `0)` quand il écrit « revue exigée : non » (l. 434) ; le calcul de A-5 après l. 454 ; la ligne en fin de sortie, après « binaires illisibles ». L'en-tête (l. 15) : « ce qui choisit les axes : revue exigée, chemins sensibles, ticket, binaires, relecture simple ». La sortie des PR de code ne change pas (l. 1012 du banc, assertions inchangées).
2. **`gestes.md`** l. 46-48 : la ligne, sa place, ses trois calculs, ses cinq causes, « jamais « oui » sur un échec », « jamais une sortie en erreur pour elle ».
3. **`relecture/SKILL.md`.**
   - Description (l. 3) : « (Règles, Ticket, Documentation, Tickets, Règles métier, ou le seul axe Documentation simple d'une PR de pure documentation en relecture simple, plus les fichiers sensibles et `/security-review`) ».
   - Étape 4, après la table (l. 83-91) et sans y ajouter de ligne (le banc l. 494 en compte huit) : un paragraphe qui commence par « **Relecture simple.** Sur « relecture simple : oui », un seul axe, Documentation simple, à la place des axes Documentation, Tickets et Règles métier » ; la phrase de l'union (l. 93) ne s'applique pas ; sur « relecture simple : non », la table.
   - Étape 6 (l. 119-125) : une ligne de table `| Documentation simple | [`prompt-documentation-simple.md`](references/prompt-documentation-simple.md) | [`criteres-documentation-simple.md`](references/criteres-documentation-simple.md) | `<criticité>`et`<périmètre>`, comme l'axe Documentation |`. Les « trois axes de documentation » qui reçoivent la déclaration de périmètre (l. 49, l. 81, « Ne jamais » l. 181) nomment aussi l'axe Documentation simple.
   - Étape 7 : l. 139, `U7` va sous « Pour la passe de forme » ; l. 142 et 150, « ou un constat `U4` de l'axe Documentation simple » après celui de l'axe Règles métier ; l. 147 récrite : « **La criticité haute** : le constat vient de l'axe Règles métier, ou du critère `U4` de l'axe Documentation simple, et nomme une règle dont le niveau, lu sur la base et dans l'arbre à part, est `high`, le plus haut l'emportant ; dans le doute, il bloque. »
4. **L'exception redite ailleurs (A-8)**, la même ajout (« ou de l'axe Documentation simple, critère `U4` ») à chaque endroit : `relecture/references/verdict.md` l. 71 ; `relecture/references/cas-limites.md` l. 78 (« Un constat tardif de l'axe Règles métier, ou `U4` de l'axe Documentation simple, … ») ; l'ADR `relecture-independante` point 8 (l. 21) ; `architecte/SKILL.md` l. 78 ; `chantier/SKILL.md` l. 119 ; `CONTEXT.md` l. 76 ; le commentaire de `fusionner/scripts/decision-relecteur.mjs` l. 24 (A-10 : le commentaire seul).
5. **Les deux fichiers neufs**, sur le modèle de `prompt-documentation.md` et `criteres-documentation.md` (A-6, A-7). Le prompt dit sa mission en une phrase : « trouver ce qui ferait coder un agent de travers, ce qui ferait passer pour validé ce qu'aucune personne n'a validé, et ce qui sort du périmètre déclaré ».
6. **`verdict.md`** (A-9). **`relecture/references/CONTENU.md`** : le titre de la section des prompts (l. 17) et sa première phrase (l. 19) nomment le prompt neuf ; la section des critères (l. 21-23) : `criteres-documentation-simple.md`, « six listes fermées ». **`cas-limites.md`**, table de l'étape 4 (après l. 62) : la ligne « | 4 | `axes` écrit « relecture simple : non, <cause> » | tous les axes de la table se jouent | le verdict ne change pas |».
7. **Le contrat et l'ADR** (après le ticket 1). À `documentationSimple`, dans le `$comment` de `chaine.json` (l. 2) et dans `socle-chaine-de-production/references/CONTENU.md` (l. 5), la phrase : « et un seul axe de relecture (skill `relecture`, axe Documentation simple), qui ne bloque qu'une contradiction, une décision manquante, une preuve qui ne teste pas sa surface, un écart à une règle haute, une validation écrite par un agent ou un écart au périmètre déclaré ; la forme part à la passe de forme ». ADR, point 9 (l. 22) : la même phrase.
8. **`CONTEXT.md`.** Une entrée « **Relecture simple** » : « La relecture d'une PR de pure documentation quand le contrat le règle : une session au couple `ordinaire` et un seul axe, Documentation simple, sauf deux verdicts exigés. » et `_Avoid_: relecture légère`. Et l. 76 (A-8).
9. **`README.md`** l. 87 : « les axes choisis selon le diff (règles, ticket, documentation, tickets, règles métier, ou un seul axe pour une PR de pure documentation en relecture simple, fichiers sensibles) ».
10. **Bancs.**
    - `scripts/relecture.test.mjs` : `PROMPTS` et `AXES` (l. 34-35) gagnent le prompt et l'axe neufs ; la liste fermée (l. 212) gagne `["criteres-documentation-simple.md", "U", 7]` ; les marqueurs (l. 288-292) : `"prompt-documentation-simple.md": ["<critères>", "<criticité>", "<périmètre>"]`. Les tests des gravités (l. 155-165), de la ligne de format (l. 315) et des paragraphes communs (l. 324-325) couvrent le prompt neuf sans changer leurs assertions ; leurs messages « les cinq prompts » deviennent « les six prompts ».
    - Un test neuf du geste, sur le jouet `projetJouet()` (l. 784) et `PR(...)` (l. 886), comme le test l. 897 : une sous-PR qui ne change que des fichiers `.md` de documentation ; `axes` joué avec le contrat de la base :
      - sans clé `relecture` (le jouet de l. 835 n'en a pas) : « relecture simple : non, contrat sans clé relecture ou illisible » ;
      - `documentationSimple: false` : « … non, documentationSimple absent ou false » ;
      - `documentationSimple: true` : « relecture simple : oui » ;
      - `true`, un `double-relecture.mjs` de la base remplacé par un talon qui sort en 20, puis en 3 : « … non, deux verdicts exigés », « … non, double-relecture.mjs en échec (sortie 3) » ;
      - `true`, un `revue-exigee.mjs` sans `relectureSimple` (talon, comme l. 1023-1034) : « … non, revue-exigee.mjs sans relectureSimple » ;
      - un fichier `.sql` hors table : aucune ligne « relecture simple ».

      Chaque fois, `axes` sort en 0, et la ligne est l'avant-dernière.

    - Le test de l. 897 garde sa sortie exacte (l. 1012).
    - Un test des textes, par `exigerDans` :
      - `criteres-documentation-simple.md` : `U5` nomme `validated`, `date` et `by` ; `U6` reprend le texte de `D9` ; `U7` dit « jamais bloquant » et nomme les deux formes ;
      - `prompt-documentation-simple.md` : la phrase de `U7` juste après la ligne de format ; et un `assert` qu'il ne porte pas « tout constat de style ou de reformulation » ;
      - `relecture/SKILL.md` : « **Relecture simple.** Sur « relecture simple : oui », un seul axe, Documentation simple », la définition récrite de l. 147, et « `U4` » aux l. 142 et 150 ;
      - `gestes.md` : « relecture simple : non, <cause> » et les cinq causes ;
      - `verdict.md` : `- Documentation simple : <joué | non exécuté, et la cause | sans objet>` et `sans objet (relecture simple)` ;
      - `cas-limites.md` : la ligne neuve ;
      - `CONTEXT.md` : l'entrée « **Relecture simple** » ;
      - `README.md` : « ou un seul axe pour une PR de pure documentation en relecture simple » ;
      - le `$comment` de `chaine.json` et `socle-chaine-de-production/references/CONTENU.md` : la phrase du point 7 ;
      - les dix endroits de l'exception (point 3, étape 7, et point 4) : « Documentation simple » à côté de « Règles métier ».
    - `scripts/agents.test.mjs` : `PROMPTS` (l. 21) gagne le prompt neuf (règles lues d'abord, l. 142-165) ; « les cinq prompts » (l. 7, l. 32, et le titre du test l. 142) devient « les six prompts ».
11. **Version.** La mineure suivante de `main` à l'ouverture de la PR, sa note.
    - « Ce qui change » : avec `relecture.documentationSimple` à `true`, une PR de pure documentation a un seul axe, Documentation simple, aux critères `U1` à `U7` ; la forme part sous « Pour la passe de forme » ; une PR à deux verdicts exigés garde tous ses axes.
    - « Ce qu'un projet fait pour en profiter » : rien à reposer pour l'axe (le geste, le prompt et les critères vivent dans le plugin ; `axes` joue `revue-exigee.mjs` et `double-relecture.mjs` déjà posés) ; un projet dont le contrat n'a pas `documentationSimple: true` ne change pas (note du ticket 1). Reposer l'ADR « relecture indépendante » et `CONTEXT.md` ne s'impose pas.

    Puis `graphify update .`.

## Critères d'acceptation

| Critère                                                                                                                                                                                     | Preuve                                                                                                       |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `axes` écrit « relecture simple : oui » sur une PR de pure documentation, `documentationSimple` à `true`, un verdict exigé                                                                  | `scripts/relecture.test.mjs`, test neuf du geste                                                             |
| `axes` écrit « relecture simple : non, <cause> », sortie 0, pour les cinq causes, contrat sans clé `relecture` compris                                                                      | `scripts/relecture.test.mjs`, test neuf du geste                                                             |
| Aucune ligne « relecture simple » sur une PR de code ni sur un fichier hors table ; la sortie de l. 1012 est inchangée                                                                      | `scripts/relecture.test.mjs` (test neuf, et l. 1012 inchangée)                                               |
| `criteres-documentation-simple.md` est une liste fermée `U1` à `U7` ; `U5` tient la validation, `U6` reprend `D9`, `U7` n'est jamais bloquant et nomme les deux formes                      | `scripts/relecture.test.mjs` (l. 212, et le test neuf des textes)                                            |
| Le prompt neuf porte ses marqueurs, lit les règles d'abord, garde le paragraphe des gravités et la ligne de format communs, dit la forme après la ligne de format, sans l'interdit de style | `scripts/relecture.test.mjs` (l. 155-165, 284-325, test neuf) ; `scripts/agents.test.mjs` (l. 142)           |
| L'étape 6 a la ligne de l'axe ; la table de l'étape 4 garde ses huit lignes ; le paragraphe « Relecture simple » est écrit                                                                  | `scripts/relecture.test.mjs` (l. 485-524, et le test neuf des textes)                                        |
| Les dix endroits de l'exception nomment `U4` de l'axe Documentation simple ; l. 147 dit base et tête, le plus haut, le doute                                                                | `scripts/relecture.test.mjs`, test neuf des textes                                                           |
| `gestes.md`, `verdict.md`, `cas-limites.md`, `CONTEXT.md`, `README.md`, le `$comment` et `CONTENU.md` du socle portent leurs phrases                                                        | `scripts/relecture.test.mjs`, test neuf des textes                                                           |
| Le gabarit du verdict a la ligne `Documentation simple` ; `controle` accepte toujours le gabarit rempli (l. 1775, assertions inchangées)                                                    | `scripts/relecture.test.mjs` (l. 417, 1775)                                                                  |
| `decision-relecteur.mjs` ne change que son commentaire                                                                                                                                      | `git diff origin/main -- skills/chaine/fusionner/scripts/decision-relecteur.mjs` : des lignes `//` seulement |
| `pnpm test` vert, aucun banc sauté ni assoupli                                                                                                                                              | `pnpm test`                                                                                                  |

## Vérification

`node --test scripts/relecture.test.mjs scripts/agents.test.mjs scripts/bascule.test.mjs skills/chaine/fusionner/scripts/decision-relecteur.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Le Relecteur, le capitaine, `double-relecture.mjs`, `revue-exigee.mjs` et `verdict.mjs` ; le code de `decision-relecteur.mjs` (A-10).
- Les valeurs du gabarit : ticket 1.

## Comments

- 2026-12-05 — Ticket ouvert au découpage de la spec `cout-relecture`.
- 2026-12-05 — Repris après une relecture par un agent neuf : lettre `U` au lieu de `S` ; `U5` (validation) et `U6` (périmètre) bloquants (A-13) ; la ligne « relecture simple » en fin de sortie, calculée après l'appel de `securityReview` ; les dix endroits de l'exception de la règle haute ; le paragraphe des gravités et la ligne de format inchangés ; des preuves pour chaque texte.
