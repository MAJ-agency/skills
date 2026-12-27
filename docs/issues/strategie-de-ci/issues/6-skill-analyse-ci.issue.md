# Le skill `analyse-ci` : mesurer la CI d'un dépôt et proposer des réglages

Status: Fait — PR #382, correction PR #388
Type: task
Modèle: opus — un skill nouveau et un script qui lit deux CI ; une mesure fausse mènerait à un mauvais réglage.
Blocked by: 4
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/analyse-ci/` (nouveau : `SKILL.md`, `scripts/analyse-ci.mjs` et son test), `skills/chaine/architecte/SKILL.md` (§ 1), `skills/chaine/socle-chaine-de-production/SKILL.md`, `README.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règles 7 à 10 ; A-17 ; `Q-1`). Suit le ticket [4](4-gabarits-de-ci-des-projets.issue.md).

## Le besoin

Rien ne mesure la CI d'un dépôt. Les mesures des faits 1 à 3 ont été faites à la main.

## Ce qui est à faire

1. **Le script `analyse-ci.mjs`**, en lecture seule, par `gh api` en REST, pagination lue jusqu'au bout.
   - **La période** : `--jours <n>`, 14 par défaut : les `n` derniers jours du calendrier UTC, celui du lancement compris. Ou `--du <date> --au <date>`, dates UTC comprises. **La population** : les PR fusionnées dans la période, et leurs runs de PR. Les runs d'après fusion se comptent à part, dans `complete`.
   - **Un run** : sous GitHub Actions, un run du workflow de la CI (`.github/workflows/ci.yml` ; un autre chemin se donne par `--workflow`). Les autres workflows et les contrôles des applications ne comptent pas. Un run relancé reste un seul run : son attente va jusqu'à la fin de son dernier essai, et son résultat est celui de cet essai.
   - **Un run complet** : un run lancé hors brouillon, conclu en succès ou en échec. Un run annulé, un run de brouillon et un run encore en cours n'en sont pas, ni un run dont un job a été refusé sans démarrer : la sortie compte ces runs à part et le signale.
   - `lecture` rend trois indicateurs :
     - **l'attente** : la médiane, sur les runs complets, du temps entre la création du run et la fin de son dernier job, file d'attente comprise ;
     - **les CI complètes par PR** : le nombre moyen de runs complets postérieurs à la première sortie du brouillon, ou à l'ouverture pour une PR ouverte hors brouillon. Une PR sans run compte pour zéro, et la sortie dit combien il y en a ;
     - **le taux d'échec par contrôle** : dans les runs complets, les échecs rapportés aux exécutions conclues en succès ou en échec, chaque nouvel essai compris. Un contrôle sauté ou annulé ne compte pas.
   - `complete` ajoute :
     - par job, la durée médiane et le 90e centile de ses exécutions réussies, par le rang le plus proche ; la médiane d'un nombre pair est la moyenne des deux valeurs du milieu ;
     - la part du temps machine par job, exécutions échouées et annulées comprises ;
     - les runs annulés ;
     - les runs qui suivent une mise à jour, dont le sommet est un commit de fusion de la base dans la branche ;
     - la part des PR de documentation seule. La définition est celle du dépôt : `scripts/chemins-documentation.json`, ou `DOCUMENTATION_SEULE` de `scripts/bancs.mjs` dans `skills`. Sans l'une ni l'autre, « inconnu ».
   - **Les deux CI.** Sous GitHub Actions, le script lit les runs et leurs jobs. Sous CircleCI, il lit les statuts des commits sur GitHub (`commits/<sha>/statuses`), car aucune session n'a de jeton CircleCI (`admin.md`). Un run y est l'ensemble des statuts d'un sommet qui ont le même identifiant de workflow, lu dans leur `target_url`, et dont le contexte commence par `ci/circleci`. Un run est de brouillon si son premier statut date d'un brouillon. Hors brouillon, plusieurs workflows d'un même sommet restent un seul run. Une `target_url` d'une autre forme rend le run « inconnu ». Les sommets lus sont ceux de la branche de la PR (premier parent), et seuls comptent les runs commencés après l'ouverture de la PR. Les durées viennent des dates de ses statuts. Une annulation ne s'y distingue pas toujours d'un échec : la sortie le dit.
   - **Les données manquantes.** La sortie dit la période, le nombre de PR et de runs lus, et ce qui n'a pas pu être lu. Une lecture partielle rend « inconnu » chaque indicateur qui en dépend, jamais un nombre calculé sur le reste. De même quand des PR sont lues sans aucun run : la sortie cite alors `--workflow` et les workflows lancés par `pull_request`.
   - **Les seuils** sont dans le script. `lecture` écrit « analyse complète à lancer : <indicateur> » pour chaque seuil dépassé (strictement). Un contrôle joué moins de dix fois dans la période n'est pas comparé. Un projet peut avoir ses propres seuils, un ou plusieurs, dans la clé `analyseCi.seuils` de `.claude/chaine.json`, lue sur la branche par défaut ; un seuil absent garde la valeur commune. Une valeur mal formée, une clé inconnue ou une lecture en échec est une erreur dite, jamais un seuil ignoré. La sortie dit quel seuil elle a comparé, commun ou propre au projet.
