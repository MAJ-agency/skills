# Un contrôle exigé figé en attente se dit, borné

Status: Fait — PR #341
Type: défaut
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/github.sh` (`checks_commit`, `attendre_ci`), `skills/chaine/fusionner/scripts/file.sh` (`ci_jq`, `ci_de`, en-tête), `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/passer.sh` (étape 5), `skills/chaine/sujet/scripts/sujet.sh` (`fusionner`, sous-PR figée), `skills/chaine/fusionner/scripts/veille.sh`, `skills/chaine/sujet/scripts/faux-gh.mjs`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../defauts-capitaine-precontrole.spec.md`](../defauts-capitaine-precontrole.spec.md), défaut 2, décision `A-2`. Part de `main`.

## Le besoin

Dans un projet, un statut de commit exigé (`ci/circleci: couverture`) est resté « en attente » alors que le workflow CircleCI était fini et vert : CircleCI ne l'a jamais mis à jour. `file.sh` a classé la PR « CI en cours » à chaque tour (`ci_jq`, l. 95-102 ; `ci_de`, l. 139), sans borne de temps, et la boucle l'a attendue sans fin, sans rien dire d'autre que `FILE VIDE … (CI en cours : #n)` (`boucle.sh`, l. 911). Pendant un passage, la seule borne (`attendre_ci`, 60 min) arrête toute la boucle (`passer.sh`, l. 459, lu en ARRÊT par `boucle.sh`, l. 898) ou fait rejouer 60 min d'attente à chaque tour (`sujet.sh`, l. 1222-1225).

La règle de sûreté ne change pas : jamais de fusion avec un contrôle exigé qui n'est pas vert. Ce qui change : l'attente est bornée, et elle se dit.

## Où

- `github.sh`, `checks_commit` (l. 913-925) : chaque ligne porte en plus, en troisième colonne, la date de la dernière mise à jour du contrôle (décision ci-dessous ; vide sans date). Les appelants qui lisent deux colonnes (`attendre_ci`, `ci_de` de `file.sh`, `sujet.sh` l. 1136-1138) restent justes.
- `file.sh` : un état nouveau, `CI figée : <contrôles>`, quand aucun contrôle exigé n'est rouge et qu'au moins un contrôle exigé non conclu a atteint la borne (`A-2`, décisions ci-dessous) ; un contrôle sans date n'est jamais figé. Rouge l'emporte sur figé, figé sur « en cours ». Même état pour une sous-PR (`sujet/<nom> : CI figée : …`). L'en-tête de `file.sh` le décrit.
- `boucle.sh` : sur « CI figée », une ligne `[#n] CI FIGÉE : <contrôles> en attente depuis <durée> sur le sommet <sha court> : ni fusion ni renvoi ; relance : « Rerun workflow » dans la CI, ou un push de la session`, une fois par sommet (mémoire comme `boucle-eligibles`), et un commentaire marqué sur la PR, une fois par sommet, qui dit la même chose. Ni passage, ni renvoi (aucun compte dans `plafonds.renvoisParPR`), ni relance de jobs. Une sous-PR figée ne tient pas son sujet. `FILE VIDE` nomme les PR figées à part : `(CI figée : #n)`.
- `passer.sh` (l. 452-460) : le retour 3 d'`attendre_ci` dit le contrôle encore en attente, et `passer.sh` le classe comme une mise de côté (comme « CI non déclenchée »), jamais un ARRÊT de la boucle.
- `sujet.sh fusionner` : une sous-PR que `file.sh` voit figée sort comme le dit la décision ci-dessous ; le retour 3 d'`attendre_ci` de `sujet.sh` et de `lot.sh` ne change pas (décision ci-dessous).
- `veille.sh` : « CI figée » ne relance pas la boucle (comme « CI en cours »).
- `faux-gh.mjs` (l. 403) : le faux GitHub sert des statuts de commit (`statuses` par sommet, avec `state` et `updated_at`), et des dates de check-run, pour les bancs.
- `SKILL.md` du skill `fusionner` (« Enseignements », la ligne « CI en cours » sans job en cours) et `references/CONTENU.md` : l'état nouveau, la borne, les deux gestes de relance.
- Modèle à imiter : « file.sh puis boucle.sh : une règle de checks exigés vide est dite à la première lecture et arrête la boucle, jamais une PR « prête (sans CI) » mise de côté » (`checks-exiges-vides.test.mjs`, l. 55), pour un banc qui joue `file.sh` puis `boucle.sh` sur le faux GitHub.

## Décisions

