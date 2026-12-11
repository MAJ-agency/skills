# `documenter` complet : gabarit de fiche, hook de garde, contrôle, procédure de nettoyage, branchements

Status: en cours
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
2. **Le gabarit de fiche `skills/chaine/documenter/references/documentation.md`**, depuis la fiche du modèle, en-tête `paths:` compris, au plus 200 lignes. Le skill tient aussi sous 200 lignes. Sections communes à tous les dépôts : la loi ; quelle information va où ; comment citer ; avant d'écrire, les trois questions ; quand une décision change, en renverse ou en amende une autre ; le glossaire ; ce qu'on ne fait jamais ; contrôles avant le commit ; ce qui la fait tenir. La table « quelle information va où », les chemins de `paths:` et les commandes de contrôle portent des marques `{{…}}` explicites, à remplir par chaque dépôt. La fiche que pose `socle-monorepo` est tirée de ce gabarit, remplie pour l'arborescence du socle : une seule source.
3. **Le hook de garde et le contrôle**, gabarits à recopier sous `skills/chaine/documenter/references/scripts/` :
   - `agent/garde-documentation.mjs`, `agent/garde-documentation-regles.mjs` et leur test. Hook `PreToolUse` sur `Write`, `Edit`, `MultiEdit` et `NotebookEdit` : il refuse d'écrire un fichier des `paths:` de la fiche, lus dans son en-tête à chaque appel, tant que la session n'a pas chargé le skill. « Chargé » : la transcription JSONL de la session (`transcript_path`, `agent_transcript_path`, et pour un sous-agent qui ne la donne pas, `<dossier>/<session_id>/subagents/agent-<agent_id>.jsonl`) porte un `tool_use` de l'outil `Skill` dont `input.skill` vaut `maj-skills:documenter` **ou** `documenter` (le nom local, pour un dépôt qui a encore un skill local) ; tout autre skill ne compte pas. Fichier hors `paths:`, fiche absente ou sans `paths:` : le hook laisse passer. Le branchement dans `.claude/settings.json` est donné.
   - `verify/documentation.mjs`, `verify/documentation-regles.mjs` et leur test. (a) Glossaire : une entrée ne porte ni identifiant `RULE_`, `ADR_`, `SPEC_`, ni décision `P-<n>` ou `A-<n>`, ni mot interdit ; les mots interdits se lisent entre « » sur la ligne « Interdit dans une entrée » de la section « Le glossaire » de la fiche, jamais recopiés dans le script ; ligne ou section absente : le contrôle échoue. (b) Redite : aucune suite d'au moins 12 mots consécutifs (comparaison sur les mots normalisés : casse, ponctuation, espaces) du corps d'un fichier de règle n'apparaît dans un autre document des `paths:` ; une suite plus courte, ou une citation par identifiant, passe. Le chemin des fichiers de règle est une marque `{{…}}` de la fiche.
   - **Ce contrôle remplace le contrôle `glossaire.mjs` de `socle-monorepo`** (`glossaire-regles.mjs`, son test) : ses mots interdits passent dans la fiche, sa dette `glossaire-dette.json` est reprise telle quelle par le nouveau contrôle (une entrée en dette passe, une dette qui n'existe plus est signalée, comme aujourd'hui), et chaque cas de son test garde un équivalent.
   - Les tests tournent dans `npm test` du dépôt et passent.
