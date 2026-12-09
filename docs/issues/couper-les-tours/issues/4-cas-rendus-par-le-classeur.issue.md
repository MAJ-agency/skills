# Les cas rendus par le classeur de criticité, en CI

Status: Fait (plugin 9.41.0)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/tickets/references/scripts/verify/cas-criticite.mjs` et son banc, `skills/chaine/fusionner/scripts/double-relecture.mjs` (`casDeRegle`), `skills/chaine/socle-chaine-de-production/references/scripts/ci/perimetre.mjs` (`corps`), `ci/ci.yml`, `circleci/config.yml`, `skills/chaine/criticite/SKILL.md` (étape 4.3), `skills/chaine/anchorpost/references/rules/anchorpost.md`, `skills/chaine/tickets/references/gabarits/regle.md`, `skills/chaine/tickets/SKILL.md`

Spec : [`../couper-les-tours.spec.md`](../couper-les-tours.spec.md), décision 1.

## Ce qui est fait

- `scripts/verify/cas-criticite.mjs` (posé par `tickets poser`) lit la section `## Criticité` du corps de la PR. Pour chaque règle (la commande `contexte-regle.mjs <RULE_…>`), il retient la dernière sortie brute d'un sous-agent : le bloc YAML qui suit une ligne qui nomme `maj-skills:classeur-de-criticite` ou « agent générique (repli) ». Un bloc YAML que la session écrit elle-même ne compte pas.
- Il refuse chaque `cases[].id` rendu qui n'est ni dans `cases` du fichier de la règle, ni sous `extensions.casNonRetenus` avec une `reason` non vide. Une entrée sans `id` ou sans raison, une règle introuvable ou un en-tête illisible sont refusés. Sans section `## Criticité`, il n'y a rien à contrôler.
- L'en-tête se lit par `casDeRegle`, ajouté à `double-relecture.mjs` sur le même lecteur que `enTeteDeRegle`, qui ne change pas.
- `perimetre.mjs` écrit le corps de la PR vérifiée dans `perimetre.json` (`corps`), sous les deux CI. Le job `qualite` lit ce champ par une étape « Cas rendus par le classeur de criticité (PR) », sur une PR seule, documentation seule comprise : aucun jeton n'entre dans `qualite`.
- Le skill `criticite` (étape 4.3), la fiche `anchorpost.md` et le gabarit de règle renvoient à `extensions.casNonRetenus`.

## Preuves

`cas-criticite.test.mjs`, quatre tests :

1. les lecteurs : la dernière sortie compte, un bloc de la session ne compte pas, et les deux formes de `cases` se lisent ;
2. P5 : un cas absent est refusé ; un cas écrit, ou écarté avec sa raison, passe ; une raison vide, une règle introuvable ou illisible sont refusées ; sans section, rien n'est contrôlé ;
3. la commande : `--corps` et `--perimetre`, sorties 1, 0 et 2 ;
4. la pose, les deux CI et les renvois des textes.

Sans le contrôle (script retiré), le banc échoue. L'acceptation de l'en-tête par Anchorpost est vérifiée hors du banc (spec, « Clé de la raison d'un cas non retenu »).

## Comments
