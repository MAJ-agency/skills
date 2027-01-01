# Stratégie de CI : que vérifier avant un push, sur une PR et après une fusion

État : rédigée le 2026-12-26 d'après les décisions du responsable du produit prises du 2026-12-23 au 2026-12-26, question par question. Validée par lui le 2026-12-26, A-19 et A-20 comprises. Précisée le même jour après la relecture de chaque ticket : règles 7 et 8, A-19 et A-20. Complétée le même jour par l'architecte : A-21 à A-25. Complétée le 2026-12-27 par le responsable du produit : A-26 et A-27. Complétée le 2026-12-28 : A-28 (responsable du produit), A-29 et A-30 (architecte). Complétée le 2026-12-30 : A-31 (responsable du produit), A-32 (architecte), A-33 (responsable du produit), A-34 (architecte), A-35 (responsable du produit). Le 2026-12-31, A-31 est remplacée (`tests-des-scripts-copies`).

## Le problème

La CI rejoue trop de contrôles. Une PR passe souvent la CI complète plusieurs fois : au brouillon, à la sortie du brouillon, après une mise à jour avec la branche de base, puis après la fusion. Dans le dépôt `skills`, une PR qui ne touche que de la documentation rejoue presque tous les bancs. Les skills donnent aussi des consignes qui se contredisent : certains font ouvrir ou sortir une PR du brouillon par la session, d'autres par le capitaine.

Le responsable du produit demande deux choses : optimiser la CI du dépôt `skills`, puis poser la même logique par défaut dans tout projet équipé par les socles.

## Faits établis

Mesurés le 2026-12-23 sur 300 runs de la CI de `skills` (du 2026-12-05 au 2026-12-23) et 93 PR fusionnées, puis lus dans les skills sur `main` le 2026-12-26 (10.0.0).

