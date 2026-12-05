# Chaque bloquant porte sa justification ; sans elle, il n'est pas bloquant

Status: Fait — PR #253 (plugin 9.13.0)
Type: task
Modèle: opus — le skill `relecture` (six prompts tenus mot pour mot par un banc, le tri, le gabarit, la commande de contrôle) et les textes du socle (`chaine-de-production.md`, l'ADR) changent ensemble ; un écart entre eux laisse bloquer la forme.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/SKILL.md` (étape 7, l. 136-143), `skills/chaine/relecture/references/verdict.md` (l. 29, 31, 70, 104-107), les six `skills/chaine/relecture/references/prompt-*.md` (paragraphe « Gravité, deux seulement » et ligne de format), `skills/chaine/relecture/scripts/gestes.sh` (`controle`, l. 888-898), `skills/chaine/relecture/references/gestes.md` (l. 84), `skills/chaine/relecture/references/cas-limites.md`, `CONTEXT.md` (l. 53-55), `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` (point 3, l. 16), `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (l. 42, l. 135), `scripts/relecture.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../relecture-bornee.spec.md`](../relecture-bornee.spec.md) (faits 1 à 4, décision 1 du produit, A-1 à A-7, A-23 à A-25). Suite : ticket [2](2-plafond-d-office.issue.md), en série. Part de `main` (9.12.3).

## Le besoin

Un constat de forme ne refuse plus une PR. Chaque bloquant dit, en une phrase, ce qu'un agent coderait autrement s'il restait, ce que le code ferait de faux, ou la preuve qui manquerait. Un constat sans cette justification devient un doute, ou une correction de la passe de forme. Les constats de sécurité et ceux sur une règle haute restent bloquants dans tous les cas.

## Décisions (spec)

- **Où (A-1).** La dernière cellule du tableau devient « Si le constat restait ; test qui l'aurait attrapé ». Bloquant : `si le constat restait : <une phrase> ; test : <le test, ou « aucun test : » et pourquoi>`. Doute : `—`. Six colonnes, `verdict.mjs` inchangé.
- **Quoi (A-2).** Une phrase concrète : ce qu'un agent coderait autrement à partir du texte, ce que le code ferait de faux, ou la preuve qui manquerait ; elle nomme le code, le test ou la décision en cause. « Moins clair », « par cohérence », « pour la lisibilité » ne sont pas des justifications.
- **Le tri (A-3).** Point neuf « Sans justification », avant « De pure rédaction ». P-2 tient : dans le doute, la gravité reste si la justification s'écrit.
- **L'exception (A-4).** Sécurité, Règles métier sur une règle haute, `U4` : bloquants même sans justification de leur axe ; la session l'écrit.
- **Les axes (A-5).** Une colonne de plus dans la ligne de format des six prompts ; la puce « bloquant » du paragraphe des gravités, récrite, identique partout.
- **Le contrôle (A-6).** `gestes.sh controle` refuse un bloquant sans justification, dans son propre code.

## Ce qui est à faire

1. **`relecture/SKILL.md`, étape 7.**
   - Juste avant la puce « **De pure rédaction** » (l. 142), une puce neuve, mot pour mot : « - **Sans justification** : un bloquant porte sa justification, ce qui serait différent si le constat restait : ce qu'un agent coderait autrement à partir du texte relu, ce que le code ferait de faux, ou la preuve qui manquerait, en une phrase qui nomme le code, le test ou la décision en cause. Un constat que son axe rend bloquant sans elle, ou dont la session, relisant le code, ne peut écrire aucune, n'est pas bloquant : avec une correction à l'une des deux formes de la rubrique, il va sous « Pour la passe de forme » ; sinon il reste au tableau, en doute. « Moins clair », « par cohérence » ou « pour la lisibilité » ne sont pas des justifications. Exception : un constat de sécurité (au sens d'« Après une décision de plafond finale », plus bas), un constat de l'axe Règles métier sur une règle de criticité haute ou un constat `U4` reste bloquant, et la session écrit elle-même sa justification (« la faille <…> resterait », « la règle <identifiant> serait enfreinte : <…> »). »
   - Dans la puce « De pure rédaction », après « Oui : le constat garde sa gravité ; » : « sa réponse est sa justification, écrite dans le verdict ; ».
   - Après « Dans le doute, la gravité reste. » dans la même puce : « si la session peut écrire ce qu'un agent coderait de travers dans le cas où il se trompe ; sinon, « Sans justification ». »
