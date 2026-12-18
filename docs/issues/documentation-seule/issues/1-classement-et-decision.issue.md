# Le skill `documentation-seule`, posé par `socle-monorepo`, avec `check.mjs` et le pre-push

Status: Fait — PR #326
Type: task
Modèle: opus — un skill nouveau, un module pur et son contrôle, un gabarit de fiche, un changement de format avec compatibilité, le hook pre-push.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/documentation-seule/` (nouveau : `SKILL.md`, `references/CONTENU.md`, `references/documentation-seule.md`, `references/chemins-documentation.json`, `references/scripts/verify/documentation-seule.mjs` et son test), `skills/monorepo/socle-monorepo/references/racine/scripts/chemins-documentation.json` (retiré, A-13), `skills/monorepo/socle-monorepo/references/racine/scripts/check.mjs` (l. 10-13, 55-73), `skills/monorepo/socle-monorepo/references/racine/package.json`, `skills/monorepo/socle-monorepo/references/husky/pre-push` (l. 64), `skills/monorepo/socle-monorepo/references/TABLE-RACINE.md`, `skills/monorepo/socle-monorepo/SKILL.md`, `skills/monorepo/socle-monorepo/references/CONTENU.md` (l. 33), `skills/monorepo/socle-monorepo/references/racine/CLAUDE.md` (liste des skills), `scripts/pose-du-socle.mjs`, `scripts/check-doc-seule.test.mjs`, `README.md` (table des skills), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../documentation-seule.spec.md`](../documentation-seule.spec.md) (règles 1 à 5 et 8 à 10 ; A-1 à A-5, A-7, A-10, A-13 à A-16).

## Le besoin

Aujourd'hui, `check.mjs` ne joue qu'une liste fixe d'étapes sur un diff de documentation seule, et le pre-push joue tout (faits 1 à 3 de la spec). Rien ne dit à une session qui ajoute un contrôle de déclarer ce qu'il lit. Ce ticket crée le skill `documentation-seule`, le fait poser par `socle-monorepo`, et branche la décision dans `check.mjs` et dans le pre-push.

## Ce qui est à faire

1. **Le skill** `skills/monorepo/documentation-seule/`, sur le modèle de `documenter` (A-13).
   - Son `SKILL.md` dit quand le charger : ajouter, retirer ou modifier un contrôle de la commande de contrôle, du pre-push ou de la CI ; poser ; reposer. Il dit comment déclarer un contrôle (règle 7) : relever dans le code du script les chemins qu'il ouvre, écrire `"lit": []` s'il n'ouvre aucun fichier de documentation, élargir dans le doute. Il renvoie à la fiche du dépôt et ne recopie pas son contenu.
   - Sa section « Poser dans un dépôt » dit ce que copie `socle-monorepo`. Sa section « Reposer dans un dépôt existant » est écrite par le ticket 3.
2. **Le format.** Le gabarit `references/chemins-documentation.json` prend le classement de la règle 1 (`prefixes: ["docs/"]`, `extensions: [".md"]`, les `exclus` de la règle 1) et la clé `controles` de la règle 2. Il déclare les étapes que pose `socle-monorepo` : `"lit": []` pour celles de A-7 et pour `check:documentation-seule` (A-15) ; pour `check:contexte`, les chemins que lisent `budget-contexte.mjs`, `references-agent.mjs` et `documentation.mjs` (A-8). La session relève ces chemins dans le code des trois scripts et les écrit dans sa PR. La clé `etapes` disparaît du gabarit. Le texte de la clé `_` dit le nouveau format et renvoie à la fiche.
3. **Le module** `references/scripts/verify/documentation-seule.mjs` (A-5), pur et testé :
   - `classer(fichiers, chemins)` rend `documentation` ou `code` (règle 1) ;
   - `correspond(declare, fichier)` applique la forme des chemins (règle 2) ;
   - `decider({ branche, fichiers, chemins })` rend, pour chaque nom d'étape, s'il joue, avec les replis de la règle 3 ;
   - `--base <ref>` lit le diff (commits de la branche, arbre de travail, non suivis : règle 4) et imprime les noms d'étapes à jouer, un par ligne, ou `*` si tout joue ;
   - `--verifier` est le contrôle de la règle 10 (A-15). Son message nomme le contrôle sans déclaration, ou la déclaration orpheline, et renvoie à `.claude/rules/documentation-seule.md`.
