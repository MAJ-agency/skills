# Les lots de la relecture se découpent aussi sur la taille des fichiers entiers

Status: Fait (plugin 9.33.0)
Type: task
Modèle: opus — le découpage décide de ce que chaque axe lit : un fichier oublié serait un fichier jamais relu.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/scripts/gestes.sh` (`lots()`), `skills/chaine/relecture/SKILL.md` (étape 4), `skills/chaine/relecture/references/gestes.md`, `skills/chaine/relecture/references/cas-limites.md`, `skills/chaine/relecture/references/CONTENU.md`, `scripts/relecture.test.mjs`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/`

Spec : [`../lots-fichiers-entiers.spec.md`](../lots-fichiers-entiers.spec.md).

## Le besoin

Un axe reçoit un lot qu'il peut lire en entier : le diff du lot et les fichiers entiers que ce diff touche. Un lot de longs fichiers ne laisse plus son dernier fichier sans lecture.

## Ce qui est à faire

- `lots()` lit la taille de chaque fichier au sommet dans l'arbre à part (`git ls-tree -r -l HEAD`, le chemin cité comme l'en-tête du diff le cite). Les binaires du tour comptent 0.
- Le découpage se déclenche quand le diff passe `PLAFOND_LIGNES` (2 000) ou que la somme des fichiers entiers passe `PLAFOND_OCTETS` (200 000). Une zone tient entière sous les deux plafonds ; sinon fichier par fichier ; jamais un lot vide.
- Le message « un seul lot » dit les deux plafonds.
- Les textes du skill disent le second plafond : `SKILL.md` (étape 4), `gestes.md`, `cas-limites.md`, `CONTENU.md`, l'en-tête du script.

## Preuve

`scripts/relecture.test.mjs`, test « lots-fichiers-entiers 1 » : un diff de moins de 2 000 lignes qui touche quatre longs fichiers de `docs/` et un petit fichier de code donne trois lots ; les deux premiers restent sous 200 000 octets, le troisième porte seul un fichier qui passe le plafond ; l'union des lots est le diff relu ; `lus` par lot voit le dernier fichier non lu ; un seul long fichier touché donne un seul lot. Les bancs des lots d'avant (diff relu, résolution, delta) restent verts sans changer leurs attentes.

## Comments
