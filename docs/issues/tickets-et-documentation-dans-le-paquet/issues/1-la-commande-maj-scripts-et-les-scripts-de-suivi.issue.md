# La commande `maj-scripts` et les scripts de suivi dans le paquet

Status: Fait — PR #403
Type: task
Label: contre-revue
Modèle: sonnet — seize copies à l'octet près, une commande courte et ses tests ; aucun comportement de script à changer.
Blocked by: —
Dépendances: aucune nouvelle — le paquet n'a toujours aucune dépendance (`A-5`), les bancs n'emploient que `node:` et `git`
Fichiers chauds: `paquet/package.json`, `paquet/index.test.mjs`, `paquet/maj-scripts.mjs`, `paquet/maj-scripts.test.mjs`, `paquet/scripts/**`, `scripts/copies-du-paquet.test.mjs`, `scripts/bancs-lisent.json`, `docs/issues/tickets-et-documentation-dans-le-paquet/issues/1-la-commande-maj-scripts-et-les-scripts-de-suivi.issue.md`

Spec : [`../tickets-et-documentation-dans-le-paquet.spec.md`](../tickets-et-documentation-dans-le-paquet.spec.md), validée (`P-18`) : faits 1, 2 et 4, `A-18` à `A-21`, `A-26`, `A-27`, ticket prévu 1. Programme : carte `docs/programmes/preuves-sans-anchorpost.programme.md`, chantier 5. Part de `main`, le paquet `0.1.2` publié.

## Le besoin

Le paquet `@maj-agency/skills` ne porte que le calcul des preuves. Ce ticket y ajoute les scripts de numérotation, de réservation, d'avancement, de coûts, de renvois et d'archivage, et la commande `maj-scripts` qui les lance. Il ne publie rien : la publication est au ticket 2. Le plugin ne change pas : le ticket 3 le fait passer au paquet.

## Où

