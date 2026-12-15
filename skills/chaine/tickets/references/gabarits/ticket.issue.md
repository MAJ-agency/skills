# {{ID}}.{{NN}} — {{Objet du ticket, en une ligne}}

Status: ready-for-agent
Type: task # task | défaut | grilling | research — obligatoire, vérifié par le gate
Règles: {{RULE_ALL_<TRI>-<n>, RULE_<CTX>_<TRI>-<n> — les règles que le ticket réalise ou corrige, par leur identifiant complet ; `—` seul s'il n'en réalise aucune ; ou retirer la ligne}}
Prouve: {{RULE_ALL_<TRI>-<n> — les règles que le ticket prouve sans les réaliser (il écrit leurs tests, pas leur code) ; jamais une règle de `Règles:` ; la criticité d'une feature ne descend pas par cette ligne, seulement par `Règles:` ; ou retirer la ligne}}
Sujet: sujet/{{nom}}
Blocked by: {{NN, NN — ou retirer la ligne}}
Modèle: sonnet
Fichiers chauds: `{{chemin}}`, `{{chemin}}` — ou `—`
Label: contre-revue # obligatoire quand `Fichiers chauds` touche `cheminsSensibles` (le gate `tickets` le vérifie) — sinon retirer la ligne
Sensibles: `{{chemin ou motif}}`, `{{chemin ou motif}}` — accord de {{la personne qui a accordé}}, {{AAAA-MM-JJ}} # les chemins sensibles que le ticket modifie et l'accord donné avant, ou `—` s'il n'en modifie aucun ; le gate `tickets` juge la forme sans exiger la ligne ; aucune garde ne la lit encore — ou retirer la ligne
Relecture: double # deux relectures indépendantes, pour un ticket que le conducteur juge risqué (un chemin sensible ou une migration en ont deux d'office) ; seule valeur acceptée par le gate `tickets`, qui ne l'exige qu'au réglage `relecture.double: criticite`, d'un ticket qui cite une règle haute — sinon retirer la ligne
Dépendances: `{{paquet}}`, `{{paquet}}` — ou `—`
Maquette: {{fichier du dépôt : maquette HTML et section, ou planche recopiée sous docs/design/planches/ — jamais un artefact seul, la fille ne peut pas l'ouvrir}} — ou retirer la ligne si le ticket ne touche aucun écran

## Le besoin

{{Deux ou trois phrases : ce que l'utilisateur doit pouvoir faire quand le ticket est fait. Pour un défaut : le constat `D-n` de l'inventaire de recette et le test rouge qui le prouve.}}

## Où

- `{{fichier à créer ou modifier}}` — {{ce qu'on y fait}}
- `{{fichier à créer}}` (à créer) — {{ce qu'on y fait}}
- Modèle à imiter : `{{fichier:ligne}}`
- Appelant réel de toute fonction citée : {{route, listener, cron}}
- Règles à lire, deux au plus : `{{apps/<service>/CLAUDE.md § « … »}}`

## Décisions

- {{Ce qui est tranché, avec le renvoi à la carte ou à l'ADR.}}
- {{Ce que la fille tranche seule, par défaut prudent, et note sous `## Comments`.}}

## Surfaces

Une ligne par comportement attendu. La colonne « Preuve » dit le test qui le prouve, avant le code : son fichier entre accents graves (`apps/api/src/<module>.spec.ts`), ou son titre exact entre « » ; le test s'écrit avec le code. Un comportement qu'aucun test automatique ne peut prouver porte `sans test : <raison>` (vérifié à la main, par qui et comment ; ou prouvé par un autre ticket, nommé) : l'exception s'écrit, jamais par défaut. Le gate `tickets` refuse un ticket `ready-for-agent` dont une ligne n'a ni l'un ni l'autre.

| Surface                        | Preuve                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| {{écran, endpoint…}}           | {{`chemin/du/fichier.spec.ts` « titre exact du test » — le fichier, le titre, ou les deux ; pour un défaut, les deux : le gate vérifie qu'il existe et n'est pas désactivé quand le ticket est `Fait`}}                                                                                                                                                                                                                                                                                                                                                                         |
| {{vérifié à la main}}          | {{sans test : <raison> — ou retirer la ligne}}                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| {{RULE_<CTX>_<TRI>-<n>#<cas>}} | {{projet au pivot 3 : une ligne par cas attendu des règles de `Règles:` et de `Prouve:`, sortie de `node scripts/verify/preuves-cas.mjs --exigences <ticket>` : le fichier de test prévu entre accents graves, le titre du test étiqueté `[RULE_…#<cas>]`, le genre du cas et son niveau exigé (`apps/api/test/licence.spec.ts` « [RULE_ALL_LIC-3#lien-expire] refuse un lien expiré » — refusal, niveau exigé : P1 ou P2) ; le gate `tickets` juge le niveau du fichier prévu ; ou `sans test : prouvé par <ticket>` quand un autre ticket le porte ; sinon retirer la ligne}} |

## Vérification

{{Commandes ciblées avant `pnpm check` : typecheck du paquet, specs nommées ; index à régénérer (`pnpm anchorpost:index` si le projet est suivi) ; specs de garde à compléter.}}

## Comments

- {{AAAA-MM-JJ}} — Ticket ouvert au découpage de {{ID}}.
