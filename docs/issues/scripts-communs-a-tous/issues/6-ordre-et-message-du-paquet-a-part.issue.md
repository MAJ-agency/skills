# Le paquet dans un dossier à part : l'ordre des gestes et le message

Status: ready-for-agent
Type: bug
Blocked by: —
Dépendances: aucune nouvelle

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md), fait 6, `A-4`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| Sans le réglage, un dossier de la racine qui déclare le paquet est nommé, avec le réglage à écrire | `paquet-des-skills.test.mjs` |
| Le skill `tickets` pose les fichiers du dossier, puis le lockfile, puis le réglage et `prepare` | `scripts/dossiers-poses.test.mjs` |
