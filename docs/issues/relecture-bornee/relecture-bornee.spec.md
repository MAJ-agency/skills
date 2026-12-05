# Relecture bornée : la forme ne relance plus de tours, et un tour suivant ne relit que le delta

État : décision du produit du 2026-12-05 (P-14 de la carte `chaine-aikido`) ; décisions de conception tranchées par l'architecte le 2026-12-05 (`## Décisions de l'architecte`), aucune question ouverte. Part de `main` (9.12.3).

## Le problème

La relecture du régime 8 coûte cher, et l'essentiel part dans des tours répétés. Mesure du 2026-12-05 dans un projet en régime 8 :

- 732 $ de relecture pour 22 PR, en trois heures ;
- deux sessions Opus par tour, de 8 à 28 $ par tour ;
- la moitié du coût sur quatre PR, refusées tour après tour surtout pour la forme : une ligne de glossaire, la précision d'un ticket, une phrase de documentation ;
- une PR a coûté 167 $ sur six tours relevés (tours 4 à 9) ;
- une autre a reçu au même tour un verdict bloquant et un verdict sans bloquant.

Trois causes. Un constat de forme peut encore bloquer : la question « un agent coderait-il autrement ? » se pose au tri, mais sa réponse ne s'écrit nulle part. Le plafond attend une décision humaine, et une décision ordinaire rouvre trois tours pleins. Chaque tour relit tout le diff de la PR, même quand l'auteur n'a changé que trois lignes.

Le produit lance deux changements (P-14) :

- **lot B**, « la forme ne relance plus de tours » : chaque bloquant porte une justification, et la relecture s'arrête d'elle-même au troisième refus ;
- **T2**, « à partir du deuxième tour, ne relire que le delta ».

## Faits établis

Relevé du 2026-12-05 sur `main` (9.12.3). Les chemins sont relatifs à `skills/chaine/` sauf mention.

1. **Le tableau du verdict.** `relecture/references/verdict.md` l. 29-31 : six colonnes, `| Gravité | Axe | Critère | Fichier et ligne | Constat | Test qui l'aurait attrapé |`. l. 70 : pour un bloquant, la dernière colonne dit le test, ou « aucun test » et pourquoi. `fusionner/scripts/verdict.mjs` (`fichiersNommes`, l. 212-235) ne lit que les lignes `| bloquant | ` et exige six cellules (l. 222) ; il lit la cellule « Fichier et ligne » (l. 226) et les segments de code de la cellule « Constat » (l. 231), jamais la dernière.
2. **La commande de contrôle.** `relecture/scripts/gestes.sh` `controle` (l. 888-898) importe le `verdict.mjs` de la base. Elle refuse (sortie 1) un en-tête hors forme, une cellule « Fichier et ligne » ou une puce « Écartés au tri » illisible, une puce « Pour la passe de forme » illisible. Son code est dans le plugin ; seul `verdict.mjs` vient du projet.
3. **Le format de sortie des axes.** Six prompts (`relecture/references/prompt-*.md`). Chacun porte une ligne de format qui finit par `— <bloquant | doute> — <pour un bloquant : le test qui l'aurait attrapé, une phrase, ou « aucun test : » et pourquoi ; pour un doute : « — »>`. Le paragraphe « Gravité, deux seulement » est le même dans les six. `scripts/relecture.test.mjs` l. 155-165 tient ce paragraphe identique, l. 315-316 la fin de la ligne de format mot pour mot, l. 1318 la ligne entière du prompt `prompt-documentation-simple.md`.
4. **Le tri de la forme.** `relecture/SKILL.md` l. 142, « De pure rédaction » : la session pose la question « un agent qui code à partir de ce texte écrirait-il un code différent, ou la preuve attendue manquerait-elle ? ». Non : le constat va sous « Pour la passe de forme ». Dans le doute, la gravité reste (P-2 de la carte : « dans le doute, le défaut bloque »). La réponse ne s'écrit pas dans le verdict.
5. **Le plafond, dans la décision.** `fusionner/scripts/decision-relecteur.mjs` :
   - `PLAFOND = 3` tours comptés (l. 74), `TEXTE_PLAFOND = 'Plafond — décision attendue'` (l. 75) ;
   - un tour compte quand il est refusé, sans mention « non compté », et distribué après la dernière décision de plafond (`tours`, l. 446) ;
   - règle 1 (l. 606-631) : un plafond plus récent que la dernière décision tient `à-reprendre` ; trois tours comptés rendent le geste `plafonner` (le commentaire `TEXTE_PLAFOND`, `à-reprendre`, une ligne à l'auteur, au conducteur et à l'architecte) ;
   - une décision ordinaire (`Décision de plafond — <texte>`) ou finale remet le compte à zéro ;
   - la décision finale (`Décision de plafond finale — tour <k> — sommet <sha> — <auteur>`, l. 21-25, l. 96, l. 221-228) n'est lisible qu'après un plafond plus ancien qu'elle (`causeDesCalculs`, l. 478-480 : `p.rang < f.rang`) ; plus récente que chaque refus du dernier tour, sur une tête inchangée, elle fait rendre à la règle 4 `distribuer` avec la mention `(après décision finale, non compté)` (l. 657-666).
   - Hors de la file (ni `à-relire` ni `à-fusionner`), la décision rend « rien » : après un plafond, rien ne bouge tant que l'auteur n'a pas redemandé la relecture.
