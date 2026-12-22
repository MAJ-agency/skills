# Une session ne pousse pas sans ses hooks git

État : constat du 2026-12-20 sur un projet posé par les socles ; pas encore validée par le produit.

## Le problème

Une session pousse sans qu'aucun hook git ne tourne, sans un mot. La CI découvre ensuite ce que le hook pre-push aurait refusé, une CI plus tard.

## Faits établis

1. Husky 9 (`^9.1.7`, `skills/monorepo/socle-monorepo/references/racine/package.json`, script `prepare: husky`) pose `core.hooksPath=.husky/_` dans la configuration locale du dépôt et crée le dossier `.husky/_`, que son propre `.gitignore` exclut de git. Seul `pnpm install` (le script `prepare`) le crée ; un clone neuf ne l'a pas.
2. git ignore un `core.hooksPath` qui vise un dossier absent : il ne lance aucun hook et n'écrit rien.
3. Le hook de démarrage de session posé par `socle-chaine-de-production` (`skills/chaine/socle-chaine-de-production/references/agent/demarrage.mjs`, `planDemarrage`) ne lance l'étape `install` que si `node_modules` manque ou si le lockfile est plus récent que `node_modules/.modules.yaml`. Un `node_modules` déjà là (conteneur réutilisé, installation par le script de l'environnement avec `--ignore-scripts`, dossier `.husky/_` effacé) laisse `.husky/_` absent : la session démarre sans hooks git.
4. La garde avant commande (`skills/chaine/socle-chaine-de-production/references/agent/regles.mjs`, `decisionCommande`, appelée par `garde-commandes.mjs`) refuse toute façon de sauter les hooks git par la commande (`RAISON_HOOKS_GIT`), mais ne lit jamais l'état des hooks du dépôt : un `git push` sans hooks actifs passe.

## Ce qui change, vu par le produit

- Une session qui démarre dans un dépôt où les hooks git posés ne sont pas actifs les réinstalle, même si `node_modules` est là, et le dit en une ligne.
- Une session qui veut pousser alors qu'ils ne sont toujours pas actifs est arrêtée, avec la commande qui les réinstalle.

## Règles

1. **Le démarrage réinstalle les hooks git.** Le hook de démarrage de session posé dans un projet lance `pnpm exec husky` (le gestionnaire de hooks que le socle pose) quand les hooks posés ne sont pas actifs, au sens de la décision 1, quel que soit l'état de `node_modules`. Idempotent : sur un dépôt dont les hooks sont actifs, aucune action. Un échec s'affiche avec la commande à lancer, comme les autres étapes, et ne bloque pas la session.
2. **La garde refuse le push sans hooks.** Le hook agent avant commande refuse `git push`, sous toutes les formes qu'il lit déjà comme un push, quand les hooks posés ne sont pas actifs, ou quand l'état des hooks ne se lit pas (décision 3) ; son message nomme le dossier manquant et la commande de correction (`pnpm exec husky`, puis repousser).

## Décisions de conception

1. **« Les hooks posés ne sont pas actifs »** : le dépôt versionne `.husky/` et, au choix, `git config core.hooksPath` vise un dossier absent (relatif à la racine du dépôt), ou n'est pas posé du tout. Le second cas (clone neuf, installation sans scripts) a la même cause et la même correction ; il est compris. Un dépôt sans `.husky/` n'est jamais concerné.
2. **Lecture pure, actions à part.** Le jugement est une fonction pure de `regles.mjs` (l'état lu en entrée : la valeur de `core.hooksPath`, l'existence du dossier, celle de `.husky/`), testée dans `regles.test.mjs` ; `demarrage.mjs` et `garde-commandes.mjs` lisent l'état et l'appellent, comme `branchesARelire`.
3. **Une lecture en échec refuse le push.** `git config` qui ne répond pas, ou un état illisible : la garde refuse le push, sa raison dit que l'état des hooks ne se lit pas et quoi vérifier. Un push dont git ne sait pas lire les hooks n'est pas contrôlé. Le démarrage, lui, ne fait rien de plus sur un état illisible : il signale seulement les hooks qu'il a pu juger absents.
4. **L'état lu est celui du dépôt du projet** (la racine de `entree.mjs`), quelle que soit la destination du push.
5. **Les pushs de la file de fusion** (`passer.sh`, `boucle.sh`) ne passent pas par la garde de commandes, qui lit la ligne de commande de la session : ils ne changent pas.

## Hors périmètre

- Les projets déjà posés : chacun reçoit la correction par son propre ticket, qui repose les fichiers du socle concernés ; aucune recopie forcée.
- Un autre gestionnaire de hooks que Husky : le socle n'en pose pas d'autre.

## Tickets

- [`issues/1-reinstaller-les-hooks-git-et-refuser-le-push-sans-eux.issue.md`](issues/1-reinstaller-les-hooks-git-et-refuser-le-push-sans-eux.issue.md)
