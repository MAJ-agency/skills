# ADR_ALL_ARC-{{N}} — Le noyau critique a un score de mutation plancher, mesuré à la demande ; les règles prouvées, à chaque push de develop

- Statut : **accepté**
- Date : {{DATE}}
- Portée : les fonctions pures qui portent l'argent, les dates et les fichiers (`apps/api`), la revue adversariale

## Contexte

La couverture dit « exécuté », pas « vérifié » : un test qui appelle une fonction sans rien contraindre couvre toutes ses lignes. Le gate des tests creux attrape les assertions vides, pas les assertions faibles. Avec un agent, le risque est structurel : le même agent écrit le code et le test qui le valide.

Le test de mutation retourne le problème : il altère le code (un `<` en `<=`, un `+` en `-`, une constante) et vérifie qu'un test au moins devient rouge. Un mutant qui survit désigne une assertion manquante. Mesuré sur un premier projet, à la première passe sur six fichiers d'argent et d'export : 72 % des mutants tués, 100 % sur les frais, 12 % sur un échéancier dont les autres fonctions n'étaient prouvées que sur base.

## Décision

1. **Stryker mute le noyau critique pur** : les fonctions sans I/O qui portent l'argent, les heures, les dates, les exports (`mutate` de `stryker.config.mjs`). Il rejoue les suites sans base.
2. **Plancher daté** : `thresholds.break`, posé sous la mesure du jour ; relevé quand elle progresse, jamais baissé. Tant qu'il n'y a pas de mesure, `break: 0`.
3. **Le noyau est lancé à la demande, coût nul par défaut** : `pnpm --filter <api> mutation` en local (incrémental), ou, en CI, un déclenchement à la main sur develop avec `cible: noyau` : sous CircleCI, un pipeline lancé à la main (job `mutation` du workflow `push`) ; sous GitHub Actions, le workflow `Mutation` lancé à la main. Jamais à chaque PR, jamais à un push.
4. **Quand le lancer** : après une modification d'un fichier du périmètre, et avant de relever le plancher. La revue adversariale demande la mesure quand un fichier du périmètre change.
5. **Le `code` des règles qui ont des preuves se mute à chaque push de develop, sans plancher.** Dans un projet suivi par Anchorpost, le job CircleCI `mutation` (workflow `push`, develop seule) ou, sous GitHub Actions, le workflow `Mutation` (push sur develop), jamais un check exigé, joue `pnpm --filter <api> mutation:regles` : le périmètre est l'union des `code` des règles `proven` de l'index commis, et `partial` au pivot 3. La mesure des règles part au push du capitaine sur `develop` ; celle du noyau, d'un déclenchement à la main avec `cible: noyau` ; jamais d'une session de ticket. La sortie est un rapport par règle, daté : sa criticité, son score, ou « non mesurée » quand aucun test rejoué n'atteint son code (jamais « 0 % »), et ses survivants. La synthèse va dans le journal du job (CircleCI) ou dans son résumé (Actions), la mesure en artefact ; elle n'entre ni dans l'index ni dans le dépôt. Sous GitHub Actions, le passage suivant relit l'artefact de la mesure précédente sur develop, par le jeton du workflow en lecture (`actions: read`), et dit chaque baisse de score d'une règle moyenne : il la signale, il ne refuse rien. Sous CircleCI, la mesure précédente n'est pas relue (il faudrait un jeton CircleCI), et la synthèse dit « Pas de mesure précédente lisible : aucune baisse ne se juge. » : la baisse de score d'une règle moyenne ne s'y signale pas, jusqu'à ce qu'un jeton soit posé. Sans index, le job reste vert et ne mute rien. Un seuil se posera sous une mesure du jour, quand une première série de mesures existera. Ce point amende le point 3 pour le `code` des règles seulement : le noyau reste à la demande. La mutation à chaque PR du `code` des règles hautes touchées, que rend `anchorpost compare`, est une décision du projet, par une ADR à part.
6. **Élargir le périmètre** quand une fonction pure nouvelle porte un invariant chiffré : la propriété (ADR « tests de propriétés ») tue l'essentiel de ses mutants.

## Alternatives écartées

- **Mutation à chaque PR** — plusieurs minutes de runner par PR pour un signal qui bouge peu.
- **Le noyau, à chaque push** — coût récurrent pour un besoin ponctuel ; l'incrémental local suffit. (Le `code` des règles, lui, se mesure à chaque push de develop : son périmètre change sans qu'on y pense, avec les règles, et une baisse de solidité n'arrive par aucun geste que l'on penserait à surveiller.)
- **Committer la mesure** — l'index ne porte rien de vivant, et une mesure datée y serait périmée dès sa génération ; l'artefact et le journal ou le résumé du job suffisent.
- **Tout `apps/api`** — les suites sur base rejouées par mutant : des heures. Le noyau pur concentre le risque.

## Conséquences

La force des tests du noyau critique est mesurée, nommée par fichier, et ne peut que monter. Un mutant équivalent (sans effet observable) qui survit toujours se documente dans le rapport, il ne justifie pas de baisser le plancher. Le plancher n'est vérifié que si quelqu'un lance la mesure : la revue adversariale la demande.

## Liens

- `apps/api/stryker.config.mjs` — périmètre et plancher ; `apps/api/reports/` ignoré par git.
- ADR « tests de propriétés ».
