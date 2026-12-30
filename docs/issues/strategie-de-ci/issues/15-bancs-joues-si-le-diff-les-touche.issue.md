# Les tests des scripts installés ne jouent que si le diff les touche

Status: Fait — PR MAJ-agency/skills#409
Type: task
Modèle: opus — une décision de ne pas vérifier, commune au pre-push et aux deux CI ; une liste trop courte laisse passer un script cassé.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: sous `skills/monorepo/documentation-seule/` : `references/scripts/verify/documentation-seule.mjs` et son test, `references/scripts/verify/jouer-les-bancs.mjs` (nouveau), son témoin `jouer-les-bancs-temoin.cjs` (nouveau) et leur test, `references/chemins-documentation.json`, `references/documentation-seule.md`, `references/CONTENU.md`, `SKILL.md` ; sous `skills/monorepo/socle-monorepo/references/` : `racine/scripts/check.mjs` (en-tête), `CONTENU.md` ; sous `skills/chaine/socle-chaine-de-production/` : `references/ci/ci.yml`, `references/circleci/config.yml`, `references/scripts/ci/perimetre.mjs` et son test, `references/scripts/ci/comparer-fusion.mjs` (en-tête), `references/rules/perimetre-ci.md`, l'ADR gabarit `ci-sur-circleci`, `SKILL.md` ; sous `skills/chaine/tickets/` : `SKILL.md`, `references/scripts/docs/poses-du-plugin.mjs`, `references/scripts/verify/tickets.mjs` ; `scripts/pose-du-socle.mjs`, `scripts/check-doc-seule.test.mjs`, `scripts/references-posees.test.mjs`, `scripts/poses.test.mjs`, `scripts/depot.test.mjs`, `scripts/bancs-lisent.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règles 5 et 7 ; A-29, A-31).

« Les bancs », dans ce ticket : les tests que joue `check:bancs` dans un projet.

## Le besoin

Sur le dépôt d'essai, neuf et sans application, sous GitHub Actions, le job `qualite` a duré 2 175 secondes le 2026-12-29. Les bancs en ont pris 2 157, pour 1 752 tests. Ils jouent sur toute PR qui touche du code, et à chaque push local, même quand aucun script installé ne change.

## Ce que les bancs lisent

Relevé le 2026-12-30 sur une copie du projet du dépôt d'essai, par `strace`, qui note chaque ouverture ou test d'existence de fichier de chaque banc et des processus qu'il lance. Hors de `scripts/`, les bancs touchent :

| Chemin du projet | Lu par |
| --- | --- |
| `.claude/chaine.json` | les hooks d'agent, `tickets.mjs`, `settings-json.mjs`, `chemins-sensibles.mjs`, chargés par leurs bancs |
| `.github/workflows/` | `actions-durcie.test.mjs` |
| `.husky/pre-push` | `sujet-clore.test.mjs` |
| `commitlint.config.mjs` | `fusionner.test.mjs` |
| `package.json`, `node_modules/@maj-agency/skills` | les bancs qui résolvent le paquet des skills |
| la liste des dossiers de la racine, et leur `package.json` | `tickets-gate.test.mjs`, par `tickets.mjs`, qui prépare à chaque passage la commande d'installation du paquet des skills (`paquet-des-skills.mjs`) |
| `.gitattributes` | git, lancé par les bancs du capitaine |
| `.git/` | git, lancé par `revue-exigee.test.mjs` ; jamais dans un diff |

Aucun banc ne lit `docs/` ni un `.md` du projet : les autres lectures sont dans des dépôts jouets, créés dans un dossier temporaire. `"lit": []` reste donc vrai pour `check:bancs`. Le relevé porte sur un projet sous GitHub Actions ; `.circleci/` n'y existe pas. Un seul banc sur 78 n'a pas fini sous `strace` : `une-sous-pr-a-la-fois.test.mjs`, arrêté à 1 500 secondes. Une ébauche du témoin du point 7 a ensuite joué les 78 bancs jusqu'au bout avec la liste du point 1, sans `.circleci/` : 1 752 tests verts, et aucun fichier lu hors de la liste. Le seul dossier listé hors de la liste est la racine.

## Ce qui est à faire

