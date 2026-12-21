# Un index généré en Markdown n'exige pas de revue

Status: Fait — PR #341
Type: défaut
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/revue-exigee.mjs` (`cheminExige`, commentaire d'en-tête), `skills/chaine/fusionner/scripts/revue-exigee.test.mjs`, `skills/chaine/fusionner/scripts/fusionner.test.mjs`, `skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs`, `skills/chaine/fusionner/scripts/passer.sh` (commentaire l. 255-262), `skills/chaine/fusionner/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../defauts-capitaine-precontrole.spec.md`](../defauts-capitaine-precontrole.spec.md), défaut 1, décision `A-1`. Part de `main`.

## Le besoin

Une PR qui ne porte que de la documentation (des tickets, une carte) ne doit pas être renvoyée faute de section de revue parce que le capitaine a régénéré, en la mettant à jour, un index généré en Markdown que le projet range sous `scripts/` (ou ailleurs hors de `docs/agents/`). Aujourd'hui `cheminExige` ne retire un index généré que sous `docs/agents/` (`revue-exigee.mjs`, l. 233) : `scripts/verify/README.md`, déclaré en littéral avec sa `commande`, exige la revue (`CODE`, l. 83).

## Où

- `skills/chaine/fusionner/scripts/revue-exigee.mjs`, `cheminExige` (l. 212-238) : un chemin est dispensé quand il est, tel que git l'écrit (non cité entre guillemets, NFC, sans repli de casse, comme l'exception actuelle de l. 233), dans `base.generes` **et** que le chemin déclaré finit exactement par `.md` (décision ci-dessous). Cette dispense passe avant `CODE`, `RACINE_HORS_MARKDOWN`, `EXECUTABLE`, `CONFIGURATION`, `RC` et `DOCS_AGENTS` ; elle ne passe jamais avant `base.illisible`, une citation mal formée (`c === null`), un chemin sensible (`base.sensibles`), le fichier des critères (`base.criteres`), `CLAUDE_MD` ni un segment à point (`SEGMENT_A_POINT` : `.claude/`, `.github/`, `.husky/`) (`A-4`). Un index généré déclaré qui ne finit pas par `.md` n'a plus aucune dispense, `docs/agents/` compris : c'est la règle de `A-1`, une seule pour tous les dossiers.
- Le commentaire d'en-tête (l. 59-82) et celui de `lireBase` (l. 143-152) suivent ; `lireUne` ne change pas (la liste lue reste celle des entrées littérales à `commande`).
- `skills/chaine/fusionner/references/CONTENU.md`, l. 59 (« `docs/agents/` (sauf un index généré … ) ») et l. 105 (la liste des bancs), et le commentaire de `passer.sh` l. 255-262 : la dispense dite une fois, pour un index généré en Markdown où qu'il vive.
- Appelants qui héritent sans changement : `motifSansRevue`, `motifsDuCapitaine` (capitaine, pré-contrôle, check `PR titre` du socle par `pr-titre.mjs`), `relectureSimple` et `double-relecture.mjs` (Relecteur), `sujet.sh fusionner`.
- Modèle à imiter : le test « exigeRevue : CLAUDE.md à toute profondeur, docs/agents/ et le fichier des critères l'exigent ; un index généré de docs/agents/ non » (`revue-exigee.test.mjs`, l. 202) et « lireBase : seul un index littéral à commande sort de docs/agents/ ; chaîne nue et motif l'exigent » (l. 309), à renommer sous les titres que donne la table des surfaces ; le banc « passer.sh : un conflit sur un index généré seul est régénéré, puis la PR est fusionnée » (`fusionner.test.mjs`, l. 121) pour un passage qui régénère un index.

## Décisions

- `A-1` de la spec : la règle. Le ticket 39 de `gouverner-nos-boucles` (décision 3, « Remèdes écartés ») porte l'ancienne, amendée.
- `A-4` de la spec : les familles qui restent exigées.
- Est dispensé seulement un chemin déclaré dans `base.generes`, que git écrit sans guillemets, qui finit exactement par `.md` en minuscules et qui n'entre dans aucune famille exigée de `A-4` ; tout autre chemin reste exigé, `.Md`, `.MD` et `.markdown` compris, sans autre cas laissé à la session.
- Le plugin monte sa version (mineure), avec sa note dans `NOTES-DE-VERSION.md` : ce qu'un projet gagne, et qu'il n'a rien à reposer d'autre que la copie de `revue-exigee.mjs`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| Un index généré en Markdown, littéral à `commande`, hors de `docs/agents/` (`scripts/verify/README.md`, `apps/web/docs/index.md`) n'exige pas la revue ; sous `docs/agents/` non plus (`docs/agents/couts.md`) | `skills/chaine/fusionner/scripts/revue-exigee.test.mjs` « exigeRevue : un index généré en Markdown déclaré en littéral avec une commande n'exige la revue nulle part » |
| Un index généré qui n'est pas du Markdown, déclaré en littéral à `commande`, l'exige, sous `apps/`, `scripts/` et `docs/agents/` (`apps/web/src/gen/index.json`, `scripts/docs/index.json`, `docs/agents/couts.json`) | `revue-exigee.test.mjs` « exigeRevue : un index généré qui n'est pas du Markdown exige la revue où qu'il vive » |
| Un index Markdown sans `commande`, en chaîne nue, déclaré par un motif, d'une autre casse (`scripts/verify/README.MD`, `Scripts/verify/README.md`), cité entre guillemets par git, ou déclaré `README.MD`, l'exige | `revue-exigee.test.mjs` « lireBase : seul un index Markdown littéral à commande est dispensé ; chaîne nue, motif, autre casse et citation l'exigent » |
| Seul un chemin déclaré qui finit exactement par `.md` est dispensé : déclarés en littéral à `commande`, `scripts/a.Md`, `scripts/a.MD`, `scripts/a.markdown` et `scripts/a.md.txt` l'exigent, `scripts/a.md` non | `revue-exigee.test.mjs` « exigeRevue : seule l'extension .md exacte d'un index déclaré est dispensée ; .Md, .MD, .markdown l'exigent » |
| Une citation mal formée (`c === null`, par exemple `"scripts/verify/README.md` sans guillemet fermant) d'un index Markdown déclaré exige la revue : la dispense ne passe pas avant elle | `revue-exigee.test.mjs` « exigeRevue : un index Markdown déclaré dont la citation git est mal formée exige la revue » |
| Un index Markdown déclaré qui est aussi un chemin sensible de la base, le fichier des critères, un `CLAUDE.md` ou sous un segment à point (`.claude/index.md`) l'exige ; un contrat de base illisible l'exige pour tout chemin | `revue-exigee.test.mjs` « exigeRevue : un index Markdown déclaré reste exigé s'il est sensible, fichier des critères, CLAUDE.md ou sous un segment à point » |
| Base de sujet : un index Markdown que le sujet déclare et pas develop reste exigé | `revue-exigee.test.mjs` « lireBase : base de sujet, un index Markdown déclaré par le sujet seul reste exigé » |
| Le défaut vu dans un projet : une PR de tickets que le capitaine met à jour en régénérant un index Markdown déclaré sous `scripts/` entre sans section de revue (rouge sur `main` : renvoyée) | `skills/chaine/fusionner/scripts/fusionner.test.mjs` « passer.sh : une PR de tickets dont la mise à jour régénère un index Markdown déclaré sous scripts/ entre sans section de revue » |
| La même PR de tickets, mise à jour de la même façon, qui touche aussi un script sous `scripts/` (`scripts/outil.mjs`), est renvoyée faute de section de revue, et le motif nomme le script, jamais l'index | `fusionner.test.mjs` « passer.sh : la même PR qui touche aussi un script sous scripts/ est renvoyée, le motif nomme le script » |
| Relecture suspendue : le pré-contrôle d'une PR qui ne touche qu'un index Markdown déclaré sous `scripts/` est vert sans section ; il juge par le `revue-exigee.mjs` d'`origin/develop` (`outils_de_la_base` de `github.sh`, mécanisme existant), et le banc pose donc la copie corrigée sur develop (`publierChaine` du dépôt jouet) avant de jouer le pré-contrôle | `skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs` « pre-controle.sh : relecture suspendue, un index généré en Markdown sous scripts/ ne demande pas de section de revue » |
| Les bancs existants de l'exception `docs/agents/` restent verts, renommés pour la règle nouvelle | `revue-exigee.test.mjs` « exigeRevue : CLAUDE.md à toute profondeur, docs/agents/ et le fichier des critères l’exigent ; un index généré en Markdown de docs/agents/ non » (l. 202) et « lireBase : sous docs/agents/, seul un index Markdown littéral à commande est dispensé ; chaîne nue et motif l’exigent » (l. 309), titres que la session emploie |
| La version du plugin monte (mineure) | sans test : la montée se juge contre la version de `main` au moment de livrer, que la branche ne connaît pas ; le test d'ascendance de `scripts/depot.test.mjs` « la règle d'ascendance du plugin 7.16.0 : version, note de version en tête, renvoi du README » tient seulement que la note de tête porte la version de `.claude-plugin/plugin.json` |
| La note en tête de `NOTES-DE-VERSION.md` dit ce qu'un projet gagne et qu'il ne repose que la copie de `revue-exigee.mjs` | sans test : texte libre, jugé à la relecture |
| `CONTENU.md` et le commentaire de `passer.sh` disent la dispense une fois | sans test : que ces phrases disent vrai ne se juge qu'en les lisant contre le code ; un test de présence de phrase ne prouverait que les mots, la relecture juge le reste (critère « Redite » de `.claude/rules/documentation.md`) |

