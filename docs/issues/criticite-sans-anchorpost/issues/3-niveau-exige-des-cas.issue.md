# Le niveau exigé de chaque cas : calculé, porté par le ticket, vérifié sans Anchorpost

Status: ready-for-agent
Type: task
Modèle: opus — un script de comptage qui gagne le niveau, une grille en données copiée dans chaque projet et reposée sans perdre les réglages du projet, le gate `tickets`, le contexte de la revue, le critère `T3` en double exemplaire, les consignes de l'architecte et du conducteur, et un repli pour les projets non reposés ; le tout sur une branche en conflit avec `main`, à fusionner sans rebase.
Blocked by: 1 (le ticket 2 n'est pas sur `main` : il se livre dans la même PR que celui-ci, voir « Ce que la session porte »)
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/tickets/references/scripts/verify/preuves-cas.mjs`, `skills/chaine/tickets/references/scripts/verify/preuves-cas.test.mjs`, `skills/chaine/tickets/references/scripts/verify/preuves-grille.json` (à créer), `skills/chaine/tickets/references/scripts/verify/preuves-grille.test.mjs` (à créer), `skills/chaine/tickets/references/scripts/verify/tickets.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets-gate.test.mjs`, `skills/chaine/tickets/references/gabarits/ticket.issue.md` (ligne `RULE_<CTX>_<TRI>-<n>#<cas>` de `## Surfaces`), `skills/chaine/tickets/SKILL.md` (étape 1, étape 2 : « Créer », « Gate »), `skills/chaine/tickets/references/CONTENU.md`, `skills/chaine/fusionner/scripts/double-relecture.mjs` (`casDeRegle`), `skills/chaine/fusionner/scripts/double-relecture.test.mjs`, `skills/chaine/revue-de-ticket/scripts/contexte-ticket.mjs`, `skills/chaine/revue-de-ticket/scripts/contexte-ticket.test.mjs`, `skills/chaine/revue-de-ticket/references/criteres-ticket.md` (`T3`), `skills/chaine/relecture/references/criteres-ticket.md` (`T3`), `skills/chaine/revue-de-ticket/references/prompt-ticket.md`, `skills/chaine/relecture/references/prompt-ticket.md`, `skills/chaine/revue-de-ticket/references/CONTENU.md`, `skills/chaine/chantier/SKILL.md` (§ 3, point 2), `skills/chaine/architecte/SKILL.md` (§ 5), `skills/chaine/socle-chaine-de-production/references/chaine.json` (`regles` et `$comment`), `skills/chaine/socle-chaine-de-production/references/CONTENU.md`, `skills/monorepo/socle-monorepo/references/racine/.claude/rules/tests.md` (« Ce qu'une règle doit prouver, selon sa criticité »), `scripts/preuves-sans-repose.test.mjs` (à créer), `scripts/depot.test.mjs`, `scripts/relecture.test.mjs`, `scripts/preuve-suffisante-socle-tests.test.mjs`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `docs/issues/criticite-sans-anchorpost/issues/2-preuves-des-cas-sans-la-cli.issue.md` (sur la branche de la PR #300)

Spec : [`../criticite-sans-anchorpost.spec.md`](../criticite-sans-anchorpost.spec.md), décision du 2026-12-15. Programme : carte `docs/programmes/preuves-sans-anchorpost.programme.md` (`P-1`, `A-1` à `A-3`). Source : le prompt du produit du 2026-12-15, « Chantier 1 », points 1 à 7.

## Le besoin

Un projet au pivot 3 par son contrat (`"regles": { "schema": 3 }` dans `.claude/chaine.json`), sans Anchorpost, a ses cas posés par le skill `criticite`. Mais le niveau qu'exige chaque cas (P0, P1, P2) n'est ni calculé, ni écrit dans le ticket, ni vérifié : la grille de la fiche des tests ne vaut que pour un projet suivi par Anchorpost, et seule la CLI Anchorpost compte les niveaux. Le ticket 2 a apporté le compte des preuves sans la CLI, sans le niveau. Ce ticket ajoute le niveau, de bout en bout : la grille en données, la liste des niveaux exigés au découpage, le contrôle par une machine, la revue, la comparaison avec un index quand il existe, et un repli pour les projets qui n'ont pas encore reposé leurs scripts.

## Ce que la session porte

- **La branche.** La session reprend la branche `feat/preuves-cas-sans-anchorpost` de la PR #300 (`A-3`). Elle y fusionne `origin/main` par `git merge` ; jamais de rebase, jamais de push forcé. La PR #300 sort du brouillon à la fin ; son titre et son corps disent les tickets 2 et 3.
- **Le ticket 2.** Il est sur la branche, pas sur `main`. La session le livre dans la même PR : son fichier reste tel quel, sauf sa ligne `Status:`, qui prend la version livrée (`Fait (plugin <version>)`). Ce ticket-ci ne recopie pas le ticket 2 ; il change ce que le ticket 2 a fait là où les décisions ci-dessous le disent.
- **Les conflits de la fusion.** La spec : garder la version de `main`, qui porte déjà la décision du 2026-12-10 du ticket 2 et celle de ce ticket. `NOTES-DE-VERSION.md` : garder les notes de `main` ; l'entrée 9.49.0 de la branche disparaît (`main` a déjà sa propre 9.49.0), son contenu passe dans la note de la version livrée. `.claude-plugin/plugin.json` : la version de `main`, puis la montée ci-dessous. Les autres fichiers : les deux apports gardés.
- **La version.** Lire `.claude-plugin/plugin.json` sur `origin/main` juste avant le dernier push ; prendre la mineure suivante. Si `main` avance pendant le travail, refusionner `origin/main` et renuméroter.

## Décisions

Chaque décision est tranchée ; la session ne les rouvre pas. Un doute qui reste est une question à l'architecte, posée avant le code.

### La grille, en données (point 1)

1. **Un fichier, deux parts.** `skills/chaine/tickets/references/scripts/verify/preuves-grille.json` porte :
   - `reference` : `{ "paquet": "@maj-agency/anchorpost", "version": "2.0.4", "commit": "2a43e9031121fe23524562978bf52ebb34a3d21b", "fichiers": ["apps/cli/src/build/cases.ts", "apps/cli/src/proofs/categories.ts"] }`. La 2.0.4 est la dernière version publiée sur npmjs.com (2026-11-30). Le commit est le sommet de `develop` du dépôt `MAJ-agency/anchorpost` relevé le 2026-12-15 ; `cases.ts` n'y a pas changé depuis `9d4f53d` (2026-11-19), `categories.ts` depuis `a403bce` (2026-11-25), tous deux avant la publication ; la table des motifs du paquet publié (`dist/cli.cjs`) est la même, motif pour motif. Le skill `anchorpost` exige la CLI 2.0.3 au moins : la 2.0.4 la suit.
   - `grille` : pour chaque criticité, `low`, `medium`, `high` et `aClasser`, les niveaux acceptés de chaque genre, `nominal`, `edge`, `invalid`, `refusal`. Les valeurs de `requiredLevels` (`cases.ts`) : tout niveau partout, sauf `medium` et `high` pour `invalid` et `refusal` (`["P1", "P2"]`) et `high` pour `nominal` (`["P2"]`). `aClasser` vaut `low`, comme la CLI le fait pour une criticité absente.
   - `extensions` et `nomDeTest` : les extensions lues (`TEST_EXTENSIONS`) et le nom d'un fichier de test (`TEST_FILE_NAME`), recopiés de `categories.ts`.
   - `chemins` : la table `DEFAULT_CATEGORY_PATTERNS`, dans son ordre, chaque ligne `{ "motif", "niveau" }` ; le premier motif qui correspond l'emporte, et il exige un nom de fichier de test, comme `categorize`.
   - `cheminsDuProjet` : une liste vide dans le plugin. Ses motifs se lisent avant `chemins` et décident seuls, sans exiger de nom de fichier de test, comme les motifs `proofs[]` du manifeste d'Anchorpost.
   - `$comment` : ce que dit chaque clé, et qu'un projet ne règle que `cheminsDuProjet` ; le reste revient à la version du plugin à chaque repose.
2. **Le motif d'une ligne** suit `matchesGlob` de la CLI : `**` vaut zéro, un ou plusieurs segments, `*` une partie d'un segment, le reste est littéral. Le motif `**/*.e2e-cli.spec.ts` vaut P2 sur le seul nom du fichier : la CLI vérifie en plus que le fichier lance la CLI construite, le script non (limite connue, que la comparaison rattrape).
3. **Un test dont le chemin n'est rangé par aucun motif** ne prouve rien, comme dans la CLI (`categorize` rend `undefined`). Le script le liste à part (`horsTable`) avec ses étiquettes, pour que l'auteur sache pourquoi son cas reste sans preuve. Un fichier de recette (`recette.*`, `*.recette.*`) ne prouve rien non plus, comme dans la CLI.
4. **La copie du projet.** `tickets poser` copie le fichier vers `scripts/verify/preuves-grille.json`, à côté de `preuves-cas.mjs`. Le script, le gate et `contexte-ticket.mjs` lisent la grille posée à côté de `preuves-cas.mjs`, jamais celle de l'arbre relu (en relecture, celle de la base). Une grille absente, ou mal formée (JSON illisible, clé absente, genre ou criticité manquants, niveau hors de `P0`, `P1`, `P2`, motif vide, `cheminsDuProjet` qui n'est pas une liste) : refus, sortie 2, un message qui nomme le fichier et la cause (`scripts/verify/preuves-grille.json : grille.medium.refusal absent`).
5. **La repose.** Une commande neuve, `node scripts/verify/preuves-cas.mjs --reposer-grille <grille du plugin>`, écrit `scripts/verify/preuves-grille.json` : toutes les clés du plugin, sauf `cheminsDuProjet`, gardée telle que le projet l'a écrite. Sans copie dans le projet, elle copie celle du plugin. Une copie du projet mal formée : refus, sortie 2, rien n'est écrit. Un second passage ne change rien. L'étape 1 du skill `tickets` dit de copier `references/scripts/verify/*` sauf `preuves-grille.json` quand le projet l'a déjà, puis de jouer cette commande, comme elle garde déjà `tickets-dette.json`.
6. **La fiche des tests du socle** (`tests.md`, « Ce qu'une règle doit prouver, selon sa criticité ») : « Projet suivi par Anchorpost, index au pivot 3 » devient « Projet au pivot 3 (la clé `regles.schema` du contrat `.claude/chaine.json`, sinon l'index Anchorpost) ». La grille reste écrite dans la fiche, pour un humain, avec la phrase : « Les valeurs font foi dans `scripts/verify/preuves-grille.json` (skill `tickets`) ; cette table les redit. » La phrase du gate `preuves` (Anchorpost) reste ; une phrase s'ajoute : sans index, `scripts/verify/preuves-cas.mjs --controle` (skill `tickets`) dit les cas sans preuve et les niveaux trop bas, en `observe` ou en `enforce` selon `regles.preuves` du contrat.

