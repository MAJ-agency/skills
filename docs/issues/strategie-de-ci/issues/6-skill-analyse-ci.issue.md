# Le skill `analyse-ci` : mesurer la CI d'un dépôt et proposer des réglages

Status: needs-triage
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
   - `lecture` rend trois indicateurs : l'attente médiane d'une PR, le nombre de CI complètes par PR après la sortie du brouillon, et le taux d'échec par contrôle.
   - `complete` ajoute, par job, la durée médiane et le 90e centile, la part du temps machine, les runs annulés, les runs qui suivent une mise à jour, et la part des PR de documentation seule.
   - Sous GitHub Actions, il lit les runs et leurs jobs. Sous CircleCI, il lit les statuts des commits sur GitHub, car aucune session n'a de jeton CircleCI (`admin.md`).
   - La sortie dit la période, le nombre de runs lus et ce qui n'a pas pu être lu. Une donnée manquante s'écrit « inconnu », jamais zéro.
2. **Le skill.** L'analyse complète suit cet ordre : inventaire des contrôles, mesures, nature des échecs, doublons entre le pre-push et la CI, règles de protection des branches comparées à la clé `ci`, puis une proposition. Chaque proposition donne le réglage, la mesure qui la fonde et le gain attendu, présenté comme un objectif. Le skill ne change rien : il soumet la proposition au produit, une question à la fois.
3. **L'architecte (§ 1).** Il joue `lecture` à chaque session et écrit les trois indicateurs dans son premier compte rendu. Il ne lance l'analyse complète que sur un signal de A-17.
4. **Les seuils (`Q-1`).** La session joue le script sur `skills`, propose les seuils avec les mesures, et attend la réponse du produit avant de les écrire. La réponse est datée dans la spec.
5. **La pose.** `socle-chaine-de-production` renvoie à ce skill pour un dépôt qui a déjà une CI.
6. **La version** : la mineure suivante de `main`, avec sa note.

## Tests attendus

- Le banc du script, sur un faux `gh` : médiane et 90e centile sur un nombre pair et impair de runs, runs annulés, pagination, PR sans run, statuts CircleCI, réponse illisible rendue « inconnu ».
- Un banc vérifie que le script n'écrit rien sur GitHub.
- Le script joué sur `skills`, pour la période des faits 1 à 3 : la PR explique tout écart avec ces faits.

## Hors périmètre

- Un tableau de bord, et un envoi automatique des mesures.
- L'application des propositions.

## Comments
