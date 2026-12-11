# `documenter` complet : gabarit de fiche, hook de garde, contrôle, procédure de nettoyage, branchements

Status: ready-for-agent
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Modèle: opus
Fichiers chauds: `skills/chaine/documenter/`, `skills/monorepo/socle-monorepo/references/`, `skills/chaine/socle-chaine-de-production/references/`, `skills/chaine/architecte/SKILL.md`, `skills/chaine/revue-de-ticket/references/`, `skills/chaine/relecture/references/`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `README.md`

Spec : [`../documenter.spec.md`](../documenter.spec.md).

## Contexte

Le travail se fait **sur la branche `feat/documenter` de la PR #299**, qui est reprise, pas refaite. Elle est en conflit avec `main` sur la version et la note de version seulement : fusionner `origin/main` dans la branche (jamais de rebase), puis monter la version au numéro libre suivant de `main` au moment du push.

Le modèle est le premier projet, déjà équipé de tout ce qui suit ; la session reçoit son accès dans son prompt. Rien de ce dépôt n'est recopié tel quel : ni son nom, ni ses identifiants de spec, de règle ou de décision, ni ses données. Les exemples sont inventés (`RULE_NORD_LIC-4`, `SPEC_ALL_SOC-1`).

## À livrer

1. **Le skill `skills/chaine/documenter/SKILL.md`**, aligné sur la procédure du modèle. Il ne recopie aucune règle : il exige de lire en entier la fiche `.claude/rules/documentation.md` du dépôt, de répondre à ses trois questions information par information, avec les recherches réellement jouées, puis de faire ses contrôles avant le commit. Ce qui, dans la version de la #299, recopie une règle de la fiche, part dans le gabarit de fiche.
2. **Le gabarit de fiche `skills/chaine/documenter/references/documentation.md`**, depuis la fiche du modèle, en-tête `paths:` compris, au plus 200 lignes. Sections communes à tous les dépôts : la loi ; quelle information va où ; comment citer ; avant d'écrire, les trois questions ; quand une décision change, en renverse ou en amende une autre ; le glossaire ; ce qu'on ne fait jamais ; contrôles avant le commit ; ce qui la fait tenir. La table « quelle information va où », les chemins de `paths:` et les commandes de contrôle portent des marques `{{…}}` explicites, à remplir par chaque dépôt. La fiche que pose `socle-monorepo` est tirée de ce gabarit, remplie pour l'arborescence du socle : une seule source.
3. **Le hook de garde et le contrôle**, gabarits à recopier sous `skills/chaine/documenter/references/scripts/` :
   - `agent/garde-documentation.mjs`, `agent/garde-documentation-regles.mjs` et leur test : refusent d'écrire un fichier des `paths:` de la fiche, lus dans son en-tête, tant que la session n'a pas chargé le skill par l'outil Skill. Le skill est reconnu sous son nom de plugin `maj-skills:documenter` **et** sous le nom local `documenter`. Le branchement dans `.claude/settings.json` est donné.
   - `verify/documentation.mjs`, `verify/documentation-regles.mjs` et leur test : le glossaire (les mots interdits, lus dans la ligne « Interdit dans une entrée » de la fiche) et les énoncés de règle recopiés hors du fichier de la règle.
   - Les tests tournent dans `npm test` du dépôt et passent.
4. **La procédure de nettoyage `skills/chaine/documenter/references/consolidation.md`**, générique, pour la mise en conformité de toute la documentation d'un dépôt existant : demander au produit gel et suspension de la relecture, sinon prévenir les conducteurs des branches qui touchent la documentation ; une branche `docs/consolidation-<date>` tenue par l'architecte seul ; zone par zone (glossaire, ADR, chaque feature, `docs/agents/`, index, `CLAUDE.md`), un commit « (état brut) » puis un commit de nettoyage quand la documentation vit encore sur une branche non fusionnée, un commit poussé par zone ; les huit catégories (décision à deux endroits, phrase périmée, énoncé de règle recopié, glossaire, règle ou ADR rendue fausse, outil retiré encore cité, décision orale hors du dépôt, tables des specs) ; le message de commit (catégories et identifiants, « Recherches jouées : » et les commandes `grep` lancées, index régénérés) ; avant la PR, le contrôle complet, les index, le pré-contrôle.
5. **Les branchements** :
   - `socle-monorepo` et `socle-chaine-de-production` posent la fiche, le hook (branché dans `.claude/settings.json`) et le contrôle (dans la commande de contrôle du dépôt) dans un dépôt neuf ; le socle posé passe son propre gate (`scripts/socle-pose-passe-son-gate.test.mjs`) ;
   - `architecte`, § « La repose d'un dépôt », les pose dans un dépôt existant, et renvoie à `consolidation.md` pour le nettoyage qui suit ;
   - `revue-de-ticket` (axe Documentation) et les prompts de relecture citent la fiche du dépôt.
6. **La version** montée, `NOTES-DE-VERSION.md`, le README (tableau, arbre), `CONTENU.md` des skills touchés.

## Preuves attendues

- Les tests du hook et du contrôle (gabarits), verts : skill chargé sous l'un ou l'autre nom, skill absent, fichier hors `paths:`, fiche absente ; glossaire propre, entrée fautive, énoncé recopié, citation acceptée.
- `scripts/documenter.test.mjs` étendu : gabarit et marques `{{…}}`, sections, `paths:`, budget ; le skill ne recopie aucune règle ; branchements des socles et de `architecte`.
- `npm test` complet ; `node scripts/attribution.mjs` sans trouvaille.

## Comments
