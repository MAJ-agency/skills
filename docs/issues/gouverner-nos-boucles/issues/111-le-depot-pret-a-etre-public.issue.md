# Le dépôt prêt à être public : plus de nom de client, de personne ni d'identifiant de session dans ce que `main` porte

Status: ready-for-agent
Type: tâche
Modèle: opus
Blocked by: —
Dépendances: —
Fichiers chauds: `docs/programmes/*.programme.md` et `*.passation.md` (cartes vivantes : l'architecte y écrit à chaque tour) ; `docs/issues/gouverner-nos-boucles/map.md` et `passation/` ; `NOTES-DE-VERSION.md` et `.claude-plugin/plugin.json` (chaque ticket livré les touche) ; les tests des skills `tickets`, `revue-de-ticket`, `fusionner`, `criticite`, `socle-monorepo`, `socle-tests` (exemples d'identifiants).

## Le besoin

`MAJ-agency/skills` est public. Il porte encore, en clair, ce qu'un dépôt public ne doit pas porter :

- les **noms des dépôts de projets clients** que les programmes ont outillés, et le nom du produit de lecture de la MOA hors du skill qui le branche ;
- les **sigles réels des clients** de ces projets, comme contexte d'identifiant (`RULE_<CTX>_…`, `SPEC_<CTX>_…`), comme chemin d'exemple (`<dossier>/<sigle>/…`) et dans le mot qui nomme leur secteur ;
- les **trigrammes réels** d'un projet (`SPEC_ALL_<TRI>-n` d'une spec réelle, avec son numéro et son ticket), là où le standard n'a besoin que d'un exemple ;
- les **identifiants de session** de la plateforme (architectes, capitaines, conducteurs, filles, rédacteurs), avec leurs dates, leur modèle et le compte qui les a ouvertes ;
- les **coûts** de chaque session, en dollars, souvent à côté de son rôle et de son identifiant (le coût reste, l'identifiant part : `P-67` (1)) ;
- le **nom et le prénom du responsable du produit**, dans les cartes (ligne `Responsable:`), dans des tickets qui citent sa décision, dans un nom de branche qui porte ses initiales, et comme auteur du plugin.

Aucune adresse électronique réelle n'est dans les fichiers : les tests n'utilisent que des domaines réservés (`example.org`) et des adresses de service. L'adresse de l'auteur est dans les métadonnées des commits, pas dans l'arbre.

Le besoin : **ce que l'arbre de `main` porte ne nomme plus ni client, ni projet client, ni personne, ni session**. Ce ticket est la première des trois PR d'`A-273` : le nettoyage de `main` (`A-274`). La documentation du programme en cours et le banc qui refusera leur retour viennent après, chacun dans son ticket, écrit sur l'arbre que la PR d'avant laisse.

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

Numérotées provisoirement, à reporter sur la carte par l'architecte. Les six réponses du produit d'abord (`D1` à `D6`, dans l'ordre des questions qu'il a tranchées), puis les décisions de l'architecte sur ce ticket (`A-272` à `A-274`), puis les deux décisions du ticket, amendées par elles. Les lignes citées se lisent sur `origin/main` au moment de l'exécution (`A-273` (3)) ; les numéros donnés ici sont ceux d'`e40f745` (plugin 9.1.0).

### Les réponses du produit

**`D1` — `P-67` (1) — Plus d'identifiant de session dans une carte ni dans une passation ; on retrouve les sessions par `list_sessions` et leurs étiquettes.** Aucun dépôt privé ni artefact ne tient l'état vivant. Une carte (`*.programme.md`, `*.map.md`, `map.md`) et une passation gardent les **rôles, les tickets, les PR et les coûts** ; elles n'écrivent plus un `session_…`. Une session s'y nomme par son rôle, et quand la carte en distingue plusieurs du même rôle, par son rôle, son ticket ou son chantier et sa date (« conducteur du chantier 3, depuis le 2026-11-23 », « capitaine de `skills` du 2026-11-28 », « fille du 2026-11-28 »). Pour la retrouver, l'architecte, le conducteur ou la session de suite lit `list_sessions` sans le filtre `tags` (refusé à une session) et garde les lignes dont le champ `tags` porte l'étiquette que les gabarits de lancement posent déjà : `role:conducteur` et `programme:<nom>`, `role:ticket` et `programme:<nom>`, `role:capitaine`, `role:relecteur`, `role:relecture` et `pr:<n>`, `chantier:<nom>` pour les filles ; le titre ne sert qu'à reconnaître le dépôt ou le ticket (`A-272` (4)) ; une session archivée n'est pas en vie ; `get_session` se joue ensuite sur l'identifiant que rend `list_sessions`, jamais sur un identifiant lu dans la carte. Conséquences :

- **dans `docs/`**, les cartes et passations de `main` qui restent (`D4` retire les autres) perdent leurs identifiants, par la règle d'`A-253` (rôle et date à la place) ;
- **dans les skills**, deux familles de textes changent (forme neuve de chacun sous « Où ») : ceux qui demandent d'**écrire** un identifiant dans une carte (lignes de fiche `Responsable:`, `Architecte:`, `Conducteur:`, `Capitaine:` / `Capitaines:`, `Relecteur:` / `Relecteurs:` ; colonne « Session » de `## Vagues`, `## Coût` et `## Dépassements`, au libellé de rôle et de date, `A-272` (1) ; « nommé par son `session_id` » ; la relève qui met la ligne de fiche à l'identifiant du successeur) et ceux qui **retrouvent** une session par l'identifiant que la carte nomme (le contrôle de vie de l'architecte et du conducteur, le Relecteur cherché par sa ligne de fiche, le capitaine par `Capitaines:`, « la session dans la carte du programme » après un lancement) : ils lisent désormais `list_sessions` et les étiquettes ;
- **les bancs existants** qui exigent l'ancienne phrase changent avec elle (`scripts/relecteur.test.mjs`, `scripts/bascule.test.mjs`, les tests du gate `tickets`) : ils exigent la phrase neuve, mot pour mot ;
- **ce qui ne change pas** : les messages entre sessions (prompts de `lancement.md` et de `chantier/SKILL.md`, « architecte : <session_id de cette session> », la ligne « Architecte : » du prompt d'un Relecteur, « Relecteur <id> à archiver : <raison> » écrit au produit, lignes « à archiver : <session>… » écrites à l'architecte), les commentaires de PR à identifiant (`demande.mjs`, verdict `Session:`, distributions du Relecteur), et `get_session`, `send_message`, `archive_session` : ils portent un identifiant hors de toute carte commitée. La règle porte sur ce que l'arbre garde, pas sur ce que les sessions se disent ;
- **un projet privé** suit la même règle d'écriture, puisqu'il pose les mêmes gabarits ; le gate `tickets` garde `/^session_/` refusé sur `Responsable:` et n'exige plus d'identifiant ailleurs.