6. **Le plafond, chez le Relecteur.** `relecteur/scripts/relecteur.mjs` l. 438-451 : pour `plafonner`, l'étiquette d'abord, puis le commentaire que le geste porte (`g.commentaire`). Un commentaire refusé laisse le plafond à décider de nouveau, ses lignes entières. Le script joue la décision du `decision-relecteur.mjs` de `develop` du projet ; le commentaire écrit vient donc de ce fichier-là.
7. **Le plafond, dans les textes.** La décision ordinaire et la finale sont décrites par `architecte/SKILL.md` l. 78 (§ 5), `chantier/SKILL.md` l. 119 (« Recevoir un plafond »), l'ADR `socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` points 5 et 8 (l. 18, l. 21), `socle-chaine-de-production/references/docs-agents/chaine-de-production.md` l. 22 (rôle du Relecteur), l. 42 (§ 2, point 4 bis), l. 135 (§ 5, point 6, la fille sur `à-reprendre`), `relecteur/SKILL.md` l. 40 et 43, `relecture/SKILL.md` l. 51 (étape 1), l. 153 (étape 7), l. 170 (« Au tour suivant »), `fusionner/references/CONTENU.md` l. 71, `CONTEXT.md` l. 75-81.
8. **Ce qui existe déjà au plafond, et ce qui coûte.** Au troisième tour refusé, la relecture s'arrête déjà : `à-reprendre`, aucune distribution sans décision. Mais elle attend un humain. Puis une décision ordinaire remet le compte à zéro et rouvre trois tours pleins ; une décision finale restreint ce qui bloque, mais chaque tour suivant relit encore tout le diff, avec tous ses axes. La PR à 167 $ en est l'exemple : six tours après le premier plafond.
9. **Le diff relu.** `relecture/SKILL.md` étape 3 (l. 63-75) et `gestes.sh` `diff` (l. 242-326) : le diff à trois points contre la base (`diff-revue.sh` de la base), `attendus.txt` les fichiers à relire, `relus.txt` ceux que `diff.patch` porte, des lots au-delà de 2 000 lignes. Chaque axe reçoit `{{DIFF}}`, le chemin de `diff.patch` (étape 6). `lus` (l. 642-670) compare ce qu'un axe a lu à `relus.txt` (du lot), moins `binaires.txt`. L'empreinte de `C1` (`empreinte`, l. 143-147) hache les listes et les diffs du tour, et tout `lots/`.
10. **Les tours suivants.** `relecture/SKILL.md` l. 145-151 : la borne. Un bloquant n'est admis que sur une ligne modifiée depuis le sommet du tour précédent (`gestes.sh depuis`, l. 769-802), ou s'il reprend un bloquant non levé du verdict précédent. Exceptions : un constat de l'axe Règles métier sur une règle haute, un constat `U4`, un constat de sécurité. « Le tour précédent » et son sommet sont définis l. 147 ; la session lit les seules lignes « bloquant » des verdicts `refusé` de ce tour (étape 1, l. 55). Mais l. 155 : « Les axes relisent toujours tout le diff : la borne joue au tri, jamais dans les prompts. » Et l. 170 : « le diff entier, et pas seulement ce qui a changé ».
11. **Les reprises au même sommet.** Après un arbitrage ou une décision finale, la règle 4 relance la même session au même sommet (`relecteur/references/prompt-session.md`, « Le message qui relance une session ») ; elle rejoue tout depuis l'étape 1, diff entier compris.
12. **Ce qui se pose chez un projet.** `gestes.sh`, les prompts, les critères, `verdict.md` et `relecteur.mjs` vivent dans le plugin. `verdict.mjs`, `decision-relecteur.mjs` et `diff-revue.sh` sont posés dans `scripts/chaine/` du projet (étape 0 de `fusionner` et de `revue-adversariale`) ; `scripts/chaine/**` est un chemin sensible du gabarit.
13. **La version.** `.claude-plugin/plugin.json` porte 9.12.3. `README.md` l. 203 : « mineure pour un skill ou un gabarit ajouté, majeure quand un skill existant change de contrat ». La décision de plafond finale est entrée en mineure (9.6.0).

## Ce que le produit a décidé (2026-12-05, P-14)

