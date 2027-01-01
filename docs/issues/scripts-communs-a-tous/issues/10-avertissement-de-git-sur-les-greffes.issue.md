# `sujet.sh clore` ne fait plus afficher l'avertissement de git sur les greffes

Status: ready-for-agent
Type: défaut
Modèle: sonnet — deux lignes de shell et un banc.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/sujet/scripts/sujet.sh`, `skills/chaine/sujet/scripts/sujet-clore.test.mjs`, `skills/chaine/tickets/scripts/empreintes.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md).

## Le défaut

`clore` exporte `GIT_GRAFT_FILE=/dev/null` (`sujet.sh`, l. 1919). Dès que cette variable est posée, chaque commande git qui lit des commits écrit huit lignes `hint: Support for <GIT_DIR>/info/grafts is deprecated…`. Rejoué sur le dépôt jouet, avec git 2.43.0 : un `clore` réussi en affiche 80, et sa ligne de résultat s'y perd.

**La variable doit rester.** Une greffe est un fichier local, `.git/info/grafts`, qui change les parents qu'un commit semble avoir. Sans la variable, une greffe peut faire passer pour livré un sujet qui ne l'est pas, et `clore` supprimerait sa branche.

## Décisions

1. **La variable ne change pas**, et le réglage `advice.graftFileDeprecated=false` s'y ajoute. Essayé : l'avertissement disparaît, et la greffe reste écartée.
2. **Le réglage passe par `GIT_CONFIG_COUNT`, à la suite des entrées déjà posées**, comme `regler_git` de `lot.sh`. Raison : l'environnement peut déjà porter un jeton, un proxy ou une réécriture d'URL.
3. **Écartés :**
   - `git config` : il écrirait dans le dépôt de la personne ;
   - une variable vide, ou un chemin qui n'existe pas : git se tait aussi, mais rien ne documente cette conduite ;
   - masquer la sortie d'erreur : de vraies erreurs s'y perdraient.
4. **`double-relecture.mjs` ne change pas.** Il pose la même variable (l. 707), mais sur les seules lectures du dépôt réel, dont la sortie d'erreur est ignorée ou dont la commande n'avertit pas : rien ne s'affiche.
5. **La version** : la corrective suivante de `main`, avec sa note.

## Surfaces

Toutes dans `sujet-clore.test.mjs`.

| Surface | Preuve |
| --- | --- |
| `clore` réussi : aucune ligne `hint:` | « clore supprime le sujet livré : … », une assertion de plus |
| Une greffe locale ne fait toujours pas supprimer un sujet non livré | « une greffe locale (.git/info/grafts) ne fait pas supprimer un sujet non livré : refus en 4 », inchangé |
| Une entrée `GIT_CONFIG_*` déjà posée reste lue | test neuf : un réglage posé avant l'appel, et visible d'un hook `pre-push` |

## Vérification

L'assertion sur `hint:` échoue sur le code d'avant. Retirer `GIT_GRAFT_FILE` fait échouer le test de la greffe. Puis `node scripts/empreintes-des-scripts.mjs` après la montée de version.

## Hors périmètre

- Toute autre commande de `sujet.sh` : la variable n'est posée que dans `clore`.

## Comments

- 2027-01-01 — Relu seul avant le code : aucun bloquant (0 écarté, 0 doute) — maj-skills:axe-de-relecture, Sonnet
