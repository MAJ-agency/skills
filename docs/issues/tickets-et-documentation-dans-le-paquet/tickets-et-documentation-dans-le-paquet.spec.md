# Les scripts des tickets et de la documentation dans le paquet des skills

Programme : [`../../programmes/preuves-sans-anchorpost.programme.md`](../../programmes/preuves-sans-anchorpost.programme.md), chantier 5. État : validée par le produit le 2026-12-27 (`P-18`), amendée le 2026-12-31 (`P-24`) : la comparaison des copies et le retrait des tests passent à la spec [`tests-des-scripts-copies`](../tests-des-scripts-copies/tests-des-scripts-copies.spec.md). Préparée à sa demande (`P-17`), sur sa décision `P-5`. Part de `main` (plugin 10.4.2, paquet 0.1.1).

## Le problème

Les skills copient dans chaque projet les scripts qui numérotent, contrôlent et suivent les tickets, et ceux qui contrôlent la documentation. Un correctif n'arrive dans un projet que par une nouvelle copie, faite par une session et relue dans une PR. Les projets ont donc des versions différentes, et certains ont modifié leur copie. Chaque projet copie et rejoue aussi les tests de ces scripts, déjà joués dans ce dépôt.

## Faits établis (2026-12-27)

1. **Le lot.** Vingt-quatre scripts, 6 285 lignes sans leurs tests :
   - skill `tickets`, `scripts/docs/` : `archiver-tickets`, `avancement`, `avancement-regles`, `couts`, `couts-regles`, `ligne-sujet`, `migrer-couts`, `migrer-tickets`, `renvois`, `ticket-libre`, `vagues` ;
   - skill `tickets`, `scripts/verify/` : `cas-criticite`, `coherence-doc`, `tickets`, `tickets-regles` ;
   - skill `documenter`, `scripts/verify/` : `documentation`, `documentation-regles` ;
   - skill `socle-monorepo`, `scripts/docs/` : `identifiants`, `next-id`, `next-id-branches`, `pr-ouvertes` ; `scripts/verify/` : `budget-contexte`, `references-agent`, `references-agent-regles`.
2. **`identifiants.mjs` sert avant toute installation.** Les gardes d'agent (`garde-commandes.mjs`, `garde-fichiers.mjs`) l'importent. Le capitaine l'extrait de la branche de base par `git archive`, avec `scripts/chaine/` (`outils_de_la_base` de `github.sh`, `boucle.sh`, `revue-exigee.mjs`). `contexte-ticket.mjs` et `tests-creux.mjs`, d'autres familles, l'importent aussi.
3. **`documentation-seule.mjs` sert avant l'installation en CI** : `perimetre.mjs`, qui l'importe, tourne avant `pnpm install`.
4. **La racine du projet** est calculée depuis l'emplacement du script (`../..`), ou lue dans `PROJET_RACINE`. Dans `node_modules`, ce calcul serait faux.
5. **Les données du projet** sont à côté des scripts, dans `scripts/verify/` : `tickets-dette.json`, `glossaire-dette.json`, `references-agent-dette.json`, `references-agent-integrees.json`.
6. **L'en-tête des règles.** `tickets.mjs` et `cas-criticite.mjs` le lisent par `double-relecture.mjs`, script du capitaine. Le paquet a déjà `enTeteDeRegle` et `casDeRegle` (`A-7` de [`paquet-des-skills`](../paquet-des-skills/paquet-des-skills.spec.md)), pas `reglesDeLIndex`.
7. **Qui les appelle** : les gabarits de CI (GitHub Actions et CircleCI), les hooks `pre-commit` et `pre-push`, le `package.json` posé, `index-generes.json`, `sujet.sh`, et 39 fiches des skills.
8. **Trois appels se taisent quand le fichier manque.** `fin-de-tour.mjs` retire de `gatesRapides` tout chemin absent. `sujet.sh` ne joue pas le gate `tickets` si `scripts/verify/tickets.mjs` manque au commit. La CI et `pre-commit` sautent `coherence-doc` s'il est absent. Retirer les copies sans changer ces appels supprimerait des contrôles sans que personne le voie.
9. **Les copies des projets**, comparées à tout l'historique du plugin, mise en forme et commentaires de ligne mis à part. Le projet suivi par Anchorpost a modifié un script du lot, sur une ligne (`budget-contexte`). Dans un deuxième projet, sept scripts du lot ne correspondent à aucune version du plugin ; l'un d'eux, `couts`, y écrit une section propre au projet. Dans le dépôt d'essai, aucun.
10. **Ce dépôt** a sa propre copie du contrôle de la documentation (`scripts/verify/`), tenue égale à l'original par `scripts/copies-documenter.test.mjs`.

## Ce qui change, vu par le produit

Un projet reçoit une nouvelle version de ces scripts en changeant le numéro de version du paquet. Il n'en a plus de copie, sauf `identifiants.mjs`, et ne rejoue plus leurs tests. Les contrôles, leurs messages et leurs résultats restent les mêmes ; seule la façon de les lancer change.

