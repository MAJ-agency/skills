# Sous CircleCI, le capitaine relance une fois avec un jeton, renvoie sinon

Status: ready-for-agent
Type: task
Modèle: opus — un script shell sous banc (`traiter_rouges`), un appel HTTP à une API tierce sans réseau dans les bancs, une mémoire par sommet ; les décisions sont prises ici.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/veille.sh`, `skills/chaine/fusionner/scripts/file.sh`, `skills/chaine/fusionner/scripts/passer.sh`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/references/CONTENU.md`, `skills/chaine/chantier/SKILL.md`, `skills/chaine/sujet/scripts/faux-gh.mjs`, `skills/chaine/sujet/scripts/faux-gh.test.mjs`, un banc neuf `skills/chaine/fusionner/scripts/relance-circleci.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (fait 4, règle 4, A-15 amendée par A-32, A-53). Détaché du ticket 2 le 2026-11-29 (A-32) ; réécrit le 2026-12-06 sur `main` en 9.23.0, la PR #182 fermée sans fusion (A-53).

## Le besoin

A-32 : sous CircleCI, avec un jeton `CIRCLECI_TOKEN` dans l'environnement du capitaine, une PR rouge est relancée une fois ; sans jeton, ou rouge après la relance, elle est **renvoyée** avec le contrôle nommé, jamais laissée rouge dans la file.

Sur `main` (9.23.0), `traiter_rouges` (`skills/chaine/fusionner/scripts/boucle.sh`, l. 342-366) ne lit que l'API Actions (l. 346-347) et passe à la PR suivante quand elle ne rend aucun run rouge (l. 348) : sous CircleCI, une PR rouge reste dans la file, ni relancée ni renvoyée.

La PR #182 avait écrit la relance avec jeton (A-53). Sa conception est reprise ici ; son code, écrit sur une base loin de `main`, ne l'est pas tel quel. La session peut le lire : `git fetch origin pull/182/head:pr182`, puis `git show pr182:skills/chaine/fusionner/scripts/boucle.sh` (fonctions `workflows_circleci_rouges`, `relancer_circleci`, et sa version de `traiter_rouges`) et `git show pr182:skills/chaine/fusionner/scripts/relance-circleci.test.mjs` (faux `curl` en tête de `PATH`). Une différence de fond : sans jeton, la #182 laissait la PR rouge dans la file ; ce ticket la renvoie (A-32).

## Ce qui est à faire

1. **Reconnaître un rouge CircleCI.** Un check rouge de `file.sh --rouges` (l. 192) nommé `ci/circleci: <job>` est un statut de commit. Son `target_url` a la forme `https://app.circleci.com/workflow/<workflow>/job/<job>`. `workflows_circleci_rouges <sommet>` lit `commits/<sommet>/status` par `lire_github` et rend, un par ligne et sans doublon, les workflows des statuts rouges (`failure`, `error`) dont l'identifiant est un UUID. Un statut rouge dont l'URL n'a pas cette forme compte comme « workflow illisible ».

2. **Relancer une fois avec le jeton.** `relancer_circleci <workflow>` appelle `POST https://circleci.com/api/v2/workflow/<workflow>/rerun`, corps `{"from_failed": true}`, en-tête `Circle-Token: <jeton>` passé à `curl` par son entrée standard (`-H @-`), jamais sur la ligne de commande ni dans un fichier. `--max-time 30`. Un code 2xx rend le `workflow_id` neuf (UUID, sinon `?`) ; sinon `HTTP <code>` et la sortie 1. L'adresse de l'API est une variable du script, que le banc remplace par son faux `curl`.

3. **Une relance par workflow rouge et par sommet**, notée dans `<git-common-dir>/boucle-relances-circleci`, une ligne `<pr> <sommet> <epoch> <ancien> <neuf>`. CircleCI relance dans un workflow neuf, dont les statuts remplacent ceux de l'ancien sous les mêmes noms. Au tour suivant, pour une PR encore rouge au même sommet :
   - les statuts rouges viennent du workflow neuf : la relance est retombée, **renvoi** (point 5) ;
   - ils viennent encore de l'ancien, moins de `BOUCLE_CIRCLECI_DELAI` secondes (1 200 par défaut) après la relance : ligne `[#<n>] relance CircleCI en route (workflow <id>)`, ni relance ni renvoi ;
   - au-delà de ce délai : **renvoi**, le motif dit « relance CircleCI sans effet ».
   Un nouveau sommet repart de zéro.

4. **Le jeton.** Lu dans l'environnement du capitaine (`CIRCLECI_TOKEN`), jamais écrit par un script. `boucle.sh` et `veille.sh` le retirent de l'environnement exporté dès leur démarrage (`export -n`), pour que ni les hooks du projet, ni `pnpm`, ni `passer.sh` ne le voient ; la relance de `boucle.sh` par `exec` (l. 290) le repasse explicitement. Le jeton n'apparaît dans aucune ligne du journal ni dans aucun commentaire.

