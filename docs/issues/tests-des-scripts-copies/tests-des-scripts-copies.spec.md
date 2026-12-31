# Les tests des scripts copiés quittent les projets, puis les scripts passent dans le paquet

État : validée par le produit le 2026-12-31 (`P-24`). Rédigée le 2026-12-30 à sa demande. Part de `main` (plugin 10.14.1, paquet 0.2.0). Suite de sa décision `P-5` ([carte du programme](../../programmes/preuves-sans-anchorpost.programme.md)) ; les numéros `A-n` continuent ceux de ce programme.

Trois specs voisines sont citées par un nom court :

- « spec du paquet » : [`tickets-et-documentation-dans-le-paquet`](../tickets-et-documentation-dans-le-paquet/tickets-et-documentation-dans-le-paquet.spec.md) ;
- « spec de la CI » : [`strategie-de-ci`](../strategie-de-ci/strategie-de-ci.spec.md) ;
- « spec de la documentation seule » : [`documentation-seule`](../documentation-seule/documentation-seule.spec.md).

## Le problème

Le plugin copie ses scripts dans chaque projet, avec leurs tests. Chaque projet rejoue ces tests, déjà joués dans ce dépôt. Le produit demande, le 2026-12-30 : « on va passer […] tous les scripts dans un package GitHub qui va centraliser en fait les scripts » et « Donc il n'y aura plus à jouer ces tests dans chaque repo. »

La seconde demande n'a pas besoin de la première. Cette spec a donc deux étapes : les tests d'abord, les scripts ensuite.

## Faits établis (2026-12-30 ; faits 1, 2, 5 et 11 revérifiés le 2026-12-31 sur la 10.14.1)

1. **Ce que le plugin copie.** `FICHIERS_POSES` (`poses-du-plugin.mjs`, skill `tickets`) nomme 183 fichiers : 88 tests, 6 fichiers qui ne servent qu'aux tests, 5 fichiers JSON que le projet remplit, 84 scripts.
2. **La durée.** Sur le dépôt d'essai, les tests prennent 2 157 s des 2 175 s de `qualite` (ticket 15 de la spec de la CI, mesure du 2026-12-29). Sur un dépôt d'essai sans code, `qualite` dure 28 min 42 s, presque tout pour `check:bancs` (mesure du 2026-12-30). Hors du premier lot de la spec du paquet, `scripts/chaine/` fait 3 022 s sur 3 134 s (somme de `scripts/bancs-durees.json`, remesuré avec la 10.14.1, dont les tests des lots sont plus longs).
3. **Quand ils jouent.** Depuis la 10.11.0, `check:bancs` saute les tests si le diff ne touche rien de ce qu'ils lisent (`A-31` de la spec de la CI). Ils jouent encore sur un changement de `scripts/`, de `package.json` ou de `pnpm-lock.yaml`, vers `main` et `staging`, sur un `sujet/…`, et dans le doute (`deciderLesBancs`, `documentation-seule.mjs`).
4. **Un `check:bancs` vide est vert.** `node --test` sur un motif sans fichier sort en 0 (essai sous Node 22.24).
5. **La commande prend aussi les tests du projet.** `check:bancs` joue tout `*.test.mjs` de `scripts/{docs,verify,agent,chaine,ci}/`. Un test écrit par le projet dans ces dossiers y est joué. `scripts/github/` n'y est pas.
6. **Un script manquant se tait souvent** : `fin-de-tour.mjs` écarte un contrôle absent, `sujet.sh` saute le contrôle des tickets, `boucle.sh` coupe une fonction.
7. **Les copies sont identiques à l'original.** Aucun script de `FICHIERS_POSES` ne porte de repère à remplacer. Le bloc `socle:poses-du-plugin` les met hors de Prettier et d'ESLint. `poses-du-plugin.mjs --check`, joué par `check:tickets`, vérifie ce bloc, pas le contenu des fichiers.
8. **Ce qui protège déjà un script copié.** Le gabarit de `cheminsSensibles` couvre `scripts/{agent,chaine,ci,github}/`, `scripts/docs/identifiants.mjs` et `.claude/`. Il ne couvre ni `scripts/verify/`, ni le reste de `scripts/docs/`. Tout changement de `scripts/` ou de `package.json` exige la revue (`revue-exigee.mjs`). Une session de relecture compare les copies au plugin (`copies_du_plugin`, `gestes.sh`), mais le gabarit suspend la relecture (`"mode": "suspendue"`).
9. **Les copies modifiées existent.** Dans un projet, sept scripts du premier lot ne correspondent à aucune version du plugin (fait 9 de la spec du paquet).
10. **Quatre tests lisent un vrai fichier du projet** : `fusionner.test.mjs` (`commitlint.config.mjs`), `sujet-clore.test.mjs` (`.husky/pre-push`), `actions-durcie.test.mjs` (`.github/workflows/`), `mutation-regles.test.mjs` (la configuration de Stryker).
11. **Le plugin installé n'a pas son historique** : son clone, sur le poste vérifié, n'a qu'un commit. Dans ce dépôt, l'historique de `main` porte 1 129 versions des fichiers du fait 1, tests compris, dont 1 107 hors des fichiers JSON.

