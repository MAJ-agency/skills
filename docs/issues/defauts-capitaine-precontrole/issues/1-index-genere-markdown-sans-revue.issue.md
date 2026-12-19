# Un index généré en Markdown n'exige pas de revue

Status: ready-for-agent
Type: défaut
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/revue-exigee.mjs` (`cheminExige`, commentaire d'en-tête), `skills/chaine/fusionner/scripts/revue-exigee.test.mjs`, `skills/chaine/fusionner/scripts/fusionner.test.mjs`, `skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs`, `skills/chaine/fusionner/scripts/passer.sh` (commentaire l. 255-262), `skills/chaine/fusionner/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../defauts-capitaine-precontrole.spec.md`](../defauts-capitaine-precontrole.spec.md), défaut 1, décision `A-1`. Part de `main`.

## Le besoin

Une PR qui ne porte que de la documentation (des tickets, une carte) ne doit pas être renvoyée faute de section de revue parce que le capitaine a régénéré, en la mettant à jour, un index généré en Markdown que le projet range sous `scripts/` (ou ailleurs hors de `docs/agents/`). Aujourd'hui `cheminExige` ne retire un index généré que sous `docs/agents/` (`revue-exigee.mjs`, l. 233) : `scripts/verify/README.md`, déclaré en littéral avec sa `commande`, exige la revue (`CODE`, l. 83).

## Où

- `skills/chaine/fusionner/scripts/revue-exigee.mjs`, `cheminExige` (l. 212-238) : un chemin est dispensé quand il est, tel que git l'écrit (non cité entre guillemets, NFC, sans repli de casse, comme l'exception actuelle de l. 233), dans `base.generes` **et** que le chemin déclaré finit par `.md`. Cette dispense passe avant `CODE`, `RACINE_HORS_MARKDOWN`, `EXECUTABLE`, `CONFIGURATION`, `RC` et `DOCS_AGENTS` ; elle ne passe jamais avant `base.illisible`, une citation mal formée (`c === null`), un chemin sensible (`base.sensibles`), le fichier des critères (`base.criteres`), `CLAUDE_MD` ni un segment à point (`SEGMENT_A_POINT` : `.claude/`, `.github/`, `.husky/`) (`Q-3`, défaut prudent). Un index généré déclaré qui ne finit pas par `.md` n'a plus aucune dispense, `docs/agents/` compris : c'est la règle de `A-1`, une seule pour tous les dossiers.
- Le commentaire d'en-tête (l. 59-82) et celui de `lireBase` (l. 143-152) suivent ; `lireUne` ne change pas (la liste lue reste celle des entrées littérales à `commande`).
- `skills/chaine/fusionner/references/CONTENU.md`, l. 59 (« `docs/agents/` (sauf un index généré … ) ») et l. 105 (la liste des bancs), et le commentaire de `passer.sh` l. 255-262 : la dispense dite une fois, pour un index généré en Markdown où qu'il vive.
- Appelants qui héritent sans changement : `motifSansRevue`, `motifsDuCapitaine` (capitaine, pré-contrôle, check `PR titre` du socle par `pr-titre.mjs`), `relectureSimple` et `double-relecture.mjs` (Relecteur), `sujet.sh fusionner`.
- Modèle à imiter : le test « exigeRevue : CLAUDE.md à toute profondeur, docs/agents/ et le fichier des critères l'exigent ; un index généré de docs/agents/ non » (`revue-exigee.test.mjs`, l. 202) et « lireBase : seul un index littéral à commande sort de docs/agents/ ; chaîne nue et motif l'exigent » (l. 309), à renommer pour la règle nouvelle ; le banc « passer.sh : un conflit sur un index généré seul est régénéré, puis la PR est fusionnée » (`fusionner.test.mjs`, l. 121) pour un passage qui régénère un index.

## Décisions

- `A-1` de la spec : la règle. Le ticket 39 de `gouverner-nos-boucles` (décision 3, « Remèdes écartés ») porte l'ancienne, amendée.
- `Q-3`, défaut prudent : un index Markdown déclaré qui est aussi un chemin sensible, le fichier des critères, un `CLAUDE.md` ou sous un segment à point reste exigé.
- L'extension se lit sur le chemin déclaré, en minuscules exactes (`.md`) ; `README.MD` déclaré n'est pas dispensé. La session tranche seule tout autre cas de bord par le refus (le chemin exige la revue) et le note sous `## Comments`.
- Le plugin monte sa version (mineure), avec sa note dans `NOTES-DE-VERSION.md` : ce qu'un projet gagne, et qu'il n'a rien à reposer d'autre que la copie de `revue-exigee.mjs`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| Un index généré en Markdown, littéral à `commande`, hors de `docs/agents/` (`scripts/verify/README.md`, `apps/web/docs/index.md`) n'exige pas la revue ; sous `docs/agents/` non plus (`docs/agents/couts.md`) | `skills/chaine/fusionner/scripts/revue-exigee.test.mjs` « exigeRevue : un index généré en Markdown déclaré en littéral avec une commande n'exige la revue nulle part » |
| Un index généré qui n'est pas du Markdown, déclaré en littéral à `commande`, l'exige, sous `apps/`, `scripts/` et `docs/agents/` (`apps/web/src/gen/index.json`, `scripts/docs/index.json`, `docs/agents/couts.json`) | `revue-exigee.test.mjs` « exigeRevue : un index généré qui n'est pas du Markdown exige la revue où qu'il vive » |
| Un index Markdown sans `commande`, en chaîne nue, déclaré par un motif, d'une autre casse (`scripts/verify/README.MD`, `Scripts/verify/README.md`), cité entre guillemets par git, ou déclaré `README.MD`, l'exige | `revue-exigee.test.mjs` « lireBase : seul un index Markdown littéral à commande est dispensé ; chaîne nue, motif, autre casse et citation l'exigent » |
| Un index Markdown déclaré qui est aussi un chemin sensible de la base, le fichier des critères, un `CLAUDE.md` ou sous un segment à point (`.claude/index.md`) l'exige ; un contrat de base illisible l'exige pour tout chemin | `revue-exigee.test.mjs` « exigeRevue : un index Markdown déclaré reste exigé s'il est sensible, fichier des critères, CLAUDE.md ou sous un segment à point » |
| Base de sujet : un index Markdown que le sujet déclare et pas develop reste exigé | `revue-exigee.test.mjs` « lireBase : base de sujet, un index Markdown déclaré par le sujet seul reste exigé » |
| Le défaut vu dans un projet : une PR de tickets que le capitaine met à jour en régénérant un index Markdown déclaré sous `scripts/` entre sans section de revue (rouge sur `main` : renvoyée) ; la même PR qui touche aussi un script sous `scripts/` est renvoyée | `skills/chaine/fusionner/scripts/fusionner.test.mjs` « passer.sh : une PR de tickets dont la mise à jour régénère un index Markdown déclaré sous scripts/ entre sans section de revue » |
| Relecture suspendue : le pré-contrôle d'une PR qui ne touche qu'un index Markdown déclaré sous `scripts/` est vert sans section | `skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs` « pre-controle.sh : relecture suspendue, un index généré en Markdown sous scripts/ ne demande pas de section de revue » |
| Les bancs existants de l'exception `docs/agents/` restent verts, renommés pour la règle nouvelle | `revue-exigee.test.mjs`, tests des l. 202 et 309 |

## Vérification

`node --test skills/chaine/fusionner/scripts/revue-exigee.test.mjs skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs`, puis `node --test skills/chaine/fusionner/scripts/fusionner.test.mjs`, puis `pnpm test`, `node scripts/verify/documentation.mjs`, `node scripts/attribution.mjs`. Le test du défaut vu (`fusionner.test.mjs`) se voit rouge sur `main` avant le correctif.

## Comments

- 2026-12-19 — Ticket ouvert au relevé des défauts du capitaine et du pré-contrôle.