1. **L'attente.** Un run complet dure 623 secondes en médiane. Le job `poses` fixe cette durée (643 secondes en médiane), devant `rapides` (419 secondes, déjà coupé en deux tranches) et `references` (181 secondes).
2. **Les runs en trop.** 118 runs sur 300 suivent une mise à jour avec `main`. Une PR passe 2,9 runs en moyenne.
3. **La documentation seule.** 31 PR sur 93 ne touchent que `docs/`. Elles sautent `poses` et `references`, et jouent quand même `rapides` en entier.
4. **Le brouillon de `skills`.** Sur un brouillon, `bancs` est rouge, et la session doit sortir la PR du brouillon avant son dernier push (`circuit-des-brouillons`, A-1 et A-5). Leur raison a disparu : le capitaine ne lit plus que le dernier check-run de chaque contrôle (`skills/chaine/architecte/references/lancement.md`, « Procédure d'un dépôt sans la chaîne »).
5. **La protection de `main` dans `skills`** exige `bancs` et CodeQL, et une branche à jour avec `main` avant la fusion.
6. **Dans les projets**, le capitaine sort la PR du brouillon, ce qui lance la CI, puis met la branche à jour au tour suivant, ce qui la relance (`fusionner/SKILL.md`, « Les brouillons validés »). `test-db` joue sur toute PR vers `develop`, quel que soit le diff (`perimetre.mjs`). La CI complète rejoue après chaque fusion dans `develop`. Les réglages sont répartis entre les fichiers de CI, le hook pre-push et `scripts/ci/jobs.json`.
7. **Les secrets.** Aikido et CodeQL sont des applications GitHub. Elles tournent sur toute PR, brouillon compris, dans les dépôts où elles sont installées.

## Les règles

1. **Brouillon.** Une PR reste en brouillon tant que son travail n'est pas fini : code, documentation, relecture et corrections de la relecture. La session ne la sort jamais du brouillon. Sur un brouillon, la CI ne joue aucun job du projet : seuls Aikido et CodeQL tournent. Le contrôle exigé s'arrête vert en écrivant que rien n'est vérifié.
2. **Sortie du brouillon.** Le capitaine met d'abord la branche à jour (règle 3), puis sort la PR du brouillon. La sortie du brouillon lance la CI complète sur le code qui sera fusionné. En cas de conflit, il renvoie la PR à sa session. Si une autre PR entre dans la base pendant cette CI, la branche est de nouveau en retard : il la remet à jour, et la CI rejoue.
3. **Mise à jour avant la sortie du brouillon.** Le capitaine lit sur GitHub la règle de protection de la branche de base de la PR :
   - si elle exige une branche à jour, il met la branche à jour ; si elle est illisible, il la met à jour aussi ;
   - si la base est un `sujet/…`, il met toujours la sous-PR à jour ;
   - si la base est une branche de promotion (`main` ou `staging` d'un projet), il ne la met pas à jour ;
   - si la PR est elle-même la mise à jour d'un sujet avec `develop` (branche `maj/<nom>`), il ne la met pas à jour (A-21).
4. **Branche à jour exigée.** `develop` l'exige dans un projet, et `main` dans `skills`, qui n'a pas de `develop`. Les branches de promotion ne l'exigent pas. Les branches `sujet/…` n'ont pas de règle de protection : le capitaine y pousse directement.
5. **Après une fusion.** Dans un projet, la CI compare le code fusionné à celui de la PR, dans `develop` comme dans une branche de promotion. S'il est identique et que les contrôles de la PR sont verts, elle s'arrête. Si le périmètre a pu arrêter un job sur la PR, il faut aussi que la CI du commit précédent soit verte. Sinon, ou dans le doute, la CI complète rejoue. Dans `skills`, rien ne rejoue après une fusion.
6. **Déploiement.** La production ne déploie qu'un commit de `main` dont la CI est verte.
7. **Contrôles selon le diff.** Un job lourd, `test-db` compris, ne joue sur une PR vers `develop` que si le diff peut le faire échouer. Vers une branche de promotion, tout joue. Une PR de documentation seule, quelle que soit sa base, ne joue que les contrôles qui lisent les fichiers touchés (spec `documentation-seule`).
8. **Pre-push.** `test-db` ne joue pas au pre-push, sauf écart écrit dans une ADR (A-20). Le dépôt `skills` n'a pas de hook pre-push : la session joue les bancs des fichiers qu'elle touche.
9. **Répartition.** Le job qui fixe l'attente d'une PR se répartit sur plusieurs machines. Aucun résultat de test n'est mis en cache.
10. **Une seule source pour les réglages.** Les réglages de CI d'un projet sont dans la clé `ci` de `.claude/chaine.json`. Un réglage différent du défaut cite une ADR dans `ci.ecarts`. Aucun réglage ne retire un contrôle avant la fusion.
11. **Prompts et skills.** Un prompt de lancement renvoie au skill, il ne le reformule pas. Un écart avec un skill demande d'abord l'accord du responsable du produit, et s'écrit dans le prompt comme un écart, avec sa raison. Une session qui reçoit une consigne contraire à un skill le signale avant de l'appliquer.

## Décisions de conception

Décidées par le responsable du produit, sauf mention contraire.

- **A-1 — Sur un brouillon, `bancs` de `skills` est vert, et la sortie du brouillon lance la CI.** `ci.yml` déclare `types: [opened, synchronize, reopened, ready_for_review]`. Raison : fait 4. Remplace A-1 et A-5 de `circuit-des-brouillons`. 2026-12-23.
- **A-2 — Le capitaine de `skills` met la branche à jour avec `main`, puis la sort du brouillon.** L'ordre `à-fusionner au sommet <sha>` reste valable si le nouveau sommet est ce sommet plus une ou plusieurs fusions de `main` sans conflit, et rien d'autre. Raison : la CI complète ne tourne plus deux fois pour une branche en retard (fait 2). 2026-12-23.
- **A-3 — La mise à jour suit la règle de protection de la base, lue sur GitHub, et non un nom de branche.** Raison : GitHub refuse de toute façon la fusion d'une branche en retard quand la règle l'exige. 2026-12-23.
- **A-4 — `main` et `staging` d'un projet n'exigent pas une branche à jour.** Raison : la fusion de `develop` dans `main` crée un commit de merge que `develop` n'a pas ; la promotion suivante serait refusée pour un commit qui n'ajoute rien. Risque accepté : un correctif urgent fusionné directement dans `main` n'a pas été vérifié avec le dernier état de `main` ; la CI d'après fusion le voit. 2026-12-23.
- **A-5 — Le dépôt `skills` garde `main` seule.** Raison : `main` y exige déjà une branche à jour. Le paquet et le plugin gardent des versions séparées (spec `paquet-des-skills`, A-5). 2026-12-23.
- **A-6 — `skills` n'a pas de hook pre-push.** Raison : les bancs rapides joués en entier sur la machine d'une session durent 1 132 secondes, contre 623 pour un run complet de la CI (mesures du 2026-12-23). L'indicateur suivi est le nombre de CI complètes par PR après la sortie du brouillon (ticket 6). 2026-12-23.
- **A-7 — La documentation seule s'applique à `skills`.** Chaque banc déclare ce qu'il lit. Un banc non déclaré joue toujours, et un contrôle refuse l'oubli. Dans le doute, tout joue. Raison : fait 3. 2026-12-23.
- **A-8 — `poses` se coupe en deux parts, sur deux machines.** `bancs` reste le seul contrôle exigé et n'est vert que si les deux parts le sont. Raison : fait 1. L'attente visée est celle de `rapides` ; elle se mesure après la mise en service. 2026-12-23.
- **A-9 — Aucun job de recherche de secrets.** Aikido s'en charge, s'il est installé sur le dépôt : la recette de l'administrateur le vérifie. 2026-12-23.
- **A-10 — Sur un brouillon, rien de plus qu'Aikido et CodeQL.** `check:actions` reste dans `qualite`. Raison : ce contrôle ne lit que les fichiers de workflow, qu'une PR ordinaire touche rarement ; le jouer plus tôt n'apprend rien plus tôt. 2026-12-26.
- **A-11 — La passe de forme ouvre sa PR en brouillon.** Raison : la relecture peut réclamer des corrections, et la CI rejouerait à chacune. Une seule règle, sans exception. 2026-12-26.
- **A-12 — Le repli « fermer la PR et la rouvrir hors brouillon » disparaît.** Si GitHub refuse la sortie du brouillon, le capitaine l'écrit à l'administrateur. Remplace A-38 de `socles-ci-circleci`. 2026-12-26.
- **A-13 — Les hooks d'agent autorisent deux mutations GraphQL, et elles seules :** `markPullRequestReadyForReview` et `convertPullRequestToDraft`. Raison : un capitaine hors session cloud n'a pas d'autre voie. Un hook ne distingue pas le capitaine d'une autre session, qui écrivent sous le même compte : la règle 1 est tenue par les textes et par la règle 11. 2026-12-26.
- **A-14 — La clé `ci` porte les choix de politique, et eux seuls.** Les listes de chemins restent dans `scripts/ci/jobs.json` et `scripts/chemins-documentation.json`, qui disent quels fichiers concernent quel job. Forme retenue, avec ses valeurs par défaut :

  ```json
  "ci": {
    "prePush": "qualite",
    "brouillon": [],
    "testDb": "si-concerne",
    "machines": { "qualite": 1, "parcours": 1 },
    "apresFusionDevelop": "rien",
    "ecarts": {}
  }
  ```

  Un écart nomme son réglage et son ADR, par exemple `"machines.parcours": "ADR_ALL_ARC-12"`. 2026-12-26. La valeur de `apresFusionDevelop` est remplacée par A-28.
- **A-15 — `check:ci` tient la clé et la réalité ensemble.** Il refuse une CI ou un hook qui ne font pas ce que dit la clé, un réglage changé sans ADR existante, et un réglage qui retire un contrôle avant la fusion. 2026-12-26.
- **A-16 — Le formulaire à la pose.** Sa première question propose « Garder tous les réglages recommandés » ou « Choisir un par un ». Le choix recommandé est toujours le premier. Le choix entre CircleCI et GitHub Actions entre dans le même formulaire. L'outil n'accepte que quatre questions par appel : le formulaire se fait en deux appels. Une valeur différente du défaut de A-14 écrit une ADR. 2026-12-26.
- **A-17 — L'analyse de la CI est un skill à part, `analyse-ci`, avec son script.** L'architecte lit les indicateurs à chaque session. L'analyse complète ne se joue que sur un signal : un seuil dépassé, la pose de la chaîne sur un dépôt qui a déjà une CI, la mise en service d'un changement de CI, ou une demande. 2026-12-23.
- **A-18 — Six tickets, un par lot, hors chantier** (architecte). Les tickets 1 et 2 apportent le gain sur `skills`, le ticket 3 corrige les consignes contradictoires, les tickets 4 à 6 préparent les projets. Raison : chacun se livre et se vérifie seul. 2026-12-26.
- **A-19 — Le vert d'un brouillon ne compte jamais comme une preuve** (architecte). Avant de fusionner, le capitaine de `skills` écarte le `bancs` d'un run de brouillon. Il le reconnaît à son run : le job `perimetre` y est sauté. CodeQL et Aikido ne sont pas écartés, car ils vérifient aussi un brouillon. Raison : la mise à jour, puis la sortie du brouillon, laissent sur le même sommet le `bancs` vert du brouillon. Tant que la CI complète n'a pas créé le sien, ce vert est le dernier en date, et la règle de protection de `main` l'accepte. `checks_commit` écarte déjà le vert du brouillon dans les projets (`fusionner/SKILL.md`, « Les brouillons validés »). Complète A-1. 2026-12-26.
- **A-20 — Chaque réglage de la clé `ci` a une liste fermée de valeurs, qui ne peuvent qu'ajouter des contrôles** (architecte) : `prePush`, `qualite` ou `qualite+test-db` ; `brouillon`, une liste de jobs de la CI du projet à jouer en plus ; `testDb`, `si-concerne` ou `toujours` (toute PR hors brouillon, sauf de documentation seule) ; `machines`, un entier à partir de 1 par job ; `apresFusionDevelop`, `rien` ou `tout`. Raison : la règle 10 est alors tenue par la forme de la clé. ~~Un projet dont `develop` n'exige pas une branche à jour écrit `tout`.~~ 2026-12-26. Les valeurs de `apresFusionDevelop` et la phrase barrée sont remplacées par A-28.
- **A-21 — Une PR de mise à jour d'un sujet (`maj/<nom>`) sort du brouillon sans autre mise à jour** (architecte). Raison : elle porte déjà la fusion de `develop` dans le sujet, et `sujet.sh` refuse une PR de ce type qui contient une seconde fusion. Écrit dans la règle 3 et dans `fusionner/SKILL.md` (« Les brouillons validés »). 2026-12-26.
- **A-22 — Un brouillon validé relance la boucle du capitaine, comme une PR à regrouper dans le sujet de son ticket (« vers sujet/<nom> », ajoutée le même jour), et un ordre tolère plusieurs lignes vides avant le pied de page** (architecte). Raison : la règle 1 fait arriver toute PR en brouillon dans la file, et la veille ne voit pas cet état ; MAJ-agency/skills#367 a été renvoyée pour une ligne vide de plus. Ajoute un septième ticket à A-18. Écrit dans le ticket 7, `fusionner/SKILL.md` (« Boucle »), `fusionner/references/CONTENU.md`, l'en-tête de `veille.sh`, `chaine-de-production.md` du socle (rôle du capitaine et point 6) et `architecte/references/lancement.md` (« Procédure d'un dépôt sans la chaîne »). Amende la décision 1 du ticket 47 de `gouverner-nos-boucles`. 2026-12-26.
- **A-23 — Les deux tranches de `rapides` se répartissent selon la durée des bancs** (architecte). Raison : depuis la coupe de `poses` (A-8), `rapides` fixe l'attente, et sa répartition change à chaque banc ajouté. Écrit dans le ticket 8, qui s'ajoute à A-18. 2026-12-26.
- **A-24 — Une PR de code vers `develop` joue toujours la couverture du diff** (architecte). Quand `test-db`, qui la joue, est sauté, elle joue dans `qualite`, sans base. Raison : un fichier web ou mobile sans test la fait échouer, et la règle 7 ne saute un contrôle que si le diff ne peut pas le faire échouer. Écrit dans le ticket 4 et dans `perimetre-ci.md`. 2026-12-26.
- **A-25 — Le blocage du pré-contrôle entre dans ce programme** (architecte). `pre-controle.sh` attend sans fin quand son entrée standard est ouverte et n'envoie rien. Raison : une session le joue avant de livrer sa PR en brouillon, et la fonction en cause sert aussi au capitaine. Écrit dans le ticket 9. 2026-12-26.
- **A-26 — GitHub Actions est la CI recommandée à la pose, CircleCI le second choix** (responsable du produit). Raison : c'est la CI qu'utilisent les projets de l'organisation. Précise A-16. Écrit dans `socle-chaine-de-production` : le formulaire de la CI et le gabarit d'ADR de CircleCI, par le ticket 5. 2026-12-27.
- **A-27 — Une analyse complète se lance au-delà de 15 minutes d'attente, de 2 CI complètes par PR, ou de 10 % d'échecs d'un même contrôle joué au moins 10 fois ; un projet peut avoir ses propres seuils** (responsable du produit). Raison : les mesures de quatre dépôts, dont `skills`. Un projet dont la CI reste longue après une analyse donnerait sinon un signal à chaque session. Tranche `Q-1`, précise A-17. Écrit dans le ticket 6 et dans le skill `analyse-ci`. 2026-12-27.
- **A-28 — Après une fusion, la CI d'un projet compare le code à celui de la PR, et ne rejoue tout que s'il diffère ou si un contrôle n'est pas vert** (responsable du produit). `apresFusionDevelop` vaut `comparer`, par défaut, ou `tout` ; `rien` disparaît. Raison : « rien » laisse entrer sans vérification un push direct ou une fusion qui contourne la règle de protection, et « tout » vérifie deux fois le même code. `skills` ne change pas : `main` y exige une branche à jour, et rien ne s'y déploie. Remplace, pour ce réglage, A-14 et A-20. Écrit dans la règle 5 et dans le ticket 10, qui s'ajoute à A-18. 2026-12-28.
- **A-29 — Quand le périmètre a pu arrêter un job sur la PR, la comparaison exige aussi une CI verte sur le premier parent du commit poussé** (architecte). Raison : un push direct qui casse l'API, suivi d'une PR qui ne touche que le web, entrerait sinon sans que `test-db` ait joué. Une PR qui a tout joué n'en dépend pas : elle a vérifié le code entier, et sans cette exception, une fusion pendant une CI complète ferait rejouer la suivante, puis la suivante. Complète A-28. Écrit dans la règle 5, dans le ticket 10, dans l'ADR gabarit `ci-sur-circleci`, dans la note de la 10.8.0, et dans `comparer-fusion.mjs` (condition 5) et `perimetre.mjs` (`jobArrete`) du socle de la chaîne. 2026-12-28.
- **A-30 — Les défauts d'installation trouvés par les essais du ticket 5 entrent dans ce programme, et une référence vers la chaîne se gèle à la pose de la racine** (architecte). Raison : le premier essai s'est arrêté sur eux, et sans installation complète ni le formulaire ni la comparaison après une fusion ne se vérifient. Le gel existe déjà pour les autres briques absentes ; pousser `main` après la chaîne est impossible, puisqu'elle crée `develop` depuis `main`. Écrit dans les tickets 11 et 12, qui s'ajoutent à A-18. 2026-12-28.
- ~~**A-31 — Dans un projet, les tests des scripts installés par les skills (`check:bancs`) ne jouent que si le diff touche ces scripts ou ce qu'ils lisent ; dans le doute, tout joue** (responsable du produit). Raison : ils font presque toute la durée de `qualite` (mesure du ticket 15), et une PR ordinaire du projet ne peut pas les faire échouer. Une mise à jour des skills change ces scripts : elle les joue tous. Aucun contrôle ne disparaît, seul le moment où il joue change. Conséquence sur A-29 (architecte) : la CI du commit précédent est aussi exigée quand ces tests ont pu être sautés. Écrit dans les règles 5 et 7 et dans le ticket 15, qui s'ajoute à A-18. 2026-12-30.~~ Remplacée par `A-34` et `A-40` de [`tests-des-scripts-copies`](../tests-des-scripts-copies/tests-des-scripts-copies.spec.md), 2026-12-31.
- **A-32 — Les défauts trouvés par l'essai 1 du ticket 5 se corrigent dans deux tickets, un par skill touché** (architecte). Les choix techniques et leurs raisons :
  - **deux tickets** : quinze corrections ne tiennent pas dans une session relue en une fois ;
  - **sans API, c'est l'étape de `test-db` qui le dit, pas le périmètre** : un job arrêté par le périmètre ferait dépendre chaque comparaison après une fusion de la CI du commit précédent (A-29), et déplacerait la couverture du diff (A-24) ;
  - **les textes d'essai des bancs changent, pas le paquet `@maj-agency/skills`** : la correction arrive par une repose, sans publier de version ;
  - **la garde des commandes ne change que pour `/dev/null`** : accepter un programme donné par une variable affectée plusieurs fois ouvrirait un contournement des hooks git ; une commande de remplacement suffit ;
  - **`actions/setup-node` en v6.5.0, et non en v7** : la v7 ne définit plus `NODE_AUTH_TOKEN` quand l'étape ne le reçoit pas, et pnpm 12 écrit alors un avertissement à chaque commande ; la v5 allume un cache par défaut, que les gabarits refusent ;
  - **les workflows de `skills` changent avec les gabarits** : `scripts/depot.test.mjs` exige que les gabarits portent les empreintes de la CI de `skills`, et le changement est le même ;
  - **la clé `ci` porte `sansApi`** quand le projet a été posé sans API (A-35) : les valeurs recommandées écrites sans question ne se distinguent pas de celles que la personne a choisies, et une ADR ou une date en dirait plus que la repose n'en a besoin ;
  - **le formulaire sans API a son propre ticket**, le 17 : il touche d'autres skills que le 13, déjà long.

  Écrit dans les tickets 13, 14 et 17, qui s'ajoutent à A-18. 2026-12-30.
- **A-33 — La PR qui installe la chaîne entre sans revue, et l'administrateur du dépôt la fusionne** (responsable du produit). Raison, donnée avec la question : elle ne porte presque que des fichiers copiés du plugin, et aucun capitaine ne tourne encore. Tranche `Q-3`. Écrit dans le ticket 13 (point 2). 2026-12-30.
- **A-34 — `analyse-ci` a un plafond d'appels à GitHub, et mesure au-delà un échantillon de PR lues en entier** (architecte). Les choix techniques et leurs raisons :
  - **un échantillon, et non un refus** : un dépôt très actif garde ses indicateurs, à un coût connu ;
  - **des PR entières, dans un ordre tiré de leur numéro** : une mesure faite sur des PR lues à moitié serait fausse, et les plus récentes seules ne diraient rien du début de la période ;
  - **le plafond fixe, 1 000 appels, est la vraie protection** : environ 250 PR sous GitHub Actions, donc aucun échantillon pour la plupart des dépôts ; le reste va aux autres sessions, qui partagent la limite du compte ;
  - **la limite restante lue ne peut que baisser ce plafond** : dans une session cloud, elle peut rester haute pendant que GitHub refuse les appels (fait au ticket 16) ;
  - **un refus pour limite atteinte arrête le script en erreur, sans rapport, à n'importe quel moment** : les PR déjà lues ne formeraient pas l'échantillon prévu, et un seul comportement se vérifie plus simplement que deux ;
  - **la liste des PR se lit toujours en entier** : elle coûte un appel pour 100 PR, et la lire par date de mise à jour pourrait manquer une PR modifiée pendant la lecture.

  Précise A-17. Écrit dans le ticket 16, qui s'ajoute à A-18. 2026-12-30.
- **A-35 — Sans API, le formulaire de CI ne pose plus les questions sur les tests de base de données ; la repose les pose quand l'API arrive** (responsable du produit). Raison, donnée avec la question : ces tests n'ont alors rien à vérifier. Tranche `Q-2`. Écrit dans le ticket 17. 2026-12-30.

## Vérification

- **Bancs (`pnpm test`)** : chaque ticket nomme les siens.
- **En service, sur `skills`** : la première PR qui suit la livraison du ticket 1 montre `bancs` vert en brouillon, puis une seule CI complète. La mesure du fait 1 se refait par le skill `analyse-ci` après la livraison des tickets 1 et 2, et se compare aux faits 1 à 3.
- **Dans les projets** : la repose se fait projet par projet, dans un programme séparé. Elle commence par la vérification des réglages que `admin.md` demande.

## Les tickets, dans l'ordre

| Ticket | Objet | Bloqué par | Modèle |
| ------ | ----- | ---------- | ------ |
| [1](issues/1-ci-de-skills.issue.md) | La CI de `skills` : brouillon vert, sortie du brouillon par le capitaine après mise à jour, `poses` en deux parts | — | opus |
| [2](issues/2-documentation-seule-de-skills.issue.md) | La documentation seule dans `skills` : chaque banc déclare ce qu'il lit | 1 | opus |
| [3](issues/3-regles-du-brouillon-et-des-prompts.issue.md) | Les règles 1 à 3 et 11 dans les skills et les hooks | 1 | opus |
| [4](issues/4-gabarits-de-ci-des-projets.issue.md) | Les gabarits de CI des projets : règles 4 à 7, clé `ci` et `check:ci` | 3 | opus |
| [5](issues/5-formulaire-a-la-pose.issue.md) | Le formulaire à la pose et à la repose | 4 | sonnet |
| [6](issues/6-skill-analyse-ci.issue.md) | Le skill `analyse-ci`, son script et la lecture à chaque session d'architecte | 4 | opus |
| [7](issues/7-reveil-sur-un-brouillon-valide.issue.md) | La veille du capitaine voit un brouillon validé ; l'ordre tolère plusieurs lignes vides | 3 | opus |
| [8](issues/8-rapides-repartis-selon-leur-duree.issue.md) | Les deux tranches de `rapides` réparties selon la durée des bancs | 2 | sonnet |
| [9](issues/9-pre-controle-bloque-sur-une-entree-muette.issue.md) | Le pré-contrôle ne se bloque plus sur une entrée standard muette | 7 | sonnet |
| [10](issues/10-comparer-le-code-apres-une-fusion.issue.md) | Après une fusion, la CI compare le code à celui de la PR | — | opus |
| [11](issues/11-pose-du-socle-sans-blocage.issue.md) | Une pose du socle va jusqu'au premier push sans blocage | — | sonnet |
| [12](issues/12-racine-sans-api-et-hooks-graphify.issue.md) | La racine d'un dépôt sans API, et tous les hooks de graphify | 11 | sonnet |
| [13](issues/13-defauts-du-socle-de-la-chaine.issue.md) | Les défauts du socle de la chaîne, dans un dépôt sans API | — | opus |
| [14](issues/14-defauts-de-la-racine-du-socle.issue.md) | Les défauts de la racine du socle, dans un dépôt sans API | 13 | sonnet |
| [15](issues/15-bancs-joues-si-le-diff-les-touche.issue.md) | Les tests des scripts installés ne jouent que si le diff les touche | — | opus |
| [16](issues/16-analyse-ci-plafonne-ses-appels.issue.md) | `analyse-ci` plafonne ses appels à GitHub, et voit d'abord si le workflow a des runs | — | sonnet |
| [17](issues/17-formulaire-de-ci-sans-api.issue.md) | Le formulaire de CI d'un projet sans API, et la repose quand l'API arrive | 13 | sonnet |
| [18](issues/18-couper-les-bancs-des-lots.issue.md) | Les tests des lots coupés en plusieurs fichiers | ticket 3 de `tests-des-scripts-copies` | sonnet |

## Questions au produit

- **`Q-1` — Quels seuils déclenchent une analyse complète ?** Tranchée le 2026-12-27 : A-27.
- **`Q-2` — Dans un projet sans API, le formulaire parle-t-il encore des tests de base de données ?** Tranchée le 2026-12-30 : A-35.
- **`Q-3` — La PR qui installe la chaîne passe-t-elle une revue, et qui la fusionne ?** Tranchée le 2026-12-30 : A-33.

## Hors périmètre

- La repose dans les projets, et la vérification du réglage de déploiement chez l'hébergeur (règle 6).
- Un cache des résultats de test (règle 9).
- Une branche `develop` dans `skills` (A-5).