4. **La fiche** `references/documentation-seule.md`, gabarit à trois marques (A-14). Ses `paths:` couvrent la commande de contrôle, le fichier des déclarations, `.husky/pre-push`, `package.json`, `.circleci/config.yml`, `.github/workflows/ci.yml` et `scripts/verify/**`. Elle dit la règle 7 pour le dépôt, cite le fichier des déclarations sans recopier sa liste, et a une section « Cas propres au dépôt », vide à la pose. Elle a moins de 200 lignes (`budget-contexte`).
5. **`check.mjs`.** En mode `CHECK_DOC_SEULE=1`, il appelle le module avec `$CHECK_BASE` (sinon `origin/develop`, sinon `origin/main`) et ne joue que les étapes retenues. Si `controles` manque et que `etapes` est là, il garde le comportement d'aujourd'hui (A-10). Il imprime les étapes jouées et, pour chaque étape sautée, la raison en une ligne. Il gagne l'étape `check:documentation-seule` (A-15), avec son script dans `package.json`. Le commentaire d'en-tête (l. 10-13) suit.
6. **Le pre-push.** Avant `pnpm run check` (l. 64), le hook appelle `classer`. Sur un diff de documentation seule, il lance `CHECK_DOC_SEULE=1 pnpm run check`. Il écrit dans un commentaire comment un skill qui ajoute un contrôle au pre-push le fait dépendre de sa déclaration (règle 5) : `socle-tests` s'en sert au ticket 2.
7. **La pose par `socle-monorepo`.** `TABLE-RACINE.md` et `scripts/pose-du-socle.mjs` copient le module, son test, le gabarit des déclarations et la fiche, et remplissent les marques de la fiche pour un dépôt du socle. `SKILL.md` (étape 2), `CONTENU.md` (l. 33), le `CLAUDE.md` gabarit et `README.md` nomment le skill. Le bloc `socle:poses-du-plugin` compte les fichiers copiés.
8. **Les bancs.** `scripts/check-doc-seule.test.mjs` couvre les cas de la section « Vérification » de la spec qui relèvent de ce ticket, dans un monorepo posé sans la chaîne. Le banc du module couvre `classer`, `correspond`, `decider` et `--verifier`. Un banc vérifie qu'un dépôt posé a la fiche sans marque `{{…}}` restante. Aucun banc n'est sauté ni assoupli. `pnpm test` est vert.
9. **La version.** La mineure suivante de `main` (un skill ajouté, A-10), avec sa note. « Ce qu'un projet fait pour en profiter » renvoie au ticket 3.

## Hors périmètre

- Les étapes et les contrôles que posent les autres skills : ticket 2.
- `perimetre.mjs` et les deux CI : ticket 2.
- La repose dans un projet existant : ticket 3.

## Comments

- 2026-12-17, session du ticket — **Le gabarit ne déclare que les étapes de `socle-monorepo`** (point 2). Les autres noms de A-7 (`check:settings`, `check:bancs`, `check:coverage`…) seraient des déclarations orphelines dans un dépôt posé sans la chaîne ni `socle-tests`, et `check:documentation-seule` les refuserait (règle 10). Conséquence jusqu'au ticket 2 : dans un dépôt posé avec la chaîne, ses étapes jouent sur tout diff, et `check:documentation-seule` les refuse. La note de version 9.57.0 le dit.
- 2026-12-17, session du ticket — **La base au pre-push** (règle 4) est choisie par le module lui-même, sans dépendre de `socle-tests` : le sujet visé par le push, sinon la plus proche de `origin/develop` et des `origin/sujet/*` (develop à égalité), sinon `origin/main` pour un dépôt sans la chaîne. Elle ne reprend pas la fusion recalculée de `coverage-diff` (une branche de mise à jour d'un sujet) : ce cas retombe sur la plus proche des deux bases.
- 2026-12-17, session du ticket — **Le pre-push appelle le module deux fois** (point 6) : `--choisir-base`, exportée dans `CHECK_BASE`, puis `--base`, qui imprime les contrôles qui jouent ou `*`. `*` lance `pnpm run check` ; une liste lance `CHECK_DOC_SEULE=1 pnpm run check`. Un contrôle ajouté au pre-push lit la même liste ; le commentaire du hook donne la ligne.
- 2026-12-17, session du ticket — **Les branches jugées** (règle 3) : celles qu'un push vise (`PRE_PUSH_REFS`), la branche courante, et `CIRCLE_BRANCH` ou `GITHUB_HEAD_REF` en CI.
- 2026-12-17, session du ticket — **Contradictions corrigées dans le même commit** : l'entrée « Documentation seule » de `CONTEXT.md`, le point 7 de l'ADR gabarit `ci-sur-circleci` et le piège du pre-push de `pieges.md` disaient l'ancien mode.
- 2026-12-17, session du ticket — La section « Reposer dans un dépôt existant » du skill n'est pas écrite : le ticket 3 l'écrit.
- 2026-12-17, session du ticket — **Deux fichiers hors de « Fichiers chauds »** : `references-agent-integrees.json` (socle-monorepo) reçoit `maj-skills:documentation-seule`, sans quoi le gate `references-agent` d'un projet refuse la fiche qui cite le skill ; `scripts/pose-du-socle.mjs` pose aussi `chemins-documentation.json` à côté des bancs posés, que lit le banc du module.
- 2026-12-18, architecte — **Trois alertes « High » d'Aikido sur la PR #326** : lecture d'un fichier à chemin calculé, dans `skills/monorepo/documentation-seule/references/scripts/verify/documentation-seule.mjs` (lignes 66 et 203) et dans `scripts/pose-du-socle.mjs` (ligne 353). Ces scripts lisent des fichiers du dépôt où ils tournent, avec un chemin construit à partir de sa racine. Aucune entrée ne vient d'un tiers. C'est le même faux positif que celui de P-19 dans la carte du programme `chaine-aikido` ; l'exclusion de P-19 ne couvre que les scripts de la chaîne. L'étendre au skill `documentation-seule` et à `scripts/pose-du-socle.mjs`, ou ignorer les trois alertes, est un réglage d'Aikido fait par le produit.
