# Un contrôle exigé figé en attente se dit, borné

Status: needs-triage
Type: défaut
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/github.sh` (`checks_commit`, `attendre_ci`), `skills/chaine/fusionner/scripts/file.sh` (`ci_jq`, `ci_de`, en-tête), `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/passer.sh` (étape 5), `skills/chaine/sujet/scripts/sujet.sh` (`fusionner`, attente de la CI), `skills/chaine/fusionner/scripts/lot.sh`, `skills/chaine/fusionner/scripts/veille.sh`, `skills/chaine/sujet/scripts/faux-gh.mjs`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../defauts-capitaine-precontrole.spec.md`](../defauts-capitaine-precontrole.spec.md), défaut 2. Part de `main`. En `needs-triage` tant que `Q-1` n'est pas tranchée : le comportement ci-dessous est la recommandation de la spec, à confirmer ou à corriger par l'architecte avant de passer à `ready-for-agent`.

## Le besoin

Dans un projet, un statut de commit exigé (`ci/circleci: couverture`) est resté « en attente » alors que le workflow CircleCI était fini et vert : CircleCI ne l'a jamais mis à jour. `file.sh` a classé la PR « CI en cours » à chaque tour (`ci_jq`, l. 95-102 ; `ci_de`, l. 139), sans borne de temps, et la boucle l'a attendue sans fin, sans rien dire d'autre que `FILE VIDE … (CI en cours : #n)` (`boucle.sh`, l. 911). Pendant un passage, la seule borne (`attendre_ci`, 60 min) arrête toute la boucle (`passer.sh`, l. 459, lu en ARRÊT par `boucle.sh`, l. 898) ou fait rejouer 60 min d'attente à chaque tour (`sujet.sh`, l. 1222-1225).

La règle de sûreté ne change pas : jamais de fusion avec un contrôle exigé qui n'est pas vert. Ce qui change : l'attente est bornée, et elle se dit.

## Où

- `github.sh`, `checks_commit` (l. 913-925) : chaque ligne porte en plus, en troisième colonne, la date de la dernière mise à jour du contrôle (`updated_at` du statut, `started_at` du check-run, vide sans date). Les appelants qui lisent deux colonnes (`attendre_ci`, `ci_de` de `file.sh`, `sujet.sh` l. 1136-1138) restent justes.
- `file.sh` : un état nouveau, `CI figée : <contrôles>`, quand aucun contrôle exigé n'est rouge et qu'au moins un contrôle exigé non conclu n'a pas été mis à jour depuis la borne (`Q-1`, recommandation : 60 min) ; un contrôle sans date n'est jamais figé. Rouge l'emporte sur figé, figé sur « en cours ». Même état pour une sous-PR (`sujet/<nom> : CI figée : …`). L'en-tête de `file.sh` le décrit.
- `boucle.sh` : sur « CI figée », une ligne `[#n] CI FIGÉE : <contrôle> en attente depuis <durée> sur le sommet <sha court> : ni fusion ni renvoi ; relance : « Rerun workflow » dans la CI, ou un push de la session`, une fois par sommet (mémoire comme `boucle-eligibles`), et un commentaire marqué sur la PR, une fois par sommet, qui dit la même chose. Ni passage, ni renvoi (aucun compte dans `plafonds.renvoisParPR`), ni relance de jobs. Une sous-PR figée ne tient pas son sujet. `FILE VIDE` nomme les PR figées à part : `(CI figée : #n)`.
- `passer.sh` (l. 452-460), `sujet.sh fusionner` (l. 1216-1225), `lot.sh` (l. 305-314) : le retour 3 d'`attendre_ci` dit le contrôle encore en attente ; `passer.sh` le classe comme une mise de côté (comme « CI non déclenchée »), jamais un ARRÊT de la boucle ; `sujet.sh` sort sans rejouer l'attente au tour suivant tant que le sommet n'a pas changé.
- `veille.sh` : « CI figée » ne relance pas la boucle (comme « CI en cours »).
- `faux-gh.mjs` (l. 403) : le faux GitHub sert des statuts de commit (`statuses` par sommet, avec `state` et `updated_at`), et des dates de check-run, pour les bancs.
- `SKILL.md` du skill `fusionner` (« Enseignements », la ligne « CI en cours » sans job en cours) et `references/CONTENU.md` : l'état nouveau, la borne, les deux gestes de relance.
- Modèle à imiter : « file.sh puis boucle.sh : une règle de checks exigés vide est dite à la première lecture et arrête la boucle, jamais une PR « prête (sans CI) » mise de côté » (`checks-exiges-vides.test.mjs`, l. 55), pour un banc qui joue `file.sh` puis `boucle.sh` sur le faux GitHub.