**`D2` — `P-63` (2) — L'historique est gardé tel quel ; seul l'arbre de `main` est nettoyé.** Aucune réécriture, aucun nouveau dépôt, aucune PR ni aucun commentaire publiés touchés. `A-254` passe de « proposée » à « décidée par le produit ».

**`D3` — `P-67` (2) — Le nom du produit de lecture reste.** Il nomme un skill du plugin et un paquet déjà publié : il reste dans son skill, `README.md`, `.claude-plugin/`, `NOTES-DE-VERSION.md` et `docs/`, y compris quand il désigne le dépôt de ce produit (c'est un produit de l'organisation, pas un client). Ses numéros réels de spec et de règle restent dans `docs/` ; `skills/` prend les exemples du standard (`A-272` (2)).

**`D4` — `P-67` (3) — Les cartes et passations des programmes clos sont retirées de `main`** (`git rm`, l'historique les garde, `D2`) au lieu d'être récrites. Clos à `origin/main` (9.1.0) : la ligne `Phase:` dit `fini`. Sont retirés :

| Fichier | Lignes | Identifiants de session | Liens à défaire |
| --- | --- | --- | --- |
| `docs/programmes/capitaine-a-jour-et-teste.programme.md` | 217 | 40 | 23 fichiers de `docs/issues/capitaine-a-jour-et-teste/` |
| `docs/programmes/capitaine-a-jour-et-teste.passation.md` | 83 | 1 | 0 |
| `docs/programmes/definitions-d-agents.programme.md` | 76 | 16 | 3 fichiers de `docs/issues/definitions-d-agents/` |
| `docs/programmes/perimetre-fige.programme.md` | 106 | 18 | 5 fichiers de `docs/issues/perimetre-fige/` |

Aucun de ces programmes n'a de carte de chantier (`*.map.md`) dans `main`. Leurs **specs, tickets et sources restent** (ce ne sont ni des cartes ni des passations) et se récrivent par `A-253` ; chacun des 31 liens vers une carte retirée devient du texte (« carte du programme, retirée de `main` le <date> ; dans l'historique »), jamais un lien mort. Restent récrites, parce que leur programme est en cours : `docs/programmes/socles-a-jour.programme.md` (`Phase: suivi`, 91 lignes, 10 identifiants) et `docs/issues/gouverner-nos-boucles/map.md` dans son état sur `main`. Un programme qui se clôt après ce ticket retire ses cartes et passations dans la PR qui le clôt (`architecte`, § 2, à la phase `fini` : une ligne de plus, sous « Où »).

**`D5` — `P-67` (4) — L'organisation remplace le responsable du produit comme auteur et titulaire.** `.claude-plugin/plugin.json` (`author.name`), `.claude-plugin/marketplace.json` (`owner.name`) et la ligne de copyright de `LICENSE` nomment l'organisation propriétaire du dépôt, `MAJ-agency`. Le texte de la licence MIT ne change pas ; le changement de titulaire est décidé par le produit (`P-67` (4)), et `NOTES-DE-VERSION.md` le dit en une ligne. La ligne `Responsable:` des cartes de ce dépôt devient « le responsable du produit » (`A-253`).