- `A-2` de la spec : la borne et le geste, tels que « Où » les décrit.
- Jamais de fusion avec un contrôle exigé non vert : aucun chemin de ce ticket ne lit « figé » comme vert.
- La borne est incluse : un contrôle exigé non conclu est figé à partir de 60 minutes (≥ 60), « en cours » à 59.
- La date d'un statut de commit est sa `updated_at` ; celle d'un check-run en `queued` ou `in_progress` est son `started_at`.
- Un check-run sans `started_at` n'est jamais figé : il reste « en cours ».
- Un check-run vivant depuis 60 min ou plus devient « CI figée », et c'est voulu : son seul effet est la ligne et le commentaire, sans fusion ni renvoi.
- La durée affichée est en minutes entières arrondies vers le bas, écrite « 95 min ».
- Plusieurs contrôles figés sur un même sommet se nomment tous, dans la ligne de la boucle et dans le commentaire, par ordre alphabétique, séparés par « , » ; la durée affichée est celle du plus ancien contrôle figé.
- Sur un même sommet, un contrôle figé l'emporte sur un autre non conclu depuis moins de 60 min : l'état est « CI figée », qui nomme les seuls contrôles figés.
- Sur une sous-PR figée, `sujet.sh fusionner` sort en 5 comme aujourd'hui, avec un motif qui commence par `CI figée`, sans rejouer l'attente de 60 min, et rend le même motif au tour suivant sur le même sommet.
- Sur un retour 3 d'`attendre_ci` hors « CI figée », rien ne change : `sujet.sh fusionner` sort en 5 (« checks encore en cours … ») et `lot.sh` suspend les lots ; seul `passer.sh` change de suite.

## Surfaces