## Étape 1 — Les tests quittent les projets

### Ce qui change, vu par le produit

Un projet mis à niveau ne joue plus les tests du plugin, ni en CI ni avant un push. Un contrôle vérifie à la place que chaque script copié est celui que le plugin a posé. Un projet qui a adapté un script garde les tests de ce script et les joue.

### Décisions de conception (architecte)

- **A-34 — Le plugin ne copie plus ses tests.** Les 88 tests, les 6 fichiers du fait 1 (`faux-gh.mjs`, les deux `depot-jouet.mjs`, `environnement-de-banc.mjs`, `jouer-les-bancs.mjs`, `jouer-les-bancs-temoin.cjs`) et `check:bancs` sortent de la pose. Ce dépôt garde les tests et continue de les jouer aussi dans un projet d'essai, où il les copie lui-même (`scripts/poses.test.mjs`, `scripts/references-posees.test.mjs`). `jouer-les-bancs.mjs` et son témoin sont supprimés du plugin. Raison : un projet n'a pas à tester un code qu'il ne modifie pas ; les scripts s'exécutent toujours dans l'arborescence d'un projet, donc un essai doit garder cette arborescence.
- **A-35 — La référence est un relevé dans le projet, `.claude/scripts-poses.json`.** Il porte la version du plugin et, pour chaque script posé, son chemin et son empreinte (SHA-256 du contenu, fins de ligne ramenées à `\n`). Les 5 fichiers JSON que le projet remplit n'y sont pas. Raison : la vérification ne demande ni réseau, ni jeton, ni paquet. Écarté : comparer au plugin en CI, qui ne l'a pas ; comparer au paquet, qu'un projet peut ne pas avoir.
- **A-36 — Seul le plugin écrit le relevé.** Le script d'écriture reste dans le plugin et n'est pas copié. Il compare chaque copie à son original, et n'écrit rien si une copie diffère sans être déclarée (`A-39`). Le contrôle du projet ne sait que vérifier, et son message ne propose jamais de régénérer le relevé. Raison : une commande du projet qui recalcule les empreintes rendrait vert n'importe quel changement.
- **A-37 — `poses-du-plugin.mjs --check` fait le contrôle.** Il refuse : un script dont l'empreinte diffère, un script du relevé qui manque, un fichier de `FICHIERS_POSES` présent mais hors du relevé, un fichier que le plugin ne pose plus et qui est encore là, un relevé absent ou illisible. Chaque refus nomme le fichier. Raison : `check:tickets` joue déjà cette commande partout où le bloc est contrôlé ; elle a déjà la liste ; elle voit aussi un script manquant (fait 6). Elle refuse `jouer-les-bancs.mjs` resté en place, donc un `check:bancs` oublié ne peut pas rester vert à vide.
- **A-38 — Ce que le relevé protège, et ce qui couvre le reste.**
  - Il protège d'un script changé par mégarde, reformaté, supprimé, ou reposé à moitié.
  - Il ne protège pas d'une PR qui change le script et le relevé ensemble, ni d'une PR qui change le contrôle lui-même.
  - Le relevé est sous `.claude/`, donc déjà un chemin sensible (fait 8) : changer `scripts/verify/` et le relevé devient un changement sensible, ce qu'il n'est pas aujourd'hui.
  - Le gabarit ajoute `scripts/docs/poses-du-plugin.mjs` à `cheminsSensibles`. Raison : sinon une PR neutralise le contrôle sans toucher un chemin sensible.
  - Retirer la commande de `package.json` reste possible, comme pour tout contrôle ; la revue est exigée (fait 8).
