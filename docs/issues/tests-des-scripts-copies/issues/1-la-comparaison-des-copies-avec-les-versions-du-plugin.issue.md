# La comparaison des copies avec les versions du plugin

Status: Fait — PR #418
Type: task
Label: contre-revue
Modèle: opus — un lecteur de lexèmes JavaScript et un relevé tiré de l'historique git : une erreur déclare conforme une copie modifiée, que le ticket 3 supprimera.
Blocked by: —
Dépendances: aucune nouvelle — la commande n'emploie que `node:` et `git`, les bancs `prettier` en plus, déjà à la racine
Fichiers chauds: `skills/chaine/tickets/scripts/comparer-copies.mjs`, `skills/chaine/tickets/scripts/comparer-copies.test.mjs`, `skills/chaine/tickets/scripts/empreintes.json`, `scripts/empreintes-des-scripts.mjs`, `scripts/empreintes-des-scripts.test.mjs`, `scripts/bancs-lisent.json`, `skills/chaine/tickets/SKILL.md`, `skills/chaine/tickets/references/CONTENU.md`, `README.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../tests-des-scripts-copies.spec.md`](../tests-des-scripts-copies.spec.md), faits 1, 9 et 11, `A-41`, « Un projet déjà équipé », étape 1. Remplace le [ticket 5](../../tickets-et-documentation-dans-le-paquet/issues/5-la-comparaison-des-copies-avec-les-versions-du-plugin.issue.md) de la spec du paquet.

## Le besoin

Avant de reposer ou de supprimer des copies, l'architecte d'un projet doit savoir lesquelles ont été modifiées. Ce ticket ajoute au plugin une commande qui le dit. Elle ne modifie rien.

## Où

- `skills/chaine/tickets/scripts/` (dossier à créer) : `comparer-copies.mjs`, son banc, `empreintes.json`.
- `scripts/empreintes-des-scripts.mjs` et son banc (à créer) : l'écriture du relevé et sa fraîcheur.
- `skills/chaine/tickets/SKILL.md` : une section « Comparer les copies d'un projet ». « Reposer un projet déjà posé » y renvoie en premier geste. `CONTENU.md` dit pourquoi la commande existe.
- `README.md`, paragraphe « Un fichier ajouté à un skill pour être posé » : tout changement d'un script posé régénère le relevé.
- Existants à lire : `FICHIERS_POSES` (`poses-du-plugin.mjs`), `destinationDuDossier` et `VOISINS_PAR_DOSSIER` (`scripts/pose-du-socle.mjs`).

## Ce que la session porte

- **Une PR** : le code, les bancs, la documentation, le relevé, la version mineure du plugin et sa note, le `Status:` final.
- Le paquet ne change pas et n'est pas publié. `poses-du-plugin.mjs` ne change pas.

## Les essais du 2026-12-31

Joués sur `main` (`dc749fa`, plugin 10.14.1) avec un prototype, sous Node 22.24 et Prettier 3.10. La commande elle-même n'a pas été essayée.

| Essai | Résultat |
| --- | --- |
| Le relevé des fichiers de la décision 4 | 192 fichiers, 1 128 versions, 216 Ko, moins de 2 s |
| Le lecteur de lexèmes sur les versions des fichiers `.mjs` et `.cjs` | 914 versions lues, aucune erreur |
| Ces versions reformatées par Prettier sous les huit réglages ci-dessous | 7 312 empreintes sur 7 312 égales à celle de la version d'origine |
| Un opérateur, un nombre ou un texte de chaîne changé dans les 162 fichiers actuels, au plus 40 lignes par fichier et par genre | 6 913 changements vus sur 6 913 |
| Deux branches qui ajoutent chacune une version au relevé, 30 fusions par `git merge` | deux scripts différents : aucun conflit, voisins compris ; le même script : 12 conflits |

Les huit réglages de Prettier, le reste par défaut :

1. aucun ;
2. `singleQuote` ;
3. `singleQuote`, `printWidth: 100` ;
4. `singleQuote`, `printWidth: 160` ;
5. `semi: false` ;
6. `trailingComma: "none"`, `arrowParens: "avoid"` ;
7. `useTabs`, `printWidth: 120` ;
8. `singleQuote`, `quoteProps: "consistent"`, `bracketSpacing: false`, `trailingComma: "es5"`.

Le lecteur du ticket 5, sans la règle des noms de propriété (décision 3), donnait 134 écarts, sous `quoteProps: consistent`. Un nom de propriété accentué compte aussi (`retiré`).

## Décisions

Chaque décision est tranchée. Un doute qui reste est une question à l'architecte, posée avant le code.

