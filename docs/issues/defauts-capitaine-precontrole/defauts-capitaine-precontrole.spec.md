# Trois défauts du capitaine et du pré-contrôle relevés en exploitation

État : relevé demandé par l'architecte le 2026-12-19, au nom du produit. Faits établis sur `main` (plugin 9.61.0, `52fa69e`). Le projet où les défauts ont été vus, les 2026-12-18 et 2026-12-19, n'a pas été lu : ce qui en est dit vient du relevé transmis par l'architecte.

## Le problème

Un projet en régime 8 a vu trois écarts entre ce que le capitaine fait et ce qu'une session attend de lui :

1. le capitaine a renvoyé, faute de section de revue, une PR qui ne portait que des tickets, parce qu'il avait lui-même régénéré un index généré en Markdown sous `scripts/` en la mettant à jour ;
2. le capitaine a retenu sans fin une PR dont un contrôle exigé, un statut de commit CircleCI, est resté « en attente » alors que le workflow était fini et vert ;
3. le pré-contrôle (`pre-controle.sh`) a rendu verte une PR que le capitaine a ensuite renvoyée faute de section de revue, en relecture suspendue.

## Faits établis

### 1. Index généré et revue exigée : défaut réel

- `skills/chaine/fusionner/scripts/revue-exigee.mjs`, `cheminExige` (l. 212-238) : tout chemin sous `scripts/` exige la revue (`CODE`, l. 83, testé l. 224). Les index générés de la base (`base.generes`) ne sont retirés que sous `docs/agents/` : l. 233, `DOCS_AGENTS` (l. 90).
- `lireUne` (l. 183-191) lit `base.generes` dans `scripts/docs/index-generes.json` de la base : les entrées littérales (sans `*`) qui ont une `commande` non vide. C'est la même liste que le Relecteur retire déjà de son diff propre (`relecteur-index-generes`, ticket 1).
- Le capitaine régénère les index en mettant une PR à jour (`passer.sh`, l. 402 ; `lot.sh`, l. 259) ; son second contrôle juge ensuite le diff du sommet mis à jour (`passer.sh`, l. 504), où l'index régénéré apparaît.
- Rejoué sur `main` : `cheminExige(['scripts/verify/README.md'], { …SANS_BASE, generes: ['scripts/verify/README.md'] })` rend `scripts/verify/README.md` ; le même appel sur `docs/agents/couts.md` rend `null`.
- L'exception limitée à `docs/agents/` vient de la décision 3 du ticket 39 de `gouverner-nos-boucles` (« Remèdes écartés » : « seul un index de la base est retiré, et seulement de `docs/agents/` »). `A-1` l'amende.

### 2. Statut « en attente » pris pour un contrôle en cours : défaut réel, cause première hors du plugin

- `skills/chaine/fusionner/scripts/github.sh`, `checks_commit` (l. 913-925) lit les check-runs et la vue combinée des statuts de commit (`commits/<sha>/status`) ; un statut `pending` y devient `PENDING`, sans sa date.
- `checks_exiges` (l. 940-963) lit les contrôles exigés dans les rulesets de develop, puis dans l'ancienne protection de branche.
- `skills/chaine/fusionner/scripts/file.sh`, `ci_jq` (l. 95-102) et `ci_de` (l. 125-141) : un contrôle exigé ni vert ni rouge donne « CI en cours », quel que soit son âge. Aucune borne de temps.
- `skills/chaine/fusionner/scripts/boucle.sh` : une PR « CI en cours » ne reçoit que le contrôle d'éligibilité (l. 612), et la fin de boucle l'écrit dans `FILE VIDE … (CI en cours : #n)` (l. 910-911). `veille.sh` ne relance rien sur « CI en cours » (l. 7-9). La PR attend sans fin, et rien ne dit pourquoi.
- La seule borne est celle d'`attendre_ci` (`github.sh`, l. 972-1008 : 60 min, retour 3), jouée pendant un passage. Ses suites : `passer.sh` sort en 3, « checks exigés toujours en attente après 60 min » (l. 459), que `boucle.sh` ne classe pas et lit comme un ARRÊT de toute la boucle (l. 883-898) ; `sujet.sh fusionner` sort en 5, « reprise au tour suivant » (l. 1222-1225), et rejoue 60 min d'attente à chaque tour ; `lot.sh` suspend les lots (l. 314).
- Aucune fusion n'a lieu avec un contrôle exigé non vert : `ci_de` ne rend « prête » que sur des contrôles tous verts, et GitHub refuse la fusion tant qu'un statut exigé est en attente. Le défaut porte sur l'attente, pas sur la sûreté.
- Le faux GitHub des bancs (`skills/chaine/sujet/scripts/faux-gh.mjs`, l. 403) rend toujours une liste de statuts vide : aucun banc ne joue un statut de commit.
- La cause première (CircleCI qui ne met jamais à jour son statut) n'est pas établie et n'est pas dans le plugin.

