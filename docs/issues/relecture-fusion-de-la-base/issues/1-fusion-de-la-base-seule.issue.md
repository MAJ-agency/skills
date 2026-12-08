# La fusion de la base seule dans le geste `delta`

Status: Fait (plugin 9.34.0)
Type: task
Modèle: opus — un mode neuf dans le geste qui décide de ce que les axes lisent : un fichier oublié serait un fichier jamais relu.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/relecture/scripts/gestes.sh` (`delta`, `fusion_seule`, `delta_fusion`, `ecrire_delta`), `skills/chaine/relecture/SKILL.md` (étapes 1, 4 bis, 6, 7), `skills/chaine/relecture/references/gestes.md`, `verdict.md`, `cas-limites.md`, `CONTENU.md`, `skills/chaine/socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` (point 11), `CONTEXT.md`, `scripts/relecture.test.mjs`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`, `graphify-out/`

Spec : [`../relecture-fusion-de-la-base.spec.md`](../relecture-fusion-de-la-base.spec.md).

## Le besoin

Un tour dont le seul changement est une mise à jour avec la base ne relit ni ce que la base apporte ni toute la PR.

## Ce qui est fait

- **Le geste.** `gestes.sh delta` reconnaît la fusion de la base seule avant le repli « la base fusionnée … touche des fichiers de la PR » (`fusion_seule`). Il écrit alors la ligne « fusion de la base seule depuis <sommet> : <m> fusion(s), résolution : <k> fichiers ; ce que la base apporte n'est pas au delta ». Le delta porte les fichiers d'`attendus.txt` dont le diff propre a changé, avec leur diff propre au sommet. La résolution de chaque fusion va dans `resolution.patch` et `resolution.txt`, avec ses lots au-delà de 2 000 lignes, comme sur une PR de mise à jour. `lus <i> resolution` compare ce que l'axe Règles a lu.
- **Le tour validé.** Un troisième argument, `fusion`, n'admet que ce mode. Tout autre chemin écrit `repli : le sommet ne diffère pas du sommet validé par la seule fusion de la base`.
- **La session.** L'étape 4 bis joue le geste après un tour validé, sur le sommet de ce tour. L'étape 7 définit « le dernier tour validé », qui ne sert qu'au delta. L'étape 6 donne la résolution à l'axe Règles.
- **Les textes.** Gestes, verdict, cas limites, ADR de la relecture indépendante (point 11), glossaire (« Delta d'un tour »).

## Preuves

`scripts/relecture.test.mjs`, test « relecture-fusion-de-la-base » :

1. develop change une ligne éloignée d'un fichier de la PR et ajoute un fichier : delta vide, aucun axe. Avant, le geste se repliait sur la PR entière.
2. develop change une ligne dans le contexte d'un changement de la PR : ce fichier seul est au delta, avec son diff propre au sommet.
3. un conflit résolu à la main : la résolution se relit (`git show --remerge-diff`), et le fichier dont le diff propre a changé est au delta. L'empreinte de `C1` porte la résolution, et une reprise au même sommet la retire.
4. une fusion suivie d'un commit qui ne régénère qu'un index dispensé : toujours la fusion de la base seule.
5. une fusion suivie d'un commit de l'auteur : le delta ordinaire et son repli. Avec `fusion`, le repli du tour validé.
6. une fusion d'une branche que la base ne porte pas : le delta ordinaire.

Le banc de `relecture-bornee` (ticket 3) reste vert sans changer ses attentes, sauf la ligne d'usage du geste, qui nomme `[fusion]`.

## Comments