| Surface | Preuve |
| --- | --- |
| `checks_commit` rend la date de mise à jour d'un statut de commit et d'un check-run, et un statut `pending` reste « en attente » | `skills/chaine/fusionner/scripts/github.test.mjs` « checks_commit : un statut de commit et un check-run portent leur date de mise à jour » |
| Un statut exigé `pending` mis à jour il y a 59 min : « CI en cours » ; il y a 60 min : « CI figée : <contrôle> » ; un autre contrôle exigé rouge : « CI rouge » ; sans date : « CI en cours » | `skills/chaine/fusionner/scripts/fusionner.test.mjs` « file.sh : un statut exigé en attente est en cours à 59 min et figé à 60, rouge l'emporte, sans date jamais figé » |
| Un check-run exigé `in_progress` (puis `queued`) dont le `started_at` date de 60 min : « CI figée : <check-run> » ; le même à 59 min : « CI en cours » | `fusionner.test.mjs` « file.sh : un check-run exigé démarré depuis 60 min est « CI figée », à 59 min en cours » |
| Un check-run exigé `queued` sans `started_at`, vieux d'un jour par son sommet : « CI en cours », jamais figé | `fusionner.test.mjs` « file.sh : un check-run exigé sans started_at n'est jamais figé » |
| Deux contrôles exigés figés sur un sommet (`ci/b` depuis 90 min, `ci/a` depuis 70 min) : `file.sh` rend « CI figée : ci/a, ci/b » ; la ligne de la boucle et le commentaire les nomment dans cet ordre, avec la durée du plus ancien, « 90 min » | `skills/chaine/fusionner/scripts/boucle-outils.test.mjs` « boucle.sh : plusieurs contrôles figés sont nommés tous, par ordre alphabétique, avec la durée du plus ancien » |
| Sur un même sommet, un contrôle exigé figé (60 min) et un autre non conclu depuis 30 min : « CI figée : <contrôle figé> », jamais « CI en cours » | `fusionner.test.mjs` « file.sh : un contrôle figé l'emporte sur un autre en cours depuis moins de 60 min sur le même sommet » |
| Une sous-PR figée : `file.sh` rend `sujet/<nom> : CI figée : <contrôle>` | `fusionner.test.mjs` « file.sh : une sous-PR dont un contrôle exigé est figé rend sujet/<nom> : CI figée » |
| Le défaut vu dans un projet : un statut exigé resté `pending` 95 min et 40 s après une CI verte ; la boucle écrit `CI FIGÉE : <contrôle> en attente depuis 95 min sur le sommet <sha court>` et pose un commentaire une fois par sommet, ne fusionne pas, ne renvoie pas, n'appelle aucune relance au faux GitHub, et n'écrit rien de plus au tour suivant (rouge sur `main` : la PR reste « CI en cours » sans rien dire) | `skills/chaine/fusionner/scripts/boucle-outils.test.mjs` « boucle.sh : un statut exigé figé en attente est dit une fois par sommet, en minutes entières, sans fusion, ni renvoi, ni relance de jobs » |
| La fin de boucle nomme la PR figée à part : `FILE VIDE … (CI figée : #n)`, et pas sous « CI en cours » | `boucle-outils.test.mjs` « boucle.sh : FILE VIDE nomme les PR figées à part, (CI figée : #n) » |
| Un nouveau sommet de la même PR remet la mémoire à zéro : la ligne et le commentaire reviennent s'il fige encore | `boucle-outils.test.mjs` « boucle.sh : CI figée, un nouveau sommet est dit à nouveau » |
| `passer.sh` sur un contrôle exigé encore en attente après la borne d'`attendre_ci` : sortie 3, motif qui nomme le contrôle ; la boucle met la PR de côté et passe à la suivante (rouge sur `main` : ARRÊT) | `fusionner.test.mjs` « passer.sh : un contrôle exigé toujours en attente est nommé, et la boucle met la PR de côté au lieu de s'arrêter » |
| `sujet.sh fusionner` sur une sous-PR figée : sortie 5, motif `CI figée : <contrôle> …`, sans attente de 60 min (le banc borne sa durée) ; au tour suivant, sur le même sommet, la même sortie 5 et le même motif, sans attente | `skills/chaine/fusionner/scripts/sujet-fusionner.test.mjs` « sujet.sh fusionner : une sous-PR figée sort en 5 sur « CI figée » sans rejouer l'attente, et le même motif au tour suivant » |
| Une sous-PR « CI figée » ne tient pas son sujet : la suivante est prise | `skills/chaine/fusionner/scripts/une-sous-pr-a-la-fois.test.mjs` « une sous-PR à CI figée ne tient pas son sujet » |
| La veille ne relance pas la boucle sur « CI figée » | `skills/chaine/fusionner/scripts/veille.test.mjs` « veille.sh : CI figée ne relance rien » |
| Le retour 3 d'`attendre_ci` hors « CI figée » ne change pas : le lot est suspendu, `sujet.sh fusionner` sort en 5 | `skills/chaine/fusionner/scripts/lots.test.mjs` « CI du lot qui ne finit pas en 60 min : sortie 3, PR du lot fermée, rien de fusionné, aucune PR renvoyée » et `sujet-fusionner.test.mjs` « fusionner : des checks encore en cours sortent en 5 (reprise, aucun renvoi), des checks rouges en 3 avec leur nom », inchangés |
| La version du plugin monte (mineure) | sans test : la montée se juge contre la version de `main` au moment de livrer, que la branche ne connaît pas ; le test d'ascendance de `scripts/depot.test.mjs` « la règle d'ascendance du plugin 7.16.0 : version, note de version en tête, renvoi du README » tient seulement que la note de tête porte la version de `.claude-plugin/plugin.json` |
| La note en tête de `NOTES-DE-VERSION.md` dit ce qui change et ce qu'un projet fait pour en profiter | sans test : texte libre, jugé à la relecture |
| `SKILL.md` du skill `fusionner` et `references/CONTENU.md` disent l'état nouveau, la borne et les deux gestes de relance | sans test : que ces phrases disent vrai ne se juge qu'en les lisant contre le code ; un test de présence de phrase ne prouverait que les mots, la relecture juge le reste (critère « Redite » de `.claude/rules/documentation.md`) ; la longueur de `SKILL.md` est tenue par `scripts/depot.test.mjs` « aucun SKILL.md ne dépasse 200 lignes » |

## Vérification

Chaque banc ci-dessus ciblé (`node --test <fichier>`), puis `pnpm test`, `node scripts/verify/documentation.mjs`, `node scripts/attribution.mjs`. Les deux bancs du défaut vu se voient rouges sur `main` avant le correctif.

## Comments

- 2026-12-19 — Ticket ouvert au relevé des défauts du capitaine et du pré-contrôle, en `needs-triage` sur `Q-1`.
- 2026-12-19 — `Q-1` tranchée par `A-2`, la recommandation retenue telle quelle : `ready-for-agent`.
- 2026-12-19 — Relu seul avant le code : 7 bloquant(s) corrigé(s), 4 doute(s) répondu(s) — maj-skills:axe-de-relecture, Sonnet ; second passage à suivre.
- 2026-12-19 — Second passage, Sonnet : 3 bloquant(s) et 3 doute(s), corrigés dans le ticket par l'architecte ; pas de troisième passage.
- 2026-12-19 — Choix par défaut, que le ticket ne tranchait pas : la troisième colonne de `checks_commit` porte, pour un check-run terminé, sa `completed_at` ; elle n'est lue que pour un contrôle non conclu, et ne change donc aucun état. Les champs lus sont ceux de l'API REST de GitHub, sur des routes que le script appelait déjà : `updated_at` d'un statut (`GET /repos/{owner}/{repo}/commits/{ref}/status`), `started_at` et `completed_at` d'un check-run (`GET /repos/{owner}/{repo}/commits/{ref}/check-runs`).
- 2026-12-19 — Choix prudent, après la revue de ticket (axe Règles) : « une fois par sommet » tient par la mémoire locale `boucle-figees` et par la marque `<!-- ci-figee-capitaine <sommet> -->` relue sur la PR ; une machine recyclée ou un second capitaine ne reposent pas le commentaire. Une marque posée par un autre compte fait aussi taire la ligne : elle ne retient qu'un avis, jamais une fusion.
