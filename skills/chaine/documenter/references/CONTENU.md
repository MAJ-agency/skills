# Ce que contient le skill `documenter`, et pourquoi

Cas vécu dans un premier projet : une même règle métier, redite dans des specs, des tickets, le glossaire et des cartes, divergeait à chaque décision ; les relectures de documentation enchaînaient les tours sur des redites et des citations périmées. La décision du produit : une information à un seul endroit, partout ailleurs une citation, tenue par une fiche du projet et un skill commun à tous les projets.

## `SKILL.md`

Une entrée unique, en mots libres (`/maj-skills:documenter <ce que je veux écrire>`), pour toute documentation : le produit l'appelle lui-même, une session le charge avant d'écrire, un sous-agent rédacteur le charge sur la consigne de son message. Le skill se lance de lui-même (pas de `disable-model-invocation`), pour que les trois puissent l'appeler.

Sept étapes obligatoires : lire la fiche du projet ; classer la demande d'après sa table (une ligne qui dit ce qui va être écrit et où) ; passer par ce qui fait autorité pour chaque type (le skill `tickets` pour une spec ou un ticket, `docs/methode/decisions.md` pour une ADR, la fiche et `GLOSSARY.md` pour le glossaire, `docs/questions-ouvertes.md`, les gabarits de carte) ; les trois questions, information par information, recherches réellement jouées ; la procédure « quand une décision change » ; les contrôles ; les recherches écrites dans le message de commit, que la relecture lit.

Une section « Règle métier » ajoute les gestes propres à une règle : le gabarit de règle du skill `tickets`, son en-tête selon le pivot des règles que lit le skill `criticite` (la clé `regles.schema` du contrat, sinon l'index Anchorpost), `candidate` à la naissance, la recherche de chaque spec, ticket et carte qui la citent, le skill `criticite` à toute création et tout changement d'énoncé, la décision dans la carte.

**Le skill cite la fiche, il ne la recopie jamais** : les règles sont au projet, qui les adapte à sa structure ; le skill n'en porte que l'ordre. Une différence de convention se garde dans la fiche du projet, jamais dans le plugin.

## Où vit la fiche

Le gabarit est `references/documentation.md` de ce skill ; `socle-monorepo` pose la fiche qui en est tirée (`skills/monorepo/socle-monorepo/references/racine/.claude/rules/documentation.md` → `.claude/rules/documentation.md` du projet), chargée par chemin, avec le hook et le contrôle ; `architecte` § 8 les pose dans un dépôt existant. La relecture d'une PR la lit sur la base (critère « Redite » des axes de documentation de `relecture` et de `revue-de-ticket`).

## `documentation.md` — le gabarit de la fiche

La source unique de la fiche `.claude/rules/documentation.md` de tout dépôt : ses sections communes (la loi, quelle information va où, comment citer, les trois questions, quand une décision change, le glossaire, ce qu'on ne fait jamais, les contrôles, ce qui la fait tenir), et des marques `{{…}}` explicites pour ce qui dépend du dépôt : les `paths:`, la colonne « Son seul endroit » de la table, la ligne « Fichiers de règle », la ligne « Hors du contrôle des redites », la nomenclature, les dossiers des recherches, les commandes de contrôle. La fiche que pose `socle-monorepo` en est tirée, chaque marque remplie pour l'arborescence du socle ; `scripts/documenter.test.mjs` tient la parité (mêmes sections, même texte hors des marques). La ligne « Interdit dans une entrée » porte la liste fermée du gate `glossaire` qu'a remplacé le contrôle : un dépôt qui la change change ce que le contrôle refuse.

## `scripts/agent/` — le hook `garde-documentation`

Hook `PreToolUse` sur `Write`, `Edit`, `MultiEdit` et `NotebookEdit`, posé sous `scripts/agent/` et branché dans `.claude/settings.json` (`"timeout": 30`, `"onFailure": "block"`) : il refuse d'écrire un fichier des `paths:` de la fiche, lus dans son en-tête à chaque appel, tant que la transcription de la session (ou, pour un sous-agent, `agent_transcript_path`, sinon `<dossier>/<session_id>/subagents/agent-<agent_id>.jsonl`) ne porte pas un appel de l'outil `Skill` à `maj-skills:documenter` ou à `documenter` (le nom d'un skill local). Fiche absente ou sans `paths:` : il laisse passer ; dans un dépôt qui a sa fiche, une entrée ou une transcription illisible, un module cassé, une erreur refusent. Né dans le premier projet, où le skill était obligatoire sur le papier et sauté dans les faits.

## `scripts/verify/` — le contrôle `documentation`

Il remplace le gate `glossaire` de `socle-monorepo` et en reprend tout : la frontière (préambule, « Règles de tenue », commentaires HTML), les renvois (types de la nomenclature, `A-<n>`, `P-<n>`), la dette `glossaire-dette.json` telle quelle (`--geler` une fois, `--elaguer`, `--base` en CI). Les mots interdits ne sont plus une liste du script : ils se lisent dans la fiche ; ligne ou section absente, le contrôle échoue. Il y ajoute la redite : aucune suite de 12 mots du corps d'un fichier de règle (la ligne « Fichiers de règle » de la fiche) dans un autre document des `paths:`, hors de ce que la ligne « Hors du contrôle des redites » écarte (les sources brutes, les gabarits) ; les mots se comparent normalisés, un passage entre « » ou en commentaire HTML de la règle n'en fait pas partie. Les redites se nettoient ; celles qu'une consolidation laisse, sur décision du produit, se gèlent une fois avec le glossaire (clé `redites`, un nombre par couple `<document>#<fichier de la règle>`, stable quand les lignes bougent) : une redite de plus est refusée, une redite gelée qu'une PR touche n'est plus couverte (`--base`), `--elaguer` abaisse les nombres.

## `consolidation.md` — la mise en conformité d'un dépôt existant

La procédure que le premier projet a jouée une fois pour toute sa documentation, rendue générique : gel ou prévenance, une branche `docs/consolidation-<date>` tenue par l'architecte seul, zone par zone avec un commit « (état brut) » pour une documentation encore sur une branche non fusionnée, les huit catégories d'écart, le message de commit (catégories, identifiants, « Recherches jouées : », index régénérés), puis le contrôle complet, les index et le pré-contrôle avant la PR. `architecte` § 8 y renvoie après la repose de la documentation.
