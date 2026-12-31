# Après une fusion, la CI compare le code à celui de la PR, et ne rejoue tout que s'il diffère

Status: Fait — PR #393
Type: task
Modèle: opus — un script de CI sensible qui décide de ne pas vérifier, sous deux CI.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: sous `skills/chaine/socle-chaine-de-production/` : `references/scripts/ci/comparer-fusion.mjs` (nouveau) et son test, `references/scripts/ci/perimetre.mjs` et son test, `references/ci/ci.yml`, `references/circleci/config.yml`, `references/scripts/verify/ci.mjs` et son test, `references/chaine.json`, `references/formulaire-ci.json`, `references/admin.md`, `references/rules/perimetre-ci.md`, les ADR gabarits `ci-sur-circleci` et `ecart-de-ci`, `SKILL.md`, `scripts/changer-de-ci.mjs` et son test, `scripts/formulaire-ci.test.mjs` ; et `scripts/pose-du-socle.mjs`, `scripts/depot.test.mjs`, `scripts/bancs-lisent.json`, `skills/chaine/architecte/SKILL.md`, `skills/chaine/analyse-ci/SKILL.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règles 5 à 7 ; A-28, A-29).

## Le besoin

Dans trois projets de l'organisation, qui n'ont pas encore reçu les gabarits de ce programme, la CI complète rejoue après chaque fusion dans `develop`. La durée médiane de ces runs va de 32 à 39 minutes (mesures du 2026-12-28). Le code est presque toujours celui que la PR vient de vérifier.

Les gabarits actuels ne lancent rien après une fusion dans `develop`, et rejouent tout après une fusion dans `main` ou `staging`. « Rien » suppose que GitHub a refusé toute branche en retard. Un compte qui contourne la règle de protection, ou un push direct, entre alors sans vérification.

## Ce qui est à faire

1. **La comparaison**, dans un script neuf, `scripts/ci/comparer-fusion.mjs`, appelé par `perimetre.mjs` pour un push sur `develop`, `main` ou `staging`. Le commit poussé est « déjà vérifié » si une PR remplit les quatre premières conditions, et, quand elle s'applique, la cinquième :
   - GitHub l'associe au commit (`GET commits/<sha>/pulls`), elle est fusionnée, sa base est la branche poussée, et son `merge_commit_sha` est le commit ;
   - le commit de tête de la PR et le commit poussé ont la même empreinte de code (`tree.sha` de `GET git/commits/<sha>`), que la fusion soit un squash ou un commit de merge ;
   - la règle de protection de la branche exige au moins un contrôle. Les contrôles exigés sont l'union des rulesets (`GET rules/branches/<branche>`) et de l'ancienne protection (champ `protection` de `GET branches/<branche>`) ;
   - sur le commit de tête, chaque contrôle exigé et chaque job que ce push jouerait est en succès (point 2). Ces jobs sont, sous GitHub Actions, tous ceux du run de `ci.yml` sur la PR ; sous CircleCI, ceux du workflow `push` de `.circleci/config.yml`, sans `perimetre`, lus comme le fait `scripts/verify/ci.mjs`. `pr-titre` n'en fait pas partie ;
   - (A-29) si le périmètre a pu arrêter un job sur la PR (documentation seule, ou job lourd que le diff ne concerne pas), le premier parent du commit poussé porte, en succès, chaque job de la CI de son propre push, comparaison ou CI complète. Le passage le plus récent compte ; sous GitHub Actions, seul un run lancé par `push` compte. Les jobs arrêtés se recalculent sans API, avec `decider` et `jobsLourds`, sur le diff du premier parent au commit poussé. Un diff vide ou illisible, ou un parent illisible : contrôle complet.

   Déjà vérifié : `pret` est faux, chaque job s'arrête vert. Sinon, la CI joue tout, comme aujourd'hui sur `main`.
2. **Quel passage compte.** Seul `success` est vert : sauté, neutre, annulé, en cours ou absent ne le sont pas. Un job que le périmètre a arrêté parce que le diff ne le concerne pas (règle 7) est en succès, et compte. Le passage le plus récent de chaque contrôle est jugé. Pour les jobs de la CI du projet, et eux seuls, trois sortes de passages sont d'abord écartées, quel que soit leur résultat ; un job auquel il n'en reste aucun est absent. Un contrôle exigé venu d'ailleurs, comme CodeQL ou Aikido, n'en perd aucun : il vérifie aussi un brouillon (A-19). Les passages écartés :
   - un passage de brouillon : commencé avant la dernière sortie du brouillon (`GET issues/<n>/events`, `ready_for_review`) ;
   - sans sortie du brouillon, un passage commencé avant l'ouverture de la PR ;
   - un passage de comparaison. Le commit de tête d'une PR de `develop` vers `main` porte aussi les contrôles du push sur `develop`. Sous GitHub Actions, un passage lancé par `push` est écarté, d'après l'événement de son run. Sous CircleCI, un statut ne dit pas son événement : un push sur `develop` joue donc tout, sans comparer, quand une PR ouverte et hors brouillon va de `develop` vers `main` ou `staging`.
3. **Dans le doute, tout joue.** Une erreur ou une réponse illisible de l'API, un jeton absent, une liste incomplète, aucune PR associée : contrôle complet, jamais un arrêt ni un rouge. GitHub peut associer la PR au commit avec retard : le script relit pendant une minute au plus. Toutes les pages d'une liste sont lues. Un pipeline CircleCI lancé à la main joue tout.
4. **Le journal.** La note du périmètre dit le résultat et sa raison : « Code identique à celui de la PR #12, contrôles verts : rien à rejouer », ou « Contrôle complet : » suivi de la condition qui manque. Elle nomme le contrôle qui n'est pas vert.
5. **Le réglage `apresFusionDevelop`** vaut `comparer` (défaut) ou `tout`. `perimetre.mjs` le lit à l'exécution ; `tout` ne concerne que `develop`. `main` et `staging` comparent toujours. La valeur `rien` disparaît. `check:ci` la refuse et nomme `comparer`. Une valeur inconnue vaut `tout` à l'exécution.
6. **Les deux CI.** Un push sur `develop`, `main` ou `staging` lance le workflow, quel que soit le réglage : les déclencheurs ne dépendent plus de la clé, et `check:ci` vérifie les trois.
   - GitHub Actions : le jeton du run ne va qu'à l'étape du périmètre, et sur un push seulement. Les permissions `actions`, `checks`, `pull-requests` et `statuses` s'ajoutent, en lecture. Une PR se lit toujours dans l'événement, sans API.
   - CircleCI : le job `perimetre` du workflow `push` reçoit le contexte `<dépôt>-github-lecture`. `admin.md` dit quels droits de lecture son jeton doit avoir.
7. **Ce qui tourne toujours** : les workflows à part (audit des workflows, `mutation`, tout workflow du projet) et le déploiement. Le commit fusionné porte ses contrôles verts, que l'hébergeur attend (règle 6).
8. **Le formulaire.** La question « Que rejoue la CI après une fusion dans `develop` ? » propose « Rien si le code est identique (Recommandé) » et « Toute la CI ». La variante `developSansExigence` disparaît, avec la lecture de la protection avant le premier appel : une branche fusionnée en retard donne un code différent, donc un contrôle complet. `admin.md` demande toujours une branche à jour sur `develop` (règle 4), mais ne dit plus que ce réglage en dépend.
9. **Les textes et les outils** des fichiers chauds qui disent l'ancien comportement, ou qui écrivent un déclencheur selon la clé : `SKILL.md` (étapes 1 et 2), l'ADR gabarit `ci-sur-circleci` (point 11 et table d'équivalence, avec la raison), `ecart-de-ci`, `perimetre-ci.md`, `architecte/SKILL.md` (« La repose des réglages de CI »), `analyse-ci/SKILL.md` (étape 5), `changer-de-ci.mjs`, `pose-du-socle.mjs`.
10. **La version** : la mineure suivante de `main`, avec sa note. La note dit comment un projet repose la CI, et les droits à ajouter au jeton de CircleCI.

## Tests attendus

- `comparer-fusion.test.mjs`, API injectée, chaque cas avec sa note :
  - arrêt : code identique et verts, pour un squash, pour un commit de merge de `develop` dans `main`, et pour une PR de documentation seule ;
  - contrôle complet : code différent ; push direct ; PR d'une autre base ; PR dont `merge_commit_sha` est un autre commit ; PR associée mais non fusionnée ; contrôle rouge, sauté, neutre, annulé, en cours, absent ; rouge puis vert, qui s'arrête, et vert puis rouge, qui joue tout ; aucun contrôle exigé ; job du projet rouge mais non exigé ;
  - contrôle exigé par un ruleset seul, puis par l'ancienne protection seule, rouge à chaque fois : contrôle complet ; `pr-titre` rouge et non exigé : arrêt ;
  - vert d'un brouillon, vert d'avant l'ouverture de la PR, vert d'un run `push`, chacun seul : contrôle complet ; vert de la PR suivi d'un passage `push`, vert ou rouge : arrêt ; rouge de la PR suivi d'un vert de `push` : contrôle complet ;
  - CodeQL exigé, vert, passé pendant le brouillon seulement : arrêt ; rouge pendant le brouillon seulement : contrôle complet ;
  - sous CircleCI, jobs lus dans `config.yml` : un job du workflow `push` rouge et non exigé, contrôle complet ; `perimetre` rouge et non exigé, arrêt ;
  - API en erreur à chacun des appels, réponse mal formée, jeton absent : contrôle complet, sortie 0 ;
  - PR associée au deuxième essai : arrêt ; jamais associée après une minute : contrôle complet ;
  - contrôle rouge sur la seconde page : contrôle complet ;
  - (A-29) sous les deux CI, PR qui a pu arrêter un job : parent rouge, annulé, en cours ou sans contrôle, contrôle complet ; parent vert par une comparaison ou par une CI complète, arrêt ;
  - (A-29) sous les deux CI, parent rouge et PR qui a tout joué : arrêt ; vers `main`, parent rouge : arrêt pour une PR de code, contrôle complet pour une PR de documentation seule.
- `perimetre.test.mjs`, sous les deux CI : `comparer` et `tout` sur `develop` ; `main` et `staging` comparent avec `tout` ; clé absente ; valeur inconnue. Sous CircleCI, une PR ouverte de `develop` vers `main` fait tout jouer, une vers `staging` aussi, un brouillon non ; un pipeline lancé à la main joue tout. Une PR n'appelle pas la comparaison.
- `ci.test.mjs` : `rien` refusé, avec `comparer` dans le message ; une CI qu'un push sur `develop`, `main` ou `staging` ne lance pas est refusée.
- `depot.test.mjs` : les déclencheurs des deux gabarits ; le jeton, donné à la seule étape du périmètre, et vide sur une PR ; les quatre permissions en lecture ; le contexte du job `perimetre` du workflow `push`.
- `changer-de-ci.test.mjs` : avec `comparer` et avec `tout`, la nouvelle CI passe `check:ci`, dans les deux sens.
- `formulaire-ci.test.mjs` : les deux valeurs, le défaut, la variante retirée.
- `check:actions` et `check:circleci` acceptent les deux gabarits.

## Mesure

Sur un dépôt d'essai privé sous GitHub Actions, avec les gabarits du ticket : une fusion ordinaire, puis un push direct. Relever pour chacun la durée du run et la note du journal, et l'écrire sous `## Comments`. Le gain dans un projet se mesure à sa repose, par `analyse-ci`.

