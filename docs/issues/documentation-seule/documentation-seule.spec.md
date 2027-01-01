# Diff de documentation seule : ne jouer que les contrôles qui lisent les fichiers touchés

État : rédigée le 2026-12-17, à la demande du responsable du produit, et validée par lui le même jour (`Q-1`, `Q-2`). Amendée le même jour à sa demande : un skill `documentation-seule`, une fiche par dépôt et un contrôle, sur le modèle du skill `documenter` (règles 7 à 10, A-13 à A-16). Renommée le même jour à sa demande (A-17).

## Le problème

Le responsable du produit demande que tous les projets posés par les socles suivent la même règle : quand une PR ne touche que de la documentation, le hook pre-push et la CI ne jouent que les contrôles que ce diff peut faire échouer.

Les socles en posent une partie, en CI seulement, avec une liste fixe de contrôles. Un projet a construit chez lui un système plus fin, au pre-push comme en CI. Les socles doivent poser ce système dans tout projet.

## Faits établis

Lus le 2026-12-17 sur `main` de `skills` (9.54.0) et sur `develop` d'un projet.

1. **Le pre-push joue tout.** `socle-monorepo/references/husky/pre-push` (l. 64) lance `pnpm run check` sur tout push. `socle-tests` y ajoute `check:coverage --base-auto` puis `check:preuves --base-auto` (`socle-tests/SKILL.md`, étape 3). Le commentaire de `check.mjs` (l. 10-13) l'écrit : « Le hook pre-push, lui, joue toujours tout. »
2. **La CI a un mode documentation seule, à liste fixe.** `scripts/ci/perimetre.mjs` (socle de la chaîne) écrit `doc` d'après `scripts/chemins-documentation.json`. Le job `qualite` passe alors `CHECK_DOC_SEULE=1` à `pnpm check` (`circleci/config.yml` l. 195, `ci/ci.yml` l. 73). Le job `test-db` s'arrête avec un statut vert. Dans ce mode, `check.mjs` (l. 55-73) ne joue que les étapes de la clé `etapes` (`check:contexte`, `check:tickets`, `check:settings`, `check:circleci`), quel que soit le fichier touché.
3. **La liste des chemins est étroite.** Les `prefixes` sont `docs/adr/`, `docs/agents/`, `docs/design/`, `docs/methode/`, `docs/programmes/`, `docs/sources/` et `README.md`. Les `exclus` sont `docs/agents/gabarits/` et `docs/methode/nomenclature.md`. Les règles, les specs et les tickets n'y figurent pas, parce que des gates les lisent (`socle-monorepo/references/CONTENU.md`). Une PR qui ne touche qu'un ticket joue donc toute la CI.
4. **`check:tickets` joue les bancs de la chaîne.** L'étape que pose la chaîne enchaîne `tickets.mjs`, `coherence-doc.mjs`, `poses-du-plugin.mjs --check`, puis `node --test` sur les scripts de `scripts/docs`, `scripts/verify`, `scripts/agent`, `scripts/chaine` et `scripts/ci` (`scripts/pose-du-socle.mjs`, l. 434). Un diff de documentation rejoue donc tous ces bancs.
5. **Les contrôles propres à une PR jouent toujours.** Sur une PR, `qualite` joue aussi commitlint, `criteres-diff.mjs`, `documentation.mjs --base`, `cas-criticite.mjs`, `coherence-doc.mjs --pr` et `index-a-jour.sh`, documentation seule comprise (`circleci/config.yml`, l. 182-249). Ils jugent la PR et sa base, pas seulement l'arbre.
6. **Un projet a construit le reste.** Sa commande de contrôle n'est pas le `check.mjs` du socle, mais un script shell. Elle fait quatre choses :
   - elle classe comme documentation tout `docs/` et tout fichier `.md`, hors `scripts/`, `.claude/`, `.github/` et `.husky/`, plus un index généré nommé ;
   - elle fait déclarer à chaque contrôle de documentation les chemins qu'il lit, dans un fichier à part. Sur un diff de documentation, un contrôle ne joue que si le diff touche l'un de ces chemins. Un contrôle non déclaré joue. Un diff vide ou illisible, ou une branche `develop`, `main`, `sujet/…` ou `livraison/…`, fait tout jouer ;
   - elle applique la même décision au pre-push, sans la couverture du diff ;
   - en CI, elle arrête avec un statut vert le lint, les types, les tests, le build et les E2E.

   Une ADR du projet en donne la raison : une PR de documentation passait l'essentiel de son pipeline dans des contrôles qui ne lisaient aucun fichier du diff. Un écart reste : un `.md` sous `apps/` compte comme documentation pour le lint et les types, mais les tests de l'API le lisent. Le projet garde donc pour les tests un second classement, par drapeau.

