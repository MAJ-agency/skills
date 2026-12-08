# Retirer les index dispensés du diff propre

Status: Fait (plugin 9.38.1)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecteur/scripts/relecteur.mjs` (`decision`, `faitsDuPerimetre`, `indexDispenses`), `skills/chaine/relecteur/scripts/relecteur.test.mjs`, `skills/chaine/relecteur/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../relecteur-index-generes.spec.md`](../relecteur-index-generes.spec.md).

## Ce qui est fait

- `indexDispenses` lit `lireBase(origin/<base>).generes`. Un `revue-exigee.mjs` posé d'avant, sans `lireBase`, ne retire rien.
- `decision` retire ces chemins du diff propre, et `faitsDuPerimetre` les retire du diff propre du sommet précédent.

## Preuves

`skills/chaine/relecteur/scripts/relecteur.test.mjs`, test « périmètre : un index généré que la base déclare… » :

1. Une PR de documentation vers develop qui touche un index déclaré avec une `commande` est distribuée, sans « Périmètre dépassé ». Sans le correctif, le même banc échoue.
2. Un index déclaré sans `commande` reste au périmètre.
3. Sans liste d'index sur la base, rien n'est retiré.

## Comments
