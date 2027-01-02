# Deux exemples de chemin rougissent une pose avec des services

Status: ready-for-agent
Type: défaut
Modèle: sonnet — deux mots changés dans deux gabarits, et un test.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/rules/perimetre-ci.md`, `skills/chaine/tickets/references/gabarits/ticket.issue.md`, `scripts/socle-pose-passe-son-gate.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Relevé par la pose complète du ticket [2](2-quatre-ecarts-mineurs-de-la-pose.issue.md) (MAJ-agency/skills#442).

## Le défaut

Un projet neuf avec des services a un premier `pnpm check` rouge. Le contrôle `references-agent`, joué par `check:contexte`, nomme deux exemples comme des chemins introuvables :

```text
.claude/rules/perimetre-ci.md:27 — chemin « packages/ui/ » introuvable
docs/agents/gabarits/ticket.issue.md:42 — chemin « apps/api/test/licence.spec.ts » introuvable
```

La cause : `estChemin` (`references-agent-regles.mjs`) ne juge un chemin que si son premier dossier existe à la racine du projet. Les tests du plugin posent la chaîne seule, sans `apps/` ni `packages/` : ils ne voient pas ces deux lignes. Aucun skill ne dit de les geler.

## Décisions

- **Les deux exemples s'écrivent avec un nom entre chevrons**, que `estChemin` ignore déjà : `packages/<paquet>/` et `apps/api/test/<nom>.spec.ts`. Le reste des deux lignes ne change pas.
- **Écarté : geler les deux lignes à la pose.** La dette est faite pour une brique qui arrivera ; ces deux fichiers n'existeront jamais.
- **Écarté : changer le contrôle.** Il a raison de refuser un chemin qui n'existe pas.
- **La version** : la corrective suivante de `main`, avec sa note. Un projet déjà posé qui a gelé ces deux lignes reprend les deux gabarits, puis joue `node scripts/verify/references-agent.mjs --elaguer`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| Avec `apps/` et `packages/` à la racine, `references-agent` ne nomme aucune référence de `.claude/rules/perimetre-ci.md` ni de `docs/agents/gabarits/ticket.issue.md` | `scripts/socle-pose-passe-son-gate.test.mjs` « avec apps/ et packages/, les exemples des gabarits ne sont pas pris pour des chemins » : il pose la chaîne seule, ajoute un fichier suivi sous `apps/api/` et un sous `packages/contracts/`, puis joue le contrôle ; il est rouge avant la correction |
| Les références gelées d'une pose sans service ne changent pas | le même fichier, les tests de la pose en « chaîne seule », inchangés |

## Vérification

`pnpm test`, sortie dans la PR, avec la sortie rouge du test neuf avant la correction.

## Hors périmètre

Les références d'une brique non posée, que les skills disent déjà de geler.

## Comments

- 2027-01-02 — Relu seul avant le code : un bloquant, une preuve qui ne portait pas sur sa ligne. La ligne est retirée, le relevé des empreintes ne suit pas ces deux gabarits. Cette correction n'a pas été relue — maj-skills:axe-de-relecture, Sonnet