4. **La procédure de nettoyage `skills/chaine/documenter/references/consolidation.md`**, générique, pour la mise en conformité de toute la documentation d'un dépôt existant : demander au produit gel et suspension de la relecture, sinon prévenir les conducteurs des branches qui touchent la documentation ; une branche `docs/consolidation-<date>` tenue par l'architecte seul ; zone par zone (glossaire, ADR, chaque feature, `docs/agents/`, index, `CLAUDE.md`), un commit « (état brut) » puis un commit de nettoyage quand la documentation vit encore sur une branche non fusionnée, un commit poussé par zone ; les huit catégories (décision à deux endroits, phrase périmée, énoncé de règle recopié, glossaire, règle ou ADR rendue fausse, outil retiré encore cité, décision orale hors du dépôt, tables des specs) ; le message de commit (catégories et identifiants, « Recherches jouées : » et les commandes `grep` lancées, index régénérés) ; avant la PR, le contrôle complet, les index, le pré-contrôle.
5. **Les branchements** :
   - `socle-monorepo` et `socle-chaine-de-production` posent la fiche, le hook (branché dans `.claude/settings.json`) et le contrôle (dans la commande de contrôle du dépôt) dans un dépôt neuf ; le socle posé passe son propre gate (`scripts/socle-pose-passe-son-gate.test.mjs`) ;
   - `architecte` les pose dans un dépôt existant : un paragraphe « La repose de la documentation » à la fin du § 8 (« La repose d'un dépôt au régime 8 »), indépendant du régime, qui renvoie à `consolidation.md` pour le nettoyage qui suit ;
   - `revue-de-ticket` (axe Documentation) et les prompts de relecture citent la fiche du dépôt.
6. **La version** montée, `NOTES-DE-VERSION.md`, le README (tableau, arbre), `CONTENU.md` des skills touchés.

## Preuves attendues

- Test du hook (gabarit) : skill chargé sous `maj-skills:documenter`, sous `documenter`, un autre skill chargé, aucun skill, sous-agent sans `agent_transcript_path`, fichier hors `paths:`, fiche absente, chacun des quatre outils.
- Test du contrôle (gabarit) : glossaire propre, entrée avec identifiant, avec décision, avec mot interdit, ligne « Interdit » absente ; redite de 12 mots acceptée nulle part, suite de 11 mots acceptée, redite à la ponctuation près refusée, citation `RULE_…#cas` acceptée ; dette reprise ; chaque cas de l'ancien `glossaire.test.mjs`.
- `scripts/documenter.test.mjs` étendu :
  - gabarit : sections, `paths:`, marques `{{…}}`, budget ; skill sous 200 lignes et sans règle recopiée ;
  - parité : la fiche posée par `socle-monorepo` a les sections du gabarit, aucune section en plus, et chaque marque du gabarit y est remplie ou gardée ;
  - `consolidation.md` : les huit catégories, « (état brut) », « Recherches jouées : », la branche `docs/consolidation-<date>` ;
  - branchements : `socle-monorepo` et `socle-chaine-de-production` (fiche, hook dans `settings.json`, contrôle), `architecte` § 8, `revue-de-ticket` axe Documentation et les prompts de `relecture` qui citent la fiche.
- `scripts/socle-pose-passe-son-gate.test.mjs` : le socle posé, hook branché, passe son gate `settings-json` et sa commande de contrôle.
- `npm test` complet ; `node scripts/attribution.mjs` sans trouvaille.

## Comments

- 2026-12-11, session du ticket — choix non tranchés par le ticket, décidés prudemment :
  - **Marques du gabarit** : au-delà de la table, des `paths:` et des commandes, trois lignes en marques aussi, parce que le contrôle les lit : « Fichiers de règle : `{{…}}` » (le chemin des fichiers de règle que le ticket demande en marque), « Hors du contrôle des redites : {{…}} » (les sources brutes et les gabarits, qui reprennent un texte sans le redire ; sans elle, le gabarit de règle du skill `tickets` et une source brute citée par une règle seraient refusés), et la nomenclature, le dossier des sources brutes, les dossiers des recherches. La parité est tenue par le texte : la fiche du socle est le gabarit, chaque marque remplie, aux blancs et à l'alignement des tables près (le projet la passe à Prettier).
  - **Le contrôle garde tout du gate `glossaire`**, pas seulement ce que le ticket nomme : la frontière (préambule, « Règles de tenue », commentaires HTML, lignes de tableau), les six types de la nomenclature (le gate en lisait la liste dans `identifiants.mjs` ; le contrôle la porte, pour se poser sans lui), `--geler`, `--elaguer` et `--base`, la sortie 2. Sinon un cas de l'ancien banc perdait son équivalent.
  - **Les redites ne se gèlent pas** : la dette reprise est celle du glossaire seul. Un dépôt existant passe par la consolidation avant d'ajouter le contrôle à sa commande de contrôle (dit dans le skill, l'architecte § 8 et la consolidation).
  - **Le hook laisse passer sans fiche, ou sans `paths:` lisibles** (le ticket le dit), là où le modèle refusait sur la racine du projet ; il refuse toujours une entrée ou une transcription illisible, et un module cassé.
  - **Le hook est posé par `socle-monorepo`** (son `.claude/settings.json` le branche, ses scripts vont sous `scripts/agent/`), pour qu'un dépôt sans la chaîne l'ait aussi ; `socle-chaine-de-production` (étape 4 ter) vérifie qu'il est là après la fusion de son fragment de hooks, ou le pose sur une racine d'avant 9.49.0.
  - **Version** : 9.49.0, le numéro libre suivant de `main` (9.48.0).