1. **La commande** : `node <dossier du skill tickets>/scripts/comparer-copies.mjs`, sans argument, lancée depuis le projet. `<dossier du skill>` est le dossier de base donné au chargement, à défaut `~/.claude/plugins/marketplaces/maj/skills/chaine/tickets`. Raison : ce dossier n'est pas copié dans les projets, et le skill porte déjà la repose et `poses-du-plugin.mjs`.
   - **La racine du projet** est la racine git du dossier courant, les variables `GIT_*` héritées écartées. Raison : la commande vit hors du projet, son emplacement ne dit rien ; un worktree a sa propre racine.
   - Le module exporte `comparer(racine, releve)`, qui rend pour chaque fichier son chemin, son état, sa version, l'objet git de cette version et son original. L'original est la valeur du relevé (chemin dans le plugin, ou `null`). La version est la plus haute de celles qui ont le contenu de la copie si elle est conforme, ses lexèmes si elle est à vérifier, la plus haute du chemin si elle est différente, `null` si elle est absente. Le ticket 3 l'emploiera. La comparaison ne se joue que si le fichier est lancé en commande, par un lien symbolique aussi.
2. **Quatre états.**
   - **Absente** : rien à ce chemin. **Conforme** : le contenu, fins de ligne `\r\n` ramenées à `\n`, est à l'octet celui d'une version du plugin. **À vérifier** : le contenu diffère, mais la suite de ses lexèmes est celle d'une version. **Différente** : tout le reste, dont un dossier, un lien symbolique et un fichier que le lecteur ne sait pas lire.
   - Un `.sh` n'a pas de lexèmes : il est conforme ou différent. Raison : Prettier ne reformate pas ces fichiers, et leurs blancs peuvent compter.
   - Sortie, dans l'ordre du relevé : `à vérifier : <chemin>, à comparer à la version <version> du plugin (objet <objet>) : la mise en forme diffère et le code peut différer`, ou `différente : <chemin>, à comparer à <chemin absolu de l'original>`. `<version>` est la plus haute, numéro par numéro, parmi celles dont les lexèmes sont ceux de la copie. Une copie conforme ou absente n'a pas de ligne.
   - Un fichier que le plugin ne pose plus (`original` à `null`) : s'il est à vérifier, sa ligne est la même, suivie de ` ; plus posé par le plugin` ; s'il est différent, `différente : <chemin>, plus posé par le plugin, dernière version connue <version> (objet <objet>)`, la plus haute de toutes les versions de ce chemin.
   - Puis toujours : `comparer-copies : <n> conforme(s), <n> à vérifier, <n> différente(s), <n> absente(s)`.
   - Codes : 0 si tout est conforme ou absent ; 1 avec une copie à vérifier ou différente ; 2 avec un argument, hors d'un dépôt git, si le relevé est absent ou illisible, ou si le système refuse de lire un chemin, avec la raison sur la sortie d'erreur.
3. **Deux empreintes**, chacune un SHA-256 en hexadécimal, exportées.
   - `empreinteDuContenu` porte sur les octets du fichier, `\r\n` devenu `\n`.
   - `empreinteDesLexemes` porte sur la suite des lexèmes du module, chacun avec son genre et un séparateur. La ligne `#!`, les blancs et les commentaires sont retirés. Une chaîne vaut son texte entre les guillemets, quels qu'ils soient ; `\'` et `\"` y valent le guillemet seul, tout autre échappement garde son texte exact. Un nom de propriété entre guillemets vaut le nom nu, s'il peut s'écrire sans eux. Un gabarit et une expression régulière gardent leur texte exact ; le code d'un `${…}` se lit comme le reste. Les points-virgules, les parenthèses et la virgule placée avant `)`, `]` ou `}` sont retirés. Une chaîne, un gabarit, un commentaire ou une expression régulière non refermés lèvent une erreur. Le lecteur ne vérifie pas les parenthèses, les crochets ni les accolades.
   - Des lexèmes égaux ne prouvent pas un même calcul : `(a + b) * c` et `a + b * c` ont les mêmes. Ils ne donnent donc jamais « conforme ».
