# Ce que contient le skill `documenter`, et pourquoi

Cas vécu dans un premier projet : une même règle métier, redite dans des specs, des tickets, le glossaire et des cartes, divergeait à chaque décision ; les relectures de documentation enchaînaient les tours sur des redites et des citations périmées. La décision du produit : une information à un seul endroit, partout ailleurs une citation, tenue par une fiche du projet et un skill commun à tous les projets.

## `SKILL.md`

Une entrée unique, en mots libres (`/maj-skills:documenter <ce que je veux écrire>`), pour toute documentation : le produit l'appelle lui-même, une session le charge avant d'écrire, un sous-agent rédacteur le charge sur la consigne de son message. Le skill se lance de lui-même (pas de `disable-model-invocation`), pour que les trois puissent l'appeler.

Sept étapes obligatoires : lire la fiche du projet ; classer la demande d'après sa table (une ligne qui dit ce qui va être écrit et où) ; passer par ce qui fait autorité pour chaque type (le skill `tickets` pour une spec ou un ticket, `docs/methode/decisions.md` pour une ADR, la fiche et `GLOSSARY.md` pour le glossaire, `docs/questions-ouvertes.md`, les gabarits de carte) ; les trois questions, information par information, recherches réellement jouées ; la procédure « quand une décision change » ; les contrôles ; les recherches écrites dans le message de commit, que la relecture lit.

Une section « Règle métier » ajoute les gestes propres à une règle : le gabarit de règle du skill `tickets`, son en-tête selon le pivot des règles que lit le skill `criticite` (la clé `regles.schema` du contrat, sinon l'index Anchorpost), `candidate` à la naissance, la recherche de chaque spec, ticket et carte qui la citent, le skill `criticite` à toute création et tout changement d'énoncé, la décision dans la carte.

**Le skill cite la fiche, il ne la recopie jamais** : les règles sont au projet, qui les adapte à sa structure ; le skill n'en porte que l'ordre. Une différence de convention se garde dans la fiche du projet, jamais dans le plugin.

## Où vit la fiche

Le gabarit est posé par `socle-monorepo` : `skills/monorepo/socle-monorepo/references/racine/.claude/rules/documentation.md` → `.claude/rules/documentation.md` du projet, chargé par chemin. La relecture d'une PR la lit sur la base (critère « Redite » des axes de documentation de `relecture` et de `revue-de-ticket`).
