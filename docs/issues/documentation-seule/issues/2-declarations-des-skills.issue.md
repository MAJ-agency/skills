# Les étapes posées par les autres skills se déclarent ; `perimetre.mjs` et les deux CI suivent

Status: Fait — PR #333
Type: task
Modèle: opus — des insertions dans `check.mjs` et dans le pre-push par plusieurs skills, un script de CI sensible, les deux gabarits de CI, les bancs de pose.
Blocked by: 1
Dépendances: aucune nouvelle
Fichiers chauds: `scripts/pose-du-socle.mjs` (l. 426-452), `skills/chaine/socle-chaine-de-production/references/scripts/ci/perimetre.mjs` (l. 26-30, 65-81, 122, 244), son test, `skills/chaine/socle-chaine-de-production/references/circleci/config.yml` (l. 158-198), `skills/chaine/socle-chaine-de-production/references/ci/ci.yml` (l. 38, 70-76), `skills/chaine/socle-chaine-de-production/references/rules/perimetre-ci.md`, `skills/chaine/socle-chaine-de-production/SKILL.md` (étape 6), `skills/chaine/socle-chaine-de-production/references/CONTENU.md`, `skills/monorepo/socle-tests/SKILL.md` (étape 3), `skills/monorepo/socle-tests/references/adr/ADR_ALL_ARC-N-tests-sans-infrastructure.md` (l. 17), `skills/chaine/anchorpost/SKILL.md` (l. 88), `scripts/check-doc-seule.test.mjs`, `scripts/poses.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`
Fichiers: `skills/chaine/socle-chaine-de-production/scripts/changer-de-ci.mjs`, `skills/chaine/tickets/SKILL.md`, `skills/chaine/sujet/SKILL.md`, `skills/chaine/socle-chaine-de-production/references/fragments/readme-commandes.md`, `skills/chaine/socle-chaine-de-production/references/fragments/readme-prerequis.md`, `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs`, `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-ci-sur-circleci.md`, `skills/monorepo/socle-monorepo/references/racine/.claude/rules/tests.md`, `scripts/depot.test.mjs`, `scripts/dossiers-poses.test.mjs`, `scripts/preuve-suffisante-socle-tests.test.mjs`, `scripts/references-posees.test.mjs`, `docs/issues/documentation-seule/documentation-seule.spec.md` (ajoutés par la session, raisons sous `## Comments`)

Spec : [`../documentation-seule.spec.md`](../documentation-seule.spec.md) (règles 6, 7 et 10 ; A-5 à A-9, A-15). Suit le ticket [1](1-classement-et-decision.issue.md).

## Le besoin

Après le ticket 1, `check.mjs` et le pre-push savent décider, mais seules les étapes de `socle-monorepo` sont déclarées. Les étapes qu'insèrent la chaîne, `socle-tests` et `anchorpost` jouent donc toujours (règle 3). Et `perimetre.mjs` garde sa propre définition de la documentation seule (fait 2 et A-5).

## Ce qui est à faire

1. **La chaîne** (`scripts/pose-du-socle.mjs`, l. 426-452).
   - Elle scinde `check:tickets` en `check:tickets` et `check:bancs` (A-6), dans `package.json` et dans `check.mjs`.
   - Elle insère dans `chemins-documentation.json` les déclarations de ses étapes : `"lit": []` pour `check:bancs`, `check:settings`, `check:circleci`, `check:actions`, `check:perimetre` et `check:index-fusion` (A-7). Pour `check:tickets`, elle insère les chemins que lisent `tickets.mjs`, `coherence-doc.mjs` et `poses-du-plugin.mjs --check` (A-8).
2. **`perimetre.mjs`.** Il prend son classement dans `scripts/verify/documentation-seule.mjs`, le module du skill `documentation-seule` (A-5, A-13) et retire sa fonction `documentationSeule` (l. 68). `jobsLourds` (l. 122) appelle la même fonction. Son test suit.
3. **Les deux CI.** Dans `qualite`, sur un diff de documentation seule, `pnpm check` reçoit `CHECK_BASE=origin/<base>`, la base lue dans `perimetre.json` et jamais interpolée dans la commande (`circleci-durcie`, `actions-durcie`). Le reste du job ne change pas (A-9). `perimetre-ci.md` et `CONTENU.md` disent le nouveau classement.
4. **`socle-tests`.** Son étape 3 déclare `"lit": []` pour `check:tests-creux` et `check:coverage`. Pour `check:preuves`, elle déclare les chemins que lit `preuves.mjs` (A-8). Les lignes qu'elle ajoute au pre-push ne lancent la couverture et les preuves que selon leur déclaration, par la méthode que le ticket 1 a écrite dans le hook. L'ADR gabarit `tests-sans-infrastructure` (point 3) dit le nouveau mode.
5. **`anchorpost`.** Son étape 3 (l. 88) déclare les chemins que lit `anchorpost check` : les racines du manifeste `anchorpost/manifest.json`, et le manifeste lui-même (A-8).
6. **Les bancs.**
   - `check-doc-seule.test.mjs`, dans le dépôt « chaîne seule » : un diff qui ne touche qu'un ticket joue `check:contexte` et `check:tickets`, et ne joue ni `check:bancs`, ni `check:settings`, ni `check:perimetre`.
   - `perimetre.test.mjs` : un ticket seul, un `.md` sous `apps/`, et un diff mêlé.
   - `poses.test.mjs` : chaque étape insérée par une pose a sa déclaration, et `check:documentation-seule` passe sur le dépôt posé avec la chaîne, `socle-tests` et `anchorpost` (A-15).

   `pnpm test` est vert.
