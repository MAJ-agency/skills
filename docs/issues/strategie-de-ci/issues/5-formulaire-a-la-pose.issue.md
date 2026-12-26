# Le formulaire des réglages de CI, à la pose et à la repose

Status: needs-triage
Type: task
Modèle: sonnet — un texte de skill et un gabarit d'ADR, sur des réglages déjà définis.
Blocked by: 4
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/SKILL.md` (étape 1), `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-ecart-de-ci.md` (nouveau), `skills/chaine/architecte/SKILL.md` (§ 8), `scripts/depot.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règle 10 ; A-14, A-16, A-20). Suit le ticket [4](4-gabarits-de-ci-des-projets.issue.md).

## Le besoin

À la pose, les questions sont du texte libre, et aucune ne porte sur la stratégie de CI.

## Ce qui est à faire

1. **Premier appel** de l'outil `AskUserQuestion`, deux questions :
   - « Quels réglages de CI ? » : « Garder tous les réglages recommandés », puis « Choisir un par un » ;
   - « Quelle CI ? » : CircleCI, puis GitHub Actions, avec les raisons que donne aujourd'hui la question 4.
2. **Second appel**, seulement après « Choisir un par un », quatre questions : `testDb`, `apresFusionDevelop`, `brouillon`, `prePush`. Le choix recommandé est le premier et porte « (Recommandé) ». Chaque option dit son effet en une phrase, avec un exemple. Les options sont les valeurs de A-20.
   - `machines` n'est pas demandé : un projet neuf n'a pas encore de mesure. Le skill `analyse-ci` le propose.
3. **Un écart** demande sa raison, puis écrit l'ADR depuis le gabarit nouveau et la cite dans `ci.ecarts`.
4. **Les trois autres questions** de l'étape 1 (chemins sensibles, filles par vague, migrations) ne changent pas.
5. **La repose** (`architecte/SKILL.md`, § 8). Sur un projet déjà équipé, le même formulaire montre la valeur en place de chaque réglage. « Garder les réglages en place » s'ajoute à la première question.
6. **Sans l'outil** `AskUserQuestion`, les mêmes questions se posent en texte, dans le même ordre.
7. **La version** : la mineure suivante de `main`, avec sa note.

## Tests attendus

- Un banc de texte vérifie que chaque réglage de A-20, `machines` excepté, a sa question, que ses options sont exactement ses valeurs, et que la première est le défaut du gabarit `chaine.json`.
- Une pose avec un écart passe `check:ci` ; la même sans l'ADR est refusée.
- Un essai du formulaire dans une vraie session, sur un dépôt vide. La PR en donne les réponses et la clé `ci` obtenue.

## Hors périmètre

- Une interface hors de Claude Code.

## Comments