## Ce qui change, vu par le produit

- Une PR qui ne touche que de la documentation (règle, spec, ticket, ADR, glossaire, README) ne lance plus le build, le lint, le typecheck, les tests, la couverture du diff ni les bancs de la chaîne. C'est vrai au pre-push comme en CI.
- Elle lance les contrôles qui lisent les fichiers qu'elle touche. Par exemple, un ticket modifié lance le contrôle des tickets et jamais les tests de l'API.
- Une session qui ajoute un contrôle au dépôt reçoit la consigne de déclarer ce qu'il lit, dès qu'elle touche les fichiers concernés. Si elle ne le déclare pas, `pnpm check` refuse.
- Un projet neuf l'obtient à la pose des socles. Un projet existant l'obtient à la repose, par le skill `documentation-seule` (ticket 3).

## Les règles

1. **Classement.** Un diff est de documentation seule si chacun de ses fichiers est sous `docs/` ou finit en `.md`, sans être sous un préfixe exclu. Les préfixes exclus du gabarit sont `scripts/`, `.claude/`, `.github/`, `.husky/`, `.circleci/`, `apps/` et `packages/` (`Q-1`). Un diff vide ou illisible n'est jamais de documentation seule. La liste est dans `scripts/chemins-documentation.json`. Le pre-push, `check.mjs` et `perimetre.mjs` la lisent tous les trois.
2. **Déclaration.** Dans le même fichier, la clé `controles` liste les étapes de `check.mjs` et les contrôles du pre-push hors `check.mjs`, chacun sous la forme `{ "nom": …, "lit": […] }`.
   - `"lit": []` : l'étape ne lit aucun fichier de documentation. Elle ne joue jamais sur un diff de documentation seule.
   - Une liste de chemins : l'étape joue si le diff touche l'un d'eux. Un chemin est un dossier terminé par `/`, un motif avec `*` (sans `/`) ou `**/` (tout sous-dossier), ou un fichier exact.
3. **Repli sûr.** Une étape absente de `controles` joue toujours. Un fichier `chemins-documentation.json` illisible fait tout jouer. Sur une branche `develop`, `main`, `sujet/…` ou `livraison/…`, tout joue.
4. **Base du diff.** En CI, la base est celle de la PR, lue dans `perimetre.json`. Au pre-push, c'est la même base que celle de la couverture du diff (`coverage-diff --base-auto`) : le sujet visé par le push, sinon `develop`. Le diff compte les commits de la branche, l'arbre de travail et les fichiers non suivis.
5. **Pre-push.** Sur un diff de documentation seule, le hook lance `CHECK_DOC_SEULE=1 pnpm run check`. Il ne lance la couverture du diff et les preuves que selon leur déclaration (règle 2).
6. **CI.** Sur un diff de documentation seule, `qualite` lance `pnpm check` avec `CHECK_DOC_SEULE=1` et lui passe la base de la PR. Les contrôles propres à une PR (fait 5) jouent toujours. `test-db` et les autres jobs lourds s'arrêtent avec un statut vert, comme aujourd'hui.
7. **Chaque contrôle ajouté se déclare.** Un skill qui insère une étape dans `check.mjs` ou un contrôle dans le pre-push insère aussi sa déclaration. Une session qui ajoute un contrôle au dépôt fait de même. Les chemins déclarés sont ceux que le script ouvre, lus dans son code. Dans le doute, on déclare un chemin plus large.
8. **Le skill.** Le skill `documentation-seule` du plugin dit comment déclarer un contrôle, pose le système dans un dépôt et le repose dans un dépôt existant. Il porte le module de décision, le gabarit de `chemins-documentation.json`, le gabarit de la fiche et le contrôle.
9. **La fiche.** Chaque dépôt a une fiche `.claude/rules/documentation-seule.md`, tirée du gabarit du skill et remplie pour le dépôt. Claude Code la charge dès qu'une session lit ou modifie un fichier de ses `paths:` : la commande de contrôle, le fichier des déclarations, le hook pre-push, `package.json`, la configuration de la CI et le dossier des gates. Elle dit la règle 7 pour ce dépôt et nomme ses cas propres. Elle cite `chemins-documentation.json` et ne recopie pas sa liste.
10. **Le contrôle.** `pnpm check` refuse une étape de `check.mjs` ou un contrôle du pre-push sans déclaration, et une déclaration dont le nom ne correspond à aucun contrôle. Le message nomme le contrôle et renvoie à la fiche.

