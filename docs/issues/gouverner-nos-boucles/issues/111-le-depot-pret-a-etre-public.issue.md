# Le dépôt prêt à être public : plus de nom de client, de personne, de session ni de coût dans ce qu'il porte, et un banc qui en refuse le retour

Status: ready-for-agent
Type: tâche
Modèle: opus — un remplacement sur plusieurs centaines de lignes de `docs/` où chaque occurrence se lit (un nom de projet dans un constat n'a pas le même remplaçant qu'un nom de dépôt dans une commande), des exemples de tests de skills à renommer sans casser leurs assertions, et un banc neuf dont les motifs se règlent contre le dépôt entier ; les questions au produit sont tranchées (`P-63` (2), `P-67`) : à repasser en `sonnet` pour la seconde PR (« Ce qui reste douteux », point 1) si le relevé privé est découpé en lots par dossier.
Blocked by: —
Dépendances: —
Fichiers chauds: `docs/programmes/*.programme.md` et `*.passation.md` (cartes vivantes : l'architecte y écrit à chaque tour) ; `docs/issues/gouverner-nos-boucles/map.md` et `passation/` ; `NOTES-DE-VERSION.md` et `.claude-plugin/plugin.json` (chaque ticket livré les touche) ; les tests des skills `tickets`, `revue-de-ticket`, `fusionner`, `criticite`, `socle-monorepo`, `socle-tests` (exemples d'identifiants).

## Le besoin

`MAJ-agency/skills` est public. Il porte encore, en clair, ce qu'un dépôt public ne doit pas porter :

- les **noms des dépôts de projets clients** que les programmes ont outillés, et le nom du produit de lecture de la MOA hors du skill qui le branche ;
- les **sigles réels des clients** de ces projets, comme contexte d'identifiant (`RULE_<CTX>_…`, `SPEC_<CTX>_…`), comme chemin d'exemple (`<dossier>/<sigle>/…`) et dans le mot qui nomme leur secteur ;
- les **trigrammes réels** d'un projet (`SPEC_ALL_<TRI>-n` d'une spec réelle, avec son numéro et son ticket), là où le standard n'a besoin que d'un exemple ;
- les **identifiants de session** de la plateforme (architectes, capitaines, conducteurs, filles, rédacteurs), avec leurs dates, leur modèle et le compte qui les a ouvertes ;
- les **coûts** de chaque session, en dollars, souvent à côté de son rôle et de son identifiant ;
- le **nom et le prénom du responsable du produit**, dans les cartes (ligne `Responsable:`), dans des tickets qui citent sa décision, dans un nom de branche qui porte ses initiales, et comme auteur du plugin.

Aucune adresse électronique réelle n'est dans les fichiers : les tests n'utilisent que des domaines réservés (`example.org`) et des adresses de service. L'adresse de l'auteur est dans les métadonnées des commits, pas dans l'arbre.

Le besoin : **ce que l'arbre de `main` porte ne nomme plus ni client, ni projet client, ni personne, ni session, ni coût de session ; et un banc du dépôt refuse qu'ils reviennent**, sans que le banc lui-même ne les écrive.

## Le relevé

Fait le 2026-11-27 sur `origin/main` à `3daedcd` (plugin 8.5.0) et sur la branche du programme, `claude/jolly-mayer-5c9pr2`, dont la documentation est plus récente. **Le détail (fichier, ligne, valeur) est privé, hors du dépôt** : la session qui code ce ticket le reçoit de son lanceur, jamais par un commit, une PR ou un commentaire. Les comptes ci-dessous sont des lignes / fichiers trouvés par `git grep` ; « branche » compte l'arbre de la branche du programme.

