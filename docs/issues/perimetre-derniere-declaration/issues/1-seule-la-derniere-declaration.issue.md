# Seule la dernière déclaration de périmètre compte

Status: Fait (plugin 9.36.0)
Type: task
Modèle: sonnet — une lecture à changer dans la décision du Relecteur, ses bancs, et quatre phrases à reprendre.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/decision-relecteur.mjs` (en-tête, `lireMarques`, `perimetre`), `skills/chaine/fusionner/scripts/decision-relecteur.test.mjs`, `skills/chaine/relecture/SKILL.md` (étape 1), `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` (§ 5, règle 1 du périmètre), `CONTEXT.md` (« Périmètre »), `scripts/relecture.test.mjs`, `scripts/bascule.test.mjs`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/`

Spec : [`../perimetre-derniere-declaration.spec.md`](../perimetre-derniere-declaration.spec.md).

## Le besoin

Une déclaration de périmètre fausse ne bloque plus une PR dès que l'auteur en publie une corrigée.

## Ce qui est fait

- **La décision du Relecteur.** Le contrôle du périmètre prend la dernière déclaration (`perimetres.at(-1)`). Il joue dès qu'une déclaration précède la première distribution. `lireMarques` ne tient plus pour illisible une déclaration modifiée ou presque à la forme quand une déclaration à la forme, intacte et plus récente la remplace.
- **Les textes.** La session de relecture retient la dernière déclaration (étape 1). La règle 1 du périmètre dans `chaine-de-production.md` et le glossaire disent qu'une déclaration fausse se corrige par une neuve.

## Preuves

`skills/chaine/fusionner/scripts/decision-relecteur.test.mjs` :

1. une déclaration fausse, puis une corrigée : la PR est distribuée. Le cas vécu aussi : la fausse déjà refusée par `Périmètre dépassé`, puis la corrigée et une demande neuve. Une dernière déclaration plus étroite refuse à son tour : l'ordre décide.
2. une déclaration modifiée, ou presque à la forme, puis une à la forme : la PR est distribuée. La dernière modifiée ou abîmée : illisible, comme avant.
3. après un tour refusé, une déclaration neuve admet ses fichiers au tour suivant ; sans elle, ils dépassent. Une PR distribuée sans déclaration finit sans.

Le banc qui tenait « seule la première déclaration compte » change d'attente : c'est la décision du produit qui change.

## Comments