2. **Le skill.** L'analyse complète suit cet ordre : inventaire des contrôles, mesures, nature des échecs, doublons entre le pre-push et la CI, règles de protection des branches comparées à la clé `ci`, puis une proposition. Chaque proposition donne le réglage, la mesure qui la fonde et le gain attendu, présenté comme un objectif. Le skill ne change rien : il soumet la proposition au produit, une question à la fois.
3. **L'architecte (§ 1).** Il joue `lecture` à chaque session et écrit les trois indicateurs dans son premier compte rendu. Il ne lance l'analyse complète que sur un signal de A-17.
4. **Les seuils (`Q-1`).** La session joue le script sur `skills`, propose les seuils avec les mesures, et attend la réponse du produit avant de les écrire. La réponse est datée dans la spec.
5. **La pose.** `socle-chaine-de-production` renvoie à ce skill pour un dépôt qui a déjà une CI.
6. **La version** : la mineure suivante de `main`, avec sa note.

## Tests attendus

- Le banc du script, sur un faux `gh`, un test par indicateur de `lecture` et de `complete`. Il couvre aussi :
  - la médiane et le 90e centile sur un nombre pair et impair de valeurs ; la période, bornes comprises ; la pagination ;
  - un run annulé, un run de brouillon, un run en cours, un run d'un autre workflow, une PR sans run, un run relancé ;
  - un contrôle sauté et un contrôle annulé dans un run conclu, hors du taux d'échec ;
  - une PR ouverte, une PR fermée sans fusion et une PR fusionnée hors de la période, toutes ignorées ; un run d'après fusion, absent de `lecture` et compté à part dans `complete` ;
  - les statuts CircleCI, un statut d'une autre application ignoré, et l'avertissement sur les annulations ; une réponse illisible rendue « inconnu » ;
  - la période et les nombres lus dans la sortie ; un seuil atteint, qui ne signale rien, et un seuil dépassé.
- Un banc vérifie que le script n'écrit rien sur GitHub.
- Le script joué sur `skills`, pour la période des faits 1 à 3 : la PR explique tout écart avec ces faits.
- Un banc de texte : l'ordre de l'analyse et le contenu d'une proposition dans le `SKILL.md`, les trois indicateurs et les signaux de A-17 dans `architecte/SKILL.md`, le renvoi depuis `socle-chaine-de-production`.
- Sans test automatique : la conduite d'une session (ne rien changer, une question à la fois, attendre la réponse à `Q-1`) ne se prouve pas par un test. La PR donne l'échange avec le produit sur les seuils.

## Hors périmètre

- Un tableau de bord, et un envoi automatique des mesures.
- L'application des propositions.

## Comments

2026-12-26 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant est corrigé dans le ticket, chaque doute y a sa réponse. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Sonnet

2026-12-26 — Choix faits en codant, là où le ticket ne tranchait pas :

