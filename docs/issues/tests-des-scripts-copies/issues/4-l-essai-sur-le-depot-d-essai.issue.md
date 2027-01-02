# L'essai du retrait des tests sur le dépôt d'essai

Status: Fait — PR #425
Type: task
Label: contre-revue
Modèle: opus — une repose complète d'un projet équipé, dont le résultat décide de la mise à niveau des autres.
Blocked by: 3
Dépendances: aucune
Fichiers chauds: `docs/issues/tests-des-scripts-copies/issues/4-l-essai-sur-le-depot-d-essai.issue.md`, `docs/programmes/preuves-sans-anchorpost.programme.md`

Spec : [`../tests-des-scripts-copies.spec.md`](../tests-des-scripts-copies.spec.md), fait 2, `A-36` à `A-40`, « Un projet déjà équipé », `Q-1`.

## Le besoin

Aucun projet n'a encore suivi les étapes de la repose. Cet essai les joue une fois en entier sur le dépôt d'essai, avec un script adapté et un test du projet. Il mesure la durée gagnée. Les autres projets attendent son résultat.

## Où

- Le dépôt d'essai : la repose, dans une PR.
- Ce dépôt : le compte rendu, sous `## Comments` de ce ticket, et l'état du chantier dans la carte du programme.

## Ce que la session porte

- **Dans le dépôt d'essai**, sur un ticket de ce dépôt dont la ligne `Sensibles:` est accordée, ces PR, dans l'ordre. L'architecte donne le dépôt et le ticket au lancement.
  1. La préparation, si le point 2 ci-dessous la demande : fusionnée.
  2. La PR de référence : fermée sans fusion, une fois mesurée.
  3. La PR ancienne : une ligne de commentaire ajoutée à `scripts/docs/couts.mjs`. Elle s'ouvre avant la fusion de la repose. Après cette fusion, la session y fusionne `develop` et lit l'échec, puis la ferme sans fusion.
  4. La repose : fusionnée.
  5. Les trois PR de mesure : la première est fusionnée, pour lire la CI après une fusion ; les deux autres sont fermées sans fusion.
- **La session ne fusionne rien** : le capitaine du dépôt d'essai fusionne, ou le produit s'il n'y a pas de capitaine.
- **Une PR dans ce dépôt** : le compte rendu et le `Status:` final. Aucun code du plugin n'y change.

## Avant de commencer

1. La version majeure du ticket 3 est publiée, et le plugin installé dans la session est à cette version.
2. Le dépôt d'essai a encore les tests du plugin et `check:bancs`. Sinon, y poser d'abord les scripts et les tests de la dernière version 10 du plugin, dans une PR à part, fusionnée avant l'essai.
3. Une PR de référence donne la durée de départ : elle change une ligne d'un script du projet sous `scripts/`, et la CI y joue `check:bancs` en entier. Noter la durée de `qualite` et celle de `check:bancs`. Raison : les mesures du fait 2 datent d'avant les derniers tests ajoutés.

## Décisions