**`D6` — `P-67` (5) — Le mot qui nomme le secteur des clients est retiré partout**, pas seulement à côté d'un sigle : dans un exemple, « un client » ou « un contexte » ; dans un chemin d'exemple, `clients/<slug>/` ; dans un constat, « un projet ». Relevé à `origin/main` (9.1.0), variantes accentuées ou non, casse ignorée : `skills/` 7 lignes / 4 fichiers, `docs/` 18 / 7, racine et `scripts/` 0.

### Les décisions de l'architecte sur ce ticket

**`A-272` — Quatre points laissés par `P-67`** (2026-11-29, recommandations du rédacteur retenues) :

1. **La clé de `## Dépassements`** est le libellé de rôle et de date de la colonne « Session », jamais un identifiant de session. L'appariement reste une égalité de cellules : le code du gate `tickets` (`plafondsDeLaCarte`) ne change pas ; ses messages (« la session qui mène le chantier » → « le rôle qui mène le chantier ») et ses jouets (`session_z`, `session_x`… → un libellé) suivent ; `couts.mjs` recopie le libellé tel quel.
2. **Les numéros réels du produit de lecture** restent dans `docs/` ; `skills/` prend les exemples du standard (`SPEC_ALL_SOC-1`, `SPEC_ALL_XYZ-1`).
3. **Les passations déjà lues du programme en cours sont closes** et retirées, la dernière et les annexes encore citées gardées : c'est le ticket 124 (`A-274`), pas celui-ci.
4. **Le titre d'une session suffit à reconnaître son dépôt** (`<Projet> — Capitaine de fusion`, `<Projet> — Relecteur`) ; `lancement.md` ne change pas ses étiquettes ; `depot:<nom>` ne s'ajoute qu'en cas d'ambiguïté, par un autre ticket.

Et `P-67` (1) garde les coûts dans les cartes, sans identifiant de session.

**`A-273` — L'ordre en trois PR** (2026-11-29, première relecture) : (1) la PR 1 nettoie tout ce que `main` porte (skills, scripts, racine, et toute la documentation de `main`, `docs/issues/gouverner-nos-boucles/` et `docs/issues/standard-documentation/` compris dans leur état sur `main`), sans banc ; la PR 2 fait entrer la documentation du programme en cours ; la PR 3 pose le banc ; (2) la place du banc, pour la PR 3 ; (3) les lignes citées se lisent sur `origin/main` au moment de l'exécution.

**`A-274` — Le ticket 111 ne porte que la PR 1** (2026-11-29, second tour de relecture). La PR 2 devient le ticket 124, écrit une fois la PR 1 fusionnée, sur l'arbre qu'elle laisse ; la PR 3 et le banc deviennent le ticket 125, écrit une fois la PR 2 fusionnée, par un relevé de ce que l'arbre propre contient encore. Le modèle du ticket 111 est Opus.

### Les décisions du ticket

**`A-253` — La règle de remplacement, par catégorie.** Chaque occurrence se lit ; le remplaçant dépend du rôle de la phrase, jamais un rechercher-remplacer aveugle. Amendée par `D1`, `D3`, `D5`, `D6` et `A-272` :

| Catégorie | Remplaçant |
| --- | --- |
| Nom d'un dépôt de projet client | « un projet », « le premier projet », « un deuxième projet » quand la phrase en distingue deux ; dans une commande ou un chemin d'exemple, `<projet>` ; un numéro de PR d'un autre dépôt (`<projet> #1986`) devient « une PR d'un projet » ; un **nom de fichier** qui le porte se renomme (`remontees-<projet>.spec.md` → `remontees-d-un-projet.spec.md`, et sa source datée de même), ses liens suivis |
| Sigle de client en contexte d'identifiant | un contexte fictif à un seul sens dans tout le dépôt, `NORD` pour le premier, `SUD` pour le second, `EST` pour le troisième ; l'identifiant garde sa forme (`RULE_NORD_LIC-05`), ses assertions et ses chemins (`docs/metier/regles/nord/…`) suivent ; dans `NOTES-DE-VERSION.md`, où il ne décrit qu'un exemple d'une fiche, il devient l'exemple du standard (`SPEC_ALL_SOC-1.02`) |
| Sigle en chemin, mot du secteur (`D6`) | `clients/<slug>/` pour le chemin d'exemple, « un client » ou « un contexte » pour le mot, partout |
| Trigramme réel d'un projet client, numéro réel | dans `skills/` : `SPEC_ALL_SOC-1` (déjà l'exemple du standard) ou `SPEC_ALL_XYZ-1` ; dans `docs/` : « la spec du projet » ou « une règle du projet », sans numéro, sauf quand le numéro est la preuve d'un constat, où il devient `<spec du projet>.<NN>` |
| Trigramme et numéros du produit de lecture (`D3`, `A-272` (2)) | dans `skills/`, comme la ligne précédente ; dans `docs/`, inchangés |
| Nom du produit de lecture (`D3`) | inchangé |
| Identifiant de session (`D1`) | le rôle, et quand la phrase en distingue plusieurs, le rôle avec son ticket, son chantier ou sa date (« l'architecte du 2026-11-23 », « le deuxième capitaine ») ; `<session>` dans un gabarit ou une commande d'exemple ; jamais un identifiant abrégé |
| Coût d'une session (`D1`) | **gardé** dans les cartes, à côté du rôle et du ticket, sans identifiant ; ailleurs, inchangé |
| Nom de la personne (`D5`) | « le responsable du produit » (ligne `Responsable:` comprise) ; « décision du produit » à la place de « décision de … » ; l'organisation comme auteur et titulaire |
| Nom fictif d'un jouet de test (`\nResponsable: <nom fictif>` dans le code d'un test, et les tickets qui citent ce code) | **inchangé** : c'est un jouet, pas une personne |
| Nom de branche qui porte des initiales | **jamais cité**, vivante ou non (on ne renomme pas une branche distante, on cesse de la nommer) : la phrase la décrit sans son nom (« la branche du programme du 2026-11-23 », « la branche de cadrage de ce programme ») ; relevé à 9.1.0 : 4 fichiers de `docs/`, dont un retiré par `D4` |