7. **La version.** La mineure suivante de `main`, avec sa note. « Ce qu'un projet fait pour en profiter » renvoie au ticket 3.

## Décisions de la session

La session écrit dans sa PR, script par script, les chemins qu'elle a relevés pour A-8, avec la ligne de code qui ouvre chacun.

## Hors périmètre

- La repose dans les projets existants : ticket 3.

## Comments

- 2026-12-18 — Session du ticket, choix non tranchés par le ticket, pris du côté prudent :
  - La scission de `check:tickets` (A-6) s'écrit d'abord dans le `SKILL.md` du skill `tickets`, qui définit ce script ; la chaîne et `pose-du-socle.mjs` la suivent. Les autres mentions des bancs « dans `check:tickets` » passent à `check:bancs` (`sujet`, fragments du README, `regles.mjs`, fiche `tests.md`).
  - `check:tickets` déclare aussi `**/*.issue.md` : `preuves-cas.mjs --controle` lit tout ticket changé, où qu'il soit.
  - `perimetre.mjs` charge le module `documentation-seule` à côté de lui (`scripts/verify/`), sinon celui du plugin (ses bancs) ; absent des deux, aucun diff n'est de la documentation seule et la CI vérifie tout, comme la règle 3.
  - `check:anchorpost` et `check:preuves` déclarent aussi les chemins `rules` d'un contexte du manifeste, que la CLI lit comme les `documents`.
  - Le banc de pose gagne l'option `tests` (`poserLaChaineSeule`) : les gestes de l'étape 3 de `socle-tests`, sans service, pour juger les déclarations et le pre-push avec la chaîne, `socle-tests` et Anchorpost.
  - Fichiers touchés hors « Fichiers chauds », chacun parce qu'il citait un texte que ce ticket change : le point 7 de l'ADR gabarit `ci-sur-circleci` (la base de la PR passée à `pnpm check`) ; les bancs `depot.test.mjs`, `dossiers-poses.test.mjs` et `preuve-suffisante-socle-tests.test.mjs`, qui lisent mot pour mot la ligne `check:tickets` du skill `tickets` et la phrase du pre-push de `socle-tests` (leurs assertions gardent ce qu'elles vérifiaient, au nouveau texte) ; le commentaire de tête de `references-posees.test.mjs`.
  - A-6 nomme trois scripts dans `check:tickets` ; le script posé en porte quatre depuis le ticket 3 de `criticite-sans-anchorpost` : `preuves-cas.mjs --controle` reste dans `check:tickets`, avec les autres contrôles de documentation, et sa lecture entre dans la déclaration.
  - Revue de ticket, tour 1 : les insertions du banc de pose passent par des fonctions pures qui lèvent sur un point d'insertion absent (`insererEtape`, `ajouterAuPrePush`, `declarerDans`), éprouvées sur CRLF, une dernière ligne sans fin de ligne et la variante proche (critère S19) ; `check:preuves` reçoit dans le banc la déclaration de `check:anchorpost` quand Anchorpost est posé.
  - Revue de ticket, tour 2 : le statut nomme la branche ; A-6 est amendée dans la spec ; `socle-tests` et `anchorpost` disent qui écrit la déclaration de `check:preuves`, avant et après la pose d'Anchorpost.
  - 2026-12-18, après la fusion de `main` : #325 a pris la 9.58.0, ce ticket passe en 9.59.0, puis en 9.60.0 après #335, puis en 9.61.0 après #338. Son entrée `changer-de-ci` ajoute et retire l'étape `check:circleci` ; elle retire aussi sa déclaration et écrit celle de la nouvelle CI, avant `check:actions`, quand `check:actions` est déclarée (`changer-de-ci.mjs`, `declarerDans`).