1. **Le script adapté est `scripts/agent/demarrage.mjs`**, avec `postgres` et `base-test` activés, déclaré avec `scripts/agent/regles.test.mjs`. Raison : c'est la seule adaptation que le plugin demande lui-même à un projet. Dans le commit de préparation, la session remet `regles.test.mjs` dans sa version d'avant la 10.16.0, qui échoue avec ces deux étapes : `empreintes.json` donne son `objet`, et `comparer-les-copies.md` la commande qui le lit. Elle vérifie ensuite que l'étape 5 le remplace et qu'il passe. Elle reste jusqu'à la fin des mesures. Le dépôt d'essai n'a pas de base : si les deux étapes gênent les sessions suivantes, la session remet ensuite l'original, retire la déclaration et le test, puis réécrit le relevé.
2. **Un second script adapté, le temps des vérifications**, prouve le cas des aides : une ligne de commentaire ajoutée à `scripts/docs/vagues.mjs`, déclarée avec `scripts/docs/vagues.test.mjs`, sans `fichiers`. La commande de retrait doit refuser et nommer `scripts/docs/depot-jouet.mjs` et `scripts/docs/environnement-de-banc.mjs`. La session les déclare, puis relance. Avant les mesures, elle remet l'original, retire la déclaration, le test et ses aides, et réécrit le relevé.
3. **Le test du projet est `scripts/docs/essai-du-projet.test.mjs`**, un seul test, qui vérifie qu'un fichier du dépôt existe. Il reste après l'essai. Raison : il montre que la commande de retrait ne le touche pas, et que `check:tests-du-projet` le joue.
4. **Un test du plugin reformaté** : `pnpm exec prettier --ignore-path /dev/null --write scripts/docs/couts.test.mjs`, dans un commit de préparation, sans le déclarer. Sans `--ignore-path`, le bloc de `.prettierignore` empêche Prettier de le changer ; vérifier par `git diff --stat` que le fichier a changé. La commande de retrait doit refuser et ne rien supprimer. La session le compare, le supprime, puis relance.
5. **Les étapes sont suivies à la lettre**, telles que les écrit `references/reposer-un-projet-equipe.md` du skill `tickets`. Une étape fausse, incomplète ou ambiguë se note ; la session ne la corrige pas en silence. Raison : l'essai juge le texte autant que le code.
6. **Les refus du contrôle se vérifient sur une branche jetable**, jamais fusionnée, un commit par cas, par `pnpm check:tickets` lancé en local.
7. **La mesure** se prend sur trois PR ouvertes après la fusion de la repose : une qui change une ligne d'un script du projet sous `scripts/`, une qui change un fichier de code ou de configuration hors de `scripts/`, une de documentation seule. Noter la durée de `qualite`, celle de `check:tests-du-projet` et l'adresse du passage de la CI. Les comparer à la PR de référence et au fait 2.
8. **L'objectif** : sur la première de ces PR, `check:tests-du-projet` prend moins de 60 secondes, et `qualite` a perdu au moins 90 % de la durée que prenait `check:bancs`. Raison : `regles.test.mjs` prend 11 secondes dans `scripts/bancs-durees.json`, et le test du projet moins d'une. Un objectif manqué ne rouvre pas le ticket 3 : le compte rendu dit quelle étape prend le temps, et l'architecte décide.
9. **Un défaut du plugin** trouvé par l'essai s'écrit sous `## Comments`, avec la commande et sa sortie. L'architecte ouvre le ticket. L'essai s'arrête si le plugin supprime un fichier modifié, laisse passer un script changé, ou rend `pnpm check` vert sans jouer un test attendu.
10. **Le compte rendu ne nomme aucun projet.** Il dit « le dépôt d'essai », comme la spec, et donne le numéro d'un passage de CI sans son adresse si l'adresse nomme un projet. Raison : ce dépôt est public.

## Surfaces

Chaque preuve est une commande jouée et sa sortie, sous `## Comments`.

| Surface | Preuve |
| --- | --- |
| Les neuf étapes, dans l'ordre, jusqu'à `pnpm check` vert | sans test : un essai réel ; la liste des étapes, chacune avec son résultat, et la PR du dépôt d'essai fusionnée |
| Un test reformaté et non déclaré arrête le retrait | sans test : essai réel ; code 1, `git status` identique avant et après |
| Les aides oubliées d'un script adapté sont nommées | sans test : essai réel ; code 1, puis code 0 une fois déclarées |
| Après le retrait, seuls restent le test du projet, les tests déclarés et leurs aides | sans test : essai réel ; `git ls-files 'scripts/*.test.mjs'` et la sortie de la commande |
| `check:tests-du-projet` annonce les tests des étapes 2 et 3 | sans test : essai réel ; les deux listes, comparées par `diff` |
| Le contrôle refuse un script changé d'une ligne, un relevé absent, un test du plugin recopié, `jouer-les-bancs.mjs` remis | sans test : essai réel ; quatre sorties de `pnpm check:tickets`, code 1, le fichier nommé |
| Une session démarre avec `demarrage.mjs` adapté | sans test : essai réel ; la sortie du hook de démarrage |
| La PR ancienne, qui change un script copié, échoue au contrôle une fois à jour | sans test : essai réel ; le journal de `qualite` |
| Une PR de documentation seule saute `check:tests-du-projet` | sans test : essai réel ; le journal de `qualite` |
| La fusion dans `develop` d'une PR qui n'a sauté aucun job : la CI s'arrête par comparaison | sans test : essai réel ; le journal de « Périmètre des changements » |
| La durée de `qualite` avant et après | sans test : une mesure ; un tableau des quatre PR, et le fait 2 |

## Vérification

- `node scripts/verify/documentation.mjs --base origin/main`, `node scripts/attribution.mjs` et `node --test scripts/depot-public.test.mjs` dans ce dépôt.
- La carte du programme dit l'essai fait, et renvoie à ce ticket. `Q-1` reste au produit : le compte rendu lui donne la durée de la session et le nombre de fichiers à trancher.

## Hors périmètre

- La mise à niveau de tout autre projet (`Q-1`).
- La correction d'un défaut trouvé.

## Comments