4. **Le relevé**, `empreintes.json` : par chemin de pose, `original` (le chemin dans le plugin, `null` si le fichier n'est plus posé) et `versions`, une par contenu : `contenu`, `lexemes` (absent pour un `.sh`), `objet` (l'identifiant git du contenu), `plugin`. Chemins triés, versions triées par `contenu`, une version par ligne. Raison d'une ligne par version : deux PR qui changent deux scripts fusionnent sans conflit.
   - **Les fichiers** : ceux de `FICHIERS_POSES`, tests et aides compris, sauf les `.json`, et ceux que le plugin a posés dans les six mêmes dossiers et ne pose plus (14 à ce jour). La liste vient de l'historique et de l'arbre de travail, jamais de `FICHIERS_POSES` seul. Raison : un projet peut garder un ancien fichier ; et le ticket 3 sortira les tests de `FICHIERS_POSES`, alors qu'il faudra encore les reconnaître.
   - **Le chemin de pose** se déduit du dossier source, par `destinationDuDossier` et `VOISINS_PAR_DOSSIER`, plus une ligne pour `skills/chaine/chantier/scripts`, qui posait `plafonds.mjs` et son banc sous `scripts/chaine/`. Un script qui change de skill garde son chemin : ses versions restent ensemble (4 fichiers à ce jour). Un script qui changerait de chemin de pose aurait deux entrées : l'ancien chemin garde ses versions, `original` à `null`. Aucun ne l'a fait.
   - **Les versions** se lisent par `git log --first-parent -m --raw --no-abbrev --no-renames` sur `skills/`, jusqu'à la base commune de `origin/main` et de `HEAD`, plus l'arbre de travail. Un commit interne d'une branche fusionnée ne compte pas : il n'a pas été publié.
   - **`plugin`** est la version du plugin au commit le plus ancien de `main` qui porte ce contenu ; à défaut, celle de l'arbre de travail. Une PR qui ne monte que la version laisse donc le relevé à jour.
   - `node scripts/empreintes-des-scripts.mjs` l'écrit. Sur un clone superficiel ou sans `origin/main` : sortie 2, rien d'écrit, et `historique incomplet : git fetch --unshallow origin, puis git fetch origin main` sur la sortie d'erreur.
5. **La fraîcheur.** Le banc `scripts/empreintes-des-scripts.test.mjs` recalcule le relevé et exige l'égalité à l'octet. Son message donne la commande. Un historique incomplet le fait échouer. Le job `rapides` a tout l'historique (`fetch-depth: 0`).
   - Toute PR qui change un script posé rejoue la commande, après sa montée de version.
   - **Deux PR en parallèle** : `main` exige une PR à jour. La seconde fusionne `main`, renumérote sa version, puis rejoue la commande. Un conflit dans le relevé se règle de même : prendre un côté, rejouer. Rien n'est à corriger à la main.
6. **`scripts/bancs-lisent.json`** déclare les deux bancs neufs, `"lit": []`.

## Si le ticket 2 est fusionné avant

Mettre la branche à jour avec `main`, prendre la version mineure suivante, placer sa note au-dessus, garder les deux entrées de `bancs-lisent.json`, puis rejouer `node scripts/empreintes-des-scripts.mjs`. Les deux tickets écrivent des sections différentes de `SKILL.md` et de `CONTENU.md`.

## Surfaces

`C` : `skills/chaine/tickets/scripts/comparer-copies.test.mjs`. `E` : `scripts/empreintes-des-scripts.test.mjs`, sur ce dépôt pour « le relevé est à jour » et « le relevé couvre les fichiers posés et les anciens », sur un dépôt jouet pour le reste.