1. **Lot B.** Chaque bloquant porte une justification : ce qu'un agent coderait différemment si le constat restait. Un constat sans elle n'est pas bloquant : il devient un doute, ou part à la passe de forme. Au troisième refus, la relecture s'arrête d'elle-même. Les constats de sécurité et ceux sur une règle de criticité haute restent bloquants dans tous les cas.
2. **T2.** À partir du deuxième tour, une session de relecture relit le diff entre le sommet refusé au tour précédent et le sommet actuel, plus les bloquants du verdict précédent, pour vérifier qu'ils sont levés. Elle ne relit plus tout le diff de la PR.
3. T5 attend le résultat de ces deux changements.

## Ce qui change, vu par le produit

- Une phrase mal tournée, une ligne de glossaire, une précision de forme ne refusent plus une PR : sans justification, le constat devient un doute ou une correction de la passe de forme.
- Chaque bloquant dit, en une phrase, ce qui serait codé de travers s'il restait.
- Au troisième refus, le Relecteur pose lui-même le régime restreint : seuls la sécurité et les règles hautes bloquent encore. Personne n'a plus à décider pour que la PR avance. L'architecte garde le second plafond, les arbitrages et le découpage.
- Un tour suivant coûte le prix de ce qui a changé, plus la vérification des bloquants d'avant. Une reprise au même sommet ne relit plus rien d'autre que ces bloquants.
- Une PR relue par deux sessions, parce qu'elle touche une règle haute, se relit en entier à chaque tour, comme aujourd'hui : un vert y prouve autant qu'avant.
- Un projet profite du lot B (justification) et de T2 dès la mise à jour du plugin ; du plafond d'office, en reposant un script.

## Décisions de conception

Toutes adoptées par l'architecte le 2026-12-05 ; celles qu'il a arbitrées une à une, et leur raison, sont dans `## Décisions de l'architecte`. A-17 et A-22 y ont changé : une PR relue par deux sessions ne passe jamais en mode delta.

### La justification d'un bloquant (ticket 1)

- **A-1 — Où elle s'écrit.** Dans la dernière cellule du tableau du verdict, qui devient « Si le constat restait ; test qui l'aurait attrapé ». Pour un bloquant, la cellule s'écrit `si le constat restait : <une phrase> ; test : <le test, ou « aucun test : » et pourquoi>`. Pour un doute, `—`. Le tableau garde six colonnes. Raison : `verdict.mjs` exige six cellules et ne lit pas la dernière (fait 1) ; un projet n'a rien à reposer, et un verdict d'avant se lit encore.
- **A-2 — Ce que dit la justification.** Une phrase concrète, d'une de trois sortes : ce qu'un agent coderait autrement à partir du texte relu ; ce que le code ferait de faux ; la preuve qui manquerait. Elle nomme le code, le test ou la décision en cause. « La documentation serait moins claire », « par cohérence », « pour la lisibilité » ne sont pas des justifications. Raison : décision 1 du produit ; une justification vague laisserait bloquer la forme.
- **A-3 — Le tri : « Sans justification ».** Un point neuf de l'étape 7 de `relecture/SKILL.md`, juste avant « De pure rédaction ». Un constat que son axe rend bloquant sans justification, ou dont la session, relisant le code, ne peut écrire aucune justification au sens de A-2, n'est pas bloquant. Avec une correction à l'une des deux formes de la rubrique, il va sous « Pour la passe de forme » ; sinon il reste au tableau, en doute. « De pure rédaction » écrit sa réponse « oui » comme justification. La règle P-2 tient : quand la session doute qu'un agent coderait autrement, mais peut écrire ce qu'il coderait s'il se trompait, la gravité reste. Raison : décision 1 ; la question existe déjà (fait 4), sa réponse devient écrite et exigée.
- **A-4 — L'exception : sécurité et règle haute.** Un constat de sécurité (au sens de l'étape 7, « Après une décision de plafond finale » : `C3`, `C4`, une faille), un constat de l'axe Règles métier sur une règle de criticité haute, un constat `U4` restent bloquants même quand leur axe n'a rendu aucune justification. La session l'écrit alors elle-même : `si le constat restait : la faille <…> resterait` ou `si le constat restait : la règle <identifiant> serait enfreinte : <…>`. Raison : décision 1 du produit, « dans tous les cas ».
- **A-5 — Les axes rendent la justification.** La ligne de format des six prompts gagne une colonne avant la dernière : `— <bloquant | doute> — <pour un bloquant : « si le constat restait : » puis ce qu'un agent coderait autrement, ce que le code ferait de faux ou la preuve qui manquerait, une phrase ; pour un doute : « — »> — <pour un bloquant : le test qui l'aurait attrapé, une phrase, ou « aucun test : » et pourquoi ; pour un doute : « — »>`. Le paragraphe « Gravité, deux seulement » reste le même dans les six prompts ; sa puce « bloquant » devient : « bloquant : un écart à un critère de la liste qui ferait coder un agent autrement, rendrait le code faux ou laisserait une preuve manquer ; tu dis lequel. Il se corrige, ou se conteste ; ». Pour `U7`, la colonne neuve vaut `—` (un doute), la dernière porte la correction. Raison : l'axe voit le code ; la session vérifie au tri.
- **A-6 — La commande de contrôle refuse un bloquant sans justification.** `gestes.sh controle`, dans son propre code (pas dans `verdict.mjs`) : chaque ligne qui commence par `| bloquant | ` a six cellules (barre échappée `\|` comprise, comme `fichiersNommes`) et sa dernière cellule se lit `^si le constat restait : \S.*? ; test : \S`, sans être `—` après les deux-points. Sinon sortie 1, la cause « <n> bloquant(s) sans « si le constat restait : <…> ; test : <…> » dans la dernière cellule (verdict.md) ». Elle joue sur `verdict` comme sur `publie`. Raison : « un constat sans cette justification n'est pas bloquant » se vérifie par la machine avant publication ; le code vit dans le plugin (fait 2), rien à reposer.
- **A-7 — Les textes.** `CONTEXT.md` (« Constat »), l'ADR `relecture-independante` (point 3), `chaine-de-production.md` § 2 point 4 bis et § 5 point 6, `relecture/references/cas-limites.md` (étape 8). La définition « bloquant » de chacun gagne sa justification, « ce qui serait différent s'il restait », dans les mots exacts que donne le ticket 1.

