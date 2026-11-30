# Sous CircleCI, le capitaine relance une fois avec un jeton, renvoie sinon

Status: needs-triage
Type: task
Modèle: opus
Blocked by: le sort de la PR #182 (hors programme) : fusionnée, ou fermée
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/boucle.sh`, `skills/chaine/fusionner/scripts/file.sh`, `skills/chaine/fusionner/scripts/passer.sh`, `skills/chaine/fusionner/SKILL.md`, `skills/chaine/fusionner/references/CONTENU.md`, `skills/chaine/chantier/SKILL.md`, `skills/chaine/sujet/scripts/faux-gh.mjs`, `skills/chaine/fusionner/scripts/verdict-du-capitaine.test.mjs`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md). Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md) (fait 4, règle 4, A-15 amendée par A-32). Détaché du ticket 2 le 2026-11-29 (A-32).

## Le besoin

A-32 : sous CircleCI, avec un jeton `CIRCLECI_TOKEN` dans l'environnement du capitaine, une PR rouge est relancée une fois (ce que fait la PR #182) ; sans jeton, ou après la relance encore rouge, elle est **renvoyée** avec le contrôle nommé, jamais laissée rouge dans la file. Si #182 est fusionnée, ce ticket n'ajoute que le renvoi (sans jeton, et après une relance rouge) sur son code ; si elle est fermée, il fait le renvoi seul (A-15). À préciser et relire par un agent neuf quand le sort de #182 est connu.

Relevé fait le 2026-11-29 (point 1 de la première version du ticket 2) :

1. **Le capitaine renvoie une PR rouge sous CircleCI (règle 4, A-15).** Aujourd'hui, `traiter_rouges` (`skills/chaine/fusionner/scripts/boucle.sh`, l. 325-356) ne lit que l'API Actions (l. 336-337) et passe à la PR suivante quand elle ne rend aucun run rouge (l. 338) : sous CircleCI, une PR rouge reste dans la file, jamais renvoyée. Après le ticket :
   - un check rouge nommé `ci/circleci: <job>` (la liste que rend `file.sh --rouges`, l. 193) fait renvoyer la PR par `renvoyer.sh`, sans relance et sans appel à `actions/runs` ; le motif nomme chaque contrôle rouge et dit « aucune relance sous CircleCI : corriger, puis pousser » ;
   - l'éligibilité du régime 8 (l. 339-344) et le cas « PR illisible » restent avant le renvoi, comme pour Actions ;
   - une PR qui n'a que des rouges Actions garde la relance d'aujourd'hui (l. 345-355) ; une PR qui a des deux, un rouge CircleCI suffit au renvoi ;
   - l'en-tête de `boucle.sh` (l. 4-5), celui de `file.sh` (l. 15-16) et le point « checks rouges » de `passer.sh` (l. 52-53) disent la règle des deux CI ;
   - `skills/chaine/fusionner/SKILL.md` (l. 154, « Rouge réelle ou instable ? ») et `references/CONTENU.md` (l. 25) disent : sous CircleCI, pas de relance, renvoi avec le contrôle nommé ;
   - `skills/chaine/chantier/SKILL.md` (l. 84, relance du dernier run par `actions_list` et `actions_run_trigger` pour `ci-complète`) dit ce qui vaut sous CircleCI : la session propriétaire pousse ; jamais de commit vide.
   - Bancs : `verdict-du-capitaine.test.mjs` (relances Actions, l. 721-789) gagne les cas CircleCI seul (renvoi, motif, aucune route `actions/runs` lue), CircleCI et Actions mêlés, et régime 8 sans verdict (renvoi par l'éligibilité, pas par la CI). `faux-gh.mjs` (l. 396 rend toujours `{ statuses: [] }`) sert les statuts de commit d'un sommet, et `faux-gh.test.mjs` le prouve.

## Comments
