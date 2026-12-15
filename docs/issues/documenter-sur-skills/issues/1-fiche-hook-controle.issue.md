# La fiche de documentation, le hook et le contrôle posés dans le dépôt `skills`

Status: ready-for-agent
Type: task
Modèle: sonnet — une fiche à remplir d'après des décisions prises, des scripts à copier tels quels, un branchement de hook, un fichier neuf ; aucun choix de conception.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `.claude/rules/documentation.md` (neuf), `.claude/settings.json`, `scripts/agent/garde-documentation.mjs`, `scripts/agent/garde-documentation-regles.mjs`, `scripts/agent/garde-documentation.test.mjs`, `scripts/verify/documentation.mjs`, `scripts/verify/documentation-regles.mjs`, `scripts/verify/documentation.test.mjs`, `scripts/verify/glossaire-dette.json`, `docs/questions-ouvertes.md` (neuf), `CLAUDE.md`, `package.json` (motif de `test`)

Spec : [`../documenter-sur-skills.spec.md`](../documenter-sur-skills.spec.md) (A-1 à A-5). Part de `main`.

## Le besoin

Le dépôt `skills` n'a ni fiche `.claude/rules/documentation.md`, ni hook `garde-documentation`, ni contrôle `documentation` (spec, « Le problème »). Ce ticket les pose, sans encore faire entrer le contrôle dans la CI : la documentation existante n'est pas conforme, la consolidation (ticket 2) l'y fera entrer.

## Ce qui est à faire

1. **La fiche.** Copier `skills/chaine/documenter/references/documentation.md` vers `.claude/rules/documentation.md` et remplir **chaque** marque `{{…}}` d'après A-1 à A-4. Rien d'autre ne change. Les commandes de contrôle : `pnpm test`, `node scripts/verify/documentation.mjs`, `node scripts/attribution.mjs`.
2. **Le hook.** Copier `garde-documentation.mjs`, `garde-documentation-regles.mjs` et leur test de `skills/chaine/documenter/references/scripts/agent/` vers `scripts/agent/`, puis le brancher dans `.claude/settings.json` sous `hooks.PreToolUse`, exactement comme le dit le skill `documenter` (« Poser dans un dépôt », point 2).
3. **Le contrôle.** Copier `documentation.mjs`, `documentation-regles.mjs`, `glossaire-dette.json` et leur test de `skills/chaine/documenter/references/scripts/verify/` vers `scripts/verify/`. Ne pas l'ajouter à la CI (A-5). Le jouer une fois et écrire sous `## Comments` le nombre d'écarts qu'il rend, par catégorie : c'est l'entrée du ticket 2. S'il refuse une fiche sans motif de fichier de règle, A-3 donne le motif à écrire.
4. **`docs/questions-ouvertes.md`**, copié du gabarit `skills/monorepo/socle-monorepo/references/racine/docs/questions-ouvertes.md`, sans entrée.
5. **`CLAUDE.md`** : une ligne, dans la section qui convient, qui renvoie à la fiche (« La documentation s'écrit selon `.claude/rules/documentation.md`, par le skill `documenter` »), sans en recopier une règle.
6. **Les tests.** Si `package.json` ne joue pas les tests copiés (`scripts/agent/*.test.mjs`, `scripts/verify/*.test.mjs`), étendre le motif de `test` ; aucun banc n'est sauté ni assoupli.
7. **Version** : aucune (A-5).

## Preuve

`pnpm test` vert ; le hook refuse, dans un essai noté sous `## Comments`, l'écriture d'un fichier de `docs/` par une session qui n'a pas chargé le skill, et l'accepte après ; la sortie du contrôle, par catégorie, sous `## Comments`.

## Comments