### Le compte (`preuves-cas.mjs`, reprise du ticket 2)

7. **Le genre d'un cas** se lit dans l'en-tête de la règle. `casDeRegle` de `double-relecture.mjs` rend en plus `genres`, la liste des `kind`, dans l'ordre de `cas` ; `cas` et `casNonRetenus` ne changent pas. Un cas sans `kind`, ou d'un genre hors des quatre : refus, sortie 2, le fichier de la règle, l'identifiant du cas et la valeur lue nommés (le schéma de la CLI refuse aussi ces en-têtes). Un lecteur d'en-tête posé avant ce ticket (sans `genres`) : voir la décision 18.
8. **La criticité « à classer »** (pas de `criticality`) se lit comme `aClasser`, donc comme basse, comme dans la CLI. Le compte ne la signale pas : c'est le gate `tickets` (K3) qui refuse ou signale une règle à classer citée par un ticket prêt.
9. **Le niveau d'une preuve** est celui du chemin de son fichier, par la grille posée (décisions 1 à 3). Un cas est prouvé quand une preuve au moins est d'un niveau accepté. Sinon, il lui manque `no-proof` (aucune preuve ne le nomme) ou `level-too-low` (toutes celles qui le nomment sont d'un niveau refusé), avec les niveaux acceptés : les deux mots de la CLI, pour une comparaison directe.
10. **L'étiquette** se lit partout dans le titre, comme la CLI (`LABEL`, sans ancre), et non plus seulement en tête : le ticket 2 ne lisait que la tête. Une étiquette sur un `describe` vaut pour ses tests ; la preuve rendue porte le titre du `describe`.
11. **Un test mort ne prouve rien** : un appel `xit`, `xtest`, `xdescribe`, un modificateur `skip`, `todo`, `fixme`, `fail`, `fails`, `skipIf` ou `runIf` sur l'appel, l'option `{ skip }` ou `{ todo }` de `node:test`, sur le test ou sur un bloc qui l'englobe. Les blocs se lisent par l'indentation, comme `etatDuTest` de `tickets-regles.mjs` (même limite : un fichier formaté). `skipIf` et `runIf` sont morts ici, comme le produit l'a dit, alors que la CLI les compte, avec une note : c'est un écart connu, que la comparaison nomme (décision 16).
12. **Une règle rejetée ou obsolète** (pas en vigueur) est rendue, sans qu'aucun de ses cas soit un écart.
13. **La sortie JSON** de `node scripts/verify/preuves-cas.mjs [<RULE_…>]` garde la forme du ticket 2 et l'étend : pour chaque cas, `genre`, `niveaux` (acceptés), `preuves` (`{ chemin, titre, niveau }`), `prouve` (booléen), et `manque` (`{ raison, niveaux }`) quand il ne l'est pas ; à la racine, `etiquettesSansCas` (comme le ticket 2), `horsTable` (décision 3), et `comparaison` quand un index existe (décision 16). Avec un index au pivot 3, le compte se fait aussi : la source vaut `index`, et le compte sert à la comparaison.

### Le niveau exigé dans le ticket (point 2)

14. **`--exigences <fichier du ticket>`.** Le script lit les lignes `Règles:` et `Prouve:` du ticket, et rend, pour chaque cas de chaque règle en vigueur, une ligne prête à coller dans `## Surfaces` :
    `| RULE_ALL_LIC-3#lien-expire | {{fichier de test prévu}} « [RULE_ALL_LIC-3#lien-expire] … » — refusal, niveau exigé : P1 ou P2 |`
    Les niveaux s'écrivent « P2 », « P1 ou P2 », ou « tout niveau ». Sortie 0 quand chaque règle a une criticité et des cas. Une règle à classer, ou sans cas : ses lignes sont rendues au niveau `aClasser`, une ligne sur la sortie d'erreur la nomme avec la commande `/maj-skills:criticite`, et la sortie est 1 : le découpage attend la criticité. Un ticket illisible, une règle introuvable, une grille mal formée : sortie 2. Avec un index au pivot 3, la criticité se lit dans l'index ; sinon dans l'en-tête de la règle.
15. **Le modèle de ticket** (`gabarits/ticket.issue.md`, ligne `{{RULE_<CTX>_<TRI>-<n>#<cas>}}`) : la condition « projet suivi par Anchorpost, index au pivot 3 » devient « projet au pivot 3 » ; la ligne dit la forme de la décision 14 (fichier prévu, titre étiqueté, genre, niveau exigé) et qu'elle sort de `node scripts/verify/preuves-cas.mjs --exigences <ticket>`. Le gate `tickets` juge en plus le niveau du fichier prévu (décision 19).

### Le contrôle (point 3)

16. **La comparaison avec un index** (point 5). Avec `anchorpost/anchorpost.json` au schéma "3", le script compare, cas par cas, son verdict à `rules[].cases[]` de l'index (par `rules[].key` et l'`id` du cas) : `proven`, puis `missing.reason`. Les fichiers de preuve qui diffèrent sans changer le verdict ne sont pas un écart. Chaque écart est un avertissement, jamais un refus, qui nomme le cas, les deux résultats (`script : level-too-low (P0) ; index : prouvé`) et la cause probable, la première vraie de cette liste :
    - « test à condition (`skipIf` ou `runIf`) : la CLI le compte, ce script non » ;
    - « fichier rangé par un motif `proofs[]` du manifeste Anchorpost » (le script lit `proofs[]` de `anchorpost/manifest.json` pour ce seul diagnostic) ;
    - « table des chemins du projet (`cheminsDuProjet`) différente de la CLI » ;
    - « la CLI lit une forme que ce script ne lit pas (aide de test importée, titre calculé, ré-export) » quand l'index nomme une preuve que le script n'a pas ;
    - « ce script compte un test que la CLI écarte (test sauté par une aide importée, CLI construite non lancée par un `.e2e-cli.spec.ts`) » quand le script a une preuve que l'index n'a pas ;
    - « cas ou règle absents de l'index : index à régénérer » ;
    - sinon « cause inconnue ».
    L'index reste la référence pour la MOA : le script ne l'écrit jamais.
