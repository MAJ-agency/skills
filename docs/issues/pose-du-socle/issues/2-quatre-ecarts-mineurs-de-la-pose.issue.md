# Quatre écarts mineurs d'une pose complète

Status: ready-for-agent
Type: task
Modèle: sonnet — deux fragments, deux réglages et leurs tests ; les décisions sont prises ici.
Blocked by: aucun
Dépendances: aucune nouvelle ; `next`, déjà présent dans le squelette web, passe de `^16.3.0` à `^16.5.3`
Fichiers chauds: `skills/backend/socle-nest-hexagonal/SKILL.md`, `skills/backend/socle-nest-hexagonal/references/fragments/`, `skills/frontend/socle-web-next/references/squelette/apps/web/next.config.ts`, `skills/frontend/socle-web-next/references/squelette/apps/web/package.json`, `skills/frontend/socle-web-next/references/CONTENU.md`, `scripts/socle-pose-passe-son-gate.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Relevés par la pose complète du ticket `5` du lot `standard-documentation` (PR #43), sur un dépôt vide : monorepo, contrats, api, web, tests, chaîne. Aucun ne casse `pnpm check` ; chacun laisse un projet posé moins propre que promis.

## Où

Les points 1 et 4 sont livrés depuis (voir le commentaire du 2026-12-15) ; restent les points 2 et 3.

1. **(livré) `docs/agents/couts.md` jamais généré à la pose.** Il est déclaré comme index généré (`scripts/docs/index-generes.json`, `node scripts/docs/couts.mjs`), mais la pose de `socle-chaine-de-production` ne le crée pas : le premier passage du capitaine le régénère et produit un diff hors sujet. La pose le génère une fois (registre vide) et le commit avec le reste.
2. **Pas de ligne `test:db` dans `.claude/rules/tests.md`.** `socle-monorepo/SKILL.md` (zone `<!-- socle:tests -->` et `<!-- socle:tests-commandes -->`) dit que chaque service y insère la ligne de ses suites à infrastructure et leur commande ; `socle-nest-hexagonal` ne le fait pas pour `*.db.spec.ts` et `pnpm --filter … test:db`. Ajouter le fragment et l'étape qui l'insère.
3. **`apps/web/AGENTS.md` écrit par Next.** `next dev` l'écrit dans `apps/web/`, et le réécrit à chaque lancement s'il manque ; `next build` ne l'écrit pas. Le socle ne prévoit pas ce fichier. Essayé le 2027-01-02 sur un projet vide :

   | `next` | Réglage | Fichiers écrits |
   | --- | --- | --- |
   | 16.3.0 | aucun | `AGENTS.md`, `CLAUDE.md` |
   | 16.3.0 | `agentRules: false` | aucun |
   | 16.5.3 | `agentRules: false` | `AGENTS.md` |
   | 16.5.3 | `agentRules: false` et `experimental.agentUpgrade: false` | aucun |

   En 16.3.0, `experimental.agentUpgrade` est une clé inconnue, et Next affiche un avertissement.
4. **(livré) Ligne vide de Prettier avant une zone `socle:`.** Prettier insère une ligne vide entre un tableau markdown et le commentaire `<!-- socle:… -->` qui le suit ; une pose suivante qui insère « immédiatement au-dessus » du marqueur coupe alors le tableau. Soit les gabarits portent déjà la ligne vide et l'insertion se fait au-dessus de la ligne vide, soit le marqueur passe dans la dernière ligne du tableau ; trancher par l'essai.

## Décisions

- Correctifs de `main`, un patch du plugin, avec sa note.
- **Point 2 : deux fragments** dans `skills/backend/socle-nest-hexagonal/references/fragments/`. `tests-types.md` porte une seule ligne de table, aux quatre colonnes de la fiche, pour les suites `*.db.spec.ts` ; il s'insère au-dessus de `<!-- socle:tests -->`. `tests-commandes.md` porte une seule puce, `pnpm --filter @{{SCOPE}}/{{PROJET}}-api test:db` et ce qu'elle joue ; il s'insère au-dessus de `<!-- socle:tests-commandes -->`. La table des fragments de `SKILL.md` gagne leurs deux lignes, avec `.claude/rules/tests.md` comme fichier cible.
- **Point 3 : Next n'écrit pas le fichier.** `next.config.ts` du squelette porte `agentRules: false` et `experimental: { agentUpgrade: false }`, avec un commentaire d'une ligne qui dit pourquoi ; `next` passe à `^16.5.3`, première version essayée qui connaît les deux clés. Raison : les consignes d'agent d'un projet posé sont dans `apps/web/CLAUDE.md`. Écarté : supprimer le fichier, que `next dev` réécrit ; le remplacer par un renvoi, dans lequel Next ajouterait son bloc.

## Surfaces

Tous les tests sont dans `scripts/socle-pose-passe-son-gate.test.mjs`.

| Surface | Preuve |
| --- | --- |
| La ligne `*.db.spec.ts` est dans la table des types de tests, avec ses quatre colonnes | test neuf « la ligne des suites de base du service Nest entre dans la table des tests » : il insère le fragment réel, et vérifie la ligne et le marqueur |
| La commande `test:db` est dans la liste des commandes, et Prettier accepte la fiche | « les fragments des services insérés aux trois zones collées à une liste passent format:check », changé : il insère les deux fragments réels à la place de la commande écrite dans le test |
| `SKILL.md` dit d'insérer chaque fragment du service, dans le bon fichier et à la bonne zone | test neuf « chaque fragment du service Nest est dans la table de son SKILL.md » : la liste du dossier et celle de la table sont égales ; `tests-types.md` y vise `.claude/rules/tests.md` et `<!-- socle:tests -->`, `tests-commandes.md` le même fichier et `<!-- socle:tests-commandes -->` |
| Le squelette web porte les deux réglages et la version minimale | test neuf « le squelette web empêche Next d'écrire AGENTS.md » : il lit `next.config.ts` et `package.json` |
| `next dev` n'écrit ni `AGENTS.md` ni `CLAUDE.md` dans un projet posé | sans test : il faut installer Next et lancer son serveur, ce que la CI de ce dépôt ne fait pas ; la session le joue sur une pose et colle la sortie dans la PR |

## Vérification

`pnpm test` ; une pose complète sur un dépôt vide, `pnpm check` vert, sorties dans la PR.

## Comments

- 2026-11-10 — Ouvert par l'architecte du lot `standard-documentation` sur le relevé de la pose du ticket `5`.
- 2026-12-15 — État sur `main` (9.53.0), relevé à la consolidation de la documentation. Point 1 livré : `socle-chaine-de-production/SKILL.md`, étape 3, génère chaque index de la liste à la pose, `docs/agents/couts.md` compris (`MAJ-agency/skills#159`, 8.3.2). Point 4 livré : une table et le marqueur qui la ferme se tiennent entre `<!-- prettier-ignore-start -->` et `<!-- prettier-ignore-end -->` (`socle-monorepo/SKILL.md`, « Les zones d'insertion » ; `MAJ-agency/skills#219`, 9.4.0, et `MAJ-agency/skills#307`, 9.52.0). Points 2 et 3 ouverts : aucun skill de service n'insère sa ligne `test:db` à la zone `socle:tests`, et `socle-web-next/SKILL.md` ne dit rien d'`apps/web/AGENTS.md`.
- 2027-01-02 — Relu seul avant le code, premier passage : trois bloquants et un doute, tous sur les points 2 et 3. Le ticket est récrit : la cause du point 3 est trouvée par l'essai, et chaque surface a son test — maj-skills:axe-de-relecture, Sonnet
- 2027-01-02 — Second passage, autre agent neuf : un bloquant (le fichier et la zone visés n'étaient pas testés), corrigé. Cette correction n'a pas été relue — maj-skills:axe-de-relecture, Sonnet
- 2027-01-02 — Points 2 et 3 codés. Écart à « Surfaces » : le test « chaque fragment du service Nest est dans la table de son SKILL.md » est dans `scripts/pose-du-socle-textes.test.mjs`, et non dans le banc désigné, parce qu'il lit un `SKILL.md` (`.claude/rules/documentation-seule.md`). Dans le `SKILL.md` du service Nest, « fichiers de la racine » devient « fichiers partagés du dépôt », la table visant désormais aussi `.claude/rules/tests.md`.