- **A-39 — Une copie adaptée se déclare dans le relevé.** Sous la clé `adaptes`, le projet écrit pour chaque script sa raison et la liste de ses tests, avec les fichiers dont ils ont besoin. Le relevé garde l'empreinte de l'original dont elle est partie : la repose suivante dit si l'original a changé. Le contrôle refuse une déclaration sans raison, sans test, qui nomme un fichier absent, ou dont le script est redevenu identique à l'original. L'écriture du relevé conserve cette clé. Raison : l'adaptation reste visible et testée. Un projet qui adapte le capitaine garde des tests longs (`fusionner.test.mjs` : 470 s dans `scripts/bancs-durees.json`) ; ce coût disparaît s'il propose son changement au plugin.
- **A-40 — `check:tests-du-projet` joue les tests qui restent, et les trouve seul.** Il cherche les `*.test.mjs` des six dossiers de `FICHIERS_POSES`, `scripts/github/` compris, les joue, et écrit leur nombre et leurs noms. Aucun : il le dit et sort en 0. Des chemins donnés en argument s'y ajoutent. Il joue sur tout diff qui n'est pas de documentation seule ; sa déclaration `lit` suit la fiche `documentation-seule.md`. Raison : les tests du plugin partis, tout test restant est au projet ou à une copie adaptée ; une liste à tenir en oublierait un.
- **A-41 — Une seule comparaison avec les versions du plugin.** Elle est dans le plugin et couvre tous les fichiers du fait 1, tests compris. Elle remplace le ticket 5 de la spec du paquet (elle amende `A-33` de cette spec), dont elle reprend les deux empreintes, les trois réponses et le relevé tiré de l'historique de `main`. Le ticket 3 de la spec du paquet l'emploie avant de retirer les vingt-quatre scripts. Raison : les deux étapes doivent savoir si une copie vient du plugin avant de la supprimer. Les deux relevés ne se confondent pas : `empreintes.json`, dans le plugin, liste toutes les versions publiées et sert une fois, avant une suppression ; `scripts-poses.json`, dans le projet, donne la version posée et sert à chaque contrôle.
- **A-42 — Trois vérifications disparaissent des projets, sans remplacement** : `commitlint.config.mjs` accepte les commits du capitaine, `.husky/pre-push` laisse passer la suppression d'une branche, la configuration de Stryker se charge. La quatrième du fait 10 reste, par `check:actions`. Raison : un défaut de ces trois fichiers se voit quand l'outil refuse ou échoue ; aucun ne laisse passer un code non vérifié. La note de version le dit.
- **A-43 — Une mineure, puis une majeure.** Le relevé et son contrôle partent dans une mineure, où un relevé absent donne un avertissement. Le retrait des tests part dans la majeure suivante, où il devient un refus. Raison : le contrôle existe avant que les tests partent, et une majeure dit au projet qu'il doit agir (`A-26` de la spec du paquet).
- **A-44 — Le retrait des tests passe avant le ticket 3 de la spec du paquet** (2026-12-31, à l'écriture du ticket 3). Chacun a sa version majeure, et les deux changent `FICHIERS_POSES`. Raison : le retrait répond à la demande sans attendre le paquet, et il réduit ce que l'autre ticket aura à retirer.

### Ce que cela change ailleurs

| Endroit | Changement |
| --- | --- |
| `documentation-seule.mjs`, `chemins-documentation.json` | `deciderLesBancs`, `horsDocumentation` et l'entrée `check:bancs` disparaissent ; `check:tests-du-projet` a son entrée |
| `perimetre.mjs` | `BANCS_SI_TOUCHES` et `bancsSautes` disparaissent ; `jobArrete` ne regarde plus que les jobs |
| `comparer-fusion.mjs` | aucun code : sa condition 5 perd dans l'en-tête sa part sur les tests ; `A-29` de la spec de la CI reste |
| `verify/ci.mjs`, clé `ci` | rien : ni l'un ni l'autre ne parle de `check:bancs`. Un projet qui avait augmenté `machines.qualite` pour ces tests peut revenir à 1 |
| Les deux fichiers de CI | `CHECK_BASE` n'est plus posée que pour la documentation seule : sur une PR de code, seul `check:bancs` la lisait |
| Pre-push | aucun changement du hook : il joue `pnpm check`, qui n'a plus ces tests |
| `scripts/bancs-lisent.json` (ce dépôt) | l'entrée de `jouer-les-bancs.test.mjs` part, celles des tests neufs entrent |
| Skills `tickets`, `fusionner`, `sujet`, `documenter`, `revue-*`, `relecture`, `socle-*`, `documentation-seule` | les tables de pose, les commandes de vérification et la liste des cinq fichiers exigés par `tickets` |
| Gabarits `.gitignore` et `.prettierignore` de `socle-monorepo` | le premier ignore `.claude/*` : il laisse passer `.claude/scripts-poses.json` ; le second exclut ce fichier de Prettier |
| Spec de la CI | `A-31` et sa part des règles 5 et 7 sont à barrer ; le ticket 3 le fait, dans la PR qui change le code |
| Spec du paquet | `A-24` perd son exception, `A-33` et le ticket 5 passent ici ; écrit le 2026-12-31 |

### Un projet déjà équipé

L'architecte du projet mène une PR, sur un ticket dont la ligne `Sensibles:` est accordée. Dans l'ordre :

1. **Comparer, avant toute copie.** La commande de `A-41` range chaque fichier : conforme à une version du plugin, à vérifier, différent. Elle n'écrit rien. Raison de l'ordre : une repose efface une adaptation sans le dire.
2. **Relever les tests du projet.** Noter les tests que `check:bancs` joue et que le plugin n'a jamais posés, et tout motif que le projet a ajouté à la commande.
3. **Trancher chaque script différent** : proposer le changement au plugin, l'abandonner, ou le garder et le déclarer (`A-39`). Un test du plugin où le projet a ajouté un cas suit le même choix ; gardé sans script adapté, il prend un autre nom.
4. **Vérifier le contrat.** `cheminsSensibles` couvre `.claude/**` et reçoit `scripts/docs/poses-du-plugin.mjs`.
5. **Reposer les scripts**, sauf ceux qui sont déclarés.
6. **Retirer les tests et leurs aides** par la commande du plugin. Elle ne supprime qu'un fichier conforme à l'octet à une version publiée. Elle garde et nomme tout autre fichier.
7. **Changer les commandes** : `check:bancs` sort de `package.json`, de `scripts/check.mjs` et de `chemins-documentation.json` ; `check:tests-du-projet` y entre, avec les motifs de l'étape 2 ; la CI est reposée.
8. **Écrire le relevé** (`A-36`), puis jouer `pnpm check`.
9. **Comparer deux listes** : les tests que `check:tests-du-projet` annonce, et ceux des étapes 2 et 3. Un nom manquant arrête la PR.

Une PR ouverte avant cette mise à niveau et qui change un script copié échoue au contrôle, une fois à jour avec `develop`. Son auteur déclare le changement ou le retire.

### Les tickets prévus, dans l'ordre

1. **[La comparaison des copies](issues/1-la-comparaison-des-copies-avec-les-versions-du-plugin.issue.md)** (`A-41`) : le ticket 5 de la spec du paquet, réécrit pour le plugin et pour tous les fichiers du fait 1.
2. **[Le relevé et son contrôle](issues/2-le-releve-des-scripts-poses-et-son-controle.issue.md)** (`A-35` à `A-39`, `A-43`), dans une mineure. Il peut se faire en même temps que le ticket 1.
3. **[Le retrait des tests](issues/3-le-retrait-des-tests-des-projets.issue.md)** (`A-34`, `A-40`, `A-42` à `A-44`), dans la majeure, avec la commande de retrait et la section de repose du skill `tickets`. Il attend les tickets 1 et 2.
4. **[L'essai](issues/4-l-essai-sur-le-depot-d-essai.issue.md)** : le dépôt d'essai suit la liste ci-dessus, avec un script adapté et un test du projet. On mesure `qualite` et on compare au fait 2. Il attend le ticket 3.

Chaque projet passe ensuite par son architecte (`Q-1`).

## Étape 2 — Les scripts passent dans le paquet, par famille

Grandes lignes seulement. Chaque famille aura sa spec. **Ce qui prime : une PR ne choisit jamais le script qui la juge.** Le capitaine extrait aujourd'hui ses scripts de la branche de base (`outils_de_la_base`, `github.sh`, décision du 2026-12-08), après une PR qui avait jugé sa propre exigence. `node_modules` suit le lockfile de la PR : le lire annulerait cette protection.

Recommandations, à trancher dans la spec de chaque famille :

1. **La version qui juge une PR.** Le capitaine et les sujets restent copiés, sans leurs tests, et passent en dernier. Ils passent quand le capitaine sait installer, hors de l'arbre de travail, la version que nomme le lockfile de la base. Raison : l'étape 1 retire déjà la durée ; il reste un risque de sécurité à traiter sans hâte.
2. **Une base sans copies.** Pendant la transition, le capitaine lit sur la base les copies, sinon la version du paquet ; sans l'une ni l'autre, il refuse. Raison : aujourd'hui il prend alors le script d'à côté, qui peut être celui de la PR.
3. **Les gardes d'agent** restent copiées. Raison : elles jouent avant toute installation, et sans leurs règles elles refusent toute commande, l'installation comprise.
4. **Le périmètre de la CI** (`perimetre`, `comparer-fusion`, `verify/ci`, `documentation-seule`) reste copié. Raison : il joue avant l'installation, dans un job qui n'a pas le jeton des paquets.
5. **Plusieurs lots.** D'abord les contrôles des tests et du dépôt, puis la relecture, puis le capitaine et les sujets. Raison : les premiers jouent après l'installation. `double-relecture.mjs`, lu par plusieurs familles, suit le capitaine (`A-31` de la spec du paquet).
6. **Un changement de version du paquet.** Un contrôle dédié rend sensible le changement de `@maj-agency/skills` dans `package.json` ou `pnpm-lock.yaml`, et lui seul. Raison : il change les scripts qui jugent, et rendre les deux fichiers sensibles toucherait toute PR de dépendance.
7. **Les tests d'abord.** C'est l'étape 1. Raison : elle répond à la demande sans attendre les points 1 à 4.
8. **Le lancement.** `maj-scripts` lance aussi ces scripts, par leur chemin réel ; un relais à l'ancien chemin ne vit que pendant la transition. Raison : huit scripts lancés par un lien symbolique ne font rien et sortent en 0 (relevé du 2026-12-30, reproduit sur un fichier d'essai).

Un script passé au paquet sort de `FICHIERS_POSES` et du relevé ; `A-37` refuse alors la copie oubliée.

## Questions au produit

- **Q-1 — Quand met-on à niveau les projets existants ?** Tout de suite après l'essai, par une PR dédiée à chaque projet ; ou à leur prochaine mise à niveau. Recommandation : tout de suite. Tant qu'un projet n'est pas à niveau, une PR qui change une dépendance ou un script attend encore environ une demi-heure. Le prix est une session et un accord sur les fichiers sensibles par projet.
- **Q-2 — Acceptez-vous que les gardes d'agent et le périmètre de la CI, quatorze scripts, restent copiés à la fin de l'étape 2 ?** Vous avez demandé « tous les scripts ». Recommandation : oui. Ils travaillent avant que le paquet soit installé ; leurs tests, eux, ne sont plus joués dans les projets.

## Hors périmètre

- La durée des tests dans ce dépôt.
- Tout changement de ce que les scripts acceptent ou refusent, hors `poses-du-plugin.mjs --check`.
- Les fichiers posés puis modifiés par le projet : `scripts/check.mjs`, `.husky/`, les fichiers de CI, `scripts/github/labels.sh`.
- Le premier lot de la spec du paquet, hors son ticket 5.