### Le plafond d'office (ticket 2)

- **A-8 — Ce qui devient automatique.** Au **premier** plafond d'une PR (trois tours comptés refusés, aucun commentaire `Plafond — ` ni `Décision de plafond` avant), la décision rend `plafonner` avec un commentaire neuf, au lieu de `Plafond — décision attendue` : `Plafond — régime restreint — tour <k> — sommet <sha>`, une ligne seule, `<k>` le numéro du dernier tour compté, `<sha>` son sommet en 40 caractères. Ce commentaire vaut à la fois plafond, décision de plafond et décision de plafond finale : le compte des tours repart de zéro, et pour toute la suite de la PR, code compris, seuls un constat de sécurité, de l'axe Règles métier sur une règle haute ou `U4` bloquent encore. Raison : décision 1 du produit ; c'est le changement minimal, il réemploie toute la machinerie de la décision finale (règle 4, mention `(après décision finale, non compté)`, étape 7 de `relecture`), et un seul commentaire l'écrit, sans état à moitié écrit (fait 6).
- **A-9 — Par qui, et par quel commentaire.** Le Relecteur, par `jouer <n>` sur le geste `plafonner` de la règle 1, comme aujourd'hui : `à-reprendre` d'abord, puis le commentaire que le geste porte. `relecteur.mjs` ne change que son commentaire d'en-tête. Les lignes du geste :
  - à l'auteur : `verdict écrit sur la PR <n> : refusé[, double][ (sans le verdict de …)] ; plafond au troisième tour refusé : régime restreint, seuls la sécurité et les règles hautes bloquent encore` ;
  - au conducteur et à l'architecte : `PR <n> : plafond au troisième tour refusé, régime restreint posé d'office`.

  Raison : le texte du refus reste en tête de la ligne de l'auteur, comme aujourd'hui ; le conducteur et l'architecte sont informés, sans rien à décider.
- **A-10 — Ce que fait l'auteur.** Il lit le verdict et le commentaire. Il corrige les bloquants qui bloquent encore (sécurité, règle haute, `U4`) ; il peut corriger les autres dans le même push, ou les recopier en suite dans la section `## Comments` de son ticket. Puis il redemande la relecture, comme après une décision : sans push, la règle 4 relance un tour non compté au même sommet ; avec un push, la règle 6 distribue un tour neuf, restreint. Tant qu'aucune demande de relecture n'est plus récente que le plafond d'office, la règle 1 garde la PR hors de la file : un rejeu de `jouer` (par exemple après un retrait de `à-relire` refusé) rend `etiqueter`, `à-reprendre`, avec la ligne `PR <n> : régime restreint posé d'office, redemande de relecture attendue` à l'auteur et au conducteur, jamais une reprise non comptée. Raison : la PR sort de la file à `à-reprendre` (fait 5) ; la redemande est le seul geste qui la remet, et un passage du Relecteur n'en tient pas lieu (décision de l'architecte du 2026-12-05).
- **A-11 — Ce qui reste à l'architecte, au conducteur et au produit.**
  - **Le second plafond.** Trois tours comptés refusés après le régime restreint (des refus de sécurité ou de règle haute) rendent `Plafond — décision attendue`, comme aujourd'hui : la décision ordinaire est à l'architecte (sans programme, au conducteur pour une cause technique, au produit sinon). Elle est un découpage, un ticket récrit, ou des arbitrages. Une décision finale n'y ajoute rien.
  - **Les arbitrages**, à tout tour, comme aujourd'hui.
  - **Le suivi des suites** : le conducteur vérifie que la fille a recopié ses relevés tardifs dans `## Comments` de son ticket.
  - **Aucun geste pour rouvrir le régime plein.** Ce qui doit être corrigé avant la fusion part en ticket de suite, ou fait l'objet d'une demande à l'auteur, qui pousse : le tour suivant reste restreint.
  - **Le produit** n'est pas prévenu à chaque PR : l'architecte note le plafond d'office au `## Journal` de sa carte, et le compte dans son relevé.

  Raison : la décision du produit rend automatique ce qui coûtait des tours ; le second plafond, rare, garde un humain, parce qu'il ne se joue plus que sur la sécurité et les règles hautes.