- 2026-12-31 — Relu seul par un agent neuf avant l'essai : un bloquant (Prettier ignorait le fichier à reformater) et un doute (la liste des PR), corrigés.
- 2027-01-02 — **Compte rendu de l'essai**, plugin 11.0.2. L'objectif de la décision 8 est tenu : `check:tests-du-projet` prend 20 secondes, et `qualite` perd 2 037 s, 98,8 % de ce que prenait `check:bancs`. Durées relues à la source par l'architecte.

  | PR | Changement | `qualite` | Tests des scripts | `pnpm check` | Passage de CI |
  | --- | --- | --- | --- | --- | --- |
  | référence, avant la repose | une ligne d'un script du projet | 34 min 38 s | `check:bancs`, 2 061 s, 1 752 tests | 2 063 s | 53177283039 |
  | mesure 1 | la même ligne | 41 s | `check:tests-du-projet`, 20 s, 121 tests | 23 s | 53267774763 |
  | mesure 2 | un fichier de configuration hors de `scripts/` | 36 s | 17 s, 121 tests | 19 s | 53267731138 |
  | mesure 3 | documentation seule | 15 s | sautée | 1 s | 53267734504 |

  Comparé au fait 2 : les tests des scripts y prenaient 2 157 s sur les 2 175 s de `qualite` ; la mesure 1 en est à 20 s sur 41 s.

  Les surfaces, chacune jouée, leurs sorties abrégées ici :
  - **Les neuf étapes** : suivies dans l'ordre. `comparer-copies.mjs` : 155 conformes, 2 à vérifier, 1 différente, 36 absentes ; les trois écarts sont ceux de la préparation. Relevé écrit, 76 scripts. `pnpm check` : code 1, puis code 0 après `git add -A`. PR fusionnée.
  - **Un test reformaté** : `retirer-les-tests.mjs`, code 1, « 4 refus, rien n'est supprimé », `couts.test.mjs` nommé, `git status` identique.
  - **Les aides oubliées** : code 1, `depot-jouet.mjs` et `environnement-de-banc.mjs` nommés. Une fois déclarées, code 0, « 78 supprimé(s), 4 gardé(s) ».
  - **Après le retrait** : restent le test du projet, `regles.test.mjs`, `vagues.test.mjs` et les deux aides déclarées. Une fois `vagues.mjs` remis à l'original, `git ls-files 'scripts/*.test.mjs'` rend `regles.test.mjs` et `essai-du-projet.test.mjs`.
  - **Les deux listes** : `diff` vide.
  - **Les quatre refus du contrôle** : sur une branche jetable, un commit par cas, `pnpm check:tickets`, code 1 à chaque fois. Script changé : « scripts/docs/couts.mjs : n'est plus le fichier du plugin ». Relevé absent : « .claude/scripts-poses.json : absent ; la repose est à moitié faite ». Test recopié : « scripts/docs/couts.test.mjs : test ou aide du plugin, que les projets ne gardent plus ». Ancien lanceur : « scripts/verify/jouer-les-bancs.mjs : le plugin ne pose plus ce fichier ».
  - **Le démarrage** : une session neuve affiche « démarrage : postgres — échec » et travaille normalement.
  - **La PR ancienne** : `develop` fusionné dans sa branche, `git push` est refusé par le pre-push, code 1, `couts.mjs` nommé. Écart avec la surface : l'auteur est arrêté avant la CI, donc aucun journal de `qualite`. L'architecte accepte cette preuve : passer à côté du hook pour obtenir l'autre n'est pas permis.
  - **La documentation seule** : « sautée : check:tests-du-projet — ne lit aucun fichier de documentation ».
  - **Après une fusion** : « Code identique à celui de la PR, contrôles verts : rien à rejouer », lu après la fusion de la repose, puis après celle de la mesure 1. `qualite` y prend 9 secondes, `test-db` 28.

  Écart avec la décision 1 : `regles.test.mjs` était déjà dans sa version de la 10.3.0, rien n'a été remis en arrière. Il échoue bien dans cette version avec les deux étapes activées, et passe en 11.0.2.

  Défauts du plugin : le mode d'emploi, au [ticket 5](5-le-mode-d-emploi-de-la-repose-apres-l-essai.issue.md) ; la garde de commandes, défaut 3 de la spec [`repose-regime-8-defauts`](../../repose-regime-8-defauts/repose-regime-8-defauts.spec.md).

  Écart avec la décision 9 : ces défauts sont décrits dans leur ticket et leur spec, sans la sortie complète des commandes.

  Pour `Q-1` : la durée de la session entière n'est pas donnée, car elle compte les attentes de CI et de fusion. À la place, 11 minutes entre la réservation du ticket et la CI verte de la repose, revue comprise. Aucun fichier à trancher ne venait du projet, trois étaient créés pour l'essai. Un projet qui a modifié ses copies prendra plus de temps : l'essai ne le mesure pas.