| Catégorie | `skills/` (main) | `docs/` (main) | `docs/` (branche) | Hors `skills/` et `docs/` | Nature |
| --- | --- | --- | --- | --- | --- |
| Noms des deux dépôts de projets clients | 24 / 10 | 474 / 54 | 563 / 75 | 24 / 4 (`NOTES-DE-VERSION.md` 21, `scripts/` 3) | constats « vécu sur … », commentaires de tests, cartes, specs, tickets |
| Sigles réels de clients comme contexte d'identifiant (`RULE_<CTX>_`, `SPEC_<CTX>_`) | 104 / 24 | 6 / 3 | 14 / 7 | 0 | exemples des skills et de leurs tests ; trois sigles distincts |
| Sigles réels en chemin, et le mot qui nomme le secteur des clients | 34 / 17 | 28 / 8 | 36 / 14 | 0 | `<dossier>/<sigle>/…` d'exemple ; le mot du secteur |
| Trigramme du produit de lecture comme spec réelle (`SPEC_ALL_<TRI>-n`, `RULE_ALL_<TRI>-n`) | 21 / 14 | 159 / 6 | 565 / 61 | 17 / 5 | numéros de spec et de règle réels d'un projet |
| Nom du produit de lecture | 276 / 61 (dont 89 / 9 dans son propre skill) | 408 / 38 | 2 248 / 202 | 99 / 8 | voir « Ce qui reste douteux », point 1 |
| Identifiants de session réels (`session_0…`) | 0 (un fictif) | 248 / 5 | 473 / 21 | 0 (un fictif, `scripts/`) | lignes `Architecte:`, `Capitaine…:`, journaux, passations |
| Coûts de session en dollars | 0 réel (8 / 3 fictifs de tests ; 5 / 1 ordres de grandeur anonymes, voir plus bas) | 75 / 8 | 217 / 22 | 0 | `N,NN $` à côté d'un rôle ou d'un identifiant |
| Nom de la personne (nom, prénom, initiales) | 0 | 7 / 6 | 30 / 25 | 3 / 3 (`.claude-plugin/plugin.json`, `marketplace.json`, `LICENSE`) | `Responsable:`, « décision de … », nom de branche, auteur |
| Adresses électroniques réelles | 0 | 0 | 0 | 0 | seulement `example.org`, `noreply@…` |

Ce qui **n'est pas** un vrai nom et reste, parce que le standard en a besoin comme exemple : `SPEC_ALL_SOC-1` et ses tickets, `ADR_ALL_ARC-n`, les contextes et trigrammes déjà fictifs des tests (`ALL`, `XYZ`, `ZZZ`, `ABC`, `NORD`, `DEMO`, `X`, `Y`), les trigrammes de domaine génériques (`LIC`, `FAC`, `PAY`, `STR`… : un domaine, pas un client), l'identifiant de session fictif `session_01AbCdEfGhIjKlMnOpQrStUv` de `skills/chaine/relecture/references/verdict.md` et `scripts/relecture.test.mjs`, les coûts fictifs des tests de `tickets` (`couts.test.mjs`, `tickets.test.mjs`), le nom de l'organisation propriétaire du dépôt (`MAJ-agency`), les noms des branches `claude/<mot>-<mot>-<hachage>` (sans initiales).

## Décisions

Numérotées provisoirement, à reporter sur la carte par l'architecte. Les six réponses du produit d'abord (`D1` à `D6`, dans l'ordre des questions qu'il a tranchées), puis les trois décisions du ticket, amendées par elles.

### Les réponses du produit