## Décisions de conception

- **A-1 — Un seul fichier porte le classement et les déclarations : `scripts/chemins-documentation.json`.** Raison : le socle a déjà ce fichier, et le pre-push, `check.mjs` et `perimetre.mjs` doivent donner la même réponse. Le projet du fait 6 en a deux.
- **A-2 — Le classement s'élargit à tout `docs/` et à tout `.md`.** Les exclus actuels (`docs/agents/gabarits/`, `docs/methode/nomenclature.md`) disparaissent : les gates qui lisent ces fichiers les déclarent (règle 2). Raison : la liste étroite du fait 3 protégeait ces gates en faisant tout jouer ; la déclaration les protège sans rien faire jouer d'autre.
- **A-3 — `apps/` et `packages/` sont exclus, et le socle n'a qu'un classement** (`Q-1`). Raison : des suites de test lisent des `.md` comme données (fait 6). Classer à tort un fichier comme code coûte un job de trop ; le classer à tort comme documentation fait sauter un test. C'est la même logique que « Dans le doute, sous `api` » (`socle-chaine-de-production/references/rules/perimetre-ci.md`).
- **A-4 — `"lit": []` dit « ne lit aucune documentation » ; une étape absente veut dire « inconnue », et joue.** Raison : un projet qui ajoute une étape sans la déclarer ne perd aucun contrôle. Complétée le 2026-12-17 par A-15 : le repli reste à l'exécution, et le contrôle refuse l'oubli.
- **A-5 — La décision est un module pur, `scripts/verify/documentation-seule.mjs`, ~~posé par `socle-monorepo`~~ avec son test** (amendée le 2026-12-17 par A-13 : le module vient du skill `documentation-seule`). `check.mjs` et le pre-push l'appellent. `perimetre.mjs` y prend son classement au lieu de garder sa fonction `documentationSeule` (l. 68). Raison : deux définitions donneraient deux réponses pour une même PR.
- **A-6 — `check:tickets` se scinde en deux étapes.** `check:tickets` garde `tickets.mjs`, `coherence-doc.mjs` et `poses-du-plugin.mjs --check`, avec les chemins qu'ils lisent. Les `node --test` passent dans une étape `check:bancs`, déclarée `"lit": []`. Raison : fait 4 ; ces bancs testent des scripts, et un diff de documentation seule ne touche aucun script (règle 1). Amendée le 2026-12-18 par le ticket 2 : `check:tickets` garde aussi `preuves-cas.mjs --controle`, qui lit la documentation comme les trois autres, et sa lecture entre dans la déclaration. `check:bancs` : remplacé par `check:tests-du-projet`, `A-40` de [`tests-des-scripts-copies`](../tests-des-scripts-copies/tests-des-scripts-copies.spec.md).
- **A-7 — Le gabarit déclare `"lit": []` pour `build`, `lint`, `typecheck`, `test`, `check:cycles`, `check:gates`, `check:tests-creux`, `check:coverage`, `check:settings`, `check:perimetre`, `check:circleci`, `check:actions`, `check:index-fusion` et `check:bancs`.** Raison : ces étapes ne lisent que du code, de la configuration ou des fichiers que la règle 1 exclut. Pour `check:gates`, cela ne vaut que pour les gates de brique que posent les socles (`check:arch`, `openapi:check`, cliquet de dette, bundle). Un projet dont un gate de brique lit `docs/` remplace `[]` par ces chemins ; la repose le lui demande (ticket 3). `check:bancs` : remplacé par `check:tests-du-projet`, `A-40` de [`tests-des-scripts-copies`](../tests-des-scripts-copies/tests-des-scripts-copies.spec.md).
- **A-8 — `check:contexte`, `check:tickets`, `check:preuves` et `check:anchorpost` déclarent les chemins que leurs scripts ouvrent.** La session du ticket 2 les relève dans le code et les écrit dans sa PR, script par script. Raison : règle 7.
- **A-9 — Les contrôles propres à une PR (fait 5) ne se déclarent pas.** Raison : ils jugent la PR (corps, commits, base) et jouent déjà sur toute PR. Les faire dépendre du diff changerait ce qu'ils promettent.
- **A-10 — `check.mjs` lit encore la clé `etapes` quand `controles` manque, et la comprend comme aujourd'hui.** Raison : un projet qui ne repose pas ne voit rien changer. La version monte donc d'une mineure (`README.md`, « Bumper `version` »).
- **A-11 — Un projet dont la commande de contrôle n'est pas le `check.mjs` du socle garde son système** (`Q-2`). La repose compare son système à la règle de cette spec et note les écarts dans un ticket du projet, sans le remplacer. Raison : le système du fait 6 est plus fin que celui du socle, et il est éprouvé. Complétée le 2026-12-17 par A-14 : ce projet reçoit aussi la fiche, remplie pour sa commande de contrôle et son fichier de déclarations.
- **A-13 — Le skill `documentation-seule` vit dans la famille `monorepo`, et `socle-monorepo` le pose comme il pose la fiche, le hook et le contrôle de `documenter`** (`TABLE-RACINE.md`, `scripts/pose-du-socle.mjs`). Le gabarit de `chemins-documentation.json` quitte `socle-monorepo` pour ce skill. `check.mjs` et le pre-push restent dans `socle-monorepo`, qui les appelle. Raison : demande du produit du 2026-12-17 ; le mode documentation seule ne suppose rien de la chaîne (A-26 de la spec `socles-ci-circleci`).
- **A-14 — La fiche a trois marques `{{…}}` : ses `paths:`, le nom de la commande de contrôle et le nom du fichier de déclarations.** Le gabarit vaut `scripts/check.mjs` et `scripts/chemins-documentation.json` pour un dépôt du socle. Raison : la règle 7 est la même partout ; seuls les fichiers changent d'un dépôt à l'autre, comme pour le projet du fait 6.
- **A-15 — Le contrôle est une étape `check:documentation-seule` de `check.mjs` : `node scripts/verify/documentation-seule.mjs --verifier`, déclarée `"lit": []`.** Il lit les noms des étapes de `check.mjs` et les scripts `check:*` que lance `.husky/pre-push`. Raison : même forme que `check:perimetre`, qui refuse un dossier non classé (`perimetre-ci.md`, point 3). Un diff de documentation seule ne touche ni `check.mjs` ni le pre-push : le contrôle n'a rien à y juger.
- **A-16 — Pas de hook d'agent.** Raison : un oubli de déclaration ne casse rien à l'exécution (A-4) et `pnpm check` le refuse avant le push. Le hook de `documenter` protège une écriture qu'aucun contrôle ne relit en entier.
- **A-17 — Le skill, sa fiche, son module et son étape portent le nom `documentation-seule`.** Raison : c'est le mot que le socle emploie déjà (« mode documentation seule », `CHECK_DOC_SEULE`, « diff de documentation seule »). Le nom d'abord retenu, celui du projet du fait 6, était une image, et aurait fait deux noms pour une même chose. Décidé le 2026-12-17 par le responsable du produit.
- **A-12 — Trois tickets en série, hors chantier, chacun à la version mineure suivante de `main` au moment de sa livraison.** Raison : ils touchent les mêmes fichiers de version (`plugin.json`, `NOTES-DE-VERSION.md`), et le ticket 2 déclare des étapes dans le format que pose le ticket 1.