5. **Renvoyer.** `renvoyer.sh` renvoie la PR, motif qui nomme chaque contrôle rouge (`$checks`) et dit la cause :
   - sans jeton : « CI rouge sous CircleCI : <checks> ; aucune relance, `CIRCLECI_TOKEN` absent de l'environnement du capitaine : corriger, puis pousser » ;
   - workflow illisible : même motif, « workflow CircleCI illisible » à la place du jeton ;
   - relance retombée ou sans effet : « CI rouge sous CircleCI : <checks>, aussi à la relance » ou « relance CircleCI sans effet ».
   **Relance refusée** (code non 2xx, ou `curl` en échec) : la ligne `[#<n>] relance CircleCI refusée (workflow <id>) : HTTP <code>` est écrite, la PR reste à ce tour, le refus est noté dans la mémoire du point 3 (`<neuf>` vaut `refus`). Un second refus au même sommet renvoie la PR, motif « relance CircleCI refusée deux fois (HTTP <code>) ». Raison (A-53) : un jeton expiré est une panne du capitaine, pas de la PR ; un seul renvoi borne l'attente.

6. **Ordre dans `traiter_rouges`.** L'éligibilité du régime 8 (l. 350) et le cas « PR illisible » (l. 351-353) restent avant toute relance et tout renvoi, pour les deux CI. Une PR qui n'a que des rouges Actions garde le traitement d'aujourd'hui (l. 355-365). Une PR qui a des rouges des deux CI : chaque CI suit sa règle ; un renvoi de l'une suffit, et aucune relance n'est faite ce tour-là. La ligne `RELANCE` du journal garde sa forme (`[#<n>] RELANCE des jobs rouges (<checks>)`), pour que le filtre du `Monitor` (`fusionner/SKILL.md` l. 152) la voie.

7. **Les textes.**
   - L'en-tête de `boucle.sh` (l. 4-5), celui de `file.sh` (l. 15-16) et le point « checks rouges » de `passer.sh` (l. 52-53) disent la règle des deux CI.
   - `fusionner/SKILL.md` : un paragraphe « Relance CircleCI » (le jeton, où le poser, ce qu'il permet, ce qui se passe sans lui) ; « Rouge réelle ou instable ? » (l. 186) le cite.
   - `fusionner/references/CONTENU.md` (l. 29, « rouges relancés une fois puis renvoyés ») précise : sous CircleCI, avec le jeton.
   - `chantier/SKILL.md` (l. 85, relance du dernier run par `actions_list` et `actions_run_trigger` pour `ci-complète`) : sous CircleCI, la relance se fait dans l'interface de CircleCI, ou la session propriétaire pousse un commit utile ; jamais de commit vide.

8. **Les bancs.**
   - `faux-gh.mjs` (l. 400 rend toujours `{ statuses: [] }`) sert les statuts de commit qu'un banc lui donne pour un sommet ; `faux-gh.test.mjs` le prouve.
   - `relance-circleci.test.mjs`, sans réseau (faux `curl` en tête de `PATH`, qui note ses appels et rend le code demandé), prouve : relance avec jeton (route, corps, en-tête lu sur l'entrée standard, jamais dans les arguments) ; une seule relance par workflow et par sommet ; « en route » sous le délai, renvoi au-delà ; renvoi après une relance retombée ; renvoi sans jeton, aucun appel à `curl` ; workflow illisible ; refus puis second refus ; aucune route `actions/runs` lue pour une PR qui n'a que des rouges CircleCI ; rouges des deux CI ; régime 8 sans verdict renvoyé par l'éligibilité, pas par la CI ; le jeton absent du journal et de l'environnement d'un hook.
   - Les bancs d'aujourd'hui (`verdict-du-capitaine.test.mjs` l. 780-862, relances Actions) restent verts sans changement.

9. **Preuve** : les bancs ci-dessus verts ; `pnpm test` vert, hors les quatre rouges connus d'un conteneur cloud (`references-posees` ×2, `socle-pose-passe-son-gate` ×2, faute de `@eslint/js`) ; `node scripts/attribution.mjs` ; `graphify update .`.

10. **Version** : la mineure suivante de `main` au moment du push, avec sa note. « Ce qu'un projet fait pour en profiter » : reposer `scripts/chaine/` (skill `fusionner`) ; sous CircleCI, poser un jeton personnel CircleCI dans l'environnement de la session du capitaine (`CIRCLECI_TOKEN`), sans lequel une PR rouge est renvoyée sans relance.

## Hors périmètre

- Les lots du capitaine (`lot.sh`), déjà dans `main` (#261).
- Le job `mutation` sous CircleCI et sa mesure précédente (A-33).
- La création du jeton : un geste de l'admin.

## Comments

- 2026-12-06 — Réécrit par l'architecte sur `main` 9.23.0. La PR #182 est fermée sans fusion : ses lots sont entrés par #261 ; sa relance CircleCI entre par ce ticket (A-53).