1. **La déclaration.** Dans `scripts/chemins-documentation.json`, une entrée de `controles` accepte une clé facultative, `horsDocumentation` : la liste des chemins, hors documentation, que le contrôle lit. Sa forme est celle de `lit`. Seul `check:bancs` peut la porter ; `check:documentation-seule` la refuse sur une autre entrée, et la refuse vide ou mal formée. À l'exécution, une clé vide compte comme mal formée, et ne change rien aux autres étapes : seul `check:bancs` joue alors toujours, documentation seule comprise. Valeur posée pour `check:bancs`, sous les deux CI :

   ```json
   ["scripts/", ".github/", ".circleci/", ".husky/", ".claude/chaine.json", ".gitattributes", "commitlint.config.mjs", "package.json", "pnpm-lock.yaml", "*/package.json", "*/pnpm-lock.yaml", ".nvmrc"]
   ```

   Les `pnpm-lock.yaml` et `.nvmrc` ne sont pas lus par les bancs : ils fixent la version du paquet des skills et celle de Node, qui changent leur résultat. `*/` couvre un projet qui installe le paquet dans un dossier à part de la racine (`paquet.dossier` de `.claude/chaine.json`).
2. **La décision** est une fonction du module `documentation-seule.mjs`, et de lui seul. La commande `check:bancs` l'applique elle-même avant de lancer un test (point 7) : la réponse est la même dans `pnpm check`, au pre-push, et dans un projet qui joue `check:bancs` dans un job de CI à part. Les bancs jouent si au moins une de ces conditions est vraie, et sont sautés si aucune ne l'est :
   - `CHECK_BASE` est absente ou vide ;
   - `CHECK_BASE` ne désigne aucun commit du clone, ou le diff depuis cette base est vide ou illisible. Cette décision ne se replie sur aucune autre base ;
   - `CHECK_BASE` est `origin/main` ou `origin/staging`, et le diff n'est pas de documentation seule ;
   - une branche à juger (fonction `branches`) est `develop`, `main`, `staging`, `sujet/…` ou `livraison/…`. `staging` ne compte que dans cette décision : `BRANCHES_TOUT`, qui vaut pour toutes les étapes, ne change pas ;
   - `scripts/ci/perimetre.mjs` existe et ne contient pas la ligne `export const BANCS_SI_TOUCHES = true;`. Ce ticket l'ajoute au gabarit : elle annonce que le point 6 est en place. Le fichier est lu comme du texte, jamais importé, car il importe lui-même ce module ;
   - le module est absent, illisible (une erreur de syntaxe) ou sans cette fonction : un module d'avant ce ticket compte comme absent ;
   - la liste est absente ou illisible, ou `check:bancs` n'a pas de `horsDocumentation`, ou l'a mal formée ;
   - un fichier du diff est couvert par `horsDocumentation` ou par `lit` de `check:bancs`. Un fichier renommé compte pour ses deux chemins.