### 3. Pré-contrôle vert sans section de revue : non reproductible sur `main`

- `skills/chaine/fusionner/scripts/pre-controle.sh` lit le régime et `relecture.mode` (l. 69-79), puis joue `passer.sh --pre-controle` (l. 111) ou `sujet.sh fusionner --pre-controle`. `passer.sh` exporte `REVUE_SANS_VERDICT=1` (l. 265) et joue `revue_du_capitaine` (l. 267), comme au passage.
- `revue_du_capitaine` (`github.sh`, l. 830-866) joue `revue-exigee.mjs` d'`origin/develop` (`outils_de_la_base`, l. 802), avec `--sans-verdict`. La CLI (`revue-exigee.mjs`, l. 656-718) lit le régime et `suspendue`, puis `motifsDuCapitaine` (l. 440-449) juge la section de revue comme en régime 7 avant tout verdict.
- `scripts/verify/glossaire-dette.json` est sous `scripts/` : il exige la revue.
- Rejoué sur `main` le 2026-12-19, sur le dépôt jouet du skill `sujet` (banc jetable, non commité) : une PR vers develop qui ne touche que `scripts/verify/glossaire-dette.json`, sans section, relecture suspendue. Le pré-contrôle sort en 4 avec « le capitaine la renverrait : sans section « Revue de ticket » … », avec et sans copie de `revue-exigee.mjs` sur develop. Le banc existant `relecture-suspendue.test.mjs` (« pre-controle.sh : relecture suspendue … une PR de code sans section de revue de ticket, à corriger … ») le prouve aussi pour `apps/a.ts`.
- Cause probable dans le projet, non vérifiée : `pre-controle.sh` joue `passer.sh` et `github.sh` de son propre dossier (l. 37-38), c'est-à-dire la copie de la branche de la session, alors que le capitaine joue celles de develop. Avant 9.37.0, `revue_du_capitaine` jouait le `revue-exigee.mjs` d'à côté (`outils_de_la_base` arrive en 9.37.0) ; avant 9.44.0, ce script ignorait `relecture.mode`. Une branche partie avant la mise à niveau du projet garde ces copies : le pré-contrôle n'y lit pas le mode, sort vert sur « verdict non lu », et le capitaine, qui joue develop, renvoie. L'écart de copie est le ticket 3 (`A-3`).

## Décisions de conception

