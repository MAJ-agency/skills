# Le bloc `socle:poses-du-plugin` liste les fichiers posés

Status: ready-for-agent
Type: bug
Blocked by: 2
Dépendances: aucune nouvelle

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md), fait 7, `A-5`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| La liste est celle des fichiers que les skills posent, ni plus ni moins, dans l'outil et dans le gabarit | `scripts/dossiers-poses.test.mjs` |
| Prettier et ESLint lisent un script du projet dans `scripts/docs/`, et ignorent un script posé | `scripts/dossiers-poses.test.mjs` |
| `--check` refuse un bloc de dossiers, et une `eslint.config.mjs` qui lit le bloc comme des dossiers | `poses-du-plugin.test.mjs` |
| Le hook d'après-édition met en forme un script du projet, jamais un script posé ; sans bloc, aucun des six dossiers | `apres-edition.test.mjs`, `regles.test.mjs` |
