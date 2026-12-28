# Une pose du socle va jusqu'au premier push sans blocage

Status: Fait — PR MAJ-agency/skills#396
Type: bug
Modèle: sonnet — des textes de skills, un repère de gabarit et un banc tiré d'une fonction qui existe.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/socle-monorepo/SKILL.md`, `skills/monorepo/socle-monorepo/references/` (`methode/decisions.md`, `adr/ADR_ALL_ARC-1-identifiants-types-et-contextes.md`, `tickets/9-registre-des-regles-metier.issue.md`, `agents/issue-tracker.md`, `CONTENU.md`), `skills/chaine/socle-chaine-de-production/SKILL.md`, `skills/chaine/anchorpost/SKILL.md` et son gabarit d'ADR, `scripts/pose-du-socle.mjs`, `scripts/socle-pose-passe-son-gate.test.mjs`, `scripts/bancs-lisent.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (A-30). Débloque les deux essais du ticket [5](5-formulaire-a-la-pose.issue.md).

## Le défaut

Un premier essai du formulaire, le 2026-12-28, s'est arrêté avant la fin de l'installation. Le hook pre-push refusait le push de `main` que `socle-monorepo` demande avant la chaîne.

- **La cause.** Deux fiches de la racine citent un fichier que seule la chaîne pose : `.claude/rules/documentation.md` cite `docs/couts/index.md`, et `.claude/rules/tests.md` cite `.claude/chaine.json`. L'étape 7 ne permet de geler que les quatre références vers `socle-tests`.
- **La reproduction**, en 10.8.0 : la racine posée seule, `references-agent` nomme ces deux références en plus des quatre. Le défaut existe donc aussi dans un projet qui ne prend pas la chaîne.
- **Pourquoi aucun banc ne le voit** : `socle-pose-passe-son-gate.test.mjs` ne joue `check:contexte` qu'une fois la chaîne posée.

Le même essai a montré cinq consignes fausses ou ambiguës, corrigées ici.

## Ce qui est à faire

1. **Le gel.** L'étape 7 de `socle-monorepo` ajoute ces deux références à celles qui se gèlent à l'allumage, avec leur raison : la chaîne n'est pas encore posée. Le gel se fait même si la chaîne est cochée, puisque `main` se pousse avant elle. L'étape 3 de `socle-chaine-de-production` joue `node scripts/verify/references-agent.mjs --elaguer` une fois ses fichiers posés et suivis par git : les deux entrées partent.
2. **`git add` avant le contrôle.** L'étape 7 de `socle-monorepo` demande `git add -A` avant `pnpm check` : `references-agent` et `documentation` ne lisent que les fichiers suivis.
3. **Les contrats.** L'étape 5 dit « dès que `api`, `web` ou `mobile` est choisi ». Les services **tests** et **chaîne**, seuls, ne posent pas les contrats.
4. **La configuration des skills Matt Pocock.** L'étape 4 copie `references/agents/*` vers `docs/agents/` ; elle n'invoque plus `setup-matt-pocock-skills`, qu'une session ne peut pas lancer. Les tickets restent en markdown sous `docs/`, avec ou sans remote GitHub : la phrase qui fait choisir GitHub part de l'étape 4 et de `references/agents/issue-tracker.md`. `CONTENU.md` suit.
5. **Le numéro de l'ADR du registre.** `ADR_ALL_ARC-<N>` devient le repère `{{ADR_REGISTRE}}` dans `decisions.md`, l'ADR 1, le ticket 9 et le gabarit d'ADR d'`anchorpost`. Il vaut l'identifiant complet que `next-id.mjs` a donné à l'ADR du registre. Dans l'ADR 1, il est suivi de `-registre-un-fichier-par-regle.md`. `socle-monorepo` l'ajoute à sa liste de repères ; `anchorpost` dit de le lire dans le nom du fichier `docs/adr/ADR_ALL_ARC-<n>-registre-un-fichier-par-regle.md` ; si le projet n'a pas ce fichier, la session retire de l'ADR posée la citation du registre, du point-virgule à la fin de la ligne. Dans `pose-du-socle.mjs`, la pose avec Anchorpost pose aussi cette ADR, ce qu'elle ne fait pas aujourd'hui.
6. **Les questions 1 et 3 de la chaîne**, sans `apps/api/` :
   - chemins sensibles : la recommandation est « aucun de plus que les gardes de la chaîne » ;
   - dossier des migrations : la recommandation est de garder la valeur du gabarit `chaine.json`, sans effet tant que le dossier n'existe pas.
   Avec `apps/api/`, la question 3 ne recommande qu'une valeur : `apps/api/prisma/migrations/` si le projet a `apps/api/prisma/`, sinon `apps/api/src/db/migrations/`.
7. **La version** : le correctif suivant de `main`, avec sa note. Un projet déjà posé n'a rien à faire.

## Tests attendus

| Comportement | Preuve |
| --- | --- |
| La racine posée seule, sans la chaîne : `lint`, `format:check` et `references-agent` joués après `git add -A` ; les références nommées sont exactement six (point 1) ; une fois gelées, `check:contexte` est vert | `scripts/socle-pose-passe-son-gate.test.mjs`, test neuf, sur une fonction `poserLaRacineSeule` de `pose-du-socle.mjs`, que `poserLaChaineSeule` appelle |
| La chaîne posée sur cette racine gelée, puis `--elaguer` : les deux entrées ont disparu de la dette, les quatre de `socle-tests` restent | même fichier, test neuf |
| Sans le gel des deux références, `check:contexte` est rouge | même fichier, assertion du premier test, avant le gel |
| Aucun fichier posé ne porte `ADR_ALL_ARC-<N>` ni `{{ADR_REGISTRE}}`, sans Anchorpost, puis avec, l'ADR d'Anchorpost comprise ; l'identifiant écrit aux quatre endroits est celui du fichier `docs/adr/ADR_ALL_ARC-<n>-registre-un-fichier-par-regle.md` posé | même fichier, test neuf |
| Les textes des points 1 à 6 : les deux références, leur raison et la chaîne cochée à l'étape 7 ; `--elaguer` à l'étape 3 de la chaîne ; `git add -A` avant `pnpm check` ; `api`, `web` ou `mobile` pour les contrats ; l'étape 4 copie `references/agents/*` vers `docs/agents/`, sans invocation de `setup-matt-pocock-skills` ni de choix de GitHub ; `{{ADR_REGISTRE}}` dans la liste des repères de `socle-monorepo`, et sa lecture dans `anchorpost`, le cas du fichier absent compris ; les recommandations des questions 1 et 3 sans `apps/api/`, et celle de la question 3 avec | même fichier, test de texte neuf |
| La version et sa note | `scripts/depot.test.mjs`, ses tests actuels sur la version et la première note |
| La conduite d'une session qui suit ces textes | sans test : aucun banc ne joue une session ; l'essai 1 du ticket 5 le montre |

## Hors périmètre

- Les gabarits qui supposent une API, et les hooks de graphify : ticket [12](12-racine-sans-api-et-hooks-graphify.issue.md).

## Comments

2026-12-28 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant est corrigé dans le ticket, le doute aussi. Les corrections du second passage n'ont pas été relues — maj-skills:axe-de-relecture, Sonnet

2026-12-28 — Choix pris en codant, hors de ce que le ticket écrit :

- Le test de texte vit dans `scripts/pose-du-socle-textes.test.mjs`, et non dans le banc de pose : il lit des `SKILL.md` (`.claude/rules/documentation-seule.md`).
- Le gabarit d'ADR d'`anchorpost` ne passait pas `format:check` une fois posé : sa table est réalignée.
- L'étape 8 de `socle-monorepo` demande `git reset` avant le premier commit, à cause du `git add -A` de l'étape 7.
- `README.md` et `socle-contrats` contredisaient les étapes 4 et 5 : corrigés.
- Le banc du formulaire attend les nouvelles questions 1 et 3.
- La pose d'essai garde son contrat sans la clé `migrations`, comme avant : le point 6 change la recommandation, pas les réponses du jouet.
