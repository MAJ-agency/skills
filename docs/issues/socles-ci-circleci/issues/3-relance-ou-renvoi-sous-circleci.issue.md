# Sous CircleCI, le capitaine relance une fois avec un jeton, renvoie sinon

Status: needs-info
Type: task
Modèle: opus — un script shell sous banc (`traiter_rouges`), un appel HTTP à une API tierce sans réseau dans les bancs, une mémoire par sommet ; les décisions sont prises ici.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds (communs avec le ticket 5 de « définitions d'agents » : `chantier/SKILL.md`, `fusionner/SKILL.md`, `fusionner/references/CONTENU.md`, `plugin.json`, `NOTES-DE-VERSION.md` ; la PR fusionnée en second fusionne `main` dans sa branche et prend la version suivante) : `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/veille.sh`, `skills/chaine/fusionner/scripts/file.sh`, `skills/chaine/fusionner/scripts/passer.sh`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/references/CONTENU.md`, `skills/chaine/chantier/SKILL.md`, `skills/chaine/sujet/scripts/faux-gh.mjs`, `skills/chaine/sujet/scripts/faux-gh.test.mjs`, un banc neuf `skills/chaine/fusionner/scripts/relance-circleci.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (fait 4, règle 4 amendée, A-15 amendée par A-32, A-53). Détaché du ticket 2 le 2026-11-29 (A-32) ; réécrit le 2026-12-06 sur `main` en 9.23.0, la PR #182 fermée sans fusion (A-53).

## Le besoin

A-32 : sous CircleCI, avec un jeton `CIRCLECI_TOKEN` dans l'environnement du capitaine, une PR rouge est relancée une fois ; sans jeton, ou rouge après la relance, elle est **renvoyée** avec le contrôle nommé, jamais laissée rouge dans la file.

Sur `main` (9.23.0), `traiter_rouges` (`skills/chaine/fusionner/scripts/boucle.sh`, l. 342-366) ne lit que l'API Actions (l. 346-347) et passe à la PR suivante quand elle ne rend aucun run rouge (l. 348) : sous CircleCI, une PR rouge reste dans la file, ni relancée ni renvoyée.

La PR #182 avait écrit la relance avec jeton (A-53). Sa conception est reprise ici ; son code, écrit sur une base loin de `main`, ne l'est pas tel quel. La session peut le lire : `git fetch origin pull/182/head:pr182`, puis `git show pr182:skills/chaine/fusionner/scripts/boucle.sh` (fonctions `workflows_circleci_rouges`, `relancer_circleci`, et sa version de `traiter_rouges`) et `git show pr182:skills/chaine/fusionner/scripts/relance-circleci.test.mjs` (faux `curl` en tête de `PATH`). Une différence de fond : sans jeton, la #182 laissait la PR rouge dans la file ; ce ticket la renvoie (A-32).

## Ce qui est à faire

1. **Reconnaître un rouge CircleCI.** Un check rouge de `file.sh --rouges` (l. 192) nommé `ci/circleci: <job>` est un statut de commit. Son `target_url` a la forme `https://app.circleci.com/workflow/<workflow>/job/<job>`. `workflows_circleci_rouges <sommet>` lit `commits/<sommet>/status` par `lire_github` et rend, un par ligne et sans doublon, les workflows des statuts rouges (`failure`, `error`) dont l'identifiant est un UUID. Un statut rouge dont l'URL n'a pas cette forme compte comme « workflow illisible ». Cas de bord :
   - la lecture des statuts échoue (`lire_github` en échec) : ligne `[#<n>] statuts CircleCI illisibles (cause ci-dessus) : ni relance ni renvoi, reprise au tour suivant`, comme la « PR illisible » ;
   - aucun statut rouge (la CI est repartie entre `file.sh --rouges` et cette lecture) : rien à ce tour ;
   - un seul workflow illisible parmi les rouges suffit au renvoi (point 5), sans relance des autres.

2. **Relancer une fois avec le jeton.** `relancer_circleci <workflow>` appelle `POST https://circleci.com/api/v2/workflow/<workflow>/rerun`, corps `{"from_failed": true}`, en-tête `Circle-Token: <jeton>` passé à `curl` par son entrée standard (`-H @-`), jamais sur la ligne de commande ni dans un fichier. `--max-time 30`. Un code 2xx rend le `workflow_id` neuf (UUID, sinon `?`) ; sinon `HTTP <code>` et la sortie 1 ; `curl` en échec sans réponse donne le code `000`. L'adresse de l'API est une variable du script, que le banc remplace par son faux `curl`.

3. **Une relance réussie par workflow rouge et par sommet**, notée dans `<git-common-dir>/boucle-relances-circleci`. Chaque tentative ajoute une ligne `<pr> <sommet> <epoch> <ancien> <neuf>`, où `<neuf>` est l'UUID rendu, `?` (réponse 2xx sans UUID) ou `refus`. CircleCI relance dans un workflow neuf, dont les statuts remplacent ceux de l'ancien sous les mêmes noms. Pour une PR encore rouge au même sommet, chaque workflow rouge se juge sur les lignes de son couple (sommet, workflow), comme ancien ou comme neuf, la dernière ligne décidant :
   - aucune ligne : relance (point 2) ;
   - le workflow rouge est le neuf d'une ligne : la relance est retombée, **renvoi** (point 5) ;
   - dernière ligne avec un `<neuf>` UUID ou `?`, statuts encore de l'ancien, moins de `BOUCLE_CIRCLECI_DELAI` secondes après elle : ligne `[#<n>] CIRCLECI en route (workflow <id>)`, ni relance ni renvoi ; au-delà : **renvoi**, « relance CircleCI sans effet ». Avec `?`, seul ce délai s'applique ;
   - dernière ligne `refus`, une seule ligne `refus` pour ce couple : nouvelle tentative ; deux lignes `refus` : **renvoi** (point 5).
   Des statuts rouges venus en partie de l'ancien, en partie du neuf : chaque workflow suit sa règle, un renvoi suffit. Un nouveau sommet repart de zéro. `BOUCLE_CIRCLECI_DELAI` vaut 1 200 par défaut, et 1 200 aussi s'il n'est pas un entier positif. Les lignes de plus de 24 heures sont retirées à chaque tour. La mémoire est celle d'un clone : deux capitaines sur deux clones peuvent relancer chacun une fois (accepté, noté sous `## Comments`).

4. **Le jeton.** Lu dans l'environnement du capitaine (`CIRCLECI_TOKEN`). Aucun script n'écrit sa valeur, ni dans un fichier, ni sur une sortie, ni dans un commentaire. `boucle.sh` et `veille.sh` le gardent dans une variable du shell et le retirent de l'environnement exporté dès leur démarrage (`export -n`), pour que ni les hooks du projet, ni `pnpm`, ni `passer.sh` ne le voient. Il est repassé explicitement, et seulement, à `boucle.sh` : par `veille.sh` quand elle lance la boucle (`lancer`, l. 269), et par la relance de `boucle.sh` par `exec` (l. 290).

5. **Renvoyer.** `renvoyer.sh` renvoie la PR, motif qui nomme chaque contrôle rouge (`$checks`) et dit la cause :
   - sans jeton : « CI rouge sous CircleCI : <checks> ; aucune relance, `CIRCLECI_TOKEN` absent de l'environnement du capitaine : corriger, puis pousser » ;
   - workflow illisible : même motif, « workflow CircleCI illisible » à la place du jeton ;
   - relance retombée : « CI rouge sous CircleCI : <checks>, aussi à la relance : corriger, puis pousser » ;
   - relance sans effet : « CI rouge sous CircleCI : <checks> ; relance CircleCI sans effet, aucun statut neuf depuis <délai> s : corriger, puis pousser » ;
   - second refus : « CI rouge sous CircleCI : <checks> ; relance CircleCI refusée deux fois (HTTP <code>) : corriger, puis pousser ».
   **Relance refusée** (code non 2xx, `000` compris) : la ligne `[#<n>] CIRCLECI REFUSÉE (workflow <id>) : HTTP <code>` est écrite, la PR reste à ce tour, le refus est noté (point 3). Raison (A-53) : un jeton expiré est une panne du capitaine, pas de la PR ; un seul renvoi borne l'attente.

6. **Ordre dans `traiter_rouges`.** L'éligibilité du régime 8 (l. 350) et le cas « PR illisible » (l. 351-353) restent avant toute relance et tout renvoi, pour les deux CI. Une PR qui n'a que des rouges Actions garde le traitement d'aujourd'hui (l. 355-365). Une PR qui a des rouges des deux CI : chaque CI suit sa règle ; si l'une renvoie, aucune relance n'est faite ce tour-là, et un seul renvoi part, son motif joignant les causes par « ; ». Une relance réussie, d'une CI ou des deux, écrit une seule ligne `[#<n>] RELANCE des jobs rouges (<checks>)`, la forme d'aujourd'hui, que lisent `veille.sh` (l. 272) et le filtre du `Monitor` (`fusionner/SKILL.md` l. 152). La ligne `CIRCLECI REFUSÉE` est vue par ce filtre (motif `REFUS`) ; la ligne `CIRCLECI en route` ne l'est pas, à dessein.

7. **Les textes.**
   - L'en-tête de `boucle.sh` (l. 4-5), celui de `file.sh` (l. 15-16) et le point « checks rouges » de `passer.sh` (l. 52-53) disent la règle des deux CI.
   - `fusionner/SKILL.md` : un paragraphe « Relance CircleCI » (le jeton, où le poser, ce qu'il permet, ce qui se passe sans lui) ; « Rouge réelle ou instable ? » (l. 186) le cite.
   - `fusionner/references/CONTENU.md` (l. 29, « rouges relancés une fois puis renvoyés ») précise : sous CircleCI, avec le jeton.
   - `chantier/SKILL.md` (l. 85, relance du dernier run par `actions_list` et `actions_run_trigger` pour `ci-complète`) : sous CircleCI, la relance se fait dans l'interface de CircleCI, ou la session propriétaire pousse un commit utile ; jamais de commit vide.

8. **Les bancs.**
   - `faux-gh.mjs` (l. 400 rend toujours `{ statuses: [] }`) sert les statuts de commit qu'un banc lui donne pour un sommet ; `faux-gh.test.mjs` le prouve.
   - `relance-circleci.test.mjs`, sans réseau (faux `curl` en tête de `PATH`, qui note ses appels et rend le code demandé), prouve : relance avec jeton (route, corps, en-tête lu sur l'entrée standard, jamais dans les arguments) ; une seule relance par workflow et par sommet ; « en route » sous le délai, renvoi au-delà ; renvoi après une relance retombée ; renvoi sans jeton, aucun appel à `curl` ; workflow illisible ; refus puis second refus ; aucune route `actions/runs` lue pour une PR qui n'a que des rouges CircleCI ; rouges des deux CI ; régime 8 sans verdict renvoyé par l'éligibilité, pas par la CI ; le jeton absent du journal et de l'environnement d'un hook ; le jeton transmis à la boucle lancée par `veille.sh` (relance réussie sous la veille) ; deux CI mêlées, un seul renvoi ; délai non entier.
   - Les bancs d'aujourd'hui (`verdict-du-capitaine.test.mjs` l. 780-862, relances Actions) restent verts sans changement.

9. **Preuve** : les bancs ci-dessus verts ; `pnpm test` vert, hors les tests rouges aussi sur `origin/main` dans le même conteneur, nommés dans la PR ; `node scripts/attribution.mjs` ; `graphify update .`.

10. **Version** : la mineure suivante de `main` au moment du push, avec sa note. « Ce qu'un projet fait pour en profiter » : reposer `scripts/chaine/` (skill `fusionner`) ; sous CircleCI, poser un jeton personnel CircleCI dans l'environnement de la session du capitaine (`CIRCLECI_TOKEN`), sans lequel une PR rouge est renvoyée sans relance.

## Hors périmètre

- Les lots du capitaine (`lot.sh`), déjà dans `main` (#261).
- Le job `mutation` sous CircleCI et sa mesure précédente (A-33).
- La création du jeton : un geste de l'admin.
- Un check exigé rouge qui ne vient ni d'Actions ni de CircleCI (une application tierce) : traité comme aujourd'hui, noté sous `## Comments`.

## Comments

- 2026-12-06 — Réécrit par l'architecte sur `main` 9.23.0. La PR #182 est fermée sans fusion : ses lots sont entrés par #261 ; sa relance CircleCI entre par ce ticket (A-53).
- 2026-12-06 — Relu par un agent neuf ; corrigé : jeton repassé par `veille.sh`, règles de la mémoire sur un refus, cas de bord des statuts, motifs complets, lignes du journal. Notés, hors ticket : deux capitaines sur deux clones peuvent relancer chacun une fois le même workflow ; un check rouge d'une application tierce reste rouge sans renvoi, comme aujourd'hui.
- 2026-12-18 — Le défaut du « Besoin » est constaté sur un projet sous CircleCI. Sur `main` 9.57.0, il tient toujours : `traiter_rouges` (`boucle.sh`, l. 342-371) ne lit que l'API Actions (l. 346-347). Sous CircleCI, elle ne trouve aucun run rouge. Elle passe alors à la PR suivante (l. 348), sans ligne au journal, sans relance ni renvoi. Cas vécu : une PR vers develop portait `à-fusionner`. Un contrôle e2e exigé y était rouge par intermittence. La PR est restée dix heures dans la file, et aucune session ne l'a vue. Deux autres PR étaient dans le même cas. Le capitaine du projet a relancé à la main par l'appel du point 2, corps `{"from_failed": true}` : CircleCI a relancé les jobs échoués. L'identifiant du workflow venait du `target_url` du statut `ci/circleci: <job>`, à la forme du point 1. Les points 1 à 6 couvrent le comportement attendu. Deux écarts restent à trancher avant le code (`## Fog` du programme) :
  - **Où est le jeton.** Dans la session de ce capitaine, le jeton n'était pas une variable `CIRCLECI_TOKEN`. Il était enregistré dans l'environnement de la session. Le proxy l'ajoutait lui-même aux appels vers `circleci.com`, en en-tête `Circle-Token`. Le point 4 lit le jeton dans `CIRCLECI_TOKEN`. Sans cette variable, le point 5 renvoie la PR sans relance. Ici, la boucle aurait donc renvoyé une PR que l'appel relançait.
  - **P-79.** Le point 6 de l'ADR gabarit `ADR_ALL_ARC-N-ci-sur-circleci.md` (skill `socle-chaine-de-production`) et B2 de la spec `circuit-des-brouillons` disent qu'aucune session n'a de jeton CircleCI. Le même point 6 renvoie une PR rouge sous CircleCI sans relance. A-32 et les points 2 à 4 donnent au contraire un jeton au capitaine.
- 2026-12-23 — Mis en attente par le produit (P-5 de la carte `socles-a-jour`). La relance avec un jeton (points 2 à 4) est abandonnée. Le renvoi d'une PR rouge sous CircleCI reste à faire, sans jeton. Le projet qui avait constaté le défaut quitte CircleCI. Sa copie de `scripts/chaine/boucle.sh` a le même `traiter_rouges`, qui ne lit que l'API Actions. Le ticket se relance quand un projet utilise CircleCI ; il sera alors réécrit sans les points 2 à 4.