## Décisions

- `Q-1` de la spec, recommandation reprise ici : borne de 60 min depuis la dernière mise à jour du contrôle ; le dire seulement (ligne et commentaire, une fois par sommet) ; jamais de renvoi, jamais de lecture de la CI hors de GitHub ; la sortie 3 d'`attendre_ci` met la PR de côté au lieu d'arrêter la boucle.
- Jamais de fusion avec un contrôle exigé non vert : aucun chemin de ce ticket ne lit « figé » comme vert.

## Surfaces

| Surface | Preuve |
| --- | --- |
| `checks_commit` rend la date de mise à jour d'un statut de commit et d'un check-run, et un statut `pending` reste « en attente » | `skills/chaine/fusionner/scripts/github.test.mjs` « checks_commit : un statut de commit et un check-run portent leur date de mise à jour » |
| Un statut exigé `pending` mis à jour il y a moins que la borne : « CI en cours » ; au-delà : « CI figée : <contrôle> » ; un autre contrôle exigé rouge : « CI rouge » ; sans date : « CI en cours » | `skills/chaine/fusionner/scripts/fusionner.test.mjs` « file.sh : un contrôle exigé en attente au-delà de la borne est « CI figée », rouge l'emporte, sans date jamais figé » |
| Le défaut vu dans un projet : un statut exigé resté `pending` après une CI verte ; la boucle écrit `CI FIGÉE` et pose un commentaire une fois par sommet, ne fusionne pas, ne renvoie pas, et n'écrit rien de plus au tour suivant (rouge sur `main` : la PR reste « CI en cours » sans rien dire) | `skills/chaine/fusionner/scripts/boucle-outils.test.mjs` « boucle.sh : un statut exigé figé en attente est dit une fois par sommet, sans fusion ni renvoi » |
| Un nouveau sommet de la même PR remet la mémoire à zéro : la ligne et le commentaire reviennent s'il fige encore | `boucle-outils.test.mjs` « boucle.sh : CI figée, un nouveau sommet est dit à nouveau » |
| `passer.sh` sur un contrôle exigé encore en attente après la borne d'`attendre_ci` : sortie 3, motif qui nomme le contrôle ; la boucle met la PR de côté et passe à la suivante (rouge sur `main` : ARRÊT) | `fusionner.test.mjs` « passer.sh : un contrôle exigé toujours en attente est nommé, et la boucle met la PR de côté au lieu de s'arrêter » |
| `sujet.sh fusionner` sur une sous-PR figée : sortie qui nomme le contrôle, sans rejouer l'attente au tour suivant sur le même sommet | `skills/chaine/fusionner/scripts/sujet-fusionner.test.mjs` « sujet.sh fusionner : une sous-PR dont un contrôle exigé reste en attente n'est pas rejouée au tour suivant sur le même sommet » |
| Une sous-PR « CI figée » ne tient pas son sujet : la suivante est prise | `skills/chaine/fusionner/scripts/une-sous-pr-a-la-fois.test.mjs` « une sous-PR à CI figée ne tient pas son sujet » |
| La veille ne relance pas la boucle sur « CI figée » | `skills/chaine/fusionner/scripts/veille.test.mjs` « veille.sh : CI figée ne relance rien » |
| Le lot sur un contrôle exigé figé : lots suspendus, motif qui nomme le contrôle | `skills/chaine/fusionner/scripts/lots.test.mjs` « lot.sh : un contrôle exigé figé en attente suspend les lots et le nomme » |

## Vérification

Chaque banc ci-dessus ciblé (`node --test <fichier>`), puis `pnpm test`, `node scripts/verify/documentation.mjs`, `node scripts/attribution.mjs`. Les deux bancs du défaut vu se voient rouges sur `main` avant le correctif.

## Comments

- 2026-12-19 — Ticket ouvert au relevé des défauts du capitaine et du pré-contrôle, en `needs-triage` sur `Q-1`.