- `paquet/scripts/docs/` (à créer) — copies de `skills/monorepo/socle-monorepo/references/scripts/docs/` : `identifiants.mjs`, `next-id.mjs`, `next-id-branches.mjs`, `pr-ouvertes.mjs` ; et de `skills/chaine/tickets/references/scripts/docs/` : `archiver-tickets.mjs`, `avancement.mjs`, `avancement-regles.mjs`, `couts.mjs`, `couts-regles.mjs`, `ligne-sujet.mjs`, `migrer-couts.mjs`, `migrer-tickets.mjs`, `renvois.mjs`, `ticket-libre.mjs`, `vagues.mjs`.
- `paquet/scripts/verify/tickets-regles.mjs` (à créer) — copie de `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, que `renvois.mjs` importe.
- `paquet/maj-scripts.mjs`, `paquet/maj-scripts.test.mjs`, `scripts/copies-du-paquet.test.mjs` — à créer.
- `paquet/package.json`, `paquet/index.test.mjs`, `scripts/bancs-lisent.json` — modifiés.
- Modèles : `paquet/maj-preuves.mjs` pour la commande, `scripts/copies-documenter.test.mjs` pour le banc d'égalité, `scripts/points-d-entree.test.mjs` pour les chemins à espace, à accent et par lien symbolique.

## Ce que la session porte

- **Une PR**, le code, les bancs et le `Status:` final. La livraison suit le prompt de lancement (`Label: contre-revue`).
- **Le plugin ne change pas.** Aucun fichier sous `skills/` n'est modifié, ni `.claude-plugin/plugin.json`, ni `NOTES-DE-VERSION.md`.
- **Chemins sensibles.** Ce dépôt n'a pas de contrat `.claude/chaine.json` : pas de ligne `Sensibles:`.

## Décisions

Chaque décision est tranchée ; la session ne les rouvre pas. Un doute qui reste est une question à l'architecte, posée avant le code.

1. **Les copies** (`A-27`). Les seize fichiers de `## Où` sont copiés sans changer un octet, sous la même arborescence que dans un projet : `scripts/docs/` et `scripts/verify/`. Leurs imports relatifs marchent donc tels quels. Leurs messages d'usage nomment encore `node scripts/docs/…` : le ticket 3 les corrige, quand le paquet devient la seule source.
2. **`paquet/package.json`** gagne `"maj-scripts": "./maj-scripts.mjs"` dans `bin`, après `maj-preuves`, et `"maj-scripts.mjs"` puis `"scripts"` à la fin de `files`. Rien d'autre ne change : ni `version` (le ticket 2 la change), ni `exports`. `paquet/index.mjs` ne change pas.
3. **`paquet/maj-scripts.mjs`** commence par `#!/usr/bin/env node`, son mode est `755` dans git, et il n'importe que des modules `node:`.
4. **Les scripts lancés** sont neuf, une liste écrite dans la commande, chacun avec son dossier : `archiver-tickets`, `avancement`, `couts`, `migrer-couts`, `migrer-tickets`, `next-id`, `renvois`, `ticket-libre`, `vagues`, tous dans `docs`. Les sept autres fichiers sont des modules : leur nom est un nom inconnu.
5. **Sans argument**, la commande écrit sur la sortie standard `usage, depuis le projet : maj-scripts <script> [arguments]`, puis un nom par ligne, précédé de deux espaces, dans l'ordre alphabétique, et sort en 0.
6. **Un nom inconnu** (module, `--help`, nom avec `.mjs`, chemin, chaîne vide) : `maj-scripts : script inconnu « <nom> »`, puis les lignes de la décision 5, le tout sur la sortie d'erreur, sortie 2. Le nom n'est comparé qu'à la liste ; il ne sert jamais à construire un chemin.
7. **La racine** (`A-19`). `PROJET_RACINE`, si elle est définie et non vide, passe telle quelle. Sinon, c'est la sortie de `git rev-parse --show-toplevel` jouée dans le dossier courant, sans son dernier saut de ligne. Si git échoue ou manque : `maj-scripts : aucun dépôt git ici (<dossier courant>)` sur la sortie d'erreur, sortie 2. L'ordre : le nom d'abord, la racine ensuite.
8. **Le lancement.** Le script est lancé par `spawnSync(process.execPath, …)`, son chemin calculé depuis `import.meta.url`, avec les arguments reçus tels quels, les trois flux hérités, le dossier courant inchangé, et `PROJET_RACINE` posée à la racine de la décision 7 dans son environnement. La commande sort au code du script. Un script arrêté par un signal : 128 plus le numéro du signal. Un lancement impossible : le message de l'erreur, préfixé `maj-scripts : `, sortie 2.
9. **Les scripts qui ne lisent pas `PROJET_RACINE`** gardent leur comportement : `couts`, `vagues` et `migrer-couts` cherchent eux-mêmes la racine git ; `archiver-tickets`, `avancement`, `migrer-tickets`, `renvois` et `ticket-libre` travaillent dans le dossier courant, comme aujourd'hui. Une limite connue reste : `migrer-tickets` sans numéro donné lance `next-id.mjs` par un chemin encodé, et échoue si le paquet est installé sous un dossier à espace ou à accent. Le plugin a la même limite ; elle se corrige au ticket 3, pas ici (décision 1).
10. **Le banc d'égalité**, `scripts/copies-du-paquet.test.mjs` : chaque fichier de `paquet/scripts/docs/` et de `paquet/scripts/verify/` est égal, octet à octet, à son original ; la liste des fichiers présents est exactement celle de `## Où`. Son message dit quoi recopier. Il vaut pour `identifiants.mjs` après le ticket 3 (`A-21`).
11. **Les tests des scripts** restent dans leurs skills et y sont joués, inchangés : les copies étant identiques, ils valent pour elles.
12. **`scripts/bancs-lisent.json`** déclare les deux bancs neufs, `"lit": []`.

## Surfaces