- **CircleCI, brouillon et CI complète sur le même sommet** (tranché par l'architecte, 2026-12-26). Le capitaine met la branche à jour, puis sort la PR du brouillon : les deux runs portent sur le même sommet. Pris ensemble, aucun run ne serait complet. Le texte du ticket est corrigé, avec la forme de `target_url` que l'architecte a lue sur de vrais statuts.
- **CircleCI, résultat d'un run à plusieurs workflows** : la dernière exécution de chaque job le donne. Pour une relance, c'est le résultat du dernier workflow. Pour deux workflows du même push, l'échec de l'un n'est pas caché par le succès de l'autre.
- **CircleCI, pipeline refusé** : ~~un échec sans `pending` compte comme un échec, d'une durée nulle~~ (remplacé le 2026-12-27, voir plus bas).
- **Le taux d'échec** se calcule sur les runs complets. Constat sur `skills` : dans un run annulé, `bancs` échoue parce que les autres jobs sont annulés. Le compter donnerait un taux faux. Le texte du ticket est corrigé.
- **Un job arrêté par son délai** (`timed_out`) compte comme un échec. ~~De même un workflow qui n'a pas démarré~~ (remplacé le 2026-12-27, voir plus bas).
- **Un run relancé** : GitHub recopie dans le nouvel essai les jobs qu'il n'a pas rejoués. Ces copies ne comptent qu'une fois.
- **Les listes que GitHub coupe** (1 000 runs, 250 commits, 3 000 fichiers) rendent « inconnu » les indicateurs qui en dépendent.
- **Un dépôt sans CI connue, ou avec les deux** : le script s'arrête et demande `--ci`.
- **Les mises à jour** se reconnaissent au second parent du commit de fusion, qui n'est pas un commit de la PR.
- **Aucun run lu** (défaut trouvé par l'architecte en jouant le script sur un projet, 2026-12-26) : le `ci.yml` lu était appelé par un autre workflow, et la sortie donnait zéro. Le texte du ticket est corrigé.
- **Un push forcé sous CircleCI** rend les runs « inconnus » : GitHub ne documente pas quels sommets il a remplacés.
- **Documentation de GitHub, lue le 2026-12-26** : `docs.github.com/en/rest`, pages « Workflow runs » (1 000 résultats au plus par recherche), « Workflow jobs » (`filter=all`), « Pulls » (250 commits et 3 000 fichiers au plus), « Commit statuses » et « Issue events ». Lues le 2026-12-27 : « Repository contents » (`/contents/<chemin>`) et « Commits » (`/commits/<sha>`).
- **Le minimum de dix exécutions et le seuil propre à un projet** ne figuraient pas au ticket : le produit les a acceptés avec les seuils, le 2026-12-27 (spec, `A-27`). Le point 1 est complété.
- **Fichiers touchés hors de la liste** : `scripts/bancs-lisent.json`, `scripts/analyse-ci-textes.test.mjs` (le banc de texte), `CONTEXT.md`, `chaine.json` du socle de la chaîne (la clé décrite dans son `$comment`), et `references-agent-integrees.json` de `socle-monorepo`, où un banc exige chaque skill du plugin.

2026-12-27 — Correction 10.6.1, après la lecture de deux dépôts sous CircleCI par l'architecte :

- **Jobs refusés sans démarrer.** Sans crédits, CircleCI publie un `failure` sans aucun `pending`. Le script y voyait une CI complète en échec, d'une durée nulle, et les trois indicateurs étaient faux.
- **Un job refusé après d'autres jobs joués** : le run n'est pas complet, car la PR n'a pas passé tous ses contrôles. La sortie le compte « en partie ». Le temps de ses jobs joués reste dans la part du temps machine.
- **Un run refusé, puis relancé avec succès** est complet. Sous CircleCI, son attente part du premier workflow qui a démarré.
- **GitHub Actions** : `startup_failure`, et un job en échec sans aucune étape, sont traités de même. Quand la facturation bloque, GitHub met chaque job en `failure`, avec une liste `steps` vide.
- **Jobs illisibles d'un run en échec** : le nombre de CI complètes devient « inconnu », car un refus ne s'y distingue pas d'un échec.
- **Vérifié sur de vrais dépôts** par l'architecte, le 2026-12-27, sous CircleCI et sous GitHub Actions pour les jobs refusés. `startup_failure` n'a été vu sur aucun vrai run.