## Hors périmètre

- La repose dans les projets existants.
- La CI du dépôt `skills` (A-28).
- Les contrôles d'une PR : aucun ne change.

## Comments

2026-12-28 — Relu seul avant le code, deux passages par deux agents neufs : huit bloquants et un doute, chacun corrigé dans le ticket. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Sonnet

2026-12-28 — Essai des appels de l'API sur une fusion réelle, MAJ-agency/skills#391 : `commits/<sha>/pulls` rend la PR et son `merge_commit_sha`, le squash et la tête de la PR ont la même empreinte de code, et le passage de CodeQL y précède la sortie du brouillon. — architecte

2026-12-28 — Choix faits en codant, là où le ticket ne tranchait pas ; chacun fait jouer plus, jamais moins :

- **Un changement de base de la PR** compte comme une sortie du brouillon : les passages antérieurs des jobs du projet sont écartés. Ils ont jugé la PR contre une autre base, où `test-db` a pu s'arrêter.
- **Deux PR qui ont le même commit de tête** mêlent leurs contrôles. Tout joue si l'autre PR est en brouillon, ou si elle vise une autre branche que la branche poussée, `main` ou `staging`. Exemple : un correctif urgent proposé à la fois à `main` et à `develop`. Sinon, la sortie du brouillon de l'autre PR compte comme celle de la PR fusionnée. Les PR fermées sans fusion se lisent par leur branche ; une telle PR ouverte depuis une branche d'un autre nom n'est pas vue.
- **Chaque run gardé de `ci.yml` doit être terminé en succès**, en plus de ses jobs : un job qui en attend un autre n'a pas encore de contrôle sur GitHub, et GitHub peut créer le run d'un brouillon après celui de la sortie du brouillon, qu'il annule alors. Un run rouge relancé jusqu'au vert compte toujours.
- **Un run de brouillon relancé** après la sortie du brouillon garde son événement de brouillon : la date de création du run est comparée aussi.
- **L'application que la règle impose** à un contrôle exigé est respectée. Un même nom publié par deux applications doit être vert pour les deux.
- **CircleCI, le départ d'un job** est celui de `perimetre` dans le même workflow, lu dans l'adresse du statut : c'est `perimetre` qui a lu si la PR était en brouillon. Un succès sans ce départ ne prouve rien, par exemple dans un workflow relancé depuis ses échecs.
- **CircleCI, la PR ouverte** qui fait tout jouer part de la branche poussée, quelle qu'elle soit, vers `develop`, `main` ou `staging`.
- **CircleCI, un job du workflow `push` avec une matrice** fait tout jouer : ses statuts ont des noms calculés.
- **CircleCI, le jeton de lecture** ne peut pas lire les check-runs : GitHub n'ouvre cet appel ni aux jetons « fine-grained » d'un compte, ni à aucun de leurs droits (`docs.github.com/en/rest/checks/runs`, lu le 2026-12-28). Le script ne les lit que si un contrôle hors de CircleCI est exigé ; dans ce cas, avec ce jeton, tout joue. Écrit dans `admin.md`.
- **La réouverture de la PR** compte aussi comme une sortie du brouillon : sous CircleCI, un push comparé pendant que la PR était fermée laisse des verts sur le même sommet.
- **Un fichier `comparer-fusion.mjs` absent** ou une réponse sans fin de l'API (30 secondes par appel) fait jouer tout, sans arrêter la CI.