3. **`check.mjs` ne change pas**, hors son en-tête : il lance l'étape `check:bancs` comme aujourd'hui, et la commande décide. Sur un diff de documentation seule, il continue de choisir les étapes lui-même, comme aujourd'hui, sur `staging` aussi ; la seule différence est la clé mal formée du point 1, qui fait jouer `check:bancs`. Sautés, les bancs sortent en 0, sans lancer de test. Le journal dit dans tous les cas s'ils jouent ou sont sautés, et pourquoi, avec la base et, s'il y en a un, le fichier qui les fait jouer.
4. **Le pre-push** ne change pas : il exporte déjà `CHECK_BASE`. `documentation-seule.mjs --base` rend toujours `*` pour un diff qui n'est pas de documentation seule, et les autres contrôles du hook jouent comme aujourd'hui.
5. **Les deux CI.** Le job qui joue `check:bancs`, `qualite` dans les gabarits, pose `CHECK_BASE=origin/<base>` sur toute PR (`evenement` à `pr` dans le périmètre), et plus seulement pour la documentation seule. Sur un push, et dans un pipeline lancé à la main sur `develop`, `main` ou `staging`, il ne la pose pas : tout joue. Les gabarits gardent `check:bancs` dans `qualite`. `perimetre-ci.md` dit qu'un projet qui le joue dans un job à part y pose `CHECK_BASE` de la même façon ; sans elle, ce job joue tout.
6. **Après une fusion** (A-31). `jobArrete`, dans `perimetre.mjs`, rend aussi vrai quand la décision du point 2, prise sur le même diff avec `origin/<branche poussée>` pour base et sans nom de branche, saute les bancs. Si ce calcul lève une erreur, le contrôle est complet, comme aujourd'hui.
7. **La commande, et la liste qui reste complète.** `check:bancs` devient `node scripts/verify/jouer-les-bancs.mjs`, suivi des mêmes motifs de fichiers. Le script prend la décision du point 2 ; module absent, illisible ou sans la fonction, il joue tout, sans témoin.
   - Quand les bancs jouent, il lance `node --test` sur ces fichiers, avec un témoin préchargé par `NODE_OPTIONS` dans chaque processus Node, enfants compris. Le témoin note chaque fichier existant du projet que Node lit, copie, importe ou dont il teste l'existence, et chaque dossier qu'il liste. Un test d'existence sur un dossier ne compte pas. `.git/` et tout dossier `node_modules/` sont écartés.
   - Une fois les tests finis, il sort en 1 si un chemin noté n'est pas déclaré, même si tous les tests sont verts. Un fichier de documentation doit être couvert par `lit`, tout autre par `horsDocumentation`. Un dossier listé doit être sous un dossier déclaré, ou être ce dossier : être le parent d'un chemin déclaré ne suffit pas, et la racine est donc toujours refusée. Le message nomme le fichier ou le dossier lu, le script qui le lit et la clé à compléter.
   - `tickets.mjs` ne prépare plus la commande d'installation que si le paquet manque : sans cela, `tickets-gate.test.mjs` liste la racine et le témoin le refuse. Ses messages ne changent pas.
   - Un test rouge garde sa sortie et son code. Si `check:bancs` n'a pas de `horsDocumentation` valide, les tests jouent sans témoin : le point 2 les fait alors toujours jouer.
   - Ajouter ou changer un banc touche `scripts/` : le témoin joue donc sur la PR qui ajoute une lecture.
   - Limite acceptée : une lecture faite par git ou par un script shell n'est pas vue par le témoin. L'en-tête du script le dit. Le relevé ci-dessus n'en montre que deux : `.gitattributes`, déclaré, et `.git/`.
8. **La pose et les textes.** `pose-du-socle.mjs`, `tickets/SKILL.md` et `socle-chaine-de-production/SKILL.md` posent la commande et la déclaration. Dans `pose-du-socle.mjs`, la valeur du point 1 est écrite une seule fois, dans une fonction exportée qui remplit l'entrée `check:bancs` de `scripts/chemins-documentation.json`. `poserLaChaineSeule` l'appelle là où elle déclare aujourd'hui `['check:bancs', []]`. `poserLeSocle` et la pose de `scripts/poses.test.mjs`, qui n'écrivent pas cette entrée, l'appellent aussi, et y copient d'abord le gabarit de la liste s'il manque. La fiche `documentation-seule.md` dit comment compléter `horsDocumentation`. `perimetre-ci.md` et l'ADR gabarit disent le nouveau comportement. Les deux fichiers neufs entrent dans `FICHIERS_POSES`.
9. **La version** : la mineure suivante de `main`, avec sa note. La note dit à un projet de reposer dans la même PR le module, la déclaration, la commande `check:bancs`, sa CI et `perimetre.mjs`. Une repose partielle ne saute rien à tort : sans la clé, sans `CHECK_BASE` avec l'ancienne commande ou avec l'ancien `perimetre.mjs`, les bancs jouent. Elle dit aussi à un projet qui joue `check:bancs` dans un job à part d'y poser `CHECK_BASE`.

## Tests attendus

