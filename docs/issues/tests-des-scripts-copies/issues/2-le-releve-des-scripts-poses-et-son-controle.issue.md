# Le relevé des scripts posés et son contrôle

Status: Fait — PR #417
Type: task
Label: contre-revue
Modèle: opus — ce contrôle remplacera des tests : un script changé qu'il laisse passer ne se verra plus.
Blocked by: —
Dépendances: aucune nouvelle — les scripts n'emploient que `node:` et `git`
Fichiers chauds: `skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs`, `skills/chaine/tickets/references/scripts/docs/poses-du-plugin.test.mjs`, `skills/chaine/tickets/scripts/ecrire-scripts-poses.mjs`, `skills/chaine/tickets/scripts/ecrire-scripts-poses.test.mjs`, `skills/chaine/tickets/SKILL.md`, `skills/chaine/tickets/references/CONTENU.md`, `skills/chaine/anchorpost/SKILL.md`, `skills/chaine/documenter/SKILL.md`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/relecture/SKILL.md`, `skills/chaine/revue-adversariale/SKILL.md`, `skills/chaine/revue-de-ticket/SKILL.md`, `skills/chaine/socle-chaine-de-production/SKILL.md`, `skills/chaine/sujet/SKILL.md`, `skills/monorepo/documentation-seule/SKILL.md`, `skills/monorepo/socle-monorepo/SKILL.md`, `skills/monorepo/socle-tests/SKILL.md`, `skills/chaine/socle-chaine-de-production/references/chaine.json`, `skills/monorepo/socle-monorepo/references/racine/.prettierignore`, `skills/monorepo/socle-monorepo/references/racine/gitignore`, `scripts/dossiers-poses.test.mjs`, `scripts/depot.test.mjs`, `scripts/pose-du-socle.mjs`, `scripts/bancs-lisent.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../tests-des-scripts-copies.spec.md`](../tests-des-scripts-copies.spec.md), faits 1, 6, 7 et 8, `A-35` à `A-39`, `A-43`.

## Le besoin

Rien ne vérifie dans un projet qu'un script copié est celui du plugin. Ce ticket ajoute un relevé d'empreintes, écrit par le plugin, et le contrôle qui le lit. Aucun test ne quitte encore les projets.

## Où

- `poses-du-plugin.mjs` : les listes, l'empreinte, le contrôle dans `--check`.
- `skills/chaine/tickets/scripts/ecrire-scripts-poses.mjs` et son banc (à créer) : l'écriture, jamais copiée dans un projet.
- `skills/chaine/tickets/SKILL.md` : une section « Le relevé des scripts posés », et la phrase de l'étape 1 qui dit ce qu'ouvre `poses-du-plugin.mjs`, devenue fausse ; de même le commentaire de `scripts/pose-du-socle.mjs` au-dessus de la déclaration de `check:tickets`.
- Les onze autres skills qui jouent `poses-du-plugin.mjs`, `relecture` compris : après cette commande, un renvoi à cette section, dans la même ligne (`fusionner/SKILL.md` et `relecture/SKILL.md` sont à leur plafond de 200 lignes). `socle-chaine-de-production` écrit le relevé à la fin de sa pose (étape 2, point 12).
- Les gabarits `chaine.json`, `.prettierignore` et `gitignore`.

## Ce que la session porte

- **Une PR** : le code, les bancs, les skills, la version mineure du plugin et sa note, le `Status:` final.
- Rien n'est retiré de `FICHIERS_POSES`. `check:bancs` ne change pas.

## Décisions

Chaque décision est tranchée. Un doute qui reste est une question à l'architecte, posée avant le code.

1. **Ce que le relevé couvre** : les 84 scripts du fait 1. Ni les JSON, ni les tests, ni les six aides.
   - `poses-du-plugin.mjs` exporte `AIDES_DES_TESTS` (les six noms) et `SCRIPTS_SUIVIS`, calculé : `FICHIERS_POSES` sans les `.json`, les `*.test.mjs` ni ces aides.
   - Raison : les tests jouent encore, et la majeure du ticket 3 les retirera. Couverts, ils rendraient faux tout relevé existant ce jour-là. Hors du relevé, leur retrait ne change pas `SCRIPTS_SUIVIS`.
   - Un relevé vaut pour les scripts posés avec lui. Publier une version du plugin n'y change rien ; reposer des scripts oblige à le réécrire, à la majeure comme à chaque version.
2. **Le format** de `.claude/scripts-poses.json` : `plugin` (la version), `scripts` (chemin → empreinte, chemins triés), `adaptes` s'il y en a. Une clé manquante, une clé inconnue, à la racine ou dans une déclaration, ou une valeur d'un mauvais type : le relevé est mal formé. Raison : une faute de frappe dans `adaptes` perdrait la déclaration sans le dire. L'empreinte est un SHA-256 en hexadécimal des octets du fichier, `\r\n` devenu `\n` ; `poses-du-plugin.mjs` l'exporte.
3. **L'écriture** : `node <dossier du skill tickets>/scripts/ecrire-scripts-poses.mjs`, sans argument, lancée depuis le projet, après la dernière copie. La racine du projet est la racine git du dossier courant, les variables `GIT_*` héritées écartées. Les originaux et la version sont ceux du plugin où vit le script.
   - Elle inscrit chaque script suivi présent dans le projet. Elle nomme ceux qui sont absents, sans refuser : un projet ne pose pas tous les skills, et n'a les contrôles que d'une CI.
   - **Elle refuse, sortie 1, sans rien écrire**, et nomme chaque fichier : une copie qui diffère de l'original sans être déclarée ; un script suivi qui n'est pas un fichier ordinaire (dossier, lien, même vers un contenu identique) ; une déclaration fausse (décision 5) ; un script que le plugin ne pose plus, encore là et non déclaré ; un relevé que git ignore, avec la ligne `!.claude/scripts-poses.json` à ajouter au `.gitignore`.
   - **Sortie 2, sans rien écrire** : un argument, hors d'un dépôt git, un relevé en place illisible ou mal formé, un original introuvable.
   - `adaptes` est conservé tel quel. Un second passage ne change rien.
4. **Le contrôle**, dans `--check`, après celui du bloc ; tous les écarts sortent, un par ligne, code 1. Un bloc mal formé garde sa sortie 2 immédiate : le relevé n'est pas vérifié.
   - **Relevé absent** : une ligne d'avertissement sur la sortie d'erreur, le code reste celui du bloc, et rien d'autre n'est vérifié (`A-43`).
   - **Refusés** : un relevé illisible ou mal formé ; un script du relevé qui manque, n'est pas un fichier ordinaire ou a une autre empreinte ; un script suivi présent mais hors du relevé ; un script de `FICHIERS_RETIRES` encore là et non déclaré ; une déclaration fausse.
   - Le message d'une empreinte différente dit : remettre le fichier du plugin, ou déclarer l'adaptation sous `adaptes`. Aucun message ne propose de réécrire le relevé (`A-36`).
   - `FICHIERS_RETIRES` : les sept scripts posés autrefois, hors tests : `scripts/chaine/plafonds.mjs`, `scripts/github/codeowners.mjs`, `scripts/verify/` `glossaire.mjs`, `glossaire-regles.mjs`, `preuves-cas.mjs`, `skills-recopies.mjs`, `skills-recopies-regles.mjs`. Un banc les compare à l'historique.
5. **Une copie adaptée** (`A-39`) : `"adaptes": { "<chemin>": { "raison": "…", "tests": ["…"], "fichiers": ["…"] } }`. `fichiers`, ce dont les tests ont besoin, est facultatif.
   - **Déclaration fausse** : raison vide, aucun test, un chemin absent ou hors du projet, une clé qui n'est ni un script suivi ni un script retiré, une copie qui n'est pas adaptée. Pour cette dernière, le contrôle compare à l'empreinte inscrite sous `scripts` ; l'écriture compare à cette empreinte et à l'original du plugin en place, et refuse dès que l'une des deux est égale.
   - L'empreinte inscrite sous `scripts` reste celle de l'original d'où part l'adaptation. Quand l'original du plugin a changé, l'écriture le dit à chaque passage et garde cette empreinte. Une fois le changement repris, le projet retire la ligne du script sous `scripts` et relance l'écriture.
   - À la première écriture, le projet crée le fichier avec la seule clé `adaptes`. C'est le seul relevé incomplet que l'écriture accepte et complète ; le contrôle, lui, le refuse comme mal formé. L'empreinte inscrite est celle de l'original du plugin en place.
   - Un script du projet qui porte le nom d'un script retiré se déclare de la même façon ; il n'a pas d'empreinte. Raison : sinon le contrôle le refuserait sans issue.
6. **Les gabarits.**
   - `gitignore` ajoute `!.claude/scripts-poses.json`. Raison : il ignore `.claude/*`, et le relevé manquerait en CI (essai du 2026-12-31). La note demande la même ligne aux projets.
   - `DONNEES` ajoute `.claude/scripts-poses.json`, donc le bloc de `.prettierignore`. Raison : Prettier replierait ses listes.
   - `cheminsSensibles` ajoute `scripts/docs/poses-du-plugin.mjs` (`A-38`) ; le `$comment` et la liste des gardes de `socle-chaine-de-production` le disent. La note demande la même ligne aux projets.
7. **`check:tickets` garde sa commande et sa déclaration.** Raison : `.claude/` et `scripts/` ne sont pas de la documentation, donc un changement d'une copie ou du relevé fait jouer tous les contrôles.
8. **`scripts/bancs-lisent.json`** déclare le banc neuf, `"lit": []`.

## Pour le ticket 3

Il sort de `FICHIERS_POSES` les tests et les six aides, met ceux-ci dans `FICHIERS_RETIRES`, et change l'avertissement du relevé absent en refus. Le format du relevé ne change pas.

## Si le ticket 1 est fusionné avant

Mettre la branche à jour avec `main`, prendre la version mineure suivante, placer sa note au-dessus, garder les deux entrées de `bancs-lisent.json`, puis jouer `node scripts/empreintes-des-scripts.mjs` : ce ticket change `poses-du-plugin.mjs` et son banc, que le relevé du ticket 1 couvre. Les deux tickets écrivent des sections différentes de `SKILL.md` et de `CONTENU.md`.

## Surfaces

`P` : `poses-du-plugin.test.mjs`. `W` : `ecrire-scripts-poses.test.mjs`. `D` : `scripts/dossiers-poses.test.mjs`. Chaque refus vérifie le code et le fichier nommé.

| Surface | Preuve |
| --- | --- |
| Un projet conforme, ses copies en `\r\n` aussi | `P` « le relevé conforme » : code 0 |
| Relevé absent, bloc conforme, puis bloc différent | `P` « un relevé absent avertit » : code 0, puis 1 |
| Relevé illisible, ou mal formé : chaque clé d'un mauvais type ou absente, `adapte` à la place de `adaptes`, une clé inconnue dans une déclaration | `P` « un relevé illisible est refusé » |
| Un script changé d'un octet, reformaté, supprimé, remplacé par un dossier ou un lien | `P` « une copie qui n'est plus celle du plugin est refusée » |
| Un script suivi présent, hors du relevé | `P` « une repose à moitié est refusée » |
| Un script retiré encore là, puis déclaré | `P` « un script que le plugin ne pose plus » |
| Un test, une aide ou un JSON changé ou absent ; un script du projet à côté | `P` « ce que le relevé ne couvre pas » : code 0 |
| Une adaptation juste, puis chaque déclaration fausse de la décision 5 | `P` « une copie adaptée » |
| Plusieurs écarts, du bloc et du relevé ; un bloc mal formé avec un relevé présent | `P` « tous les écarts sortent » : code 1, puis 2 |
| Le message d'une empreinte différente donne ses deux issues ; aucun message ne propose de réécrire le relevé | `P` « les messages donnent l'issue et ne nomment pas l'écriture » : texte exact |
| La liste sans les tests ni les aides donne les mêmes 84 scripts | `P` « le retrait des tests ne change pas les scripts suivis » |
| Première écriture, second passage, scripts absents nommés | `W` « l'écriture » : relevé exact, vert au contrôle |
| Copie différente non déclarée, dossier ou lien vers un contenu identique, déclaration fausse, script retiré, relevé ignoré par git | `W` « l'écriture refuse » : code 1, relevé inchangé |
| Un argument, hors d'un dépôt git, relevé en place illisible ou mal formé, original introuvable | `W` « l'usage et les pannes sortent en 2 » : relevé inchangé |
| `adaptes` conservé ; première écriture avec cette seule clé | `W` « une adaptation est gardée » |
| L'original d'une adaptation a changé, puis l'adaptation est reprise | `W` « l'original a changé » : dit à chaque passage, puis plus |
| L'original a changé, et la copie est égale à l'ancien, puis au nouveau | `W` « une copie qui n'est plus adaptée » : refusée dans les deux cas |
| Une repose après une version neuve du plugin | `W` « une repose réécrit le relevé » : le contrôle refuse avant, accepte après |
| Lancée d'un sous-dossier, avec un `GIT_DIR` hérité, par un lien symbolique | `W` « la racine est celle du dossier courant » |
| Les originaux : un par script suivi, d'après la table de `scripts/pose-du-socle.mjs` | `W` « chaque script suivi a son original » |
| `FICHIERS_RETIRES` et l'historique | `D` « les scripts retirés sont ceux de l'historique » : un historique incomplet échoue |
| Le bloc du gabarit, et chaque skill qui pose renvoie à la section | `D`, tests existants étendus |
| Le gabarit `gitignore` laisse passer le relevé, le contrat le protège | `scripts/depot.test.mjs`, tests existants étendus |
| Une pose neuve de la chaîne, relevé écrit | `W` « une pose neuve » : `poses-du-plugin.mjs --check` vert sans avertissement |

## Vérification

- `pnpm test` à la racine, aucun banc sauté ni assoupli.
- `node skills/chaine/tickets/references/scripts/docs/poses-du-plugin.mjs`, joué dans `skills/monorepo/socle-monorepo/references/racine/`, ne change plus rien.
- `node scripts/verify/documentation.mjs --base origin/main`, `node scripts/attribution.mjs`, `graphify update .`

## Hors périmètre

- Le retrait des tests, `check:tests-du-projet` et la commande de retrait : ticket 3.
- L'essai sur le dépôt d'essai : ticket 4.
- La comparaison avec toutes les versions publiées : ticket 1.

## Comments

- 2026-12-31 — Relu seul avant le code, deux passages : six bloquants et un doute, tous corrigés dans le ticket — maj-skills:axe-de-relecture, Sonnet.
- 2026-12-31 — Choix pris au code, à juger par l'architecte :
  - **Fichiers hors de la liste** : `README.md` dit de passer un script abandonné à `FICHIERS_RETIRES` ; `socle-monorepo/references/CONTENU.md` ajoute le relevé aux fichiers que le gabarit `gitignore` laisse passer. Sans cela, les deux textes seraient incomplets.
  - **Un script du relevé que le plugin ne pose pas** est refusé par le contrôle.
  - **Les chemins d'une déclaration** : un test doit être un fichier ; `fichiers` admet un dossier. Un lien qui mène hors du projet est refusé.
  - **`changer-de-ci`** renvoie aussi au relevé, parce qu'il change les contrôles posés.
  - **Deux gardes de `scripts/depot.test.mjs`** refusaient de nommer `codeowners.mjs` et `preuves-cas.mjs` ; ils admettent la seule liste `FICHIERS_RETIRES`.
- 2026-12-31 — Relevé par la contre-relecture, sans code dans ce ticket :
  - **`tests` d'une déclaration accepte n'importe quel fichier**, même s'il n'est pas un test. À trancher avec la version majeure du ticket 3.
  - **Une copie `.sh` en CRLF ou sans bit exécutable passe le contrôle** : c'est conforme à `A-35`, qui ne juge que le contenu, fins de ligne ramenées à LF.
- 2026-12-31 — Choix de l'architecte : les étapes d'une base locale restent réglées dans `demarrage.mjs`, et leur activation se déclare sous `adaptes`. `planDemarrage` reçoit la liste des étapes en second paramètre, `ETAPES_ACTIVES` par défaut : `regles.test.mjs` ne dépend plus du réglage du projet. Un banc de `scripts/depot.test.mjs` vérifie que le plugin livre les deux étapes désactivées. Écarté : faire adapter ce test par chaque projet, à refaire à chaque repose.
- 2026-12-31 — Rouge de la CI, corrigé : `formulaire-ci.test.mjs` compare mot pour mot la question « Chemins sensibles » de `socle-chaine-de-production/SKILL.md`, à laquelle ce ticket ajoute `scripts/docs/poses-du-plugin.mjs`. La phrase attendue reçoit ce seul chemin ; la comparaison reste mot pour mot. `socle-chaine-de-production/references/CONTENU.md`, qui donne la même liste, le reçoit aussi.