17. **`--controle [--base <ref>]`**, joué par `check:tickets`, donc au pre-push et en CI par `pnpm check`. Il juge les règles que le diff touche entre la base (`origin/develop` par défaut) et l'arbre de travail : une règle dont le fichier change, une règle qu'une étiquette d'un fichier de test changé nomme, une règle citée par `Règles:` ou `Prouve:` d'un ticket changé. Pour chacune, une ligne par cas sans preuve ou de niveau trop bas (`RULE_…#cas — refusal — exige P1 ou P2 — level-too-low : apps/api/src/x.spec.ts (P0)`), une ligne par étiquette sans cas, une ligne par fichier hors table, et les écarts de la comparaison.
    - **Le mode** se lit dans le contrat, `regles.preuves` (`A-1`) : `observe` (le défaut, et la clé absente) avertit, sortie 0 ; `enforce` refuse, sortie 1, quand un cas sans preuve, un niveau trop bas ou une étiquette sans cas reste. Une autre valeur : sortie 2, `.claude/chaine.json : regles.preuves illisible (<valeur>) : observe ou enforce`.
    - Les fichiers hors table et les écarts de la comparaison avertissent toujours, quel que soit le mode.
    - **Avec un index au pivot 3**, le contrôle ne refuse jamais : le verdict qui refuse est celui de la CLI (gate `preuves` de `socle-tests`) ; le script ne rend que la comparaison.
    - Hors du pivot 3 : une ligne « hors du pivot 3 : rien à contrôler », sortie 0. Une base que git ne lit pas : `--base` donné, sortie 2 ; base par défaut, une ligne « base origin/develop illisible : contrôle sauté », sortie 0. Une sous-PR d'un sujet est jugée contre `develop` : plus de règles que son diff, jamais moins (limite connue, dite dans l'en-tête du script).
    - `tickets poser` ajoute `node scripts/verify/preuves-cas.mjs --controle` à `check:tickets`, après `coherence-doc.mjs`.