## Vérification

- **Bancs (`pnpm test`).**
  - Le module de décision : le classement (un ticket, une ADR, un `.md` sous `apps/`, un diff mêlé, un diff vide), la forme des chemins (dossier, motif, fichier exact) et chaque repli de la règle 3.
  - `scripts/check-doc-seule.test.mjs`, étendu. Un diff qui ne touche qu'un ticket joue `check:contexte` et `check:tickets`, et ne joue ni `build`, ni `lint`, ni `typecheck`, ni `test`, ni `check:bancs`. Un diff mêlé joue tout. Une branche `sujet/…` joue tout. Une liste à l'ancienne forme (`etapes`) est encore lue.
  - Le pre-push : sur un diff de documentation seule, il ne lance ni la couverture du diff, ni les étapes déclarées `"lit": []`.
  - Le contrôle : une étape ajoutée à `check.mjs` sans déclaration est refusée, avec le nom de l'étape et le renvoi à la fiche ; une déclaration orpheline aussi.
  - La pose : un dépôt posé par `socle-monorepo` a la fiche, sans marque `{{…}}` restante.
- **Essai réel** sur `MAJ-agency/essai-relecture-8` (ticket 3). Une PR ne modifie qu'un ticket ; ses journaux de CI et la sortie de son pre-push font preuve.