| Comportement | Preuve |
| --- | --- |
| `pnpm check:bancs` lancé seul, avec `CHECK_BASE=origin/develop` : un diff qui ne touche que `apps/` ne lance aucun test et sort en 0 ; le journal dit la base et la raison | test de `jouer-les-bancs.mjs`, dans un dépôt jouet dont les bancs notent leur passage |
| Le même diff, par `pnpm check` : même réponse, et toutes les autres étapes jouent | `scripts/check-doc-seule.test.mjs`, dont le faux `pnpm` lance le vrai script pour `check:bancs` |
| Un diff mêlé de `docs/` et d'`apps/` saute les bancs | test de `jouer-les-bancs.mjs` |
| Un diff de documentation seule saute les bancs, vers `develop` et vers `main`, par `pnpm check:bancs` seul | même test |
| Par `pnpm check`, un diff de documentation seule joue les mêmes étapes qu'avant | les tests actuels de `scripts/check-doc-seule.test.mjs` |
| Un fichier du diff sous chacun des douze chemins du point 1, un cas par chemin : les bancs jouent, et le journal nomme le fichier | test de `jouer-les-bancs.mjs` |
| Un script de `scripts/` déplacé sous `apps/` : les bancs jouent | même test |
| Un chemin couvert par `lit` de `check:bancs`, dans un diff mêlé : les bancs jouent | `documentation-seule.test.mjs` |
| Doute, un cas chacun, sur un diff qui ne touche qu'`apps/` : `CHECK_BASE` absente ; vide ; inconnue du clone alors qu'`origin/develop` existe ; sans ancêtre commun avec la branche ; `origin/main` ; `origin/staging` ; module absent ; module illisible, par une erreur de syntaxe ; module présent sans la fonction de décision ; liste absente ; liste illisible ; clé absente ; clé vide ; clé mal formée ; `perimetre.mjs` présent sans sa ligne. Les bancs jouent, et le journal dit la raison | test de `jouer-les-bancs.mjs` |
| `perimetre.mjs` absent, comme dans un dépôt sans la chaîne, ou présent avec sa ligne : un diff d'`apps/` saute les bancs | même test |
| Le `perimetre.mjs` du gabarit porte la ligne `export const BANCS_SI_TOUCHES = true;` | `perimetre.test.mjs` |
| Un diff vide : les bancs jouent | même test que les cas de doute |
| Sur `develop`, `main`, `staging`, `sujet/x` et `livraison/x`, un cas chacun : les bancs jouent | `documentation-seule.test.mjs` |
| Sur `staging`, un diff de documentation seule : `pnpm check` joue les mêmes étapes qu'avant et saute `check:bancs` ; `pnpm check:bancs` lancé seul joue les bancs | `scripts/check-doc-seule.test.mjs` pour le premier, test de `jouer-les-bancs.mjs` pour le second |
| `horsDocumentation` mal formée sur un diff de documentation seule : `pnpm check` filtre les autres étapes comme avant, et joue `check:bancs`, dont les tests jouent | `scripts/check-doc-seule.test.mjs` |
| Le vrai hook pre-push : un diff d'`apps/` saute les bancs et joue la couverture du diff ; un diff de `scripts/` les joue ; sans aucune base, ils jouent | `scripts/check-doc-seule.test.mjs` |
| `check:documentation-seule` refuse `horsDocumentation` sur une autre entrée, vide, ou mal formée, et nomme l'entrée | `documentation-seule.test.mjs` |
| Dans les deux gabarits de CI, la commande de `qualite`, jouée avec un périmètre factice, pose `CHECK_BASE` sur une PR de code et sur une PR de documentation, et ne la pose pas sur un push | `scripts/depot.test.mjs` |
| `jobArrete` : vers `develop`, vrai pour un diff d'`apps/api/` seul (`test-db` a joué, les bancs non), faux pour un diff d'`apps/api/` et de `scripts/chaine/` ; vers `main` et `staging`, faux pour un diff d'`apps/api/` ; vrai, comme aujourd'hui, pour la documentation seule | `perimetre.test.mjs` |
| Le calcul de la décision des bancs lève une erreur dans `jobArrete` : contrôle complet, sous les deux CI, commit précédent vert compris | `perimetre.test.mjs` |
| Après une fusion d'une PR d'`apps/api/` dans `develop`, sous les deux CI : commit précédent rouge, contrôle complet ; vert, arrêt | `perimetre.test.mjs`, avec la vraie comparaison et une API injectée |
| Le témoin refuse un banc vert qui lit un fichier non déclaré, par lecture, par test d'existence, par copie, par import, par liste d'un dossier, et depuis un processus Node enfant ; un cas chacun, le message nomme le fichier, le script et la clé | test de `jouer-les-bancs.mjs` |
| Le témoin refuse la liste de la racine, et celle de `.claude/` quand seul `.claude/chaine.json` est déclaré ; il accepte la liste d'un dossier déclaré et d'un de ses sous-dossiers | même test |
| Le témoin accepte un fichier déclaré, un fichier absent, un test d'existence sur un dossier, un fichier hors du projet, `.git/`, et `node_modules/` à la racine comme dans un dossier à part | même test |
| `tickets.mjs` : paquet présent, il ne liste pas la racine ; paquet absent, son message porte la même commande d'installation qu'avant | `tickets-gate.test.mjs` |
| Un fichier de documentation lu demande `lit`, même s'il est couvert par `horsDocumentation` | même test |
| Un test rouge sort en échec avec sa sortie ; sans clé valide, les tests jouent et le code de sortie est le leur | même test |
| La liste posée couvre les bancs posés, sous les deux CI | `scripts/references-posees.test.mjs`, qui joue ses bancs par `jouer-les-bancs.mjs` ; `scripts/poses.test.mjs`, qui précharge le même témoin dans ses tranches pour `scripts/chaine/`. Les deux projets d'essai reçoivent la valeur `horsDocumentation` du point 1, écrite par la fonction du point 8. Chaque test échoue si l'entrée `check:bancs` ou sa clé manque : il ne passe jamais sans témoin |
| Un projet posé a la commande, la déclaration et les deux fichiers neufs, et passe `check:documentation-seule` | `scripts/poses.test.mjs`, tests de la pose sous chaque CI |
| `perimetre-ci.md` et la note de version disent de poser `CHECK_BASE` dans un job à part | `scripts/depot.test.mjs`, test de texte neuf |
| La version et sa note | `scripts/depot.test.mjs`, ses tests actuels |

