# Après `/security-review`, la session de relecture continue jusqu'à son verdict

Status: ready-for-agent
Type: task
Modèle: sonnet — une consigne explicite à écrire à trois endroits, un banc de texte ; la décision est prise (A-39).
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/SKILL.md` (étape 5, `C4`, l. 108 ; « Ne jamais », l. 165-179), `skills/chaine/relecture/references/gestes.md` (puce « Sortie 0 », l. 79), `skills/chaine/relecteur/references/prompt-session.md` (prompt de création et message de relance), `scripts/relecture.test.mjs`, `scripts/relecteur.test.mjs` (l. 159-168), `scripts/depot.test.mjs` (l. 347-366), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md) (A-39), ticket hors chantier. Part de `main`.

## Le besoin

Constaté deux fois le 2026-11-29 sur la PR #12 du troisième projet (relayé par l'architecte du programme du troisième projet) : la session de relecture (Opus, effort xhigh) finit son tour juste après `/security-review` (`C4`), sans écrire son verdict. Son dernier résumé dit « Security review … no vulnerabilities found » ; les axes avaient tous été joués. La PR reste `à-relire` et l'auteur attend des heures (tours 2 et 3, 39,66 $ et 36,05 $). Cause probable : la commande intégrée rend son compte rendu comme une fin de tâche, et la session clôt son tour.

**Quand le ticket est fait :**

1. A-39 : deux phrases exactes, en gras.
   - En « la session », dans `SKILL.md` l. 108, juste après « puis la seconde : trois appels de l'outil Bash, dans cet ordre. », et dans `gestes.md`, puce « Sortie 0 » (l. 79), juste après « ses constats passent au tri (étape 7), relus dans l'arbre à part » : **« Le compte rendu de `/security-review` n'est pas la fin du tour : la session joue aussitôt la seconde ligne (`revenir`), puis le tri (étape 7) et le verdict (étape 8), dans le même tour, sans s'arrêter ni attendre. »**
   - En « tu », dans `prompt-session.md` : une ligne neuve « Sécurité : » juste avant la ligne « Le produit : » du prompt de création (les trois dernières lignes restent celles du produit, `relecteur.test.mjs` l. 165), et la même phrase dans le message de relance, après « … est sur la PR. » : **« Sécurité : le compte rendu de `/security-review` n'est pas la fin de ton tour : joue aussitôt `revenir`, puis le tri et le verdict, dans le même tour, sans t'arrêter ni attendre. »**
2. `SKILL.md`, « Ne jamais » (l. 165-179) : une puce de plus, « Finir son tour sur le compte rendu de `/security-review`, sans verdict. »
3. L'ordre des étapes ne change pas (`C4` après les axes).
4. `scripts/relecture.test.mjs` exige la phrase « la session » à sa place : dans la puce `C4` de l'étape 5 (même découpage que le banc voisin, l. 273-279) et dans la puce « Sortie 0 » de la section `C4` de `gestes.md` ; et la puce « Ne jamais ». `scripts/relecteur.test.mjs` exige la phrase « tu » dans les deux blocs `text` de `prompt-session.md` (lus par `blocs(…, "text")`). `relecteur.test.mjs` et `depot.test.mjs` restent verts.
5. Plugin : patch suivante de `main` à la livraison, avec sa note dans `NOTES-DE-VERSION.md` (rien à reposer dans un projet : la session de relecture lit le skill du plugin). La note dit comment constater la correction : sur la prochaine PR à chemin sensible, le verdict est publié dans le même tour que `C4`.
6. `pnpm test` vert, aucun banc sauté ni assoupli.

## Comments
