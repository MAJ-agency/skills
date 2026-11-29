# La fiche `.claude/rules/anchorpost.md` posée telle quelle passe le gate `references-agent`

Status: resolved
Type: task
Modèle: sonnet — quatre lignes d'une fiche à récrire, un banc à ajouter.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/anchorpost/references/rules/anchorpost.md`, un banc sous `scripts/` (nouveau, ou `scripts/socle-pose-passe-son-gate.test.mjs`), `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md` (touchés aussi par les tickets versions 1 et CI 1 : le second livré se remet à jour avec `main`, A-3)

Programme : [`../../../programmes/socles-a-jour.programme.md`](../../../programmes/socles-a-jour.programme.md) (A-30). Spec : [`../socles-a-jour-versions.spec.md`](../socles-a-jour-versions.spec.md) (règle 4 : un projet neuf posé par les skills passe ses contrôles). Part de `main`.

## Le besoin

Constaté le 2026-11-29 sur `atalian-offer-generator` (ticket SPEC_ALL_SOC-1.14 de ce projet, PR #12) : la fiche que pose le skill `anchorpost` (8.10.6) cite entre accents graves des chemins et des identifiants que le projet n'a pas forcément, et le gate `references-agent` du socle (`check:contexte`, `skills/monorepo/socle-monorepo/references/scripts/verify/references-agent.mjs`) les refuse ; sa dette n'accepte aucune entrée nouvelle. Une pose verbatim échoue donc au pre-push. Lignes relevées dans `skills/chaine/anchorpost/references/rules/anchorpost.md` :

- l. 13 : l'exemple d'identifiant de ticket `SPEC_FNSMR_PAY-3.02` ; seul lui est lu (nature ticket, `scripts/docs/identifiants.mjs`, `TICKET`) : ses voisins `RULE_ALL_LIC-3`, `ADR_ALL_ARC-11`, `REQ_ALL_LIC-7` restent ;
- l. 15 : `anchorpost/identifiers-resolutions.json` (fichier optionnel) ;
- l. 49 : `scripts/verify/preuves.mjs` (posé par `socle-tests`, absent d'un projet qui ne l'a pas posé) ;
- l. 60 : `anchorpost/epics-assignments.json` (fichier optionnel).

Les autres chemins de la fiche existent dans un projet posé (relu par un agent neuf le 2026-11-29).

**Quand le ticket est fait :**

1. Les quatre lignes changent ainsi (A-30), et elles seules ; les autres exemples de la fiche restent tels quels. Le gate lit un ticket `SPEC_….NN` sur toute la ligne hors bloc de code, accents graves ou non (`skills/monorepo/socle-monorepo/references/scripts/verify/references-agent-regles.mjs` l. 163-165, `scripts/docs/identifiants.mjs` l. 150-155), et un chemin entre accents graves dont la racine est suivie par git :
   - l. 13 : `SPEC_FNSMR_PAY-3.02` devient le gabarit `SPEC_<CTX>_<TRI>-<n>.<NN>` ;
   - l. 15 et l. 60 : le fichier optionnel est nommé avec la condition de son existence (« s'il existe »), sans accents graves ;
   - l. 49 : le chemin devient « le script de preuves posé par `socle-tests` » (nom du skill entre accents, pas le chemin).
2. Le banc : `scripts/socle-pose-passe-son-gate.test.mjs` étendu, avec une option Anchorpost dans `poserLaChaineSeule` (`scripts/pose-du-socle.mjs` l. 161 ; mettre à jour le commentaire l. 153-154, « sans Anchorpost »). L'option pose ce que disent les étapes 3 à 5 de `skills/chaine/anchorpost/SKILL.md` : `anchorpost/manifest.json` (depuis `references/manifest.json` substitué), un bouchon `anchorpost/anchorpost.json` (la CLI n'est pas installée dans le banc), `scripts/verify/anchorpost.mjs`, la fiche en `.claude/rules/anchorpost.md`, le fragment de routage sous `<!-- socle:routing -->` et `admin.md` ajouté à `docs/agents/chaine-admin.md`. Le gate y est vert après le gel des seules `GELEES_ATTENDUES` (l. 20-30), sans aucune entrée venue de `.claude/rules/anchorpost.md` ; avant la correction de la fiche, le `deepEqual` (l. 97) rougit sur ses entrées : la PR le montre.
3. Le gate n'est pas assoupli : ni entrée de dette, ni exclusion de la fiche par la regex `CONVENTION` (`references-agent.mjs` l. 77).
4. Plugin : version patch suivante de `main` à la livraison, avec sa note dans `NOTES-DE-VERSION.md` (ce qu'un projet qui a adapté sa fiche à la main peut faire : reposer la fiche).

## Comments

- 2026-11-29 — fait (plugin 8.11.1). Décisions par défaut : l'option s'appelle `{ anchorpost }` de `poserLaChaineSeule`, le banc en joue deux poses (sans et avec) ; le manifeste posé y porte des valeurs fictives (« Un dépôt jouet. », « La MOA », « L'équipe ») ; l'index `anchorpost/anchorpost.json` est un bouchon `{ schema: "3", rules: [] }`. Avant la correction de la fiche, le banc rougissait sur les quatre entrées attendues (`SPEC_FNSMR_PAY-3.02`, `epics-assignments.json`, `identifiers-resolutions.json`, `scripts/verify/preuves.mjs`) ; après, vert avec les seules `GELEES_ATTENDUES`. Aucune entrée de dette, aucune exclusion par `CONVENTION`.
