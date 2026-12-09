# Lire le corps jusqu'au sommet de la PR

Status: Fait (plugin 9.39.2)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/passer.sh` (`sommet_pr`, `corps`), `skills/chaine/fusionner/scripts/fusionner.test.mjs`, `skills/chaine/fusionner/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../corps-du-squash-sommet-pr.spec.md`](../corps-du-squash-sommet-pr.spec.md).

## Ce qui est fait

- `passer.sh` garde dans `sommet_pr` le sommet de la PR lu à son arrivée.
- `corps` (squash) lit `"$depart..$sommet_pr"`. Le corps d'une livraison de sujet ne change pas.

## Preuves

`skills/chaine/fusionner/scripts/fusionner.test.mjs`, test « cible qui bouge pendant la CI : le corps du squash ne reprend que les commits de la PR » : develop bouge une fois pendant la CI, la PR entre, et le corps du commit sur develop ne porte que le message du commit de la PR. Sans le correctif, le même banc échoue : le corps porte aussi `feat: develop`.

## Comments