| Surface | Preuve |
| --- | --- |
| Un projet conforme : toutes les copies actuelles, les mêmes en `\r\n`, une version ancienne | `C` « un projet conforme sort en 0 » : sortie exacte |
| Une mise en forme ou un commentaire changés | `C` « une mise en forme changée est à vérifier » : jamais conforme, code 1 |
| Mêmes lexèmes, autre calcul : parenthèses déplacées, ligne coupée après `return` | `C` « les mêmes lexèmes ne sont jamais conformes » |
| La version nommée | `C` « la version la plus haute, numéro par numéro » : `10.9.0` et `10.12.0` donnent `10.12.0` |
| Toutes les copies `.mjs` et `.cjs` passées à Prettier sous les huit réglages des essais | `C` « une copie reformatée n'est jamais différente » |
| Un nombre changé dans un script, dans un test, dans une aide | `C` « une copie modifiée est différente » : l'original nommé, et il existe |
| Un `.sh` : un caractère changé, un blanc changé | `C` « un script shell est conforme ou différent » |
| Un fichier plus posé : conforme, à vérifier, puis différent | `C` « un ancien fichier du plugin est reconnu » : aucune ligne, puis les deux lignes exactes |
| Une chaîne non refermée, un lien symbolique, un dossier | `C` « ce qui ne se lit pas est différent » |
| Plusieurs lignes : à vérifier, différente, ancien fichier | `C` « les lignes suivent l'ordre du relevé » : sortie exacte |
| `comparer` importé par un autre module | `C` « le module exporte la comparaison » : chemin, état, version et original de chaque fichier, rien n'est joué à l'import |
| Aucune copie | `C` « un projet sans copie sort en 0 » |
| Un `.json` rempli par le projet, un script du projet à côté | `C` « un fichier du projet n'est pas nommé » |
| Lancée d'un sous-dossier, d'un worktree, avec un `GIT_DIR` hérité, par un lien symbolique | `C` « la racine est celle du dossier courant » |
| Un argument, hors d'un dépôt git, relevé absent, relevé illisible | `C` « l'usage et les pannes sortent en 2 » : un message par cas |
| Rien n'est écrit | `C` « la comparaison n'écrit rien » : projet et plugin inchangés |
| Les deux empreintes, un cas par point de la décision 3 | `C` « les empreintes » : dont `a\r\nb` et `a\nb` égales |
| La fraîcheur du relevé du dépôt | `E` « le relevé est à jour » |
| Les fichiers du relevé | `E` « le relevé couvre les fichiers posés et les anciens » : tous ceux de `FICHIERS_POSES` hors `.json`, les 14 anciens, `original` existe ou vaut `null` |
| Un original changé sans commit, un script qui change de skill, un script retiré, un chemin de pose changé | `E` « ce que le relevé lit » |
| Une version née et remplacée dans une branche fusionnée | `E` « une version jamais publiée n'est pas lue » |
| La version de chaque contenu, un retour à un contenu ancien, une montée de version seule | `E` « la version du plugin de chaque contenu » |
| Clone superficiel, `origin/main` absente | `E` « un historique incomplet est refusé » : code 2, relevé inchangé |
| Deux branches qui changent deux scripts, puis fusionnent | `E` « deux PR en parallèle » : aucun conflit, relevé à jour après la commande |
| Les bancs déclarés | `scripts/bancs.test.mjs`, inchangé |

## Vérification

- `pnpm test` à la racine, aucun banc sauté ni assoupli.
- `node scripts/empreintes-des-scripts.mjs`, puis `git diff --exit-code skills/chaine/tickets/scripts/empreintes.json`, le relevé commité.
- La commande jouée depuis une copie du dépôt d'essai de la chaîne, en lecture seule ; sa sortie dans la PR.
- `node scripts/verify/documentation.mjs --base origin/main`, `node scripts/attribution.mjs`, `graphify update .`

## Hors périmètre

- La suppression des copies (ticket 3), et le choix fait pour chaque copie modifiée, qui revient à l'architecte du projet.
- Le relevé que porte le projet, `.claude/scripts-poses.json` : ticket 2.
- `scripts/db/` et `scripts/github/labels.sh`, que le projet modifie.

## Comments

- 2026-12-31 — Tiré du ticket 5 de la spec du paquet. Essais rejoués sur tous les fichiers copiés.
- 2026-12-31 — Relu seul avant le code, deux passages : dix bloquants et un doute, tous corrigés dans le ticket — maj-skills:axe-de-relecture, Sonnet.
- 2026-12-31 — Deux bancs de `scripts/depot.test.mjs` refusaient un fichier qui nomme `preuves-cas.mjs` ou `codeowners.mjs`, ce que la décision 4 exige du relevé. Accord de l'architecte : ils retirent du relevé les seules clés de ces anciens scripts, une fois chacune, et jugent le reste comme avant.
- 2026-12-31 — Choix pris en codant, non tranchés par le ticket :
  - Un texte hors de l'UTF-8 ne se lit pas : la copie est différente.
  - Les fins de ligne `\r\n` sont ramenées à `\n` avant de lire les lexèmes aussi.
  - Un nombre entre guillemets en nom de propriété vaut le nombre nu.
  - L'écriture du relevé sort aussi en 2, sans rien écrire, pour un argument, pour deux originaux au même chemin de pose, et pour un script que le lecteur ne lit pas.
  - Le journal git lit `.claude-plugin/plugin.json` en plus de `skills/`, pour connaître la version de chaque commit.
- 2026-12-31 — Contre-relecture de l'architecte, sommet 6610113 : cinq points corrigés. Les décisions 1, 2 et 4 portent maintenant l'objet git de chaque version et la panne d'un chemin illisible. Le skill dit comment lire une version nommée, quels fichiers copiés la commande ne lit pas, et quoi faire d'un ancien fichier. La méthode, jouée sur les 94 copies « à vérifier » du dépôt d'essai : 90 sans écart ; les 4 autres sont identiques à une version plus ancienne, dont seuls les commentaires diffèrent.