## Mesure

Le gain est un objectif, à vérifier sur le dépôt d'essai après la livraison, par l'architecte, qui l'écrit sous `## Comments`.

- Une PR qui ne touche aucun chemin déclaré : `qualite` saute les bancs. Objectif : moins de 2 minutes, contre 2 175 secondes.
- Une PR qui touche `scripts/` : les bancs jouent tous, et leur nombre ne baisse pas.
- Un push qui part d'un commit précédent rouge : tout rejoue.

## Hors périmètre

- La durée des bancs quand ils jouent, et leur exécution en parallèle.
- Un choix banc par banc : `check:bancs` joue en entier ou pas du tout.
- Un job de CI à part pour `check:bancs` dans les gabarits, et une option de `check.mjs` pour écarter une étape.
- `horsDocumentation` sur un autre contrôle.
- La CI du dépôt `skills`, et la repose dans les projets existants.
- `scripts/github/pr-titre.test.mjs`, que `check:bancs` ne joue pas aujourd'hui.

## Comments

2026-12-30 — Relu seul avant le code, deux passages par deux agents neufs : trois bloquants et un doute chaque fois, tous corrigés dans le ticket. Les dernières corrections sont relues par l'architecte, sans nouveau passage — maj-skills:axe-de-relecture, Sonnet

2026-12-30 — Choix pris en codant, hors de ce que le ticket écrit :

- Un processus Node lancé par un test avec un environnement réduit perdrait `NODE_OPTIONS`. Le témoin se remet donc dans l'environnement de chaque processus enfant.
- Un fichier atteint par un lien symbolique compte pour les deux chemins, celui du lien et celui du fichier.
- Un test d'existence sur un fichier se note à part : si le même fichier est aussi lu ou importé, le message nomme le geste le plus fort.
- `scripts/github/pr-titre.test.mjs` reste hors de `check:bancs`, comme le dit « Hors périmètre ».
- Dans `scripts/poses.test.mjs`, le rapporteur des tranches passe de la racine du projet posé à `scripts/` : le témoin refuserait sa lecture à la racine.
- La liste posée compte deux chemins de plus que celle du point 1 : `apps/api/stryker.config.mjs` et `apps/api/stryker.regles.config.mjs`. Le banc `mutation-regles.test.mjs` de `socle-tests` les lit quand ils existent ; le relevé du ticket vient d'un projet sans application, où ils manquent. Trouvé par `scripts/references-posees.test.mjs`, que le témoin rendait rouge sur ces deux lectures.