- **A-12 — La lecture du commentaire neuf.**
  - `decision-relecteur.mjs` : `PREFIXE_RESTREINT` (`Plafond — régime restreint — `), exporté, et une forme `^Plafond — régime restreint — tour ([1-9][0-9]*) — sommet ([0-9a-f]{40})$`, le corps entier. L'entrée `Plafond — ` de `MARQUES` (l. 219) rend `{ plafonds: {} }` pour `TEXTE_PLAFOND`, `{ plafonds: {}, decisions: {}, finales: { tour, sommet, auteur: null, office: true } }` pour le commentaire neuf, `null` sinon (lecture illisible, comme aujourd'hui). `causeDesCalculs` admet une finale dont le plafond est au même rang (`p.rang <= f.rang`) : un commentaire ne partage jamais son rang avec un autre. La règle 1 rend le commentaire neuf quand `marques.plafonds` et `marques.decisions` sont vides, `TEXTE_PLAFOND` sinon.
  - `relecture/SKILL.md` étape 1 : « la décision de plafond finale » retenue est aussi le commentaire `Plafond — régime restreint — tour <k> — sommet <sha>`, d'un compte `OWNER`, `MEMBER` ou `COLLABORATOR`, jamais modifié, sans condition de plafond avant lui.
  - Raison : le préfixe `Plafond — ` est déjà réservé (aucune autre session ne l'écrit, `relecture/SKILL.md` l. 179, `verdict.md` l. 76) ; un `decision-relecteur.mjs` d'avant lirait le commentaire neuf illisible, mais il ne l'écrit jamais : c'est lui qui le produit.
- **A-13 — Toutes les PR, code compris.** Comme la décision finale. Raison : P-14 ne distingue pas ; la décision finale s'applique déjà au code ; un défaut de code non bloquant part en suite sur le ticket.
- **A-14 — Aucune clé de contrat.** Le comportement suit le `decision-relecteur.mjs` posé dans le projet : le reposer est l'adoption. Raison : le produit a décidé pour tous les projets ; une clé de plus est un réglage de plus à tenir.

### Le delta des tours suivants (ticket 3)

- **A-15 — Ce qu'est le delta.** Pour un tour qui a un tour précédent (étape 7, « Le tour précédent ») et le sommet de ce tour, `P` : les fichiers d'`attendus.txt` (le diff relu entier, index dispensés, lockfile et snapshots déjà retirés) que `git diff --name-only --no-renames P <sommet>` nomme ; leur diff `git diff --no-renames --no-ext-diff P <sommet> -- <fichiers>`, sans attribut git (`GIT_ATTR_SOURCE` l'arbre vide), comme le diff relu. Un fichier qui a quitté la PR depuis `P` n'y est pas : il est revenu à la base. Raison : décision 2 du produit ; restreindre aux fichiers de la PR écarte ce qu'une fusion de la base apporte ailleurs.
- **A-16 — Un geste neuf, `delta`.** `bash gestes.sh delta '<brouillons>' '<sommet précédent>'`, joué après `axes`, avant `c1`, seulement quand la session a un tour précédent. Il écrit, sans toucher au diff relu entier, un dossier `<brouillons>/delta/` : `diff.patch` (le delta), `attendus.txt` (ses fichiers), `relus.txt` (les en-têtes de `diff.patch`), `sommet.txt` (le sommet précédent) ; des lots `lots/delta-<j>/` au-delà de 2 000 lignes, par la même découpe ; puis `delta.fait`. Ses sorties :
  - sortie 0 et `delta : <n> fichiers, <l> lignes, depuis <sha>`, puis `{{DIFF}} : <chemin de delta/diff.patch>` (ou une ligne par lot) : le mode delta ;
  - sortie 0 et `delta vide : aucun axe` : aucun fichier de la PR n'a changé depuis `P` ;
  - sortie 0 et `repli : <cause>` : le diff relu entier reste `{{DIFF}}`, rien n'est écrit ;
  - sortie 12 : usage, ou une commande en échec, la cause écrite ; rien n'est écrit.

  `lus <i>` compare à `delta/relus.txt` (ou à celui du lot `delta-<j>`) quand `delta.fait` existe. L'empreinte de `C1` hache aussi `delta.fait` et tout `delta/`, comme `lots/`. Raison : le diff entier reste calculé, il sert à `axes`, à `depuis`, au tri et à « Hors du diff relu » ; le delta n'est qu'une autre entrée des axes.
- **A-17 — Les replis vers le diff entier.** Le geste les voit seul, dans cet ordre, une cause mot pour mot chacun :
  1. `repli : PR de mise à jour` (la tête `maj/<nom>`, `maj` dans les brouillons) ;
  2. `repli : sommet précédent introuvable dans le clone` ;
  3. `repli : sommet précédent hors de l'histoire du sommet (push forcé ou rebase)` (`git merge-base --is-ancestor P <sommet>` faux) ;
  4. `repli : base commune illisible` (une des deux bases communes avec `origin/<base>` ne se calcule pas) ;
  5. `repli : la base fusionnée depuis le sommet précédent touche des fichiers de la PR :` puis ces fichiers, un par ligne : la base commune de `P` et celle du sommet avec `origin/<base>` diffèrent, et `git diff --name-only` entre elles nomme un fichier d'`attendus.txt` ou un fichier que la PR changeait à `P`.

  La session en voit d'autres avant de jouer le geste, à la lecture de l'étape 1 ; elle ne joue alors pas `delta`, et le verdict écrit la cause :
  6. aucun tour précédent (premier tour, ou tour d'avant abandonné) : le cas ordinaire du premier tour, pas un repli ; le verdict écrit `Diff relu : entier`, sans cause ;
  7. `repli : verdict précédent illisible` : un verdict `refusé` du tour précédent dont la session ne lit pas les lignes « bloquant » ;
  8. `repli : un axe non exécuté au tour précédent` : une ligne de « Axes et contrôles » d'un verdict du tour précédent dit « non exécuté » ;
  9. `repli : axes changés depuis le tour précédent` : un axe que la session jouera valait `sans objet` dans chaque verdict du tour précédent ;
  10. `repli : base changée depuis le tour précédent` : la ligne `PR #<n> vers `<base>`` d'un verdict du tour précédent nomme une autre base ;
  11. `repli : périmètre déclaré depuis le tour précédent` : la déclaration retenue est plus récente que la première distribution du tour précédent ;
  12. `repli : delta en échec (sortie <n>)` : `delta` sort autrement qu'en 0 deux fois ;
  13. **la règle haute** : la PR est relue par deux sessions (une règle de criticité haute touchée, deux verdicts exigés). Ce cas ne passe jamais en mode delta, à aucun tour, et la session le regarde avant les douze autres. Le verdict ne l'écrit pas comme un repli : `Diff relu : entier — règle haute`. **La session le voit, pas le geste** : `gestes.sh` ne lit ni la PR, ni ses commentaires, ni le prompt. La session le lit à l'étape 1, à l'une de deux sources, chacune suffisant : la ligne « Seconde relecture : une autre session relit la même PR. » de son prompt de lancement (le Relecteur l'écrit quand le geste demande deux sessions, `relecteur/references/prompt-session.md`) ; la distribution de son tour qui la nomme, quand elle nomme deux sessions (`Relecture — tour <k> — sommet <sha> — sessions <s1>, <s2>`). Une PR devenue double en cours de tour (`completer`) : à l'étape 8, la session relit les commentaires avant de publier ; si la distribution de son tour nomme alors deux sessions et qu'elle a relu un delta, elle ne publie pas, rejoue les axes sur le diff entier (étape 6) et le tri, puis publie avec `Diff relu : entier — règle haute`.

  Raison : chacun des cas 1 à 12 laisse une partie de la PR que le tour précédent n'a pas relue, ou relue contre autre chose ; dans le doute, le diff entier. Le cas 13 est une décision de l'architecte (2026-12-05, ex-Q-7) : le programme réduit le coût « sans baisser ce qu'un vert prouve » ; une règle haute sur une ligne inchangée depuis le tour précédent reste relue à chaque tour, par les deux sessions.
- **A-18 — Les bloquants du tour précédent sont vérifiés par la session, pas par un axe.** À chaque tour qui a un tour précédent, delta ou repli, la session relit chaque ligne « bloquant » des verdicts `refusé` de ce tour (déjà permis, étape 1), à sa place dans l'arbre à part : levé (le texte ou le code ne porte plus l'écart), non levé (il le porte encore), écarté par un arbitrage plus récent. Un bloquant non levé entre au tableau comme un constat repris, avec sa justification, et passe le tri (régime restreint compris). Un axe ne reçoit jamais un verdict d'avant. Raison : la règle « aucun axe ne reçoit un verdict d'avant » (`relecture/SKILL.md` l. 184) garde l'indépendance ; la session relit déjà chaque constat dans le code au tri, sans sous-agent de plus.
- **A-19 — Les axes ne changent pas.** Le mode delta joue les mêmes axes que le diff entier, choisis par `axes` sur toute la PR ; chacun reçoit `delta/diff.patch` pour `{{DIFF}}`. Les prompts ne changent pas : un axe juge le diff qu'on lui donne. Un delta vide ne lance aucun axe. Raison : changement minimal, sans calcul de plus dans `axes` ; un axe sur un delta qui ne le concerne pas rend vite « aucun écart ».
- **A-20 — Les contrôles de la session ne changent pas.** `C1` régénère les index sur le sommet entier ; `C3` lit l'accord sur toute la PR ; `C4` lance `/security-review` sur le diff de toute la PR, comme aujourd'hui. Raison : la sécurité reste bloquante dans tous les cas (décision 1) ; `relecture.securityReview: livraison` reste le levier de coût de `C4`.
- **A-21 — La borne joue comme avant.** `depuis` reste joué sur les constats bloquants des axes ; un constat sur une ligne de contexte inchangée devient un relevé tardif. Un bloquant repris du verdict précédent n'a pas besoin de `depuis`. La phrase « Les axes relisent toujours tout le diff » (`relecture/SKILL.md` l. 155) et « le diff entier » (l. 170) sont récrites. Raison : le delta réduit ce que lisent les axes, la borne reste la règle du tri.
- **A-22 — Le verdict.** L'en-tête ne change pas. Le corps gagne deux lignes, après « PR #<n> vers … » :
  - `Diff relu : entier` | `Diff relu : entier — règle haute` | `Diff relu : delta depuis le sommet <sha> du tour <j>` | `Diff relu : delta vide depuis le sommet <sha> du tour <j>` | `Diff relu : entier, repli : <cause>` ;
  - `Bloquants du tour précédent : <n>, levés <l>, repris <m>` suivie d'une puce par bloquant levé, `` - `<fichier>:<ligne>` : <critère>, levé ``, ou `Bloquants du tour précédent : sans objet` sans tour précédent.

  En mode delta, la première ligne du corps compte les fichiers et les lignes du delta ; « Hors du diff relu » ajoute `<n> fichiers inchangés depuis le sommet précédent, relus aux tours d'avant`. Raison : l'auteur et l'architecte voient ce qui a été relu ; `verdict.mjs` ne lit pas le corps (fait 1).

### Commun

- **A-23 — Versions.** Une mineure par ticket : la suivante de `main` à l'ouverture de chaque PR, lue sur `origin/main` juste avant de monter (`.claude-plugin/plugin.json`, une note en tête de `NOTES-DE-VERSION.md`). Une seconde PR fusionnée avant reprend `main` et prend la suivante. Raison : `README.md` l. 203 ; aucun lecteur d'avant ne casse (A-1, A-12, A-22) ; précédent de la décision finale (9.6.0).
- **A-24 — Trois tickets en série.** 1 : la justification. 2 : le plafond d'office. 3 : le delta. Raison : ils écrivent les mêmes fichiers (`relecture/SKILL.md` étape 7, `verdict.md`, `cas-limites.md`, `CONTEXT.md`, l'ADR, `chaine-de-production.md`, `NOTES-DE-VERSION.md`, `plugin.json`) ; la justification d'abord, parce que la reprise d'un bloquant (ticket 3) la recopie et que le régime restreint (ticket 2) la suppose.
- **A-25 — Ce qu'un projet fait.**
  - Ticket 1 : rien à reposer. La justification et la commande de contrôle sont dans le plugin.
  - Ticket 2 : reposer `scripts/chaine/decision-relecteur.mjs` et son banc (étape 0 de `fusionner`), par une PR vers `develop` dont le ticket couvre `scripts/chaine/**` par sa ligne `Sensibles:`. Le Relecteur et le capitaine lisent ce fichier sur `develop` : le plafond d'office vaut dès sa fusion, pour chaque PR qui atteint son premier plafond ensuite. Facultatif : reposer les lignes de `docs/agents/chaine-de-production.md` que le ticket change.
  - Ticket 3 : rien à reposer. `delta` joue `git` seul, et `diff-revue.sh` n'y sert pas.