## Décisions de conception (architecte)

- **A-18 — Une commande.** Le paquet fournit `maj-scripts <script> [arguments]`, où `<script>` est le nom actuel sans extension : `pnpm exec maj-scripts next-id ADR ALL ARC` remplace `node scripts/docs/next-id.mjs ADR ALL ARC`. Arguments, sorties et codes de retour ne changent pas. Sans argument, elle liste les scripts ; un nom inconnu sort en 2. Un script shell appelle `node_modules/.bin/maj-scripts`, sans passer par pnpm. Raison : le nom retrouvé évite de réapprendre chaque geste. Le nom, proposé par le produit le 2026-12-27, vaut aussi pour les lots suivants et ne se confond pas avec le plugin `maj-skills`. Écarté : une commande par script, qui en ajouterait une vingtaine à chaque projet.
- **A-19 — La racine.** La commande travaille sur la racine git du dossier courant ; `PROJET_RACINE` la remplace, comme aujourd'hui. Hors d'un dépôt git, elle sort en 2 et le dit. Raison : le fait 4 ; un worktree a sa propre racine git.
- **A-20 — La part du projet.** Les quatre fichiers du fait 5 restent où ils sont, au même format. Raison : ils appartiennent au projet, et une mise à jour du paquet ne doit pas les toucher.
- **A-21 — `identifiants.mjs` reste aussi copié.** Le paquet le contient et l'utilise. Le skill `socle-monorepo` continue de le copier jusqu'au passage des scripts de la chaîne dans le paquet, et un test de ce dépôt vérifie que les deux fichiers sont identiques. Raison : le fait 2.
- **A-22 — L'en-tête des règles** (amendée par `A-31`). Les scripts du lot le lisent par le paquet, qui reçoit `reglesDeLIndex`. Un test de ce dépôt vérifie que le paquet et `double-relecture.mjs` lisent pareil. Raison : le fait 6, et la même voie que `A-7`.
- **A-23 — Aucun contrôle perdu en silence.** Chaque appel du fait 7 passe à la commande. Une entrée de `gatesRapides` peut être un chemin de script ou une commande `maj-scripts` ; `fin-de-tour.mjs` dit celle qu'il ne peut pas lancer. `sujet.sh` et la CI ne sautent plus un contrôle parce que la copie manque : ils le lancent par le paquet, et refusent en donnant la commande d'installation si le paquet manque. Le `pre-commit` affiche une ligne et laisse passer, puisque la CI rejoue le contrôle. Pendant la transition, un projet qui a encore ses copies les joue comme avant. Raison : le fait 8.
- **A-24 — Les tests restent ici** (amendée le 2026-12-31 par `A-34` de [`tests-des-scripts-copies`](../tests-des-scripts-copies/tests-des-scripts-copies.spec.md), qui les retire des projets). Les tests des scripts du lot sont joués dans ce dépôt seulement et quittent les projets, celui d'`identifiants.mjs` compris. Raison : un projet ne modifie pas ces scripts, il n'a pas à les tester.
- **A-25 — Une copie modifiée ne se perd pas** (la commande : `A-41` de [`tests-des-scripts-copies`](../tests-des-scripts-copies/tests-des-scripts-copies.spec.md)). Avant de supprimer les copies, une commande les compare aux versions publiées par le plugin et liste celles qui diffèrent. Pour chacune, l'architecte du projet choisit : porter la modification dans le paquet si elle sert à tous, la garder dans un script du projet sous un autre nom, ou l'abandonner. Aucune option propre à un projet n'entre dans le paquet. Raison : le fait 9.
- **A-26 — Les versions.** Le contenu part dans une version mineure du paquet, celle du ticket 2. Le plugin passe ensuite au paquet dans une version majeure, qui nomme la version minimale exigée. Entre les deux, le plugin et le paquet portent les mêmes scripts, sous la garde de `A-27`. Raison : un projet qui repose les skills doit agir, une majeure le lui dit.
- **A-27 — Des copies identiques jusqu'à la bascule** (2026-12-27, à l'écriture du ticket 1 ; une exception, `A-32`). Le paquet reprend les scripts sans changer un octet, sous la même arborescence `scripts/docs/` et `scripts/verify/`, et un test de ce dépôt vérifie l'égalité. `maj-scripts` leur donne la racine par `PROJET_RACINE`. Leurs messages d'usage passent à `maj-scripts` au ticket 3, qui publie une version du paquet. Raison : un essai du 2026-12-27 rend depuis `node_modules` les mêmes sorties sans toucher au code ; une réécriture ajouterait un risque et une seconde version à comparer.
- **A-30 — La commande suit l'emplacement du paquet** (2026-12-28). Là où `A-18` et `A-23` nomment `node_modules/.bin/maj-scripts`, un script de la chaîne le cherche dans le dossier de `A-29` (spec [`paquet-des-skills`](../paquet-des-skills/paquet-des-skills.spec.md)) quand le projet en a un. Le ticket 3 le code. Raison : le même projet doit pouvoir passer aux scripts du paquet.
- **A-31 — Le lecteur d'en-têtes reste celui du projet** (2026-12-30, à l'écriture du ticket 2 ; amende `A-22`). Le paquet reçoit `reglesDeLIndex` et le test de parité, mais `tickets` et `cas-criticite` lisent l'en-tête par `double-relecture.mjs` du projet tant que le capitaine le lit par ce script. Raison : `tickets` vérifie que le capitaine saura lire chaque règle ; avec le lecteur du paquet, il accepterait une règle qu'un `double-relecture.mjs` plus ancien refuse.
- **A-32 — Un module propre au paquet** (2026-12-30, à l'écriture du ticket 2 ; exception à `A-27`). Dans le paquet, `scripts/docs/paquet-des-skills.mjs` n'est pas la copie de celui du plugin : il sert à `tickets.mjs`, resté identique, le calcul du paquet et la grille du projet. Raison : un essai du 2026-12-30 montre qu'avec la copie telle quelle, la grille du projet est ignorée sans que rien le dise.
- **A-33 — La comparaison des copies** (2026-12-30, à l'écriture du ticket 5 ; précise `A-25`). Remplacée le 2026-12-31 par `A-41` de la spec [`tests-des-scripts-copies`](../tests-des-scripts-copies/tests-des-scripts-copies.spec.md) (`P-24`). ~~La commande est `maj-scripts comparer-copies` ; elle ne modifie rien. Le paquet livre les empreintes des versions du plugin, tirées de l'historique de `main`. Une copie est conforme si son contenu est à l'octet, fins de ligne mises à part, celui d'une version du plugin. Si seule la suite de ses lexèmes, sans la mise en forme, les commentaires, les parenthèses ni les points-virgules, est celle d'une version, elle est à vérifier contre cette version. Raison : un projet n'a pas l'historique du plugin ; une copie posée est exclue de Prettier, donc identique à l'octet dans le cas ordinaire, et seule cette égalité permet de la supprimer sans la relire.~~

## Les tickets prévus

1. **La commande et le suivi** : `maj-scripts`, la racine, `identifiants` et les scripts de numérotation, de réservation, d'avancement, de coûts, de renvois et d'archivage (`A-18` à `A-21`).
2. **Les contrôles** : `tickets`, `cas-criticite`, `coherence-doc`, `documentation`, `budget-contexte`, `references-agent`, puis la publication du paquet (`A-20`, `A-22`, `A-26`, `A-31`, `A-32`). Il attend le ticket 1.
3. **Le plugin passe au paquet** : les messages d'usage, le chemin encodé de `migrer-tickets` (ticket 1, décision 9) et une nouvelle publication du paquet (`A-27`), les appels du fait 7, `fin-de-tour.mjs`, la recette de repose, les notes de version ; ce dépôt joue le contrôle de la documentation par le paquet et retire sa copie (`A-23`, `A-24`, `A-26`). Il attend le ticket 2, le [ticket 3](../tests-des-scripts-copies/issues/3-le-retrait-des-tests-des-projets.issue.md) de `tests-des-scripts-copies` (`A-44` de cette spec), et les PR du programme sur la stratégie de CI qui modifient le contrat `chaine.json` et la CI posée.
4. **L'essai** : le dépôt d'essai de la chaîne passe au paquet ; un ticket y est réservé, contrôlé, puis fusionné par un capitaine. Il attend le ticket 3.
5. ~~**La comparaison des copies**~~ : remplacé le 2026-12-31 par le ticket 1 de `tests-des-scripts-copies` (`A-41`).

Le ticket 2 s'est lancé sans attendre le compte rendu de l'installation du paquet dans un premier projet (`P-23`). Les tickets 3 et 4 ne se lancent pas avant ce compte rendu (`P-17`, amendée par `P-20` puis `P-23`), qui peut amender cette spec. Le passage de chaque projet se fait ensuite par son architecte.

## Questions au produit

- ~~**Q-2** — Que devient un projet dont l'équipe n'a pas accès aux paquets privés de l'organisation (`P-6`), quand les skills ne copient plus ces scripts ?~~ Tranchée le 2026-12-27 (`P-18`) : il reste à la dernière version du plugin qui les copie, ou reçoit son propre kit ; le plugin ne maintient pas deux façons de faire.

## Hors périmètre

- `documentation-seule.mjs` (fait 3) et `poses-du-plugin.mjs`, qui tient la liste des dossiers copiés : avec les scripts de la chaîne.
- Le hook `garde-documentation.mjs`, le capitaine, les sujets et les autres gardes d'agent : le lot des scripts de la chaîne.
- Les contrôles des tests et du dépôt : le lot suivant.
- Tout changement de ce que les contrôles acceptent ou refusent.
