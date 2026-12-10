# Le gate du glossaire et la consigne

Status: Fait (plugin 9.46.0)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/socle-monorepo/references/scripts/verify/glossaire*.mjs`, `skills/monorepo/socle-monorepo/references/racine/GLOSSARY.md`, `skills/monorepo/socle-monorepo/references/methode/decisions.md`, `skills/monorepo/socle-monorepo/references/racine/package.json`, `skills/chaine/socle-chaine-de-production/references/ci/ci.yml`, `skills/chaine/socle-chaine-de-production/references/circleci/config.yml`, `skills/chaine/relecture/references/criteres-*.md`, `skills/chaine/revue-de-ticket/references/criteres-documentation.md`, `skills/chaine/architecte/SKILL.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../glossaire-sans-regle.spec.md`](../glossaire-sans-regle.spec.md).

## Ce qui est fait

- `glossaire-regles.mjs` (frontière, liste fermée `MARQUEURS`, renvois, messages), `glossaire.mjs` (lecture des `GLOSSARY.md` suivis, dette, `--geler`, `--elaguer`, `--base`), `glossaire-dette.json` sans clé `entrees`, `glossaire.test.mjs`.
- `check:contexte` du `package.json` posé joue le gate ; `scripts/check.mjs` le dit dans son conseil d'échec.
- La CI de la chaîne, sous GitHub Actions et sous CircleCI : l'étape « Glossaire, entrées touchées par la PR » (`--base` de la PR).
- La consigne : la section « Règles de tenue » du gabarit `GLOSSARY.md`, `docs/methode/decisions.md` (§ « GLOSSARY.md » et § « Une décision qui en renverse une autre »), la carte de l'architecte (ses décisions).
- La relecture : `D1` (revue de ticket et relecture, mot pour mot), `U1`, `M4`.

## Preuves

`skills/monorepo/socle-monorepo/references/scripts/verify/glossaire.test.mjs` : la frontière (préambule, « Règles de tenue », commentaires HTML), les renvois et les marqueurs (entiers, sans casse, CRLF), le message, le gabarit posé qui passe, la dette gelée une fois puis élaguée, et l'entrée gelée touchée par une PR refusée sous `--base`. `scripts/socle-pose-passe-son-gate.test.mjs` joue `check:contexte` sur un socle posé, gate du glossaire compris.

## Comments