## Décisions de l'architecte (2026-12-05)

L'architecte a tranché le 2026-12-05 les décisions de conception que la spec proposait par défaut. Il n'en reste aucune ouverte.

Gardées telles que proposées :

- **A-1 (ex-Q-1)** : la justification dans la dernière cellule, pas une septième colonne. Raison : `verdict.mjs` reste tel qu'il est posé dans chaque projet ; rien à reposer, et un verdict d'avant se lit encore.
- **A-3 (ex-Q-2)** : la règle P-2 tient, la gravité reste quand la justification s'écrit. Raison : un doute sur la gravité ne doit pas laisser passer un écart dont la session sait dire ce qu'il ferait coder de faux ; c'est ce qu'un vert prouve.
- **A-4** : sécurité, règle haute et `U4` bloquent sans justification de l'axe ; la session l'écrit. Raison : décision 1 du produit, « dans tous les cas ».
- **A-8** : au premier plafond, un seul commentaire vaut plafond, décision et décision finale. Raison : il réemploie toute la machinerie de la décision finale, sans état à moitié écrit.
- **A-11 (ex-Q-4)** : aucun geste pour rouvrir le régime plein ; le second plafond reste à l'architecte ; le produit n'est pas prévenu à chaque plafond d'office, l'architecte le compte dans son relevé. Raison : le produit a rendu automatique ce qui coûtait des tours ; un geste de réouverture rendrait ces tours.
- **A-12** : `PREFIXE_RESTREINT`, la lecture du commentaire neuf par `decision-relecteur.mjs` et par la session. Raison : le préfixe `Plafond — ` est déjà réservé ; seul le script qui écrit le commentaire doit savoir le lire.
- **A-13 (ex-Q-3)** : le plafond d'office sur toute PR, code compris. Raison : P-14 ne distingue pas, et la sécurité et les règles hautes bloquent encore sur le code.
- **A-14** : aucune clé de contrat. Raison : le produit a décidé pour tous les projets ; reposer `decision-relecteur.mjs` est l'adoption.
- **A-17**, cas 1 à 12 : les replis vers le diff entier. Raison : tout ce qui ne se compare pas au sommet du tour précédent se relit en entier.
- **A-18** : la session vérifie les bloquants d'avant, jamais un axe. Raison : aucun axe ne reçoit un verdict d'avant ; l'indépendance des axes tient.
- **A-19 (ex-Q-5)** : en mode delta, les mêmes axes qu'au diff entier. Raison : changement minimal ; un axe sur un delta qui ne le concerne pas coûte peu.
- **A-20 (ex-Q-6)** : `C4` sur toute la PR à chaque tour. Raison : la sécurité reste bloquante dans tous les cas ; `relecture.securityReview: livraison` reste le levier de coût.
- **A-23** : une mineure par ticket, lue sur `main` juste avant de monter. Raison : trois PR en série, chacune lisible seule dans les notes de version.
- **A-24** : trois tickets en série, justification, plafond d'office, delta. Raison : ils écrivent les mêmes fichiers, et les deux suivants supposent la justification.