## Vérification

`node --test skills/chaine/fusionner/scripts/revue-exigee.test.mjs skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs`, puis `node --test skills/chaine/fusionner/scripts/fusionner.test.mjs`, puis `pnpm test`, `node scripts/verify/documentation.mjs`, `node scripts/attribution.mjs`. Le test du défaut vu (`fusionner.test.mjs`) se voit rouge sur `main` avant le correctif.

## Comments

- 2026-12-19 — Ticket ouvert au relevé des défauts du capitaine et du pré-contrôle.
- 2026-12-19 — Relu seul avant le code : 3 bloquant(s) corrigé(s), 1 doute(s) répondu(s) — maj-skills:axe-de-relecture, Sonnet ; second passage à suivre.
- 2026-12-19 — Second passage, Sonnet : 0 bloquant(s) et 2 doute(s), corrigés dans le ticket par l'architecte ; pas de troisième passage.
- 2026-12-19 — Réalisé sur `fix/defauts-capitaine-precontrole`, avec les tickets 3 et 2 (une montée de version, 9.62.0). La décision 3 du ticket 39 de `gouverner-nos-boucles` porte maintenant la mention de son amendement par `A-1` (`.claude/rules/documentation.md`, « Quand une décision change »).
- 2026-12-19 — Banc du pré-contrôle (`relecture-suspendue.test.mjs`) : avec le ticket 3, le pré-contrôle joue `passer.sh` d'`origin/develop` ; le banc y publie donc aussi les calculs que ce script appelle (`chemins-sensibles.mjs`, `decision-relecteur.mjs`, `verdict.mjs`, `meme-contenu.sh`).
