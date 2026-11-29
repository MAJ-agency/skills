# Après `/security-review`, la session de relecture continue jusqu'à son verdict

Status: ready-for-agent
Type: task
Modèle: sonnet — une consigne explicite à écrire à trois endroits, un banc de texte ; la décision est prise (A-39).
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/SKILL.md` (étape 5, `C4`, l. 101-108), `skills/chaine/relecture/references/gestes.md` (l. 75-79), `skills/chaine/relecteur/references/prompt-session.md`, `scripts/relecture.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md) (A-39), ticket hors chantier. Part de `main`.

## Le besoin

Constaté deux fois le 2026-11-29 sur `atalian-offer-generator#12` (relayé par l'architecte du programme Atalian) : la session de relecture (Opus, effort xhigh) finit son tour juste après `/security-review` (`C4`), sans écrire son verdict. Son dernier résumé dit « Security review … no vulnerabilities found » ; les axes avaient tous été joués. La PR reste `à-relire` et l'auteur attend des heures (tours 2 et 3, 39,66 $ et 36,05 $). Cause probable : la commande intégrée rend son compte rendu comme une fin de tâche, et la session clôt son tour.

**Quand le ticket est fait :**

1. A-39 : `SKILL.md` (étape 5, `C4`), `gestes.md` (sortie 0) et le prompt de la session de relecture (`relecteur/references/prompt-session.md`) disent, juste après le lancement de `/security-review`, en une phrase en gras : son compte rendu n'est pas la fin du tour ; la session joue aussitôt `revenir`, puis le tri (étape 7) et le verdict (étape 8), dans le même tour, sans s'arrêter ni attendre.
2. L'ordre des étapes ne change pas (`C4` après les axes).
3. `scripts/relecture.test.mjs` exige cette phrase aux trois endroits.
4. Plugin : patch suivante de `main` à la livraison, avec sa note dans `NOTES-DE-VERSION.md` (un projet n'a rien à reposer : la session de relecture lit le skill du plugin).
5. `pnpm test` vert, aucun banc sauté ni assoupli.

## Comments