## Les tickets, dans l'ordre

| Ticket | Objet | Skills | Modèle |
| ------ | ----- | ------ | ------ |
| [1](issues/1-classement-et-decision.issue.md) | Le skill `documentation-seule` (module, contrôle, gabarits de la fiche et des déclarations), posé par `socle-monorepo` ; `check.mjs` et le pre-push (règles 1 à 5, 8 à 10) | `documentation-seule` (nouveau), `socle-monorepo` | opus |
| [2](issues/2-declarations-des-skills.issue.md) | Les étapes posées par les autres skills se déclarent ; la fiche couvre leurs fichiers ; `perimetre.mjs` et les deux CI (règles 6 et 7) | `socle-chaine-de-production`, `socle-tests`, `anchorpost` | opus |
| [3](issues/3-repose-et-essai-reel.issue.md) | La repose par le skill dans un projet existant, puis l'essai réel | `documentation-seule` | sonnet |

## Questions au produit

Les deux questions sont tranchées le 2026-12-17 par le responsable du produit, dans le sens des recommandations : la réponse à `Q-1` est écrite dans la règle 1 et A-3, celle à `Q-2` dans A-11.

- **`Q-1` — Un `.md` sous `apps/` ou `packages/` compte-t-il comme du code ?** Recommandation : oui (A-3). Avantage : un seul classement, et aucun test ne saute parce qu'il lit un `.md`. Inconvénient : une PR qui ne corrige que le README d'un paquet joue toute la CI. Si non : il faut un second classement pour les tests, comme dans le projet du fait 6.
- **`Q-2` — Le projet du fait 6 garde-t-il son propre système ?** Recommandation : oui (A-11). Avantage : rien ne se perd de ce qu'il fait de plus que le socle, comme Prettier sur les seuls fichiers du diff et les bancs joués selon les chemins touchés. Inconvénient : deux systèmes à tenir. Si non : il passe au `check.mjs` du socle, et un ticket de ce projet porte la bascule.

## Hors périmètre

- Les contrôles propres à une PR (fait 5) et leur coût.
- Le classement des jobs lourds par drapeau (`scripts/ci/jobs.json`), sauf pour la part documentation qu'il lit dans `chemins-documentation.json`.
- La CI du dépôt `skills` lui-même, qui a son propre découpage (`scripts/bancs.mjs`).