| Surface                                                   | Preuve                                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Les seize copies et leur liste, décisions 1 et 10         | `scripts/copies-du-paquet.test.mjs` : égalité à l'octet, un test par dossier ; la liste exacte                                                                                                                                                                                                      |
| `package.json`, décision 2                                | `paquet/index.test.mjs` : chaque clé à sa valeur exacte ; `version` et `index.mjs` inchangés                                                                                                                                                                                                        |
| L'archive porte la commande et les scripts, décision 2    | `paquet/maj-scripts.test.mjs`, « l'archive » : `npm pack --json --dry-run` dans `paquet/` ; la liste de ses fichiers porte `maj-scripts.mjs` et les seize copies, et aucun `*.test.mjs`                                                                                                             |
| Première ligne, mode et imports, décision 3               | même banc : la première ligne, le mode `100755` lu par `git ls-files -s`, aucun import hors de `node:`                                                                                                                                                                                              |
| Sans argument, décision 5                                 | même banc : la sortie exacte, sortie d'erreur vide, code 0                                                                                                                                                                                                                                          |
| Un nom inconnu, décisions 4 et 6                          | même banc : `identifiants`, `tickets-regles`, `--help`, `next-id.mjs`, `../maj-preuves`, `constructor` et la chaîne vide ; message exact, code 2, sortie standard vide                                                                                                                              |
| La racine depuis un sous-dossier, décision 7              | même banc, dépôt jouet : `next-id ADR ALL ARC` lancé depuis `docs/` et depuis la racine rend la même sortie                                                                                                                                                                                         |
| La racine d'un worktree, décision 7                       | même banc : un worktree dont `docs/adr/` a une ADR de plus que le dépôt principal rend le numéro suivant du worktree                                                                                                                                                                                |
| `PROJET_RACINE` donnée, décision 7                        | même banc : lancé hors d'un dépôt git, `PROJET_RACINE` au dépôt jouet, `next-id` rend le numéro du dépôt jouet ; vide, elle est ignorée                                                                                                                                                             |
| Hors d'un dépôt git et sans git, décision 7               | même banc : message exact, code 2 ; un `PATH` sans git rend le même message ; un nom inconnu hors d'un dépôt rend le message de la décision 6                                                                                                                                                       |
| Même rendu que le script du plugin, décisions 8 et 9      | même banc, dépôt jouet posé comme un projet : pour chacun des neuf scripts, un appel ; sortie standard, sortie d'erreur et code égaux à ceux de `node scripts/docs/<script>.mjs`. Un appel en succès au moins pour `next-id`, `avancement`, `vagues`, `couts`, `ticket-libre` et `archiver-tickets` |
| Un code autre que 0 et 2, décision 8                      | même banc : `couts --verify` avec un index périmé, code 1                                                                                                                                                                                                                                           |
| Les arguments et l'entrée tels quels, décision 8          | même banc : une copie de `paquet/` où `next-id.mjs` est remplacé par un témoin, qui écrit ses arguments en JSON, son dossier courant et son entrée standard ; un argument à espaces, un vide, un `--` et un accent arrivent inchangés                                                               |
| Un script arrêté par un signal, décision 8                | même banc, même copie : un témoin qui s'arrête par `SIGTERM` rend 143                                                                                                                                                                                                                               |
| Un lancement impossible, décision 8                       | même banc : la commande lancée par `node --import <module>`, un module du banc qui remplace `process.execPath` par un chemin introuvable ; la sortie d'erreur commence par `maj-scripts : ` et nomme ce chemin, code 2                                                                              |
| Le chemin d'installation du paquet, décision 8            | même banc : `paquet/` copié sous un dossier à espace, puis sous un dossier à accent, et la commande lancée par un lien symbolique vers elle, comme le fait `node_modules/.bin` ; dans les trois cas, `next-id ADR ALL ARC` sur le dépôt jouet rend la sortie attendue, code 0                       |
| Le dossier courant à espace ou à accent, décisions 7 et 8 | même banc : un dépôt jouet sous un dossier à espace et à accent ; `next-id ADR ALL ARC` rend la sortie attendue, code 0                                                                                                                                                                             |
| Les bancs déclarés, décision 12                           | `scripts/bancs.test.mjs`, inchangé                                                                                                                                                                                                                                                                  |
| Le plugin inchangé, décision 11                           | sans test : le diff ne touche aucun fichier sous `skills/` ; la contre-revue le lit                                                                                                                                                                                                                 |

## Vérification

- `node --test paquet/*.test.mjs scripts/copies-du-paquet.test.mjs scripts/bancs.test.mjs scripts/publier-paquet.test.mjs`, puis `pnpm test` à la racine (tous les bancs, aucun sauté ni assoupli).
- `pnpm install --frozen-lockfile`, `pnpm-lock.yaml` inchangé.
- `node scripts/verify/documentation.mjs --base origin/main` et `node scripts/attribution.mjs`.
- `graphify update .`

## Hors périmètre

- Les contrôles (`tickets`, `cas-criticite`, `coherence-doc`, `documentation`, `budget-contexte`, `references-agent`) et leur publication : ticket 2. La comparaison des copies des projets : ticket 5.
- Les messages d'usage, le plugin, la CI et les hooks : ticket 3.

## Comments

- 2026-12-27 — Relu seul avant le code, premier passage : deux bloquants, corrigés (le lancement impossible sans test ; le chemin d'installation à deux lectures) — maj-skills:axe-de-relecture, Sonnet.
- 2026-12-27 — Relu seul avant le code, second passage : aucun bloquant (0 écarté, 0 doute répondu) — maj-skills:axe-de-relecture, Sonnet. Lancement en attente du compte rendu du premier projet (`P-17`).
- 2026-12-30 — Le produit a levé, pour ce seul ticket, l'attente du compte rendu du premier projet (`P-17`) ; la carte du programme la consigne dans une PR à part.
- 2026-12-30 — `main` et le registre sont en `0.1.2`, non `0.1.1` comme le ticket l'écrivait : la mention est corrigée, la version ne change pas (décision 2).
- 2026-12-30 — Choix des bancs : `paquet/maj-scripts.test.mjs` importe `environnement-de-banc.mjs` du skill `socle-monorepo` (modules `node:` seuls) et pose un faux `gh` qui ne liste aucune PR, pour ne rien lire sur le réseau. `migrer-couts`, `migrer-tickets` et `renvois` sont comparés au script du plugin sans exiger de succès.