2. **`relecture/references/verdict.md`.**
   - l. 29 et l. 104 (l'exemple) : l'en-tête du tableau devient `| Gravité | Axe | Critère | Fichier et ligne | Constat | Si le constat restait ; test qui l'aurait attrapé |`.
   - l. 31 : la dernière cellule devient `<pour un bloquant : si le constat restait : <une phrase> ; test : <le test, ou « aucun test : » et pourquoi> ; pour un doute : —>`.
   - l. 70 est récrite : « Pour un bloquant, la dernière cellule s'écrit `si le constat restait : <…> ; test : <…>`. La justification dit ce qui serait différent si le constat restait : ce qu'un agent coderait autrement, ce que le code ferait de faux, ou la preuve qui manquerait (étape 7 de `SKILL.md`, « Sans justification ») ; le test est celui qui l'aurait attrapé, avec lequel l'auteur corrige le bloquant, ou « aucun test : » et pourquoi (un écart de documentation, un ticket). Un bloquant sans justification ne se publie pas : la commande de contrôle le refuse. Pour un doute, `—`. »
   - L'exemple, l. 106 : la dernière cellule du bloquant devient « si le constat restait : un agent qui code la facture sans ligne laisserait `undefined` passer au total ; test : `total.spec.ts`, « [RULE_ALL_FAC-16#montant-nul] rend 0 pour une facture sans ligne » ». La ligne du doute (l. 107) garde `—`.
3. **Les six prompts** (`prompt-regles.md`, `prompt-ticket.md`, `prompt-documentation.md`, `prompt-tickets.md`, `prompt-regles-metier.md`, `prompt-documentation-simple.md`).
   - Dans le paragraphe « Gravité, deux seulement : », la puce « bloquant » devient, mot pour mot, la même dans les six : « - bloquant : un écart à un critère de la liste qui ferait coder un agent autrement, rendrait le code faux ou laisserait une preuve manquer ; tu dis lequel. Il se corrige, ou se conteste ; », sur une seule ligne, à la place de l'actuelle (l. 37 de `prompt-regles.md`, et sa pareille dans les cinq autres).
   - Dans la ligne de format, `— <bloquant | doute> — <pour un bloquant : le test qui l'aurait attrapé, une phrase, ou « aucun test : » et pourquoi ; pour un doute : « — »>` devient `— <bloquant | doute> — <pour un bloquant : « si le constat restait : » puis ce qu'un agent coderait autrement, ce que le code ferait de faux ou la preuve qui manquerait, une phrase ; pour un doute : « — »> — <pour un bloquant : le test qui l'aurait attrapé, une phrase, ou « aucun test : » et pourquoi ; pour un doute : « — »>`. Le début de chaque ligne (son critère) ne change pas.
   - `prompt-documentation-simple.md`, la phrase de `U7` (l. 43) : « , et la dernière colonne porte la correction, » devient « , l'avant-dernière colonne vaut « — », et la dernière porte la correction, ».
4. **`relecture/scripts/gestes.sh`, `controle`.** Dans le code `node` de la commande (l. 897), après les contrôles existants et sans rien lire de plus du `verdict.mjs` de la base : pour chaque ligne du corps lu par `corpsLu` qui commence par `| bloquant | `, les cellules se découpent comme dans `fichiersNommes` (barre échappée `\|` gardée dans sa cellule) ; la ligne compte « sans justification » si elle n'a pas six cellules, ou si sa sixième ne répond pas à `^si le constat restait : (?!—)\S.*? ; test : \S`. Un compte non nul ajoute la cause, mot pour mot : `<n> bloquant(s) sans « si le constat restait : <…> ; test : <…> » dans la dernière cellule (verdict.md)`, et la commande sort en 1. Elle joue sur `verdict` comme sur `publie`. Une ligne `| bloquant | ` à six cellules hors de leur forme continue de compter dans les illisibles de `fichiersNommes`, comme avant.
5. **`relecture/references/gestes.md` l. 84** (« `controle verdict` ») : la phrase « Elle refuse aussi un bloquant dont la dernière cellule ne porte pas `si le constat restait : <…> ; test : <…>` : ce contrôle est dans le script du skill, il ne dépend pas du `verdict.mjs` de la base. »
6. **`relecture/references/cas-limites.md`, table « Par étape ».** Une ligne neuve, après la dernière ligne de l'étape 7 : « | 8 | `controle` sort en 1 : un bloquant sans justification | écrire sa justification, ou le ramener à un doute ou à la passe de forme (étape 7, « Sans justification »), puis rejouer `controle` | jamais publié sans elle | ».
7. **`CONTEXT.md`, « Constat »** (l. 54), après « (un écart à un critère écrit : il se corrige, ou se conteste) » : « ; un bloquant dit ce qui serait différent s'il restait (ce qu'un agent coderait autrement, ce que le code ferait de faux, la preuve qui manquerait) : sans cette justification, il n'est pas bloquant, sauf un constat de sécurité ou sur une règle haute ». Le reste de l'entrée ne change pas.
8. **L'ADR `relecture-independante`, point 3** (l. 16) : après « des constats **bloquants** (un écart à un critère écrit) », « , chacun avec sa justification (ce qui serait différent s'il restait ; sans elle, il n'est pas bloquant, sauf un constat de sécurité ou sur une règle haute), ». Raison écrite à la fin du point : « Raison : un constat de forme ne relance pas un tour (décision du produit du 2026-12-05). »
9. **`chaine-de-production.md`.**
   - l. 42 (§ 2, point 4 bis) : « **bloquants** (un écart à un critère écrit : il se corrige, avec son test, ou se conteste) » devient « **bloquants** (un écart à un critère écrit, avec sa justification : ce qui serait différent s'il restait ; il se corrige, avec son test, ou se conteste) ».
   - l. 135 (§ 5, point 6) : après « Un doute n'oblige à rien. », « Un bloquant sans justification n'existe pas : la commande de contrôle de la session de relecture le refuse ; sa justification dit ce que la correction doit changer. ». La phrase « corriger chaque bloquant avec le test qui l'aurait attrapé, ou le contester sur la PR, `Contesté — <critère, fichier et ligne> — <raison>` » reste mot pour mot (`scripts/bascule.test.mjs` l. 236).
10. **Bancs** (`scripts/relecture.test.mjs`), rouges avant le changement, verts après :
    - l. 155-165 : le paragraphe des gravités reste identique dans les six prompts, et porte « un écart à un critère de la liste qui ferait coder un agent autrement, rendrait le code faux ou laisserait une preuve manquer ; tu dis lequel. Il se corrige, ou se conteste » (l'assertion l. 164 suit le texte neuf) ;
    - l. 316 : la fin de la ligne de format exigée devient celle du point 3 ;
    - l. 1315 et l. 1318-1320 : la ligne de format entière de `prompt-documentation-simple.md` suit le point 3, et la phrase de `U7` exigée (dans la liste l. 1315 comme à `lp[iFormat + 1]`) est celle du point 3 ;
    - l. 418 : l'en-tête du tableau exigé est celui du point 2 ;
    - le test de la commande de contrôle (l. 2027) : les lignes `| bloquant | … |` qu'il écrit (« un bloquant sans fichier lisible », `lisible`) portent une dernière cellule `si le constat restait : un agent écrirait le terme sans sa définition ; test : aucun test : un glossaire` ; quatre cas neufs, joués comme la session les joue (`p.joue("controle '<brouillons>' verdict", m)` sur le gabarit rempli dont la ligne du tableau est remplacée) : une dernière cellule `aucun test` (sortie 1), `si le constat restait : — ; test : aucun test` (sortie 1), `si le constat restait : un agent coderait X ; test :` sans rien après (sortie 1), chacun avec la cause du point 4 dans la sortie ; une ligne `| doute | … | — |` passe (sortie 0) ; l'exemple de `verdict.md` passe (sortie 0, l'assertion existante) ;
    - un test neuf de textes, `exigerDans` : la puce « Sans justification » du point 1, entière, dans `relecture/SKILL.md` ; la phrase du point 5 dans `gestes.md` ; la ligne du point 6 dans `cas-limites.md` ; la phrase du point 7 dans `CONTEXT.md` ; celle du point 8 dans l'ADR ; les deux du point 9 dans `chaine-de-production.md`.
11. **Version.** Lire `.claude-plugin/plugin.json` sur `origin/main` juste avant de monter ; la mineure suivante (9.13.0 si rien n'est passé), sa note en tête de `NOTES-DE-VERSION.md`.
    - « Ce qui change » : chaque bloquant porte sa justification, dans la dernière cellule du tableau ; un constat sans elle n'est pas bloquant (doute ou passe de forme), sauf sécurité, règle haute et `U4` ; la commande de contrôle de la session refuse un bloquant sans justification ; les axes la rendent.
    - « Ce qu'un projet fait pour en profiter » : rien à reposer ; la relecture le prend à la mise à jour du plugin (la ligne « Version : » du prompt de session). Facultatif : reposer les lignes 42 et 135 de `docs/agents/chaine-de-production.md`.

    Puis `graphify update .` si `graphify-out/` existe.

## Critères d'acceptation

| Critère | Preuve |
| --- | --- |
| Les six prompts portent la même puce « bloquant » et la colonne de justification dans leur ligne de format | `scripts/relecture.test.mjs` (l. 155-165, l. 316, l. 1315, l. 1318-1320) |
| Le gabarit et l'exemple de `verdict.md` portent la dernière cellule neuve ; l'exemple passe la commande de contrôle | `scripts/relecture.test.mjs` (l. 418 ; test de la commande de contrôle) |
| La commande de contrôle refuse un bloquant sans justification, ou à justification vide ou `—`, et accepte un doute à `—` | `scripts/relecture.test.mjs`, les quatre cas neufs, joués par `gestes.sh` |
| Le tri porte « Sans justification » et son exception ; les textes du socle, l'ADR et `CONTEXT.md` le disent | `scripts/relecture.test.mjs`, le test neuf de textes |
| `verdict.mjs` ne change pas, ni son banc | `git diff origin/main -- skills/chaine/fusionner/` ne rend rien |
| `scripts/bascule.test.mjs` passe sans changement | `node --test scripts/bascule.test.mjs` |
| `pnpm test` vert, aucun banc sauté ni assoupli | `pnpm test` |

## Vérification

`node --test scripts/relecture.test.mjs scripts/bascule.test.mjs skills/chaine/fusionner/scripts/verdict.test.mjs`, puis `pnpm test`.

## Hors périmètre

- Une septième colonne, ou tout changement de `verdict.mjs` (A-1).
- Le plafond d'office : ticket 2. Le delta : ticket 3.
- Reprendre les verdicts déjà écrits.

## Comments

- 2026-12-05 — Ticket ouvert au découpage de la spec `relecture-bornee`.
- 2026-12-05 — Décisions tranchées par l'architecte, gardées telles que proposées : A-1 (la justification dans la dernière cellule), A-3 (la règle P-2 tient), A-4 (sécurité, règle haute et `U4` bloquent sans justification de l'axe). Le ticket passe « prêt pour agent ».
- 2026-12-05 — Livré en 9.13.0. Deux placements de texte tranchés au plus près du ticket : dans `relecture/SKILL.md`, la phrase ajoutée après « Dans le doute, la gravité reste » s'y rattache sans point (« Dans le doute, la gravité reste si la session peut écrire… ; sinon, « Sans justification ». »), pour garder une phrase ; dans `CONTEXT.md`, la phrase du point 7 suit la parenthèse du bloquant et se ferme par « ; » avant « et doute ». La commande de contrôle compte un bloquant sans justification qu'il ait ou non une marque lisible.
