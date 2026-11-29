# Le dépôt prêt à être public : plus de nom de client, de personne, de session ni de coût dans ce qu'il porte, et un banc qui en refuse le retour

Status: ready-for-agent
Type: tâche
Modèle: opus — un remplacement sur plusieurs centaines de lignes de `docs/` où chaque occurrence se lit (un nom de projet dans un constat n'a pas le même remplaçant qu'un nom de dépôt dans une commande), des exemples de tests de skills à renommer sans casser leurs assertions, et un banc neuf dont les motifs se règlent contre le dépôt entier ; les questions au produit sont tranchées (`P-63` (2), `P-67`) : à repasser en `sonnet` pour la PR 2 (`A-273` (1)) si le relevé privé est découpé en lots par dossier.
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
| Nom du produit de lecture | 276 / 61 (dont 89 / 9 dans son propre skill) | 408 / 38 | 2 248 / 202 | 99 / 8 | reste (`D3`) |
| Identifiants de session réels (`session_0…`) | 0 (un fictif) | 248 / 5 | 473 / 21 | 0 (un fictif, `scripts/`) | lignes `Architecte:`, `Capitaine…:`, journaux, passations |
| Coûts de session en dollars | 0 réel (8 / 3 fictifs de tests ; 5 / 1 ordres de grandeur anonymes, voir plus bas) | 75 / 8 | 217 / 22 | 0 | `N,NN $` à côté d'un rôle ou d'un identifiant |
| Nom de la personne (nom, prénom, initiales) | 0 | 7 / 6 | 30 / 25 | 3 / 3 (`.claude-plugin/plugin.json`, `marketplace.json`, `LICENSE`) | `Responsable:`, « décision de … », nom de branche, auteur |
| Adresses électroniques réelles | 0 | 0 | 0 | 0 | seulement `example.org`, `noreply@…` |

**Recompté le 2026-11-29 sur `origin/main` à `e40f745` (plugin 9.1.0)**, mêmes motifs, lignes / fichiers : noms des dépôts de projets clients `skills/` 26 / 10, `docs/` 483 / 58, hors `skills/` et `docs/` 26 / 5 (`NOTES-DE-VERSION.md` 22, `scripts/` 4 fichiers de tests) ; sigles en contexte d'identifiant `skills/` 104 / 23, `docs/` 9 / 4 ; sigles en chemin et mot du secteur `skills/` 24 / 11, `docs/` 18 / 7, dont le mot seul `skills/` 7 / 4, `docs/` 18 / 7 ; identifiants de session réels `docs/` 277 / 8, `skills/` et `scripts/` 0 (le fictif seul, deux fichiers) ; nom de la personne `docs/` 12 / 11, racine 3 / 3, `skills/` 0. Les comptes de la branche du programme sont ceux de la table.

Ce qui **n'est pas** un vrai nom et reste, parce que le standard en a besoin comme exemple : `SPEC_ALL_SOC-1` et ses tickets, `ADR_ALL_ARC-n`, les contextes et trigrammes déjà fictifs des tests (`ALL`, `XYZ`, `ZZZ`, `ABC`, `NORD`, `DEMO`, `X`, `Y`), les trigrammes de domaine génériques (`LIC`, `FAC`, `PAY`, `STR`… : un domaine, pas un client), l'identifiant de session fictif `session_01AbCdEfGhIjKlMnOpQrStUv` de `skills/chaine/relecture/references/verdict.md` et `scripts/relecture.test.mjs`, les coûts fictifs des tests de `tickets` (`couts.test.mjs`, `tickets.test.mjs`), le nom de l'organisation propriétaire du dépôt (`MAJ-agency`), les noms des branches `claude/<mot>-<mot>-<hachage>` (sans initiales).

## Décisions

Numérotées provisoirement, à reporter sur la carte par l'architecte. Les six réponses du produit d'abord (`D1` à `D6`, dans l'ordre des questions qu'il a tranchées), puis les décisions de l'architecte sur ce ticket (`A-272`, `A-273`), puis les trois décisions du ticket, amendées par elles. Les lignes de code citées se lisent sur `origin/main` au moment de l'exécution (`A-273` (3)) ; les numéros donnés ici sont ceux d'`e40f745` (plugin 9.1.0).

### Les réponses du produit

**`D1` — `P-67` (1) — Plus d'identifiant de session dans une carte ni dans une passation ; on retrouve les sessions par `list_sessions` et leurs étiquettes.** Aucun dépôt privé ni artefact ne tient l'état vivant. Une carte (`*.programme.md`, `*.map.md`, `map.md`) et une passation gardent les **rôles, les tickets, les PR et les coûts** ; elles n'écrivent plus un `session_…`. Une session s'y nomme par son rôle, et quand la carte en distingue plusieurs du même rôle, par son rôle, son ticket ou son chantier et sa date (« conducteur du chantier 3, depuis le 2026-11-23 », « capitaine de `skills` du 2026-11-28 »). Pour la retrouver, l'architecte, le conducteur ou la session de suite lit `list_sessions` sans le filtre `tags` (refusé à une session) et garde les lignes dont le champ `tags` porte l'étiquette que les gabarits de lancement posent déjà : `role:conducteur` et `programme:<nom>`, `role:ticket` et `programme:<nom>`, `role:capitaine`, `role:relecteur`, `role:relecture` et `pr:<n>`, `chantier:<nom>` pour les filles ; le titre ne sert qu'à reconnaître le dépôt (`A-272` (4)) ; une session archivée n'est pas en vie ; `get_session` se joue ensuite sur l'identifiant que rend `list_sessions`, jamais sur un identifiant lu dans la carte. Conséquences :