- **A-1** — 2026-12-19, architecte. Un index généré en Markdown (chemin déclaré qui finit par `.md`), déclaré en littéral avec sa `commande` dans `scripts/docs/index-generes.json` de la base, n'exige pas de revue, où qu'il vive. Un index généré qui n'est pas du Markdown (par exemple un `.json` sous `apps/` que du code lit) reste exigé. Amende la décision 3 du ticket 39 de `gouverner-nos-boucles`. Écrit dans le ticket 1 ; changera `revue-exigee.mjs` et `skills/chaine/fusionner/references/CONTENU.md`.
- **A-2** — 2026-12-19, architecte. Tranche `Q-1` : un contrôle exigé non conclu que rien n'a mis à jour depuis 60 min est « CI figée », dit une fois par sommet sur la PR et dans la boucle avec les gestes de relance, sans renvoi, sans lecture ni relance par l'API de CircleCI, et la sortie 3 de `passer.sh` met la PR de côté au lieu d'arrêter la boucle. Raison : la sûreté tient déjà (GitHub refuse la fusion tant qu'un statut exigé est en attente) ; le défaut est le silence et l'arrêt de la boucle, et ce geste ne demande aucun jeton nouveau. Écrit dans le ticket 2, passé `ready-for-agent`.
- **A-3** — 2026-12-19, architecte. Tranche `Q-2` : le pré-contrôle joue les scripts de la chaîne lus sur `origin/<base>`, par le même mécanisme qu'`outils_de_la_base`, et s'arrête en 3, avec la commande qui les reprend, s'il ne peut pas les lire. Raison : un pré-contrôle n'a de valeur que s'il juge comme le capitaine, qui joue les scripts de la base, jamais ceux de la branche. Écrit dans le ticket 3.
- **A-4** — 2026-12-19, architecte. Tranche `Q-3` : oui, un index Markdown déclaré qui est aussi un chemin sensible, le fichier des critères, un `CLAUDE.md` ou un chemin sous un segment à point reste exigé. Raison : ces chemins changent ce que la chaîne exécute ou ce qu'elle lit comme consigne. Rien ne change au ticket 1, qui le faisait déjà ; ses citations de `Q-3` deviennent `A-4`.

## Questions ouvertes

- **Q-1** — Défaut 2 : la borne et le geste. Ouverte le 2026-12-19. Tranchée le : 2026-12-19, par `A-2`.
  - Ce qui est évident et que le ticket 2 tient : jamais de fusion avec un contrôle exigé non vert ; une attente bornée qui le dit.
  - À trancher : (a) la borne, comptée depuis la dernière mise à jour du contrôle (`updated_at` du statut, `started_at` du check-run) ; (b) le geste au-delà : le dire seulement (une ligne de la boucle et un commentaire sur la PR, une fois par sommet), renvoyer la PR à sa session pour qu'elle pousse, ou relancer le pipeline par l'API de CircleCI (il faudrait un jeton au capitaine, qu'aucune session ne reçoit aujourd'hui : `relancer-circleci.yml`) ; (c) ce que devient la sortie « toujours en attente après 60 min » de `passer.sh`, qui arrête aujourd'hui toute la boucle.
- **Q-2** — Défaut 3 : le pré-contrôle joue la copie de la branche. Ouverte le 2026-12-19. Tranchée le : 2026-12-19, par `A-3`.
  - `pre-controle.sh` promet les contrôles du capitaine, mais joue `passer.sh` et `github.sh` de la branche, que le capitaine ne joue pas (il recopie `scripts/chaine` d'`origin/develop`).
- **Q-3** — Défaut 1 : les autres familles. Ouverte le 2026-12-19. Tranchée le : 2026-12-19, par `A-4`.
  - Un index Markdown déclaré qui est aussi un chemin sensible de la base, le fichier des critères de la revue, un `CLAUDE.md` ou un chemin sous un segment à point (`.claude/`, `.github/`, `.husky/`) exige-t-il la revue ? `A-1` dit « où qu'il vive ».

## Tickets

1. [Un index généré en Markdown n'exige pas de revue](issues/1-index-genere-markdown-sans-revue.issue.md) — Fait, PR #341
2. [Un contrôle exigé figé en attente se dit, borné](issues/2-controle-exige-fige-en-attente.issue.md) — Fait, PR #341
3. [Le pré-contrôle joue les scripts de la base](issues/3-pre-controle-joue-les-scripts-de-la-base.issue.md) — Fait, PR #341
4. [Le pré-contrôle lit les discussions de revue ouvertes](issues/4-discussions-de-revue-ouvertes.issue.md) — Fait, PR #439
5. [Un lot arrêté par une discussion ouverte sur sa propre PR](issues/5-discussions-ouvertes-sur-la-pr-de-lot.issue.md)
6. [Une PR prise dans le lot ouvert d'un autre capitaine](issues/6-une-pr-d-un-lot-ouvert-n-est-ni-relancee-ni-renvoyee.issue.md)
7. [La garde des dépendances et l'installation figée](issues/7-la-garde-des-dependances-et-l-installation-figee.issue.md)

## Hors périmètre

- La cause du statut CircleCI jamais mis à jour.
- La mise à niveau des copies du plugin dans le projet.
