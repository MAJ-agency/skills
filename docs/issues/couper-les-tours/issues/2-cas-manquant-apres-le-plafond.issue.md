# Après le plafond, un cas manquant part en suite

Status: Fait (plugin 9.39.0)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/references/criteres-regles-metier.md`, `skills/chaine/relecture/scripts/gestes.sh` (`controle`), `skills/chaine/relecture/SKILL.md` (étapes 1 et 7), `skills/chaine/relecture/references/verdict.md`, `cas-limites.md`, `scripts/relecture.test.mjs`

Spec : [`../couper-les-tours.spec.md`](../couper-les-tours.spec.md), décision 3.

## Ce qui est fait

- La grille Règles métier porte la ligne « Critères de complétude des cas : `M2`. », que la machine lit.
- À l'étape 1, la session écrit la décision finale retenue (ou le plafond d'office) dans `<brouillons>/plafond.txt`.
- `gestes.sh controle` refuse alors un bloquant de l'axe Règles métier admis `; admis : règle haute` dont la cellule « Critère » ne cite que des critères de complétude. Ce constat va sous « Relevés tardifs ».

## Limite

`plafond.txt` est un geste de la session, que la machine ne contrôle pas : sans lui, seul le texte du skill (étape 7) tient la règle du cas manquant. Suffisant pour cette version (décision de l'architecte du 2026-12-08).

## Preuves

`scripts/relecture.test.mjs`, test « après le plafond, un cas manquant part en suite… » : avant le plafond, le bloquant `M2` passe ; après, il est refusé ; `M3`, ou `M2` avec `M3`, passe. Le script ne nomme pas `M2`. Sans le correctif, le test échoue.

## Comments