2026-12-28 — Le script, joué sur quatre fusions réelles de `MAJ-agency/skills` : « rien à rejouer » pour #390 et #391 ; « contrôle complet » pour #389 et #392, des PR de documentation seule dont la CI de ce dépôt saute des jobs par un `if:`, ce que les gabarits des projets ne font pas.

2026-12-28 — La section « Mesure » n'est pas jouée par la session, qui n'a accès qu'à ce dépôt : l'architecte la joue sur le dépôt d'essai après la fusion.

2026-12-28 — Fichiers touchés hors de la liste, parce que leur texte disait l'ancien comportement ou nommait les scripts à poser : `CONTEXT.md`, `CONTENU.md` du socle de la chaîne, `scripts/ci/jobs.json` du gabarit (son commentaire), `skills/monorepo/documentation-seule/SKILL.md`. La spec aussi : l'architecte a demandé d'y écrire A-29.

2026-12-28 — Cinquième condition, ajoutée après la revue de la PR (A-29). L'architecte a demandé de vérifier son raisonnement : à empreinte identique, le diff du premier parent au commit poussé est contenu dans celui de la PR, donc le recalcul ne se trompe que vers plus de contrôles. Il tient, sauf dans deux cas :

- **Un diff vide** : le contenu de la PR était déjà dans la branche. Le recalcul rendrait « tout a joué ». Il fait donc tout jouer.
- **Le début de la branche de la PR poussé directement dans la base après ses contrôles**, quand la suite de la PR annule une partie de ce début. Ce cas n'est pas traité : il demande un push direct de commits déjà dans la PR.

Sous CircleCI, le workflow `pr` d'une PR qui part de la branche publie les mêmes noms que celui du push du parent. Il est écarté, reconnu à son statut `pr-titre`.

2026-12-28 — `commits/<sha>/pulls` rend aussi la PR d'une fusion dans une branche qui n'est pas celle par défaut : essayé sur deux fusions de `MAJ-agency/skills` dans un `sujet/…`. Une livraison dans `main`, quand `develop` est la branche par défaut, est donc comparée.

2026-12-28 — Revue de ticket, deux tours de trois agents neufs : huit bloquants et un défaut de code corrigés. Les corrections du second tour n'ont pas été relues. Le détail est dans la PR — maj-skills:axe-de-relecture
- 2026-12-31 — Mesure sur le dépôt d'essai, première fusion dans `develop`, celle qui installe la chaîne : 29 min 00 au total, dont 28 min 42 pour `qualite`, presque entièrement `check:bancs`, et 41 s pour `test-db`. Restent à mesurer : une deuxième fusion, où la comparaison doit arrêter la CI, puis un push direct.