- **dans `docs/`**, les cartes et passations qui restent (`D4` et `A-272` (3) retirent les autres) perdent leurs identifiants, par la règle d'`A-253` (rôle et date à la place) ;
- **dans les skills**, deux familles de textes changent (liste sous « Où ») : ceux qui demandent d'**écrire** un identifiant dans une carte (lignes de fiche `Architecte:`, `Conducteur:`, `Capitaine:` / `Capitaines:`, `Relecteur:` / `Relecteurs:` au rôle et à sa date, ou « absent » ; colonne « Session » de `## Vagues`, `## Coût` et `## Dépassements` au libellé, `A-272` (1) ; « nommé par son `session_id` » ; la relève qui met la ligne de fiche à l'identifiant du successeur) et ceux qui **retrouvent** une session par l'identifiant que la carte nomme (le contrôle de vie de l'architecte et du conducteur, le Relecteur cherché par sa ligne de fiche, le capitaine par `Capitaines:`, « la session dans la carte du programme » après un lancement) : ils lisent désormais `list_sessions` et les étiquettes ;
- **ce qui ne change pas** : les messages entre sessions (prompts de `lancement.md` et de `chantier/SKILL.md`, « architecte : <session_id de cette session> », lignes « à archiver : <session>… » écrites à l'architecte), les commentaires de PR à identifiant (`demande.mjs`, verdict `Session:`, distributions du Relecteur), et `get_session`, `send_message`, `archive_session` : ils portent un identifiant hors de toute carte commitée. La règle porte sur ce que l'arbre garde, pas sur ce que les sessions se disent ;
- **un projet privé** suit la même règle d'écriture, puisqu'il pose les mêmes gabarits ; le gate `tickets` garde `/^session_/` refusé sur `Responsable:` et n'exige plus d'identifiant ailleurs ; la clé de `## Dépassements` est le libellé (`A-272` (1)).

**`D2` — `P-63` (2) — L'historique est gardé tel quel ; seul l'arbre de `main` est nettoyé.** Aucune réécriture, aucun nouveau dépôt, aucune PR ni aucun commentaire publiés touchés. `A-254` passe de « proposée » à « décidée par le produit ».

**`D3` — `P-67` (2) — Le nom du produit de lecture reste.** Il nomme un skill du plugin et un paquet déjà publié : il reste dans son skill, `README.md`, `.claude-plugin/`, `NOTES-DE-VERSION.md` et `docs/`, y compris quand il désigne le dépôt de ce produit (c'est un produit de l'organisation, pas un client). Il n'entre pas dans la liste privée du banc (`A-255`). Ses numéros réels de spec et de règle restent dans `docs/` ; `skills/` prend les exemples du standard (`A-272` (2)).

**`D4` — `P-67` (3) — Les cartes et passations des programmes clos sont retirées de `main`** (`git rm`, l'historique les garde, `D2`) au lieu d'être récrites. Clos à `origin/main` (9.1.0) : la ligne `Phase:` dit `fini`. Sont retirés dans la première PR (`A-273` (1)) :

| Fichier | Lignes | Identifiants de session | Liens à défaire |
| --- | --- | --- | --- |
| `docs/programmes/capitaine-a-jour-et-teste.programme.md` | 217 | 40 | 23 fichiers de `docs/issues/capitaine-a-jour-et-teste/` |
| `docs/programmes/capitaine-a-jour-et-teste.passation.md` | 83 | 1 | 0 |
| `docs/programmes/definitions-d-agents.programme.md` | 76 | 16 | 3 fichiers de `docs/issues/definitions-d-agents/` |
| `docs/programmes/perimetre-fige.programme.md` | 106 | 18 | 5 fichiers de `docs/issues/perimetre-fige/` |

Aucun de ces programmes n'a de carte de chantier (`*.map.md`) dans `main`. Leurs **specs, tickets et sources restent** (ce ne sont ni des cartes ni des passations) et se récrivent par `A-253` ; chacun des 31 liens vers une carte retirée devient du texte (« carte du programme, retirée de `main` le <date> ; dans l'historique »), jamais un lien mort. Restent récrites, parce que leur programme est en cours : `docs/programmes/socles-a-jour.programme.md` (`Phase: suivi`, 91 lignes, 10 identifiants) et `docs/issues/gouverner-nos-boucles/map.md` ; les passations déjà lues de ce dernier programme sont retirées (`A-272` (3)). Un programme qui se clôt après ce ticket retire ses cartes et passations dans la PR qui le clôt (`architecte`, § 2, à la phase `fini` : une ligne de plus, sous « Où »).

**`D5` — `P-67` (4) — L'organisation remplace le responsable du produit comme auteur et titulaire.** `.claude-plugin/plugin.json` (`author.name`), `.claude-plugin/marketplace.json` (`owner.name`) et la ligne de copyright de `LICENSE` nomment l'organisation propriétaire du dépôt, `MAJ-agency`. Le texte de la licence MIT ne change pas ; le changement de titulaire est décidé par le produit (`P-67` (4)), et `NOTES-DE-VERSION.md` le dit en une ligne. La ligne `Responsable:` des cartes devient « le responsable du produit » (`A-253`).

**`D6` — `P-67` (5) — Le mot qui nomme le secteur des clients est retiré partout**, pas seulement à côté d'un sigle : dans un exemple, « un client » ou « un contexte » ; dans un chemin d'exemple, `clients/<slug>/` ; dans un constat, « un projet ». Le mot entre dans la liste privée du banc (`A-255`, couche 2), jamais en clair dans le banc. Relevé à `origin/main` (9.1.0), variantes accentuées ou non, casse ignorée : `skills/` 7 lignes / 4 fichiers, `docs/` 18 / 7 (branche du programme : 20 / 8), racine et `scripts/` 0.

### Les décisions de l'architecte sur ce ticket

**`A-272` — Quatre points laissés par `P-67`** (2026-11-29, recommandations du rédacteur retenues) :

1. **La clé de `## Dépassements`** est le libellé de rôle et de date de la colonne « Session », jamais un identifiant de session. L'appariement reste une égalité de cellules : le code du gate `tickets` (`plafondsDeLaCarte`) ne change pas ; ses messages (« la session qui mène le chantier » → « le rôle qui mène le chantier ») et ses jouets (`session_z`, `session_x`… → un libellé) suivent ; `couts.mjs` recopie le libellé tel quel.
2. **Les numéros réels du produit de lecture** restent dans `docs/` ; `skills/` prend les exemples du standard (`SPEC_ALL_SOC-1`, `SPEC_ALL_XYZ-1`).
3. **Les passations déjà lues du programme en cours sont closes** : `docs/issues/gouverner-nos-boucles/passation/` est **retiré**, pas récrit, dans la deuxième PR ; seule la dernière passation (`2026-11-27-reprise-architecte-plugin.md`, aucun identifiant) reste, avec les annexes qu'un fichier gardé cite encore. Sur la branche du programme, à `cf951d6` et après : 11 fichiers, dont 8 passations et 2 annexes retirées (les deux annexes ne sont citées que par la passation du 2026-11-18, retirée) ; liens à défaire dans `map.md` et `preuve-suffisante.architecte.md`, en texte comme pour `D4`.
4. **Le titre d'une session suffit à reconnaître son dépôt** (`<Projet> — Capitaine de fusion`, `<Projet> — Relecteur`) ; `lancement.md` ne change pas ses étiquettes ; `depot:<nom>` ne s'ajoute qu'en cas d'ambiguïté, par un autre ticket.

Et `P-67` (1) garde les coûts dans les cartes, sans identifiant de session : le banc ne refuse pas un montant.

**`A-273` — L'ordre du ticket et la place de son banc** (2026-11-29, relecture du ticket) :

1. **Trois PR, dans l'ordre**, chacune vers `main` :
   - **PR 1, le nettoyage de tout `main`, sans banc** : `skills/`, `scripts/`, la racine (`.claude-plugin/`, `LICENSE`, `NOTES-DE-VERSION.md`, `README.md`), et **toute** la documentation de `main`, `docs/issues/gouverner-nos-boucles/` et `docs/issues/standard-documentation/` compris dans leur état sur `main` ; les retraits de `D4` ;
   - **PR 2, la documentation du programme en cours** : celle de la branche du programme (`claude/jolly-mayer-5c9pr2`), nettoyée **sur sa branche** par `A-253`, le retrait de `passation/` (`A-272` (3)) compris, puis entrée dans `main` ; un conflit avec la PR 1 sur un fichier que les deux touchent (`map.md`, tickets) se résout en gardant la version de la branche, déjà nettoyée ;
   - **PR 3, le banc**, quand `main` est propre : `scripts/depot-public.test.mjs` (couche 1), le script et le workflow de la couche 2.
2. **Deux couches, deux lieux** : la couche 1 (motifs génériques) est un banc ordinaire de `pnpm test`, joué sur toute PR, **fourches comprises** (elle ne lit aucun secret) ; la couche 2 (la liste privée) est un script à part, hors de `pnpm test`, joué par un workflow séparé sur un push vers `main` et à la main, qui lit le secret `DEPOT_PUBLIC_MOTS` et **échoue visiblement s'il manque** : aucune PR n'est rougie par un secret absent, et une PR de fourche, qui ne voit pas les secrets, ne joue que la couche 1.
3. Les lignes citées se lisent sur `origin/main` au moment de l'exécution, pas sur la branche de documentation.

### Les décisions du ticket

**`A-253` — La règle de remplacement, par catégorie.** Chaque occurrence se lit ; le remplaçant dépend du rôle de la phrase, jamais un rechercher-remplacer aveugle. Amendée par `D1`, `D3`, `D5`, `D6` et `A-272` :

| Catégorie | Remplaçant |
| --- | --- |
| Nom d'un dépôt de projet client | « un projet », « le premier projet », « un deuxième projet » quand la phrase en distingue deux ; dans une commande ou un chemin d'exemple, `<projet>` ; un numéro de PR d'un autre dépôt (`<projet> #1986`) devient « une PR d'un projet » ; un **nom de fichier** qui le porte se renomme (`remontees-<projet>.spec.md` → `remontees-d-un-projet.spec.md`, et sa source datée de même), ses liens suivis |
| Sigle de client en contexte d'identifiant | un contexte fictif à un seul sens dans tout le dépôt, `NORD` pour le premier, `SUD` pour le second, `EST` pour le troisième ; l'identifiant garde sa forme (`RULE_NORD_LIC-05`), ses assertions et ses chemins (`docs/metier/regles/nord/…`) suivent |
| Sigle en chemin, mot du secteur (`D6`) | `clients/<slug>/` pour le chemin d'exemple, « un client » ou « un contexte » pour le mot, partout |
| Trigramme réel d'un projet client, numéro réel | dans `skills/` : `SPEC_ALL_SOC-1` (déjà l'exemple du standard) ou `SPEC_ALL_XYZ-1` ; dans `docs/` : « la spec du projet » ou « une règle du projet », sans numéro, sauf quand le numéro est la preuve d'un constat, où il devient `<spec du projet>.<NN>` |
| Trigramme et numéros du produit de lecture (`D3`, `A-272` (2)) | dans `skills/`, comme la ligne précédente ; dans `docs/`, inchangés |
| Nom du produit de lecture (`D3`) | inchangé |
| Identifiant de session (`D1`) | le rôle, et quand la phrase en distingue plusieurs, le rôle avec son ticket, son chantier ou sa date (« l'architecte du 2026-11-23 », « le deuxième capitaine ») ; `<session>` dans un gabarit ou une commande d'exemple ; jamais un identifiant abrégé |
| Coût d'une session (`D1`) | **gardé** dans les cartes, à côté du rôle et du ticket, sans identifiant ; ailleurs, inchangé |
| Nom de la personne (`D5`) | « le responsable du produit » (ligne `Responsable:` comprise) ; « décision du produit » à la place de « décision de … » ; l'organisation comme auteur et titulaire |
| Initiales dans un nom de branche cité | le nom de la branche est cité tel quel s'il est vivant (on ne renomme pas une branche distante) ; sinon « la branche du 2026-11-23 » |

**`A-254` — L'historique git n'est pas réécrit** (décidée par le produit, `D2`). Ce ticket corrige l'arbre de `main` par des commits ordinaires. Il ne réécrit, ne force et ne supprime rien : réécrire l'historique est interdit (hooks d'agent : pas de push forcé). Ce qu'il ne fait donc **pas**, et qu'il écrit dans ses PR et dans `NOTES-DE-VERSION.md` :

- les anciens commits de `main` gardent tout ce qui est relevé ici, lisibles par `git log -p`, par un clone complet et sur GitHub, y compris les cartes et passations retirées (`D4`, `A-272` (3)) ;
- les messages de commit gardent leurs lignes d'attribution à identifiant de session, et chaque commit garde son auteur (nom et adresse) ;
- les branches distantes déjà poussées, les PR, leurs corps et leurs commentaires sur GitHub ne sont pas touchés ;
- les attributions des commits à venir et les commentaires de PR à identifiant (verdicts, distributions, demandes de relecture) sont hors de l'arbre.

**`A-255` — Un banc du dépôt refuse le retour, en deux couches** (PR 3, `A-273`). **Le banc n'écrit aucun nom réel, ni en clair ni en empreintes** (des empreintes de sigles courts ou d'un mot du dictionnaire se retrouvent par force brute : elles diraient quels clients sont clients) ; ce qu'aucun motif générique ne prend vient d'une liste lue hors du dépôt. Les deux couches lisent `git ls-files`. Amendée par `D1`, `D3`, `D6`, `A-272`, `A-273` :

1. **Couche 1, motifs génériques : `scripts/depot-public.test.mjs`**, joué par `pnpm test` (le motif `scripts/*.test.mjs` de `package.json` le prend déjà), donc par la CI de toute PR, fourches comprises. Ses motifs ne nomment rien de réel, et ses deux listes sont **fermées**, écrites dans le banc :
   - **identifiant de session** `session_0[0-9A-Za-z]{20,}`, partout, cartes comprises (`D1`), hors la liste des identifiants fictifs : `session_01AbCdEfGhIjKlMnOpQrStUv` seul (`skills/chaine/relecture/references/verdict.md`, `scripts/relecture.test.mjs`) ;
   - **adresse électronique** dont le domaine n'est pas réservé (`example.org`, `example.com`, `example.net`) ni de service (`noreply@github.com`, `noreply@anthropic.com`, `git@github.com`) ;
   - **contexte d'identifiant** : `(RULE|SPEC|ADR|DSG|DOC|REQ)_([A-Z][A-Z0-9]*)_` dont le contexte n'est pas dans la liste fermée des contextes admis, **`ALL`, `NORD`, `SUD`, `EST`**, et rien d'autre (relevé à 9.1.0 : `ALL` est le seul contexte fictif en usage dans un identifiant ; les gabarits écrivent `<CTX>` et `<SLUG>`, que le motif ne prend pas ; `SPEC_ALL_XYZ-1` et les autres exemples fictifs sont des trigrammes, sous `ALL`). Un contexte nouveau s'ajoute à la liste par une PR qui le dit. C'est cette liste blanche, et non une liste noire, qui tient les sigles de clients hors du dépôt sans les écrire ;
   - **ligne `Responsable:`** (en début de ligne, ou après un `\n` littéral dans une chaîne) dont la valeur n'est pas « le responsable du produit », hors des fichiers exemptés, déclarés **par chemin** dans le banc et seulement eux : les gabarits `skills/chaine/tickets/references/gabarits/carte.map.md` et `skills/chaine/tickets/references/gabarits/programme.md` (valeur à accolades), les jouets `skills/chaine/tickets/references/scripts/verify/tickets.test.mjs`, `skills/chaine/tickets/references/scripts/verify/tickets-gate.test.mjs` et `skills/chaine/fusionner/scripts/sujet-fusionner.test.mjs` (noms fictifs et identifiants de jouet), et `scripts/depot-public.test.mjs` lui-même ;
   - **auteur** : `author.name` de `.claude-plugin/plugin.json`, `owner.name` de `.claude-plugin/marketplace.json` et la ligne de copyright de `LICENSE` nomment `MAJ-agency` (`D5`).

   **Pas de motif de montant** : `P-67` (1) garde les coûts dans les cartes (`A-272`).
2. **Couche 2, la liste privée : `scripts/depot-public-mots.mjs`**, un script à part, que `pnpm test` ne prend pas (son nom ne finit pas par `.test.mjs`), joué par un workflow séparé, `.github/workflows/depot-public.yml`, sur un push vers `main` et à la main (`workflow_dispatch`), jamais sur une PR. La liste : les noms des dépôts de projets clients, le mot du secteur (`D6`), le nom de la personne et ses initiales, et les trigrammes réels d'un projet client qu'aucun motif générique ne prend ; **pas** le nom du produit de lecture (`D3`). Elle n'est jamais commitée. Le script la lit dans `DEPOT_PUBLIC_MOTS` (un mot ou un motif par ligne, comparés sans casse ni accents), que le workflow reçoit du secret du même nom, et qu'en local pose qui la détient. Variable absente ou vide : le script **échoue** (sortie non nulle, « liste privée absente : `DEPOT_PUBLIC_MOTS` non posé »), et le workflow est rouge sur `main`, visible, sans rougir aucune PR. Un refus nomme le fichier et la ligne, **jamais le mot** (« mot de la liste privée n° 3 »), pour qu'un journal de CI public ne le recopie pas. Ses jouets, dans `scripts/depot-public.test.mjs`, utilisent des mots inventés.

Le banc est un banc **de ce dépôt** : aucun skill ne le pose dans un projet (un projet privé a le droit de nommer ses clients), et il ne s'ajoute pas au contrat du socle. Les textes de skills changés par `D1` ont leur propre banc, dans `scripts/bascule.test.mjs` (sous « Surfaces »), qui entre avec la PR 1.

## Ce qui reste douteux

Rien qu'une session qui code ce ticket ait à trancher. Restent des faits à connaître :

1. **Le volume de la PR 2** : plus de 2 000 lignes sur la branche du programme, dans des cartes que l'architecte réécrit à chaque tour. L'architecte de ce programme la joue, ou la session qu'il lance, carte en pause pendant sa réécriture (`A-273` (1)).
2. **Les ordres de grandeur de coût** de `chaine-de-production.md` du socle restent : le banc ne lit aucun montant.
3. **Le secret `DEPOT_PUBLIC_MOTS`** se pose par un admin du dépôt ; tant qu'il n'est pas posé, le workflow de la couche 2 est rouge sur `main`, et seulement lui (`A-273` (2)). La PR 3 le dit à l'architecte, qui le demande au produit.

## Quand le ticket est fait

Par PR, dans l'ordre d'`A-273` (1).

**PR 1 — le nettoyage de `main`, sans banc**

1. `git grep -E "session_0[0-9A-Za-z]{20,}"` sur l'arbre de la PR ne rend que le fictif, dans ses deux fichiers ; aucun identifiant réel ne reste dans `docs/`, `docs/issues/gouverner-nos-boucles/` et `docs/issues/standard-documentation/` compris dans leur état sur `main`.
2. Les quatre fichiers de `D4` ne sont plus dans l'arbre ; aucun lien vers eux ne reste (31 fichiers, liens récrits en texte) ; `socles-a-jour.programme.md` et `docs/issues/gouverner-nos-boucles/map.md` n'ont plus d'identifiant de session et gardent rôles, tickets, PR et coûts.
3. Les gabarits `carte.map.md` et `programme.md` ne demandent plus d'écrire un identifiant de session ; les textes d'`architecte`, `chantier`, `lancement.md` et `chaine-de-production.md` listés sous « Où » n'écrivent ni ne lisent plus un identifiant dans une carte : ils retrouvent une session par `list_sessions` et ses étiquettes ; `scripts/bascule.test.mjs` le tient.
4. Le gate `tickets` apparie `## Coût` et `## Dépassements` sur un libellé de rôle ; ses messages et ses jouets suivent (`A-272` (1)).
5. `.claude-plugin/plugin.json`, `marketplace.json` et `LICENSE` nomment l'organisation (`D5`) ; aucune ligne `Responsable:` hors des fichiers exemptés d'`A-255` ne nomme quelqu'un.
6. Aucun nom de dépôt de projet client, sigle de client, mot du secteur ni nom de la personne ne reste dans l'arbre, et aucun contexte d'identifiant hors de `ALL`, `NORD`, `SUD`, `EST` : vérifié avec la liste privée, par la commande de la couche 2 jouée à la main (le script n'existe pas encore : `git grep -i -f` sur la liste, hors du dépôt), les comptes seuls dans la PR.
7. Chaque test de skill dont un exemple a changé de contexte (`NORD`, `SUD`, `EST`) ou de libellé de session passe, ses chemins de jouet suivis ; `pnpm test` passe.
8. `NOTES-DE-VERSION.md` dit ce qui a été retiré, par catégorie, les cartes retirées (`D4`), le changement d'auteur et de titulaire (`D5`), et ce qui reste dans l'historique (`A-254`) ; la version est la suivante de `main` au troisième chiffre.
9. `docs/agents/` dit, en une phrase, la règle d'écriture pour l'avenir (catégories et remplaçants d'`A-253`, rôles à la place des sessions, cartes et passations d'un programme clos retirées), et que le banc la tiendra (PR 3).

**PR 2 — la documentation du programme en cours**

10. Sur la branche du programme, `docs/issues/gouverner-nos-boucles/` (`map.md`, tickets, specs, annexes, `preuve-suffisante.architecte.md`, `essai-regime-8/`) et `docs/issues/standard-documentation/` sont récrits par `A-253` : aucun identifiant de session réel, aucun nom de la liste privée.
11. `passation/` ne garde que `2026-11-27-reprise-architecte-plugin.md` (`A-272` (3)) : les 8 autres passations et les 2 annexes sont retirées, et aucun lien vers elles ne reste (`map.md`, `preuve-suffisante.architecte.md` récrits en texte).
12. Entrée dans `main`, l'arbre repasse les critères 1 et 6.

**PR 3 — le banc**

13. `scripts/depot-public.test.mjs` (couche 1) est vert dans `pnpm test` sur l'arbre de `main`, et sur une PR de fourche (aucun secret lu).
14. `scripts/depot-public-mots.mjs` (couche 2), joué avec la liste privée, est vert sur l'arbre de `main` ; sans elle, il échoue en le disant ; `.github/workflows/depot-public.yml` le joue sur un push vers `main` et à la main, jamais sur une PR.
15. Aucun texte, commit, PR ni commentaire de ce ticket ne recopie une valeur du relevé privé ; chaque PR donne les comptes par catégorie avant et après, pas les valeurs.

## Où

Lignes et comptes lus à `origin/main` `e40f745` (plugin 9.1.0) sauf mention ; « branche » est `claude/jolly-mayer-5c9pr2`. À relire sur `origin/main` au moment de l'exécution (`A-273` (3)).

**PR 1**

| Dossier ou fichier | Ce qui change |
| --- | --- |
| `skills/chaine/tickets/references/gabarits/carte.map.md` | lignes `Architecte:`, `Conducteur:`, `Capitaine:`, `Relecteur:` (l. 11-12, 18-19) au rôle et à sa date ; colonne « Session » de `## Vagues`, `## Coût`, `## Dépassements` (l. 32, 39, 46) au libellé (`A-272` (1)) |
| `skills/chaine/tickets/references/gabarits/programme.md` | lignes `Architecte:`, `Capitaines:`, `Relecteurs:` (l. 11, 15-16) ; colonne « Session » de `## Coût` (l. 41) ; `## Passation` (l. 46) : « les sessions en vie » nommées par rôle et retrouvées par `list_sessions` |
| `skills/chaine/architecte/SKILL.md` | **écrire** : § 0, point 4 (l. 21, `Architecte:` « remplie par `get_session` ») ; § 2 (l. 43-44 : `Architecte:` « la session en cours », « nommé par son `session_id` ») ; § 4 (l. 68, « le conducteur dans la ligne du chantier, le capitaine dans `Capitaines:`, le Relecteur dans `Relecteurs:` ») ; § 6, point 3 (l. 101, `Architecte:` mise à jour). **Retrouver** : § 4 (l. 62, « par l'identifiant de la ligne `Capitaines:` » ; l. 66, « la session que nomme la ligne `Relecteurs:` ») ; § 5, « Contrôle de vie » (l. 79, « trouvées par les identifiants de la carte »). § 2, à la phase `fini` : la clôture d'un programme retire ses cartes et passations (`D4`) |
| `skills/chaine/architecte/references/lancement.md` | l. 39 (ligne `Conducteur:` de la carte) ; « Après le lancement », l. 119 (« La session dans la carte du programme ») ; l. 126 (ligne `Relecteurs:`) ; les prompts à « <session_id de cette session> » **restent** (messages, `D1`) ; étiquettes inchangées (`A-272` (4)) |
| `skills/chaine/chantier/SKILL.md` | l'en-tête (l. 16, « ligne `Architecte:` remplie ») ; § 0, point 6 (l. 26, `get_session` « sur l'identifiant » de la ligne `Relecteur:`) ; § 1, « Fiche » (l. 43 : `Architecte:` et `Conducteur:` à l'identifiant) ; § 6, point 1, « Contrôle de vie » (l. 91 : « les identifiants de la ligne `Capitaines:` », « l'identifiant de la ligne `Relecteur:` ») ; § 6, point 1 bis (l. 93, ligne de `## Dépassements` « session, ticket… ») ; relève, gestes 3 et 4 (l. 97-98) |
| `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` | l. 25 (`Architecte:` et `Conducteur:` « nomment la session »), l. 149 (`Conducteur:` mis à jour) |
| `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, `tickets.mjs`, leurs tests (`tickets.test.mjs`, `tickets-gate.test.mjs`, 14 jouets à identifiant de jouet) ; `skills/chaine/tickets/references/scripts/docs/couts.mjs` (commentaire, l. 5-6) | messages et jouets au libellé de rôle (`A-272` (1)) ; `/^session_/` toujours refusé sur `Responsable:` ; aucun changement d'appariement |
| `scripts/bascule.test.mjs` | un test de plus : les textes de skills de `D1` (sous « Surfaces ») |
| `skills/chaine/tickets/`, `revue-de-ticket/`, `fusionner/`, `criticite/`, `sujet/`, `socle-chaine-de-production/`, `architecte/` ; `skills/monorepo/socle-monorepo/`, `socle-tests/` | exemples d'identifiants à contexte réel (104 / 23), chemins au sigle et mot du secteur (24 / 11 ; le mot seul : 7 / 4), noms de dépôts de projets dans les constats « vécu sur … » et commentaires de tests (26 / 10) des `SKILL.md`, `CONTENU.md` et tests ; la description du skill `tickets` (frontmatter) cite un identifiant à contexte réel |
| `skills/chaine/<skill du produit de lecture>/` | un chemin d'exemple au mot du secteur (`SKILL.md`, ligne de l'exemple du manifeste) ; le nom du produit reste (`D3`) |
| `docs/programmes/capitaine-a-jour-et-teste.programme.md`, `.passation.md`, `definitions-d-agents.programme.md`, `perimetre-fige.programme.md` | **retirés** (`D4`) |
| `docs/issues/capitaine-a-jour-et-teste/` (23 fichiers), `definitions-d-agents/` (3), `perimetre-fige/` (5) | lien vers la carte retirée → texte (`D4`) ; puis toutes catégories d'`A-253` ; `remontees-<projet>.spec.md` et sa source datée renommés, leurs liens suivis |
| `docs/programmes/socles-a-jour.programme.md` (10 identifiants) | identifiants → rôles (`D1`) ; `Responsable:` |
| `docs/issues/gouverner-nos-boucles/` **dans son état sur `main`** (`map.md`, 190 identifiants ; specs, tickets, sources), `docs/issues/standard-documentation/` sur `main`, `docs/issues/definitions-d-agents/issues/1-…`, `docs/issues/perimetre-fige/issues/2-…` (un identifiant chacun), et tout le reste de `docs/` | toutes catégories d'`A-253` |
| `NOTES-DE-VERSION.md` (22 lignes), `scripts/` (4 fichiers de tests, commentaires) | noms de dépôts de projets ; la note de cette version |
| `.claude-plugin/plugin.json`, `marketplace.json`, `LICENSE` | l'organisation comme auteur, propriétaire et titulaire (`D5`) |
| `docs/agents/` | une phrase de règle d'écriture (critère 9) |

**PR 2** (sur la branche du programme)

| Dossier ou fichier | Ce qui change |
| --- | --- |
| `docs/issues/gouverner-nos-boucles/` (branche : `map.md` 400 identifiants, `preuve-suffisante.architecte.md` 35, neuf tickets 1 ou 2, deux `.patch` d'`essai-regime-8/` 1) ; `docs/issues/standard-documentation/` | toutes catégories d'`A-253` |
| `docs/issues/gouverner-nos-boucles/passation/` | **retiré** (`A-272` (3)) sauf `2026-11-27-reprise-architecte-plugin.md` : 8 passations (30 identifiants) et 2 annexes ; liens défaits dans `map.md` et `preuve-suffisante.architecte.md` |

**PR 3**

| Dossier ou fichier | Ce qui change |
| --- | --- |
| `scripts/depot-public.test.mjs` | neuf, couche 1, dans `pnpm test` (`A-255`) |
| `scripts/depot-public-mots.mjs` | neuf, couche 2, hors de `pnpm test` |
| `.github/workflows/depot-public.yml` | neuf : `on: push` vers `main` et `workflow_dispatch`, jamais `pull_request` ; passe le secret `DEPOT_PUBLIC_MOTS` en variable d'environnement au seul pas du script ; le secret lui-même se pose par un admin, hors de ce ticket |
| `.github/workflows/ci.yml` | **inchangé** : `pnpm test` y prend la couche 1, sans secret |

## Surfaces

| Surface | Preuve |
| --- | --- |
| les gabarits `carte.map.md` et `programme.md` ne portent plus de `{{session_id…}}` et disent « rôle » ; `architecte/SKILL.md` § 2 dit `list_sessions` et les étiquettes, plus « nommé par son `session_id` » ; `chantier/SKILL.md` § 1 « Fiche » ne met plus `Conducteur:` à l'identifiant ; chaque phrase exigée à sa place | `scripts/bascule.test.mjs` (`exiger`, `interdire`, `entre`) |
| le contrôle de vie de l'architecte (§ 5) et du conducteur (§ 6, point 1), le Relecteur cherché par l'architecte (§ 4) et par le conducteur (§ 0, point 6), le capitaine cherché par l'architecte (§ 4), et « Après le lancement » de `lancement.md` retrouvent les sessions par `list_sessions` et leurs étiquettes ; « les identifiants de la carte », « l'identifiant de la ligne `Capitaines:` », « la session que nomme la ligne `Relecteurs:` » et « l'identifiant de la ligne `Relecteur:` » n'y sont plus | `scripts/bascule.test.mjs` |
| le gate `tickets` apparie `## Coût` et `## Dépassements` sur un libellé de rôle, et refuse toujours un identifiant sur `Responsable:` | `tickets.test.mjs`, jouets au libellé |
| aucun lien markdown vers une carte ou une passation retirée | `git grep` des noms de fichiers retirés sous `docs/` (vide) ; PR 1 pour `D4`, PR 2 pour `passation/` |
| un identifiant de session réel ajouté à un fichier suivi, carte comprise, est refusé ; le fictif passe | `depot-public.test.mjs`, fichier jouet |
| une adresse à domaine non réservé est refusée | `depot-public.test.mjs` |
| un contexte d'identifiant hors de `ALL`, `NORD`, `SUD`, `EST` est refusé, sans que le banc écrive un contexte réel (le jouet utilise un contexte inventé, `QWZ`) ; `<CTX>` passe | `depot-public.test.mjs` |
| une ligne `Responsable:` qui nomme quelqu'un est refusée hors des fichiers exemptés ; dans un fichier exempté, elle passe | `depot-public.test.mjs` |
| un auteur autre que l'organisation dans `plugin.json`, `marketplace.json` ou `LICENSE` est refusé | `depot-public.test.mjs`, copies jouets |
| un montant dans une carte passe | `depot-public.test.mjs` |
| la couche 1 ne lit aucune variable d'environnement de secret : elle passe pareil sur une PR de fourche | `depot-public.test.mjs`, joué sans `DEPOT_PUBLIC_MOTS` |
| un mot de la liste privée est refusé, sans casse ni accents, et le refus ne le cite pas | `depot-public.test.mjs`, qui joue `depot-public-mots.mjs` sur un jouet avec une liste de mots inventés |
| sans `DEPOT_PUBLIC_MOTS`, `depot-public-mots.mjs` échoue en le disant | `depot-public.test.mjs`, variable retirée |
| le workflow de la couche 2 ne se déclenche que sur un push vers `main` et à la main | `depot-public.test.mjs`, lecture des clés `on:` de `depot-public.yml` |

## Vérification

```bash
# PR 1
timeout 600 node --test scripts/bascule.test.mjs
git grep -n -E "programmes/(capitaine-a-jour-et-teste|definitions-d-agents|perimetre-fige)\." -- docs   # vide
git grep -n -E "session_id|session_0" -- skills/chaine/tickets/references/gabarits   # vide
git grep -c -E "session_0[0-9A-Za-z]{20,}"   # le fictif seul, deux fichiers
git grep -c -i -f <liste privée hors du dépôt>   # vide ; comptes seuls dans la PR
env -u NODE_PATH timeout 1800 pnpm test
# PR 2, sur la branche du programme
ls docs/issues/gouverner-nos-boucles/passation/   # la seule passation du 2026-11-27
git grep -n "passation/2026-11-1\|passation/2026-11-2[13]\|annexe-" -- docs   # vide
# PR 3
timeout 600 node --test scripts/depot-public.test.mjs
env -u DEPOT_PUBLIC_MOTS node scripts/depot-public-mots.mjs; echo $?   # non nul, « liste privée absente »
DEPOT_PUBLIC_MOTS="$(cat <liste privée hors du dépôt>)" node scripts/depot-public-mots.mjs   # 0
env -u NODE_PATH timeout 1800 pnpm test
```

Mutations, chacune seule, le fichier remis après : un identifiant de session réel de forme valide ajouté à `socles-a-jour.programme.md` ; un contexte inventé dans un exemple de skill ; `Responsable:` suivi d'un nom inventé dans une carte ; un autre nom dans `author.name` ; `{{session_id}}` remis dans `carte.map.md` ; « les identifiants de la carte » remis au contrôle de vie de l'architecte ; un mot de la liste privée jouet dans `README.md`, joué par `depot-public-mots.mjs`. Chacune rougit son banc. « 12,34 $ » ajouté à une carte le laisse vert (`P-67` (1)).

## Hors périmètre

- La réécriture de l'historique, des branches distantes, des PR et de leurs commentaires (`A-254`, `D2`).
- Les identifiants de session des messages entre sessions et des commentaires de PR (prompts, demandes de relecture, verdicts, distributions) : ils ne sont pas dans l'arbre (`D1`).
- Les dépôts des projets : ils sont privés et nomment leurs clients librement ; aucun skill ne leur pose `depot-public.test.mjs` ni `depot-public-mots.mjs`. Ils reçoivent seulement les gabarits et textes de `D1`.
- Une étiquette `depot:<nom>` aux lancements (`A-272` (4)).
- La ligne d'attribution des commits de la plateforme.
- La pose du secret `DEPOT_PUBLIC_MOTS` (un admin du dépôt).

## Comments

- 2026-11-27 — Écrit par un agent rédacteur, relevé fait sur `origin/main` à `3daedcd` et sur `claude/jolly-mayer-5c9pr2`. Le relevé détaillé est privé et n'est pas dans le dépôt. `needs-triage` : six questions au produit avant de le rendre prêt.
- 2026-11-28 — Question 2 tranchée par le produit (`P-63` (2)) ; questions 1, 3, 4, 5 et 6 posées au produit avec les recommandations de l'architecte.
- 2026-11-29 — Les cinq questions restantes tranchées par le produit (`P-67`) ; réponses versées en `D1` à `D6`, `A-253` à `A-255` amendées (coûts gardés dans les cartes, plus de motif de montant au banc, nom du produit de lecture hors de la liste privée, mot du secteur dedans), conséquences portées sous « Où », « Surfaces », « Vérification » et « Quand le ticket est fait » (lignes lues à `origin/main`, 8.10.6). Section des questions au produit retirée ; quatre questions à l'architecte, chacune avec sa recommandation, qui ne bloquent pas la première PR. `ready-for-agent`.
- 2026-11-29 — Questions de l'architecte tranchées sur les recommandations du rédacteur (`A-272`) ; section retirée.
- 2026-11-29 — Après relecture par un agent neuf : `A-272` (1) à (4) et `A-273` (1) à (3) reportés sous « Décisions », plus aucun renvoi à une question ; trois PR (nettoyage de tout `main` sans banc, documentation du programme en cours, banc), `gouverner-nos-boucles/` et `standard-documentation/` rangés sans contradiction (état de `main` en PR 1, branche en PR 2) ; `passation/` retiré, sauf la dernière, avec son critère et sa surface ; banc en deux couches (couche 1 dans `pnpm test`, fourches comprises ; couche 2, script et workflow à part sur push vers `main` et à la main, échec visible sans secret, aucune PR rougie) ; listes du banc fermées (contextes `ALL`, `NORD`, `SUD`, `EST` ; fichiers exemptés de `Responsable:` par chemin) ; textes de skills qui retrouvent une session par la carte ajoutés à « Où » et aux surfaces de `bascule.test.mjs` ; chemin de `couts.mjs` corrigé. Lignes et comptes relus sur `origin/main` à `e40f745` (plugin 9.1.0).
