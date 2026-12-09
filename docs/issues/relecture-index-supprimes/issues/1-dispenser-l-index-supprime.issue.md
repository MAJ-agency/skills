# Dispenser l'index que la PR supprime

Status: Fait (plugin 9.41.1)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/scripts/gestes.sh` (`diff_relu`, `empreinte`), `scripts/relecture.test.mjs`, `skills/chaine/relecture/SKILL.md`, `skills/chaine/relecture/references/gestes.md`, `skills/chaine/relecture/references/cas-limites.md`, `skills/chaine/relecture/references/verdict.md`, `skills/chaine/relecture/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../relecture-index-supprimes.spec.md`](../relecture-index-supprimes.spec.md).

## Ce qui est fait

- `diff_relu` écrit `index-supprimes.txt` : les fichiers de statut `D` dans `origin/<base>...HEAD` que la base déclare index à commande par un chemin littéral, hors de `dispenses.txt` et hors de la liste des index. Ils sortent des zones passées à `diff-revue.sh` et d'`a-relire.txt`.
- Le geste les nomme : « index générés supprimés par la PR, hors du diff relu : <n> », puis les fichiers. L'empreinte de `C1` compte la liste.
- `verdict.md` : « Hors du diff relu » les nomme, « index généré supprimé ».

## Preuves

`scripts/relecture.test.mjs`, test « un index à commande que la base déclare et que la PR supprime sort du diff relu… » :

1. Supprimé et retiré de la liste : dans `index-supprimes.txt`, ni attendu ni relu, nommé à la sortie du geste. Sans le correctif, le test échoue.
2. Modifié et retiré de la liste : relu, rien de dispensé.
3. Créé et ajouté à la liste par la PR : relu, non dispensé.

## Comments
