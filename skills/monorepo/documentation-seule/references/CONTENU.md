# Ce que contient le skill `documentation-seule`, et pourquoi

Cas vécu dans un projet : une PR de documentation passait l'essentiel de son pipeline dans des contrôles qui ne lisaient aucun fichier du diff. Le socle n'avait qu'une liste fixe d'étapes, en CI seulement, et le pre-push jouait tout. La spec `documentation-seule` du plugin (`docs/issues/documentation-seule/`) en fait la règle de tous les projets posés par les socles.

## `SKILL.md`

Quand charger le skill (un contrôle ajouté, retiré ou modifié ; la pose ; la repose), comment déclarer un contrôle, ce que la pose copie, et la procédure de repose dans un dépôt existant. Le skill cite la fiche du dépôt et ne recopie ni ses règles ni les listes du fichier des déclarations.

La section de repose compte sept étapes, parce qu'un dépôt posé avant le mode n'a ni le module, ni la fiche, ni parfois le périmètre de la CI, et que ses étapes propres n'ont aucune déclaration. Elle a été écrite en jouant la repose sur un dépôt réel (ticket 3 de la spec) : les points qu'elle nomme, comme la liste des skills que lit `check:contexte` ou les dossiers que ESLint ignore, sont ceux où cet essai s'est arrêté. Un dépôt dont la commande de contrôle n'est pas le `check.mjs` du socle garde son système (A-11) : la section ne lui pose que la fiche.

## `documentation-seule.md` — le gabarit de la fiche

La source de `.claude/rules/documentation-seule.md` de tout dépôt. Trois marques `{{…}}` : les `paths:`, la commande de contrôle et le fichier des déclarations. Ce sont les seules choses qui changent d'un dépôt à l'autre : un projet dont la commande de contrôle n'est pas le `scripts/check.mjs` du socle remplit la fiche avec la sienne. Les `paths:` couvrent tout fichier où une session ajoute un contrôle, pour que Claude Code charge la fiche à ce moment-là. La section « Cas propres au dépôt » est vide à la pose.

## `chemins-documentation.json` — le gabarit des déclarations

Un seul fichier porte le classement et les déclarations, pour que le pre-push, `check.mjs` et la CI donnent la même réponse. Le classement prend tout `docs/` et tout `.md`, hors des dossiers de code et de configuration : `apps/` et `packages/` en sont exclus, parce que des suites de test lisent des `.md` comme données. Classer à tort un fichier comme code coûte un job de trop ; le classer à tort comme documentation fait sauter un test.

Le gabarit ne déclare que les étapes que pose `socle-monorepo`. Un skill qui pose une autre étape insère sa déclaration, faute de quoi `check:documentation-seule` la refuse. `check:contexte` déclare `docs/` et tout `.md` : ses trois scripts lisent les `CLAUDE.md`, le glossaire, `docs/agents/` et les chemins des `paths:` de la fiche de documentation, et vérifient que chaque chemin cité existe, donc qu'aucun document n'a été déplacé ou supprimé.

## `scripts/verify/jouer-les-bancs.mjs` et `jouer-les-bancs-temoin.cjs` — les tests des scripts installés

Sur un projet neuf, ces tests faisaient presque toute la durée du job `qualite`, alors qu'une PR ordinaire ne peut pas les faire échouer (décision A-31 de la spec `strategie-de-ci`). La commande décide elle-même, par `deciderLesBancs` du module : la réponse est la même dans `pnpm check`, au pre-push et dans un job de CI à part.

Une liste trop courte sauterait un test utile. Le second fichier est donc chargé dans chaque processus Node des tests et note ce que chacun lit ; une lecture non déclarée fait échouer la commande. Ajouter un test touche `scripts/`, donc les tests jouent et cette vérification a lieu sur la PR qui ajoute la lecture. Un processus que le test lance avec un environnement réduit reçoit aussi le témoin. Les lectures de git et des scripts shell ne sont pas vues.

La liste posée est écrite par `declarerLesBancs` (`scripts/pose-du-socle.mjs` du plugin) et recopiée dans l'étape 1 du skill `tickets` ; `scripts/depot.test.mjs` compare les deux.

## `scripts/verify/documentation-seule.mjs` — le module et son contrôle

Un module pur, avec son banc : `classer`, `correspond`, `decider`, puis la lecture du diff et le choix de la base. Une seule définition, pour qu'une même PR ait une seule réponse. Les replis vont tous du même côté : une étape non déclarée, un fichier illisible, un diff vide ou une branche qui intègre ou livre font tout jouer. Un oubli coûte du temps, jamais un contrôle.

`--verifier` est l'étape `check:documentation-seule` de `check.mjs`, déclarée `"lit": []` : un diff de documentation seule ne touche ni `check.mjs` ni le pre-push. Il refuse l'oubli que le repli rend silencieux. Pas de hook d'agent : le contrôle le refuse avant le push.

Au pre-push, la base suit celle de la couverture du diff (`socle-tests`) sans en dépendre : le sujet visé par le push, sinon la plus proche de `origin/develop` et des `origin/sujet/*`, sinon `origin/main` pour un dépôt sans la chaîne. Le diff compte les commits, l'arbre de travail et les fichiers non suivis, comme le pre-push les contrôle.