**`D1` — `P-67` (1) — Plus d'identifiant de session dans une carte ni dans une passation ; l'architecte retrouve les sessions par `list_sessions` et leurs étiquettes.** Aucun dépôt privé ni artefact ne tient l'état vivant. Une carte (`*.programme.md`, `*.map.md`, `map.md`) et une passation gardent les **rôles, les tickets, les PR et les coûts** ; elles n'écrivent plus un `session_…`. Une session s'y nomme par son rôle, et quand la carte en distingue plusieurs du même rôle, par son rôle, son ticket ou son chantier et sa date (« conducteur du chantier 3, depuis le 2026-11-23 », « capitaine de `skills` du 2026-11-28 »). Pour la retrouver, l'architecte, le conducteur ou la session de suite lit `list_sessions` (sans le filtre `tags`, refusé à une session : il garde les lignes dont le champ `tags` porte l'étiquette), par les étiquettes que les gabarits de lancement posent déjà : `role:conducteur` et `programme:<nom>`, `role:ticket` et `programme:<nom>`, `role:capitaine`, `role:relecteur`, `role:relecture` et `pr:<n>`, `chantier:<nom>` pour les filles ; puis le titre (`<Projet> <chantier> — Conducteur`, `<Projet> — Capitaine de fusion`, `<Projet> — Relecteur`) et l'état (une session archivée n'est pas en vie). Conséquences :

- **dans `docs/`**, toutes les cartes et passations **restantes** (`D3` retire les autres) perdent leurs identifiants, par la règle d'`A-253` (rôle et date à la place) ;
- **dans les skills**, les textes qui demandent d'écrire un identifiant de session **dans une carte** changent (liste sous « Où ») : les lignes de fiche `Architecte:`, `Conducteur:`, `Capitaine:` / `Capitaines:`, `Relecteur:` / `Relecteurs:` nomment le rôle et sa date, ou « absent » ; la colonne « Session » de `## Vagues`, `## Coût` et `## Dépassements` aussi ; « nommé par son `session_id` » (architecte, § 2) et « par l'identifiant de la ligne `Capitaines:` de la carte » (architecte, § 4) deviennent la lecture par `list_sessions` ; la relève (chantier, § 6, points 3 et 4 de la relève ; architecte, § 6, point 3) met à jour la ligne de fiche au rôle et à la date du successeur, jamais à son identifiant ;
- **ce qui ne change pas** : les messages entre sessions (prompts de `lancement.md` et de `chantier/SKILL.md`, « architecte : <session_id de cette session> », lignes « à archiver : <session>… » écrites à l'architecte), les commentaires de PR à identifiant (`demande.mjs`, verdict `Session:`, distributions du Relecteur), et `get_session`, `send_message`, `archive_session` : ils lisent ou portent un identifiant hors de toute carte commitée. La règle porte sur ce que l'arbre garde, pas sur ce que les sessions se disent ;
- **un projet privé** suit la même règle d'écriture, puisqu'il pose les mêmes gabarits : une carte de chantier n'y gagnait rien à porter un identifiant que `list_sessions` rend ; le gate `tickets` garde `/^session_/` refusé sur `Responsable:` et n'exige plus d'identifiant ailleurs (question à l'architecte 1 pour la clé de `## Dépassements`).

**`D2` — `P-63` (2) — L'historique est gardé tel quel ; seul l'arbre de `main` est nettoyé.** Aucune réécriture, aucun nouveau dépôt, aucune PR ni aucun commentaire publiés touchés. `A-254` passe de « proposée » à « décidée par le produit ».

**`D3` — `P-67` (2) — Le nom du produit de lecture reste.** Il nomme un skill du plugin et un paquet déjà publié : il reste dans son skill, `README.md`, `.claude-plugin/`, `NOTES-DE-VERSION.md` et `docs/`, y compris quand il désigne le dépôt de ce produit (c'est un produit de l'organisation, pas un client). Il n'entre pas dans la liste privée du banc (`A-255`). Ses numéros réels de spec et de règle suivent la ligne « Trigramme réel » d'`A-253` dans `skills/` seulement (des exemples du standard y valent mieux que des numéros vécus) ; dans `docs/`, ils restent (question à l'architecte 2).

**`D4` — `P-67` (3) — Les cartes et passations des programmes clos sont retirées de `main`** (`git rm`, l'historique les garde, `D2`) au lieu d'être récrites. Clos à `origin/main` (8.10.6) : la ligne `Phase:` dit `fini`. Sont retirés :

| Fichier | Lignes | Identifiants de session | Liens à défaire |
| --- | --- | --- | --- |
| `docs/programmes/capitaine-a-jour-et-teste.programme.md` | 217 | 40 | 23 fichiers de `docs/issues/capitaine-a-jour-et-teste/` |
| `docs/programmes/capitaine-a-jour-et-teste.passation.md` | 83 | 1 | 0 |
| `docs/programmes/definitions-d-agents.programme.md` | 76 | 16 | 3 fichiers de `docs/issues/definitions-d-agents/` |
| `docs/programmes/perimetre-fige.programme.md` | 106 | 18 | 5 fichiers de `docs/issues/perimetre-fige/` |

Aucun de ces programmes n'a de carte de chantier (`*.map.md`) dans `main`. Leurs **specs, tickets et sources restent** (ce ne sont ni des cartes ni des passations) et se récrivent par `A-253` ; chacun des 31 liens vers une carte retirée devient du texte (« carte du programme, retirée de `main` le <date> ; dans l'historique »), jamais un lien mort. Restent récrites, parce que leur programme est en cours : `docs/programmes/socles-a-jour.programme.md` (`Phase: suivi`), `docs/issues/gouverner-nos-boucles/map.md` et `passation/` (question à l'architecte 3 pour les passations déjà consommées). Un programme qui se clôt après ce ticket retire ses cartes et passations dans la PR qui le clôt (`architecte`, § 2, à la phase `fini` : une ligne de plus, sous « Où »).

**`D5` — `P-67` (4) — L'organisation remplace le responsable du produit comme auteur et titulaire.** `.claude-plugin/plugin.json` (`author.name`), `.claude-plugin/marketplace.json` (`owner.name`) et la ligne de copyright de `LICENSE` nomment l'organisation propriétaire du dépôt, `MAJ-agency`. Le texte de la licence MIT ne change pas ; le changement de titulaire est décidé par le produit (`P-67` (4)), et `NOTES-DE-VERSION.md` le dit en une ligne. La ligne `Responsable:` des cartes devient « le responsable du produit » (`A-253`).

**`D6` — `P-67` (5) — Le mot qui nomme le secteur des clients est retiré partout**, pas seulement à côté d'un sigle : dans un exemple, « un client » ou « un contexte » ; dans un chemin d'exemple, `clients/<slug>/` ; dans un constat, « un projet ». Le mot entre dans la liste privée du banc (`A-255`, couche 2), jamais en clair dans le banc. Relevé à `origin/main` (8.10.6), variantes accentuées ou non, casse ignorée : `skills/` 7 lignes / 4 fichiers, `docs/` 18 / 7 (branche du programme : 20 / 8), racine et `scripts/` 0.

### Les décisions du ticket

**`A-253` — La règle de remplacement, par catégorie.** Chaque occurrence se lit ; le remplaçant dépend du rôle de la phrase, jamais un rechercher-remplacer aveugle. Amendée par `D1`, `D3`, `D5` et `D6` :

| Catégorie | Remplaçant |
| --- | --- |
| Nom d'un dépôt de projet client | « un projet », « le premier projet », « un deuxième projet » quand la phrase en distingue deux ; dans une commande ou un chemin d'exemple, `<projet>` ; un numéro de PR d'un autre dépôt (`<projet> #1986`) devient « une PR d'un projet » ; un **nom de fichier** qui le porte se renomme (`remontees-<projet>.spec.md` → `remontees-d-un-projet.spec.md`, et sa source datée de même), ses liens suivis |
| Sigle de client en contexte d'identifiant | un contexte fictif à un seul sens dans tout le dépôt, `NORD` pour le premier, `SUD` pour le second, `EST` pour le troisième ; l'identifiant garde sa forme (`RULE_NORD_LIC-05`), ses assertions et ses chemins (`docs/metier/regles/nord/…`) suivent |
| Sigle en chemin, mot du secteur (`D6`) | `clients/<slug>/` pour le chemin d'exemple, « un client » ou « un contexte » pour le mot, partout |
| Trigramme réel d'un projet client, numéro réel | dans `skills/` : `SPEC_ALL_SOC-1` (déjà l'exemple du standard) ou `SPEC_ALL_XYZ-1` ; dans `docs/` : « la spec du projet » ou « une règle du projet », sans numéro, sauf quand le numéro est la preuve d'un constat, où il devient `<spec du projet>.<NN>` |
| Trigramme et numéros du produit de lecture (`D3`) | dans `skills/`, comme la ligne précédente ; dans `docs/`, inchangés |
| Nom du produit de lecture (`D3`) | inchangé |
| Identifiant de session (`D1`) | le rôle, et quand la phrase en distingue plusieurs, le rôle avec son ticket, son chantier ou sa date (« l'architecte du 2026-11-23 », « le deuxième capitaine ») ; `<session>` dans un gabarit ou une commande d'exemple ; jamais un identifiant abrégé |
| Coût d'une session (`D1`) | **gardé** dans les cartes, à côté du rôle et du ticket, sans identifiant ; ailleurs, inchangé |
| Nom de la personne (`D5`) | « le responsable du produit » (ligne `Responsable:` comprise) ; « décision du produit » à la place de « décision de … » ; l'organisation comme auteur et titulaire |
| Initiales dans un nom de branche cité | le nom de la branche est cité tel quel s'il est vivant (on ne renomme pas une branche distante) ; sinon « la branche du 2026-11-23 » |

**`A-254` — L'historique git n'est pas réécrit** (décidée par le produit, `D2`). Ce ticket corrige l'arbre de `main` par un commit ordinaire. Il ne réécrit, ne force et ne supprime rien : réécrire l'historique est interdit (hooks d'agent : pas de push forcé). Ce qu'il ne fait donc **pas**, et qu'il écrit dans sa PR et dans `NOTES-DE-VERSION.md` :

- les anciens commits de `main` gardent tout ce qui est relevé ici, lisibles par `git log -p`, par un clone complet et sur GitHub, y compris les cartes retirées par `D4` ;
- les messages de commit gardent leurs lignes d'attribution à identifiant de session, et chaque commit garde son auteur (nom et adresse) ;
- les branches distantes déjà poussées, les PR, leurs corps et leurs commentaires sur GitHub ne sont pas touchés ;
- les attributions des commits à venir et les commentaires de PR à identifiant (verdicts, distributions, demandes de relecture) sont hors de l'arbre.

**`A-255` — Un banc du dépôt refuse le retour, en deux couches.** `scripts/depot-public.test.mjs`, joué par `pnpm test` (le motif `scripts/*.test.mjs` de `package.json` le prend déjà, donc la CI aussi), sur `git ls-files`. **Le banc n'écrit aucun nom réel, ni en clair ni en empreintes** (des empreintes de sigles courts ou d'un mot du dictionnaire se retrouvent par force brute : elles diraient quels clients sont clients) ; ce qu'aucun motif générique ne prend vient d'une liste lue hors du dépôt. Amendée par `D1`, `D3`, `D6` :

1. **Motifs génériques, dans le dépôt** — ils ne nomment rien de réel :
   - un identifiant de session `session_0[0-9A-Za-z]{20,}`, hors une liste d'identifiants fictifs écrite dans le banc (aujourd'hui un seul) — partout, cartes comprises (`D1`) ;
   - une adresse électronique dont le domaine n'est pas réservé (`example.org`, `example.com`, `example.net`) ni de service (`noreply@github.com`, `noreply@anthropic.com`, `git@github.com`) ;
   - un identifiant `(RULE|SPEC|ADR|DSG|DOC|REQ)_<CTX>_` dont le `<CTX>` n'est pas dans la liste fermée des contextes fictifs du standard (`ALL`, `NORD`, `SUD`, `EST`, `ABC`, `XYZ`, `ZZZ`, `DEMO`, `X`, `Y`…) : c'est cette liste blanche, et non une liste noire, qui tient les sigles de clients hors du dépôt sans les écrire ;
   - une ligne `Responsable:` qui n'est pas « le responsable du produit », hors des gabarits et des jouets de test, qui gardent leur forme à accolades ou leur nom fictif.

   **Plus de motif de montant** : `D1` garde les coûts dans les cartes, et un coût sans identifiant ni personne ne dit rien qu'un dépôt public doive taire. Les coûts fictifs des tests et les ordres de grandeur de `chaine-de-production.md` n'ont donc plus besoin de liste permise.
2. **Une liste privée, hors du dépôt** — les noms des dépôts de projets clients, le mot du secteur (`D6`), le nom de la personne et ses initiales, et les trigrammes réels d'un projet client qu'aucun motif générique ne prend ; **pas** le nom du produit de lecture (`D3`). Elle n'est jamais commitée. Le banc la lit dans une variable d'environnement (`DEPOT_PUBLIC_MOTS`, un mot ou un motif par ligne, comparés sans casse ni accents), posée en CI par un secret du dépôt et en local par qui la détient. Sans elle, le banc joue la couche 1 seule et le dit (« liste privée absente : motifs génériques seuls ») ; en CI sur `MAJ-agency/skills` lui-même (`GITHUB_REPOSITORY`), son absence est un échec. Un refus nomme le fichier et la ligne, **jamais le mot de la liste privée** (« mot de la liste privée n° 3 »), pour qu'un journal de CI public ne le recopie pas. Les jouets du banc utilisent des mots inventés.

Le banc est un banc **de ce dépôt** : aucun skill ne le pose dans un projet (un projet privé a le droit de nommer ses clients), et il ne s'ajoute pas au contrat du socle. Les textes de skills changés par `D1` ont leur propre banc, dans `scripts/bascule.test.mjs` (sous « Surfaces »).

## Ce qui reste douteux

Rien qu'une session qui code ce ticket ait à trancher. Restent des faits à connaître :

1. **Le volume de `docs/`** : plus de 2 000 lignes sur la branche du programme, dans des cartes que l'architecte réécrit à chaque tour. Le ticket se joue **en deux PR**, dans cet ordre : la première sur `skills/`, `scripts/`, la racine, le banc, et les fichiers de `docs/` qui sont dans `main` (dont `D4`) ; la seconde sur la documentation du programme « gouverner nos boucles », une fois entrée dans `main`, par l'architecte de ce programme ou la session qu'il lance, carte en pause pendant sa réécriture. Le banc entre avec la première, sa couche 2 réglée pour qu'elle passe ; la seconde le rend vert sur tout l'arbre.
2. **Les ordres de grandeur de coût** de `chaine-de-production.md` du socle restent, sans liste permise (`A-255`, plus de motif de montant).
3. **Le secret `DEPOT_PUBLIC_MOTS`** se pose par un admin du dépôt ; tant qu'il n'est pas posé, la CI du dépôt est rouge sur ce banc (`A-255`). La PR le dit à l'architecte, qui le demande au produit avant de la mettre en file.

## Quand le ticket est fait

1. `git grep` des motifs de la couche 1 sur `main` ne rend que les fictifs du banc ; aucun `session_0…` réel dans l'arbre, cartes et passations comprises (`D1`).
2. Joué avec la liste privée, le banc est vert sur l'arbre de `main` ; sans elle, il le dit et joue la couche 1 ; en CI du dépôt, sans elle, il échoue.
3. Les quatre fichiers de `D4` ne sont plus dans `main` ; aucun lien vers eux ne reste (31 fichiers récrits en texte) ; `socles-a-jour.programme.md` et les cartes de « gouverner nos boucles » n'ont plus d'identifiant de session et gardent rôles, tickets, PR et coûts.
4. Les gabarits `carte.map.md` et `programme.md`, et les textes d'`architecte`, `chantier`, `lancement.md` et `chaine-de-production.md` listés sous « Où », ne demandent plus d'écrire un identifiant de session dans une carte ; ils disent comment retrouver une session (`list_sessions`, étiquettes, titre, état) ; `scripts/bascule.test.mjs` le tient.
5. `.claude-plugin/plugin.json`, `marketplace.json` et `LICENSE` nomment l'organisation (`D5`) ; aucune ligne `Responsable:` ne nomme la personne.
6. Le mot du secteur n'est plus dans l'arbre (`D6`) : le banc, avec la liste privée, le prouve.
7. Chaque test de skill dont un exemple a changé de contexte (`NORD`, `SUD`, `EST`) ou de libellé de session passe, ses chemins de jouet suivis ; la suite entière passe.
8. Aucun texte, commit, PR ni commentaire de ce ticket ne recopie une valeur du relevé privé ; la PR donne les comptes par catégorie avant et après, pas les valeurs.
9. `NOTES-DE-VERSION.md` dit ce qui a été retiré, par catégorie, les cartes retirées (`D4`), le changement d'auteur et de titulaire (`D5`), et ce qui reste dans l'historique (`A-254`) ; la version est la suivante de `main` au troisième chiffre.
10. `docs/agents/` dit, en une phrase, la règle d'écriture pour l'avenir (catégories et remplaçants d'`A-253`, rôles à la place des sessions, cartes d'un programme clos retirées), et que le banc la tient.

## Où

Comptes lus à `origin/main` (8.10.6) sauf mention ; « branche » est `claude/jolly-mayer-5c9pr2`.

| Dossier ou fichier | Ce qui change |
| --- | --- |
| `skills/chaine/tickets/references/gabarits/carte.map.md` | lignes `Architecte:`, `Conducteur:`, `Capitaine:`, `Relecteur:` (l. 11-12, 18-19) au rôle et à sa date ; colonne « Session » de `## Vagues`, `## Coût`, `## Dépassements` (l. 32, 39, 46) au libellé (`D1`, question 1) |
| `skills/chaine/tickets/references/gabarits/programme.md` | lignes `Architecte:`, `Capitaines:`, `Relecteurs:` (l. 11, 15-16) ; colonne « Session » de `## Coût` (l. 41) ; `## Passation` : « les sessions en vie » nommées par rôle et retrouvées par `list_sessions` |
| `skills/chaine/architecte/SKILL.md` | § 2 (l. 43-44 : `Architecte:` « la session en cours », « nommé par son `session_id` ») ; § 4 (l. 62, « par l'identifiant de la ligne `Capitaines:` ») ; § 6, point 3 (l. 101, `Architecte:` mise à jour) ; § 2, à la phase `fini` : la clôture d'un programme retire ses cartes et passations (`D4`) |
| `skills/chaine/architecte/references/lancement.md` | l. 39 (ligne `Conducteur:` de la carte), l. 126 (ligne `Relecteurs:`) ; les prompts à « <session_id de cette session> » **restent** (messages, `D1`) |
| `skills/chaine/chantier/SKILL.md` | § 1, « Fiche » (l. 43 : `Architecte:` et `Conducteur:` à l'identifiant) ; § 6, points 3 et 4 de la relève (l. 97-98) ; l'en-tête (l. 16, « ligne `Architecte:` remplie ») relu |
| `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` | l. 25 (`Architecte:` et `Conducteur:` « nomment la session »), l. 149 (`Conducteur:` mis à jour) |
| `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, `tickets.mjs`, leurs tests (`tickets.test.mjs`, `tickets-gate.test.mjs`) ; `scripts/docs/couts.mjs` (commentaire) | messages et jouets au libellé de rôle (question 1) ; `/^session_/` toujours refusé sur `Responsable:` |
| `skills/chaine/tickets/`, `revue-de-ticket/`, `fusionner/`, `criticite/`, `sujet/`, `socle-chaine-de-production/`, `architecte/` ; `skills/monorepo/socle-monorepo/`, `socle-tests/` | exemples d'identifiants et de chemins à contexte réel (104 / 24), chemins au sigle et mot du secteur (34 / 17 ; le mot seul : 7 / 4), constats « vécu sur … » (24 / 10) des `SKILL.md`, `CONTENU.md` et commentaires de tests ; la description du skill `tickets` (frontmatter) cite un identifiant à contexte réel |
| `skills/chaine/<skill du produit de lecture>/` | un chemin d'exemple au mot du secteur (`SKILL.md`, ligne de l'exemple du manifeste) ; le nom du produit reste (`D3`) |
| `docs/programmes/capitaine-a-jour-et-teste.programme.md`, `.passation.md`, `definitions-d-agents.programme.md`, `perimetre-fige.programme.md` | **retirés** (`D4`) |
| `docs/issues/capitaine-a-jour-et-teste/` (23 fichiers), `definitions-d-agents/` (3), `perimetre-fige/` (5) | lien vers la carte retirée → texte (`D4`) ; puis toutes catégories d'`A-253` ; `remontees-<projet>.spec.md` et sa source datée renommés, leurs liens suivis |
| `docs/programmes/socles-a-jour.programme.md` (10 identifiants) | identifiants → rôles (`D1`) ; `Responsable:` |
| `docs/issues/definitions-d-agents/issues/1-…`, `docs/issues/perimetre-fige/issues/2-…` | un identifiant chacun → rôle |
| `docs/issues/gouverner-nos-boucles/` (main : `map.md`, 190 identifiants ; branche : `map.md` 400, `passation/` 30 sur 8 fichiers, `preuve-suffisante.architecte.md` 35, neuf tickets 1 ou 2, deux `.patch` d'`essai-regime-8/` 1), `standard-documentation/` | toutes catégories ; **seconde PR** (« Ce qui reste douteux », point 1 ; question 3) |
| `NOTES-DE-VERSION.md` (21 lignes), `scripts/` (trois commentaires) | noms de dépôts de projets ; la note de cette version |
| `.claude-plugin/plugin.json`, `marketplace.json`, `LICENSE` | l'organisation comme auteur, propriétaire et titulaire (`D5`) |
| `scripts/depot-public.test.mjs` | neuf (`A-255`) |
| `scripts/bascule.test.mjs` | un test de plus : les textes de skills de `D1` |
| `.github/workflows/ci.yml` | le secret `DEPOT_PUBLIC_MOTS` passé en variable d'environnement au pas `pnpm test` ; le secret lui-même se pose par un admin, hors de ce ticket |
| `docs/agents/` | une phrase de règle d'écriture (« Quand le ticket est fait », point 10) |

## Surfaces

| Surface | Preuve |
| --- | --- |
| un identifiant de session réel ajouté à un fichier suivi, carte comprise, est refusé ; le fictif passe | `depot-public.test.mjs`, cas d'un fichier jouet |
| une adresse à domaine non réservé est refusée | `depot-public.test.mjs` |
| un contexte d'identifiant hors de la liste blanche est refusé, sans que le banc écrive un contexte réel (le cas de test utilise un contexte inventé, `QWZ`) | `depot-public.test.mjs` |
| une ligne `Responsable:` qui nomme quelqu'un est refusée ; le gabarit et les jouets passent | `depot-public.test.mjs` |
| un mot de la liste privée est refusé, sans casse ni accents, et le refus ne le cite pas | `depot-public.test.mjs`, liste privée jouet (mots inventés) passée par la variable d'environnement |
| sans liste privée, la couche 1 seule, dite ; en CI du dépôt, échec | `depot-public.test.mjs`, `GITHUB_REPOSITORY` simulé |
| un montant dans une carte passe (`D1`) | `depot-public.test.mjs` |
| les gabarits `carte.map.md` et `programme.md` ne demandent plus de `session_id` (aucun `{{session_id…}}`) et disent « rôle » ; `architecte/SKILL.md` § 2 dit `list_sessions` et les étiquettes, plus « nommé par son `session_id` » ; `chantier/SKILL.md` § 1 « Fiche » ne met plus `Conducteur:` à l'identifiant ; chaque phrase exigée à sa place | `scripts/bascule.test.mjs` (`exiger`, `interdire`, `entre`) |
| le gate `tickets` apparie `## Coût` et `## Dépassements` sur un libellé de rôle | `tickets.test.mjs`, jouets au libellé |
| aucun lien markdown vers une carte retirée | `git grep` des quatre noms de fichiers sous `docs/` (vide, hors l'historique) |
| l'arbre de `main` passe le banc | `pnpm test` |

## Vérification

```bash
timeout 600 node --test scripts/depot-public.test.mjs
DEPOT_PUBLIC_MOTS="$(cat <liste privée hors du dépôt>)" timeout 600 node --test scripts/depot-public.test.mjs
timeout 600 node --test scripts/bascule.test.mjs
git grep -n -E "programmes/(capitaine-a-jour-et-teste|definitions-d-agents|perimetre-fige)\." -- docs   # vide
git grep -n -E "session_id|session_0" -- skills/chaine/tickets/references/gabarits   # vide
env -u NODE_PATH timeout 1800 pnpm test
```

Mutations, chacune seule, le fichier remis après : un identifiant de session réel de forme valide ajouté à `socles-a-jour.programme.md` ; un contexte inventé dans un exemple de skill ; un mot de la liste privée jouet dans `README.md` ; `Responsable:` suivi d'un nom inventé dans une carte ; `{{session_id}}` remis dans `carte.map.md`. Chacune rougit son banc. « 12,34 $ » ajouté à une carte le laisse vert (`D1`).

## Hors périmètre

- La réécriture de l'historique, des branches distantes, des PR et de leurs commentaires (`A-254`, `D2`).
- Les identifiants de session des messages entre sessions et des commentaires de PR (prompts, demandes de relecture, verdicts, distributions) : ils ne sont pas dans l'arbre (`D1`).
- Les dépôts des projets : ils sont privés et nomment leurs clients librement ; aucun skill ne leur pose `depot-public.test.mjs`. Ils reçoivent seulement les gabarits et textes de `D1`.
- La ligne d'attribution des commits de la plateforme.
- La pose du secret `DEPOT_PUBLIC_MOTS` (un admin du dépôt).

## Comments

- 2026-11-27 — Écrit par un agent rédacteur, relevé fait sur `origin/main` à `3daedcd` et sur `claude/jolly-mayer-5c9pr2`. Le relevé détaillé est privé et n'est pas dans le dépôt. `needs-triage` : six questions au produit avant de le rendre prêt.
- 2026-11-28 — Question 2 tranchée par le produit (`P-63` (2)) ; questions 1, 3, 4, 5 et 6 posées au produit avec les recommandations de l'architecte.
- 2026-11-29 — Les cinq questions restantes tranchées par le produit (`P-67`) ; réponses versées en `D1` à `D6`, `A-253` à `A-255` amendées (coûts gardés dans les cartes, plus de motif de montant au banc, nom du produit de lecture hors de la liste privée, mot du secteur dedans), conséquences portées sous « Où », « Surfaces », « Vérification » et « Quand le ticket est fait » (lignes lues à `origin/main`, 8.10.6). Section des questions au produit retirée ; quatre questions à l'architecte, chacune avec sa recommandation, qui ne bloquent pas la première PR. `ready-for-agent`.
- 2026-11-29 — Questions de l'architecte tranchées sur les recommandations du rédacteur (`A-272`) ; section retirée.