Changée :

- **Q-7 → A-17, cas 13** : une PR relue par deux sessions (règle haute, deux verdicts exigés) ne passe jamais en mode delta ; elle se relit en entier à chaque tour, et le verdict écrit `Diff relu : entier — règle haute` (A-22). La session le voit, à l'étape 1, par la ligne « Seconde relecture » de son prompt ou par la distribution de son tour qui nomme deux sessions ; le geste ne le voit pas. Raison : le programme réduit le coût « sans baisser ce qu'un vert prouve » ; une règle haute sur une ligne inchangée doit rester relue à chaque tour. Le gain du delta se fait sur les PR à une session.

## Hors périmètre

- T5 (cadrer par vague) : il attend la mesure de ces changements.
- L'écart de deux verdicts au même tour (un bloquant, un validé) : la justification le réduit, aucun mécanisme neuf ne le traite.
- Le modèle des axes et des sessions ; les valeurs du gabarit (lot C).
- Changer `verdict.mjs`, `double-relecture.mjs`, `revue-exigee.mjs` ou le capitaine.
- Reprendre les verdicts déjà écrits.
- Le mode delta d'une PR de pure documentation qui touche une règle haute et n'a qu'une session (`relecture.documentationSimple` à `true`, hors descente d'une règle haute) : le cas 13 suit le nombre de sessions, cette PR passe en mode delta comme toute PR à une session. L'étendre est une décision à part.

## Tickets

| Ticket                                             | Objet                                                                                         | Modèle | Bloqué par |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------ | ---------- |
| [1](issues/1-justification-des-bloquants.issue.md) | Chaque bloquant porte sa justification ; sans elle, il n'est pas bloquant                     | opus   | —          |
| [2](issues/2-plafond-d-office.issue.md)            | Au premier plafond, le Relecteur pose lui-même le régime restreint                            | opus   | 1          |
| [3](issues/3-delta-des-tours-suivants.issue.md)    | À partir du deuxième tour, les axes relisent le delta, la session vérifie les bloquants d'avant | opus   | 2          |