**`A-254` — L'historique git n'est pas réécrit** (décidée par le produit, `D2`). Ce ticket corrige l'arbre de `main` par un commit ordinaire. Il ne réécrit, ne force et ne supprime rien : réécrire l'historique est interdit (hooks d'agent : pas de push forcé). Ce qu'il ne fait donc **pas**, et qu'il écrit dans sa PR et dans `NOTES-DE-VERSION.md` :

- les anciens commits de `main` gardent tout ce qui est relevé ici, lisibles par `git log -p`, par un clone complet et sur GitHub, y compris les cartes retirées par `D4` ;
- les messages de commit gardent leurs lignes d'attribution à identifiant de session, et chaque commit garde son auteur (nom et adresse) ;
- les branches distantes déjà poussées, les PR, leurs corps et leurs commentaires sur GitHub ne sont pas touchés ;
- les attributions des commits à venir et les commentaires de PR à identifiant (verdicts, distributions, demandes de relecture) sont hors de l'arbre.

## Ce qui reste douteux

Rien qu'une session qui code ce ticket ait à trancher. Restent des faits à connaître :

1. **La branche du programme en cours** porte une documentation plus récente que `main`, sur les mêmes fichiers (`map.md`, tickets) : la PR 1 ne nettoie que leur état sur `main` ; un conflit à l'entrée de la branche se règle au ticket 124.
2. **Les ordres de grandeur de coût** de `chaine-de-production.md` du socle restent : `P-67` (1) garde les coûts.

## Quand le ticket est fait

Chaque point se vérifie par `git grep` sur l'arbre de la PR seule (sous « Vérification ») ; il n'y a pas encore de banc (ticket 125).

1. Aucun identifiant de session réel dans l'arbre : seul le fictif reste, dans ses deux fichiers.
2. Les quatre fichiers de `D4` ne sont plus dans l'arbre ; aucun lien vers eux ne reste (31 fichiers, liens récrits en texte) ; `socles-a-jour.programme.md` et `docs/issues/gouverner-nos-boucles/map.md` (état de `main`) gardent rôles, tickets, PR et coûts, sans identifiant.
3. Les gabarits `carte.map.md` et `programme.md` ne portent plus `session_id`, ligne `Responsable:` comprise ; les textes d'`architecte`, `chantier`, `lancement.md` et `chaine-de-production.md` listés sous « Où » ont leur forme neuve : ils n'écrivent ni ne lisent plus un identifiant dans une carte, et retrouvent une session par `list_sessions` et ses étiquettes.
4. `scripts/relecteur.test.mjs`, `scripts/bascule.test.mjs` et les tests du gate `tickets` exigent les phrases neuves (sous « Où ») et passent ; `scripts/bascule.test.mjs` exige en plus les phrases neuves des textes qui retrouvent une session.
5. Le gate `tickets` apparie `## Coût` et `## Dépassements` sur un libellé de rôle ; ses messages et ses jouets suivent (`A-272` (1)).
6. `.claude-plugin/plugin.json`, `marketplace.json` et `LICENSE` nomment l'organisation (`D5`) ; aucune ligne `Responsable:` de `docs/` ne nomme une personne ; les jouets de test et les tickets qui les citent gardent leurs noms fictifs.
7. Aucun nom de dépôt de projet client, sigle de client, mot du secteur, nom ou initiales de la personne ne reste dans l'arbre, `NOTES-DE-VERSION.md` compris ; aucun nom de branche à initiales n'est cité ; les seuls contextes d'identifiant sont `ALL`, `NORD`, `SUD`, `EST`.
8. `pnpm test` passe, chaque test dont un exemple a changé de contexte (`NORD`, `SUD`, `EST`) ou de libellé de session compris, ses chemins de jouet suivis.
9. Aucun texte, commit, PR ni commentaire de ce ticket ne recopie une valeur du relevé privé ; la PR donne les comptes par catégorie avant et après, pas les valeurs.
10. `NOTES-DE-VERSION.md` dit ce qui a été retiré, par catégorie, les cartes retirées (`D4`), le changement d'auteur et de titulaire (`D5`), et ce qui reste dans l'historique (`A-254`) ; la version est la suivante de `main` au troisième chiffre.
11. `docs/agents/` dit, en une phrase, la règle d'écriture pour l'avenir (catégories et remplaçants d'`A-253`, rôles à la place des sessions, cartes et passations d'un programme clos retirées).

## Où

Lignes et comptes lus à `origin/main` `e40f745` (plugin 9.1.0). À relire sur `origin/main` au moment de l'exécution (`A-273` (3)). La forme neuve est dite pour chaque texte de `D1` ; une session peut la tourner autrement si le sens et les mots exigés par les bancs restent.

**Les gabarits**

| Fichier, ligne | Forme neuve |
| --- | --- |
| `skills/chaine/tickets/references/gabarits/carte.map.md` l. 10 | `Responsable: {{la personne qui répond du chantier — un nom de personne, jamais l'identifiant d'une session}}` |
| idem l. 11-12 | `Architecte: {{« architecte du programme <nom> » — ou retirer la ligne si le chantier n'a pas de programme ; jamais un identifiant de session}}` ; `Conducteur: {{« conducteur du <date> » : le rôle et la date de son lancement, jamais un identifiant de session}}` |
| idem l. 18-19 | `Capitaine: {{« capitaine du <date> », ou « absent »}}` ; `Relecteur: {{« Relecteur du <date> » (régime 8), ou « absent »}}` |
| idem l. 32, 39, 46 | colonne « Session » gardée, au libellé de rôle et de date (« fille du 2026-11-28 », « conducteur du 2026-11-23 ») ; un commentaire sous `## Coût` le dit, et dit que la clé de `## Dépassements` est ce libellé (`A-272` (1)) |
| `skills/chaine/tickets/references/gabarits/programme.md` l. 10 | `Responsable: {{la personne qui répond du programme — un nom de personne, jamais l'identifiant d'une session}}` |
| idem l. 11, 15-16 | `Architecte: {{« architecte du <date> » : la session en cours, par son rôle et sa date}}` ; `Capitaines: {{par dépôt : « capitaine du <date> », ou « absent »}}` ; `Relecteurs: {{par dépôt : « Relecteur du <date> » (régime 8), ou « absent »}}` |
| idem l. 41, 46 | colonne « Session » de `## Coût` au libellé ; `## Passation` : « les sessions en vie (conducteurs, capitaines), nommées par leur rôle et retrouvées par `list_sessions` et leurs étiquettes, à prévenir » |

**Les textes qui écrivent ou retrouvent une session par la carte**

| Fichier, ligne | Forme neuve |
| --- | --- |
| `skills/chaine/architecte/SKILL.md` § 0, point 4 (l. 21) | « ligne `Architecte:` remplie par son rôle et la date du jour » (plus « par `get_session` sans argument ») |
| idem § 2 (l. 43-44) | `Architecte:` « (la session en cours, par son rôle et sa date) » ; « Le conducteur y est nommé par son rôle et la date de son lancement ; on le retrouve par `list_sessions`, étiquettes `role:conducteur` et `programme:<nom>` » ; à la phase `fini`, « la PR qui clôt le programme retire sa carte et ses passations (l'historique les garde) » (`D4`) |
| idem § 4 (l. 62) | « …en gardant les lignes dont le champ `tags` contient `role:capitaine`, le dépôt reconnu à son titre » (plus « ou par l'identifiant de la ligne `Capitaines:` de la carte ») |
| idem § 4 (l. 66) | « et pas un second tant que `list_sessions` rend une session vivante dont `tags` contient `role:relecteur`, au titre de ce dépôt » |
| idem § 4 (l. 68) | « Puis : le conducteur dans la ligne du chantier, le capitaine dans `Capitaines:`, le Relecteur dans `Relecteurs:`, chacun par son rôle et sa date ; la session de ticket dans `## Coût`… » |
| idem § 5, « Contrôle de vie » (l. 79) | « …chaque session en vie du programme : conducteurs et sessions de ticket (`list_sessions` sans `tags`, les lignes dont `tags` contient `programme:<nom>`), capitaines (`role:capitaine`) et Relecteurs (`role:relecteur`) de ses dépôts, reconnus à leur titre ; jamais par un identifiant lu dans la carte » |
| idem § 6, point 3 (l. 101) | « met à jour `Architecte:` de la fiche à son rôle et à sa date » ; il trouve chaque conducteur en vie par `list_sessions` (`role:conducteur`, `programme:<nom>`) et lui écrit son identifiant par `send_message` (un message, pas la carte) ; « le conducteur met à jour la ligne `Architecte:` de sa carte » au rôle et à la date |
| `skills/chaine/architecte/references/lancement.md` l. 39 | « reçoit du conducteur sa ligne `Conducteur:`, par son rôle et sa date » |
| idem l. 68 | « l'inscrit sur la ligne `Relecteurs:` de la carte, par son rôle et sa date, et n'en lance pas un second tant que `list_sessions` rend une session vivante dont `tags` contient `role:relecteur`, au titre de ce dépôt » |
| idem l. 80 | « et sa carte le nomme sur sa ligne `Relecteur:`, par son rôle et sa date » ; la ligne « Architecte : » du prompt du Relecteur et « Relecteur <id> à archiver » écrit au produit **restent** (messages, `D1`) |
| idem l. 119 (« Après le lancement ») | « La session dans la carte du programme, par son rôle et sa date (ligne du chantier, `Capitaines:` ou `Relecteurs:`), une ligne au journal, commit et push. » |
| idem l. 121 | « Puis la session entre dans le contrôle de vie (`SKILL.md` § 5) tant que `list_sessions` la rend en vie sous ses étiquettes. » |
| idem l. 126 | « changer la ligne `Relecteurs:` » au rôle et à la date du neuf |
| `skills/chaine/chantier/SKILL.md` l. 16 | « la fiche de la carte porte une ligne `Architecte:` remplie (le rôle de l'architecte du programme) » |
| idem § 0, point 6 (l. 26) | « la session vivante dont `tags` contient `role:relecteur`, au titre de ce dépôt (`list_sessions` sans `tags`) » (plus « la ligne `Relecteur:` de la fiche, puis `get_session` sur l'identifiant qu'elle nomme ») ; « inscrit le Relecteur sur la ligne `Relecteur:`, par son rôle et sa date » |
| idem § 1, « Fiche » (l. 43) | `Architecte:` « le rôle de l'architecte du programme » ; `Conducteur:` « le rôle et la date de cette session » (plus « l'id… par `get_session` ») |
| idem § 5 (l. 82) | « Puis : la vague dans la carte (une ligne par ticket, colonne « Session » au libellé « fille du <date> » ; la fille se retrouve par `list_sessions`, étiquette `chantier:<nom>`, et son titre, qui nomme le ticket) » |
| idem § 6, point 1, « Contrôle de vie » (l. 91) | « capitaines du dépôt (mêmes lignes, `tags` contenant `role:capitaine`) et, en régime 8, au Relecteur du dépôt (`list_sessions`, les lignes dont `tags` contient `role:relecteur`, au titre de ce dépôt ; une ligne d'une fille, « `à-relire` depuis plus de trois heures sans distribution », le fait relever aussitôt) » (plus « aussi les identifiants de la ligne `Capitaines:` » ni « l'identifiant de la ligne `Relecteur:` de la fiche ») |
| idem § 6, point 1 bis (l. 93) | la ligne de `## Dépassements` « (libellé de la session, ticket, mesure…) » |
| idem relève, gestes 3 et 4 (l. 97-98) | « la ligne `Conducteur:` de la fiche à son rôle et à sa date » ; son identifiant écrit à chaque fille en vie par `send_message` (message, inchangé) ; « change la ligne `Relecteur:` de la fiche », au rôle et à la date du neuf |
| `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` l. 25, 149 | « `Architecte:` nomme l'architecte du programme et `Conducteur:` le conducteur, par leur rôle et leur date, jamais par un identifiant de session » ; « (`Conducteur:` mis à jour au rôle et à la date du conducteur de suite) » |
| `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, `tickets.mjs` ; `skills/chaine/tickets/references/scripts/docs/couts.mjs` (commentaire, l. 5-6) | messages au libellé de rôle (`A-272` (1)) ; `/^session_/` toujours refusé sur `Responsable:` ; aucun changement d'appariement |

**Les bancs existants que `D1` fait changer**

| Fichier, ligne | Phrase neuve exigée |
| --- | --- |
| `scripts/relecteur.test.mjs` l. 156 | dans `lancement.md` : « l'inscrit sur la ligne `Relecteurs:` de la carte, par son rôle et sa date » et « (ligne du chantier, `Capitaines:` ou `Relecteurs:`) » (inchangée) ; `tags` et `effort` inchangés |
| idem l. 171-172 | `programme.md` : `^Capitaines: .+\nRelecteurs: \{\{par dépôt : « Relecteur du <date> » \(régime 8\), ou « absent »\}\}$` ; `carte.map.md` : `^Capitaine: .+\nRelecteur: \{\{« Relecteur du <date> » \(régime 8\), ou « absent »\}\}$` |
| `scripts/bascule.test.mjs` l. 97 | dans `chantier/SKILL.md` § 6, point 1 : « et, en régime 8, au Relecteur du dépôt (`list_sessions`, les lignes dont `tags` contient `role:relecteur`, au titre de ce dépôt ; une ligne d'une fille, « `à-relire` depuis plus de trois heures sans distribution », le fait relever aussitôt) » |
| `scripts/bascule.test.mjs` (test neuf) | les formes neuves ci-dessus, chacune à sa place (`exiger`, `interdire`, `entre`) : architecte § 0 point 4, § 2, § 4, § 5 « Contrôle de vie », § 6 point 3 ; chantier l. 16, § 0 point 6, § 1 « Fiche », § 5, § 6 point 1 ; `lancement.md` l. 39, 68, 80, 119, 121 ; et l'absence de « les identifiants de la carte », « l'identifiant de la ligne `Capitaines:` », « la session que nomme la ligne `Relecteurs:` », « l'identifiant de la ligne `Relecteur:` », « nommé par son `session_id` » |
| `skills/chaine/tickets/references/scripts/verify/tickets.test.mjs`, `tickets-gate.test.mjs` (14 jouets à identifiant de jouet) | jouets de `## Coût` et `## Dépassements` au libellé ; les jouets `Responsable: <nom fictif>` gardent leurs noms fictifs |

**Le reste de `main`**

| Dossier ou fichier | Ce qui change |
| --- | --- |
| `skills/chaine/tickets/`, `revue-de-ticket/`, `fusionner/`, `criticite/`, `sujet/`, `socle-chaine-de-production/`, `architecte/` ; `skills/monorepo/socle-monorepo/`, `socle-tests/` | exemples d'identifiants à contexte réel (104 / 23), chemins au sigle et mot du secteur (24 / 11 ; le mot seul : 7 / 4), noms de dépôts de projets dans les constats « vécu sur … » et commentaires de tests (26 / 10) des `SKILL.md`, `CONTENU.md` et tests ; la description du skill `tickets` (frontmatter) cite un identifiant à contexte réel |
| `skills/chaine/<skill du produit de lecture>/` | un chemin d'exemple au mot du secteur (`SKILL.md`, ligne de l'exemple du manifeste) ; le nom du produit reste (`D3`) |
| `docs/programmes/capitaine-a-jour-et-teste.programme.md`, `.passation.md`, `definitions-d-agents.programme.md`, `perimetre-fige.programme.md` | **retirés** (`D4`) |
| `docs/issues/capitaine-a-jour-et-teste/` (23 fichiers), `definitions-d-agents/` (3), `perimetre-fige/` (5) | lien vers la carte retirée → texte (`D4`) ; puis toutes catégories d'`A-253` ; `remontees-<projet>.spec.md` et sa source datée renommés, leurs liens suivis |
| `docs/programmes/socles-a-jour.programme.md` (10 identifiants) | identifiants → rôles (`D1`) ; `Responsable:` |
| `docs/issues/gouverner-nos-boucles/` et `docs/issues/standard-documentation/`, **dans leur état sur `main`** (`map.md` : 190 identifiants), `docs/issues/definitions-d-agents/issues/1-…`, `docs/issues/perimetre-fige/issues/2-…` (un identifiant chacun), les 4 fichiers de `docs/` qui citent une branche à initiales, et tout le reste de `docs/` | toutes catégories d'`A-253` ; les tickets qui citent du code de jouet gardent ses noms fictifs |
| `NOTES-DE-VERSION.md` (22 lignes de noms de dépôts de projets ; l. 29, un sigle réel en contexte d'identifiant → `SPEC_ALL_SOC-1.02`) ; `scripts/` (4 fichiers de tests, commentaires) | noms de dépôts de projets, sigle ; la note de cette version |
| `.claude-plugin/plugin.json`, `marketplace.json`, `LICENSE` | l'organisation comme auteur, propriétaire et titulaire (`D5`) |
| `docs/agents/` | une phrase de règle d'écriture (critère 11) |

## Surfaces

| Surface | Preuve |
| --- | --- |
| les gabarits `carte.map.md` et `programme.md` ne portent plus `session_id`, ligne `Responsable:` comprise, et nomment les rôles par leur date | `scripts/relecteur.test.mjs` (l. 171-172 récrites), `scripts/bascule.test.mjs` (test neuf), `git grep` (« Vérification », 2) |
| les textes qui écrivaient un identifiant dans une carte ont leur forme neuve, chacune à sa place | `scripts/bascule.test.mjs` (test neuf), `scripts/relecteur.test.mjs` l. 156 |
| le contrôle de vie de l'architecte (§ 5) et du conducteur (§ 6, point 1), le Relecteur cherché par l'architecte (§ 4, `lancement.md` l. 68) et par le conducteur (§ 0, point 6), le capitaine cherché par l'architecte (§ 4), et `lancement.md` l. 119 et 121 retrouvent les sessions par `list_sessions` et leurs étiquettes ; les anciennes phrases n'y sont plus | `scripts/bascule.test.mjs` (l. 97 récrite, test neuf), `git grep` (« Vérification », 3) |
| le gate `tickets` apparie `## Coût` et `## Dépassements` sur un libellé de rôle, et refuse toujours un identifiant sur `Responsable:` | `tickets.test.mjs`, `tickets-gate.test.mjs`, jouets au libellé |
| aucun lien vers une carte retirée | `git grep` (« Vérification », 4) |
| aucun identifiant de session réel, aucun nom privé, aucun contexte réel, aucun auteur autre que l'organisation, aucune adresse réelle dans l'arbre | `git grep` (« Vérification », 1, 5 à 9) |
| la suite entière passe | `pnpm test` |

## Vérification

Sur l'arbre de la PR seule, à sa racine ; chaque commande rend ce que dit son commentaire.

```bash
# 1. identifiants de session réels : le fictif seul, dans verdict.md et relecture.test.mjs
git grep -c -E "session_0[0-9A-Za-z]{20,}"
# 2. les gabarits ne portent plus session_id : vide
git grep -n "session_id" -- skills/chaine/tickets/references/gabarits
# 3. les textes ne retrouvent plus une session par la carte : vide
git grep -n -F -e "identifiants de la carte" -e "l'identifiant de la ligne" -e "que nomme la ligne \`Relecteurs:\`" -e "nommé par son \`session_id\`" -e "la session que cette ligne nomme" -- skills scripts
# 4. aucun lien vers une carte retirée : vide
git grep -n -E "programmes/(capitaine-a-jour-et-teste|definitions-d-agents|perimetre-fige)\." -- docs
# 5. contextes d'identifiant : ALL, NORD, SUD, EST seulement
git grep -h -o -E "\b(RULE|SPEC|ADR|DSG|DOC|REQ)_[A-Z][A-Z0-9]*_" | sort -u
# 6. la liste privée (hors du dépôt : dépôts clients, sigles, mot du secteur, personne, initiales) : vide ; comptes seuls dans la PR
git grep -c -i -f <liste privée hors du dépôt>
# 7. Responsable: dans docs : « le responsable du produit » seul
git grep -h -E "^Responsable:" -- docs | sort -u
# 8. auteur et titulaire : l'organisation
git grep -n -E '"name"|Copyright' -- .claude-plugin LICENSE
# 9. adresses : vide
git grep -h -o -E "[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[a-z]{2,}" | sort -u | grep -v -E "@example\.(org|com|net)$|^noreply@(github|anthropic)\.com$|^git@github\.com$"
# 10. la suite
env -u NODE_PATH timeout 1800 pnpm test
```

Mutations, chacune seule, le fichier remis après : `{{session_id}}` remis dans `carte.map.md` ; « les identifiants de la carte » remis au contrôle de vie de l'architecte ; l'ancienne phrase du Relecteur remise dans `chantier/SKILL.md` § 6, point 1. Chacune rougit `scripts/bascule.test.mjs` ou `scripts/relecteur.test.mjs`.

## Hors périmètre

- PR 2 : ticket 124 ; PR 3 et banc : ticket 125 (`A-274`).
- La réécriture de l'historique, des branches distantes, des PR et de leurs commentaires (`A-254`, `D2`).
- Les identifiants de session des messages entre sessions et des commentaires de PR (prompts, demandes de relecture, verdicts, distributions) : ils ne sont pas dans l'arbre (`D1`).
- Les dépôts des projets : ils sont privés et nomment leurs clients librement. Ils reçoivent seulement les gabarits et textes de `D1`.
- Une étiquette `depot:<nom>` aux lancements (`A-272` (4)).
- La ligne d'attribution des commits de la plateforme.

## Comments

- 2026-11-27 — Écrit par un agent rédacteur, relevé fait sur `origin/main` à `3daedcd` et sur `claude/jolly-mayer-5c9pr2`. Le relevé détaillé est privé et n'est pas dans le dépôt. `needs-triage` : six questions au produit avant de le rendre prêt.
- 2026-11-28 — Question 2 tranchée par le produit (`P-63` (2)) ; questions 1, 3, 4, 5 et 6 posées au produit avec les recommandations de l'architecte.
- 2026-11-29 — Les cinq questions restantes tranchées par le produit (`P-67`) ; réponses versées en `D1` à `D6`, `A-253` à `A-255` amendées, conséquences portées sous « Où », « Surfaces », « Vérification » et « Quand le ticket est fait ». Section des questions au produit retirée. `ready-for-agent`.
- 2026-11-29 — Questions de l'architecte tranchées sur les recommandations du rédacteur (`A-272`) ; section retirée.
- 2026-11-29 — Après une première relecture par un agent neuf : `A-272` et `A-273` reportés sous « Décisions » ; ordre en trois PR ; textes qui retrouvent une session par la carte ajoutés ; chemin de `couts.mjs` corrigé. Lignes relues sur `origin/main` à `e40f745` (plugin 9.1.0).
- 2026-11-29 — Coupé en trois, `A-274` : ce ticket ne porte plus que la PR 1 (le nettoyage de `main`) ; la PR 2 et le banc (`A-255`) sortent vers les tickets 124 et 125, écrits plus tard sur l'arbre réel. Complété d'après le second tour de relecture : `Responsable:` des deux gabarits (l. 10), bancs existants à changer (`scripts/relecteur.test.mjs` l. 156 et 171-172, `scripts/bascule.test.mjs` l. 97) avec leurs phrases neuves, formes neuves de `lancement.md` l. 68, 80, 121 et de `chantier/SKILL.md` l. 82, sigle de `NOTES-DE-VERSION.md` l. 29, branches à initiales décrites sans leur nom, noms fictifs des jouets gardés ; vérifications énumérées en `git grep` sur l'arbre de la PR seule. `Modèle: opus`.
