# Le démarrage réinstalle les hooks git absents, la garde refuse le push sans eux

Status: Fait — PR MAJ-agency/skills#342
Type: task
Modèle: sonnet — deux fonctions pures sous banc, deux appels dans des hooks existants ; les décisions sont prises dans la spec.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs`, `regles.test.mjs`, `demarrage.mjs`, `garde-commandes.mjs`, `garde-commandes.test.mjs` (même dossier), `skills/chaine/socle-chaine-de-production/references/CONTENU.md`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../hooks-git-absents.spec.md`](../hooks-git-absents.spec.md) (faits 1 à 4, règles 1 et 2, décisions 1 à 5). Part de `main`.

## Le besoin

La spec, § « Le problème » et « Faits établis ».

## Quand le ticket est fait

1. **Le jugement.** `regles.mjs` exporte une fonction pure qui reçoit l'état lu (`{ huskyVersionne, hooksPath, dossierPresent }`, `hooksPath` à `null` s'il n'est pas posé, l'état entier à `null` s'il est illisible) et rend le dossier attendu quand les hooks posés ne sont pas actifs (décision 1 de la spec), `null` sinon ou sur un état illisible. La décision 3 se prend dans la garde, pas dans cette fonction : un état illisible (`null`) y refuse le push. Un chemin relatif se lit depuis la racine du dépôt.
2. **Le démarrage** (`demarrage.mjs`) : une étape `hooks-git`, active dans `ETAPES_ACTIVES`, ajoutée par `planDemarrage` après `install` quand le jugement rend un dossier ; son action est `pnpm exec husky`, sa ligne d'échec `à lancer : pnpm exec husky`. Quand `install` est au plan et réussit, elle a déjà posé les hooks (script `prepare`) : l'état se relit avant `hooks-git`, qui ne tourne que s'il manque encore. Le commentaire d'en-tête nomme l'étape.
3. **La garde** (`garde-commandes.mjs` lit l'état du dépôt du projet, `regles.mjs` décide) : tout ce que la garde lit déjà comme un `git push` (`pushs`) est refusé quand le jugement rend un dossier, ou quand l'état lu est illisible (décision 3, échec fermé : raison exportée distincte, qui dit que l'état des hooks ne se lit pas et de vérifier `git config core.hooksPath` puis de repousser). La raison du dossier absent nomme le dossier et dit : « lancer `pnpm exec husky` (ou `pnpm install`), vérifier que le dossier existe, puis repousser ». L'état se lit au plus une fois par commande (`uneFois`, comme `branchesARelire`), et seulement si la commande porte un push.
4. **Les bancs** (`regles.test.mjs`, `garde-commandes.test.mjs`, et pour `planDemarrage` celui qui le teste déjà) :
   - jugement : `.husky/_` présent → `null` ; `core.hooksPath=.husky/_` sans le dossier → `.husky/_` ; `core.hooksPath` non posé avec `.husky/` versionné → le dossier attendu ; sans `.husky/` → `null` ; état illisible → `null` (le refus est celui de la garde) ;
   - démarrage : `node_modules` présent et dossier absent → plan `['hooks-git']` ; tout prêt → plan vide ;
   - garde : `git push -u origin x`, `git -C . push origin x` refusés avec la raison quand le dossier manque, passent quand il est là ; `git status` n'appelle pas la lecture ; lecture en échec → le push est refusé avec la raison de l'état illisible ; la garde sans fonction de lecture dans son contexte (appels directs de `decisionCommande`) ne contrôle rien.
   - un essai réel, joué par la session et écrit dans la PR : dans un dépôt jouet posé par `scripts/pose-du-socle.mjs`, `rm -rf .husky/_`, puis le démarrage (le dossier revient), puis de nouveau `rm -rf .husky/_` et la garde sur `git push` (refus, message cité).
5. **La documentation** : `references/CONTENU.md` du socle de la chaîne décrit l'étape et le refus là où il décrit déjà le démarrage et la garde de commandes, et la ligne « avant commande » du fragment `references/fragments/claude-md-fusion.md` nomme le refus si elle liste les refus du push.
6. **Plugin** : version mineure suivante de `main` à la livraison, avec sa note dans `NOTES-DE-VERSION.md`, qui dit qu'un projet déjà posé reçoit la correction par son propre ticket, en reposant `scripts/agent/` (hors périmètre de la spec).

## Comments

- 2027-01-02 — Le code est dans `main` depuis le 2026-12-22 ; la ligne `Status:` n'avait pas suivi. Vu en relisant le ticket avant de le lancer.