18. **Ce qui manque n'arrête rien, ce qui est mal formé refuse.** Dans les chemins joués par une machine (le gate, `--controle`, `contexte-ticket.mjs`), une pièce absente ou trop ancienne (le script, la grille hors `--exigences`, un lecteur d'en-tête sans `genres`) donne une ligne qui la nomme avec la commande de repose, et sortie 0. Une pièce présente et mal formée (grille, contrat, en-tête de règle) donne sortie 2 et nomme le fichier et la cause.
19. **Le gate `tickets`, K3 sans index.** Au pivot 3 par le contrat, sans index au pivot 3 :
    - la reprise du ticket 2 : la criticité et les cas lus dans l'en-tête ; une règle à classer ou sans cas, un cas sans sa ligne dans `## Surfaces` sont des écarts ;
    - en plus, sur la ligne de chaque cas, le premier chemin entre accents graves de la colonne « Preuve » est le fichier prévu : un fichier d'un niveau refusé (`le fichier prévu apps/api/src/x.spec.ts est P0 ; RULE_…#cas exige P1 ou P2`) ou rangé par aucun motif est un écart ; une ligne `sans test : prouvé par <ticket>` n'est pas jugée sur le niveau ;
    - le mode est `regles.preuves` du contrat (`observe` par défaut), et non plus toujours `observe` comme au ticket 2 ;
    - avec un index au pivot 3, le K3 d'aujourd'hui ne change pas (mode `project.sufficiency` de l'index), et le niveau du fichier prévu se juge aussi, la criticité lue dans l'index, dès que la grille est posée ;
    - `preuves-cas.mjs` absent du projet : le gate n'importe rien et ne juge pas K3 sans index (décision 18).

### La revue (point 4)

20. **Le choix de la branche de `T3`** (les deux fichiers `criteres-ticket.md`, mot pour mot aux réécritures près que `scripts/relecture.test.mjs` tient) suit l'ordre du skill `criticite`, étape 1 : la clé `regles.schema` du contrat décide seule si elle est présente, sinon le champ `schema` de l'index. Le ticket 2 lisait l'index d'abord : l'ordre change. Le compte que lit (d) est celui de l'index quand un index au pivot 3 existe, sinon la section « Preuves des cas » du contexte.
21. **Sans index**, (d) lit dans « Preuves des cas » `prouve` et `manque` de chaque cas : `no-proof` et `level-too-low` sont des écarts, aux mêmes conditions que ceux de l'index ; une étiquette sans cas aussi. (b) ne dit plus qu'aucune machine ne compte le niveau : le script le compte d'après le chemin ; l'axe juge ce que le chemin ne dit pas : le test affirme ce que dit le cas, un P1 passe vraiment par la route, un P2 est un vrai parcours.
22. **La section « Preuves des cas »** de `contexte-ticket.mjs` rend, pour les règles du ticket, le compte de la décision 13, et, avec un index, les écarts de la comparaison, donnés pour information : avec un index, c'est lui que (d) lit. Sans `preuves-cas.mjs` posé, la section dit « absent : `scripts/verify/preuves-cas.mjs` n'est pas posé (projet non reposé) ; l'axe prend la branche simplifiée de `T3` », et `T3` le dit aussi.

### Les projets déjà en place (point 6)

23. **Chaque consigne neuve dit son repli.** Les passages neufs de `chantier` (§ 3, point 2), `architecte` (§ 5, découpage), `revue-de-ticket` et `relecture` (`T3`) disent quoi faire quand le script ou la grille manque au projet :
    - le projet a l'index Anchorpost : le conducteur lit le niveau exigé dans l'index (`rules[].cases[].missing.levels`, ou la grille de la fiche des tests pour un cas déjà prouvé) ; la revue garde sa branche « avec index » ;
    - le projet n'a ni index ni script : le conducteur applique la grille de la fiche des tests du projet (`.claude/rules/tests.md`), et la revue prend sa branche simplifiée.
24. **La consigne au découpage.** `chantier` (§ 3, point 2) et `architecte` (§ 5) disent au conducteur de jouer `node scripts/verify/preuves-cas.mjs --exigences <ticket>` sur chaque ticket qui cite une règle, et de coller ses lignes dans `## Surfaces` en y mettant le fichier de test prévu, avant `pnpm check:tickets` ; avec le repli de la décision 23.

### Le contrat (point 3)

25. **Le gabarit du contrat** porte `"regles": { "schema": 3, "preuves": "observe" }`. Le `$comment` dit `preuves` : `observe` (défaut, avertit) ou `enforce` (refuse), lu par `preuves-cas.mjs --controle` et par le gate `tickets` sans index ; ignoré avec un index au pivot 3, où l'index décide ; une autre valeur rend la clé illisible. Passer un projet à `enforce` est une décision du produit.

## Où

- `preuves-cas.mjs` : décisions 3, 7 à 14, 16 à 18 ; la lecture de la grille et `--reposer-grille` (4, 5) ; l'en-tête du script dit les limites connues (2, 11, 17).
- `preuves-grille.json` : décision 1.
- `double-relecture.mjs`, `casDeRegle` : décision 7.
- `tickets.mjs` et `tickets-regles.mjs` (`ecartsSuffisance`) : décisions 18 et 19 ; l'en-tête du gate, point 16, le dit.
- `contexte-ticket.mjs` : décision 22.
- `criteres-ticket.md` (les deux) et `prompt-ticket.md` (les deux) : décisions 20 à 22.
- `gabarits/ticket.issue.md` : décision 15. `tickets/SKILL.md` : étape 1 (décisions 4, 5, 17), étape 2 (« Créer », « Gate »). `tickets/references/CONTENU.md` : la grille et les deux commandes neuves.
- `chantier/SKILL.md`, `architecte/SKILL.md` : décisions 23 et 24.
- `chaine.json` du socle et son `CONTENU.md` : décision 25.
- `tests.md` du socle : décision 6.
- `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json` : point 7, ci-dessous.

## Surfaces

| Surface | Preuve |
| --- | --- |
| La grille reprend la CLI à l'identique : `requiredLevels` | `skills/chaine/tickets/references/scripts/verify/preuves-grille.test.mjs`, test « la grille reprend requiredLevels de la CLI » : les cas copiés de `cases.spec.ts` (règle basse, tout niveau ; à classer comme basse ; moyenne, refus en P0 seul : `level-too-low`, `["P1", "P2"]` ; haute, cas normal en P1 : `["P2"]`, en P2 : prouvé ; haute, cas invalide en P0 : non prouvé ; `edge` à tout niveau en haute ; aucune preuve : `no-proof`, `["P0", "P1", "P2"]`) ; l'en-tête du banc cite la version 2.0.4, le commit et les titres des tests copiés |
| La grille reprend la CLI à l'identique : la table des chemins | même fichier, test « la table des chemins reprend DEFAULT_CATEGORY_PATTERNS » : les douze lignes du tableau de `categorize` dans `categories.spec.ts`, les cinq `.e2e-cli.spec.ts` en P2, `src/x.e2e-cli.ts` sans niveau, les quatre aides sans nom de test sans niveau, les `.e2e-spec` hors `apps/api` en P0, sous un dossier de bout en bout au niveau du dossier, `src/a.ts` et `src/a.spec.md` sans niveau ; un motif de `cheminsDuProjet` décide seul (`tests/**` en P2 range `tests/helpers.ts`) |
| `reference` du fichier de grille | même fichier : `reference.version` vaut `2.0.4` et `reference.commit` le sommet cité à la décision 1 |
| Grille absente ou mal formée | `preuves-cas.test.mjs` : chaque forme de la décision 4 rend la sortie 2 et un message qui nomme le fichier et la cause |
| `--reposer-grille` | `preuves-cas.test.mjs` : la copie du projet garde `cheminsDuProjet` et prend le reste du plugin ; sans copie, celle du plugin ; une copie mal formée refuse, sortie 2, fichier inchangé ; un second passage ne change rien |
| Le genre lu dans l'en-tête | `double-relecture.test.mjs` : `casDeRegle` rend `genres` dans l'ordre de `cas` ; `preuves-cas.test.mjs` : un cas sans `kind` ou d'un genre inconnu refuse, sortie 2, règle, cas et valeur nommés |
| Le niveau et le verdict de chaque cas | `preuves-cas.test.mjs` : `level-too-low` avec les niveaux acceptés, `no-proof`, prouvé par une preuve au niveau ; à classer lu comme basse ; une règle rejetée rendue sans écart |
| L'étiquette et le test mort | `preuves-cas.test.mjs` : une étiquette au milieu du titre compte ; une étiquette sur un `describe` vaut pour ses tests ; chaque modificateur de la décision 11, sur le test et sur un `describe` englobant, ne prouve rien ; un fichier de recette ne prouve rien |
| Un test hors table | `preuves-cas.test.mjs` : un `src/a.spec.tsx` étiqueté laisse le cas `no-proof` et paraît dans `horsTable` |
| `--exigences` | `preuves-cas.test.mjs` : les lignes exactes de la décision 14 pour une règle haute à quatre genres ; une règle à classer rend ses lignes, nomme `/maj-skills:criticite` et sort en 1 ; une règle introuvable sort en 2 ; avec un index, la criticité lue dans l'index |
| `--controle`, `observe` et `enforce` | `preuves-cas.test.mjs` : sur un dépôt jouet, un cas `level-too-low` d'une règle touchée avertit et sort en 0 en `observe`, sort en 1 en `enforce` ; une règle hors du diff n'est pas jugée ; un fichier hors table avertit dans les deux modes ; `regles.preuves` illisible sort en 2 ; `--base` illisible sort en 2, base par défaut absente sort en 0 avec sa ligne ; hors du pivot 3, sortie 0 |
| La comparaison avec un index | `preuves-cas.test.mjs` : un index qui dit prouvé un cas que le script dit `level-too-low`, à cause d'un `it.skipIf`, rend un avertissement qui nomme le cas, les deux résultats et la cause « test à condition » ; une preuve rangée par `proofs[]` du manifeste, la cause du manifeste ; un cas absent de l'index, « index à régénérer » ; des fichiers différents au même verdict, aucun écart ; avec un index, `--controle` ne sort jamais en 1 |
| Le gate `tickets`, K3 sans index | `tickets-gate.test.mjs` : un cas sans sa ligne est un écart ; un fichier prévu en P0 pour un refus d'une règle moyenne est un écart, refusé en `enforce`, signalé en `observe` ; une ligne `sans test : prouvé par .NN` n'est pas jugée sur le niveau ; avec un index, le niveau prévu se juge aussi, mode de l'index |
| Le contexte de la revue | `contexte-ticket.test.mjs` : « Preuves des cas » porte genres, niveaux, `prouve` et `manque` pour les seules règles du ticket ; avec un index, les écarts de la comparaison ; sans `preuves-cas.mjs` posé, la ligne « absent » de la décision 22, sortie 0 |
| Un projet non reposé ne bute sur rien | `scripts/preuves-sans-repose.test.mjs` (à créer) : un projet jouet posé avant ce ticket (sans `preuves-cas.mjs` ni grille) où `contexte-ticket.mjs` neuf sort en 0 avec la ligne « absent » ; un projet dont `scripts/verify/` est reposé mais pas `double-relecture.mjs` (sans `genres`), où `tickets.mjs` et `preuves-cas.mjs --controle` sortent en 0 en nommant la repose de `fusionner` ; et chaque passage de `chantier`, `architecte`, des deux `criteres-ticket.md` et des deux `prompt-ticket.md` qui nomme `preuves-cas.mjs` ou « Preuves des cas » porte son repli (décision 23) |
| Les textes : `T3`, prompts, fiche des tests, gabarit de ticket, consignes, contrat | `scripts/relecture.test.mjs` et `scripts/depot.test.mjs` : les phrases neuves des décisions 6, 15, 20 à 25, lues à plat ; `scripts/preuve-suffisante-socle-tests.test.mjs` : la phrase de la fiche des tests suit la décision 6 |
| `T3` juge ce qu'une machine ne voit pas | sans test : critère d'un agent, que nul banc ne joue ; ses phrases sont tenues par `scripts/relecture.test.mjs` |

## Vérification

- `node --test skills/chaine/tickets/references/scripts/verify/*.test.mjs skills/chaine/revue-de-ticket/scripts/*.test.mjs skills/chaine/fusionner/scripts/double-relecture.test.mjs`, puis `npm test` à la racine (tous les bancs, aucun sauté ni assoupli), puis `node scripts/attribution.mjs`.
- Un essai écrit dans la PR : `preuves-cas.mjs --exigences` et `--controle` joués sur un dépôt jouet au pivot 3 sans index, et sur une copie locale d'un projet suivi par Anchorpost (sa grille posée, son index commis) : le nombre d'écarts de la comparaison et leurs causes, sans nommer le projet.
- `graphify update .` si `graphify-out/` existe.

## La documentation du plugin (point 7)

- `NOTES-DE-VERSION.md`, une note à la version livrée, qui couvre les tickets 2 et 3. « Ce qui change » : la grille en données, `--exigences`, `--controle` et son mode `regles.preuves`, la comparaison avec l'index, le gate qui juge le niveau prévu, `T3` sans index qui lit le niveau. « Ce qu'un projet fait pour en profiter » : reposer `tickets` (étape 1 : `scripts/verify/`, la grille par `--reposer-grille`, `check:tickets`), `fusionner` (`double-relecture.mjs`), `revue-de-ticket` (`contexte-ticket.mjs`) et le gabarit de ticket ; un projet au pivot 3 sans index peut écrire `regles.preuves` ; un projet suivi par Anchorpost : rien d'obligatoire, la comparaison avertit sans bloquer ; un projet qui ne repose pas garde son comportement (décision 23).
- Les `SKILL.md` et `CONTENU.md` touchés le disent ; aucun ne recopie la grille : ils citent `preuves-grille.json`.

## Hors périmètre

- La CLI Anchorpost et son dépôt : rien n'y change (`P-1`) ; qu'elle lise la grille du projet est le chantier 3.
- Les preuves rangées dans un fichier de cas (`cas/*.json`), les parcours Maestro (`.yaml`), et les formes que lit `scan.ts` au-delà des décisions 10 et 11 : limites connues, que la comparaison montre quand un index existe.
- Le gate `preuves` de `socle-tests`, relais de `anchorpost compare` : inchangé.
- Une dette gelée des cas sans preuve d'avant la repose : aucune ; le passage d'un projet à `enforce` est une décision du produit, avec cette question (carte, « Fog »).
- La repose dans un projet : chantier 2 et repose facultative de la carte.

## Comments
