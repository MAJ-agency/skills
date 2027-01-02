# Le banc du socle posé passe aussi quand la commande `circleci` est installée

Status: Fait — PR #437
Type: défaut
Modèle: sonnet — un seul fichier de test.
Blocked by: ticket 3 de `tests-des-scripts-copies` (PR MAJ-agency/skills#420), qui change le même fichier
Dépendances: aucune nouvelle
Fichiers chauds: `scripts/socle-pose-passe-son-gate.test.mjs`

Spec : [`../socles-ci-circleci.spec.md`](../socles-ci-circleci.spec.md).

## Le défaut

Dans `scripts/socle-pose-passe-son-gate.test.mjs`, le test « … sous circleci passe son lint, son format:check et son check:contexte » échoue sur une machine où la commande `circleci` est installée.

**La cause est dans le test, pas dans la configuration posée.** Il exige la ligne « CLI circleci absente hors CI » (l. 152). `circleci-valider.mjs` ne l'écrit que si la commande manque. `preparerLeJouet` retire bien la variable `CIRCLECI`, mais garde le `PATH` de la machine.

Rejoué avec la CLI 1.18.0 : `check:circleci` sort en 0 et la CLI répond `Config file at ".circleci/config.yml" is valid.` Seule l'assertion de la l. 152 échoue.

## Décisions

1. **Le jouet reçoit une fausse commande `circleci`, en tête de son `PATH`.** Elle écrit ses arguments et sort en 0. Le test exige qu'elle ait reçu `config validate .circleci/config.yml`. Le résultat est le même sur toute machine, sans réseau. Essayé : le test passe ici, CLI installée.
2. **La fausse commande vit hors du projet posé.** Raison : le lint et les contrôles du jouet lisent ses fichiers.
3. **Écartés :**
   - retirer du `PATH` les dossiers qui contiennent `circleci` : d'autres outils y vivent, `node` ou `git` parfois ;
   - accepter les deux sorties : le test dirait des choses différentes selon la machine.
4. **Le saut sans la commande reste prouvé** par `circleci-valider.test.mjs`, « hors CI, sans `circleci` sur le PATH : saut annoncé, sortie 0 ». Aucune preuve ne disparaît.
5. **Aucune version ne monte** : rien ne change sous `skills/`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| `check:circleci` du socle posé appelle la validation sur la configuration posée, avec ou sans `circleci` sur la machine | le test cité, son assertion de la l. 152 remplacée ; joué deux fois, CLI installée puis absente du `PATH`, sorties notées dans la PR |
| `circleci-durcie` passe sur la configuration posée | le même test, assertion inchangée |
| Le saut, le succès et l'échec de la CLI | `circleci-valider.test.mjs`, inchangé |

## Hors périmètre

- `circleci-valider.mjs`, dont la conduite est la bonne.
- La validation de la configuration posée par la vraie CLI : le job `qualite` d'un projet la joue.

## Comments

- 2027-01-01 — Relu seul avant le code : aucun bloquant (0 écarté, 0 doute) — maj-skills:axe-de-relecture, Sonnet
- 2027-01-02 — Livré par MAJ-agency/skills#437. Décision 1 appliquée : la fausse commande écrit ses arguments sur sa sortie, sans journal. Les deux passages de la surface 1 (CLI 1.18.0 installée, puis absente du `PATH`) sont notés dans la PR.
