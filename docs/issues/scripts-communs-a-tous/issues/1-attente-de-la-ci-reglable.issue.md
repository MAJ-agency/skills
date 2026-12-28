# L'attente de la CI d'un lot ou d'une PR se règle

Status: ready-for-agent
Type: feature
Blocked by: —
Dépendances: aucune nouvelle

Spec : [`../scripts-communs-a-tous.spec.md`](../scripts-communs-a-tous.spec.md), fait 1, `A-1`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| La clé est lue sur `origin/develop` seulement ; absente ou mal formée, 60 min | `github.test.mjs` « attente_ci_reglee : … » |
| Un lot dont la CI finit à 75 min passe ; ses verrous sont rafraîchis pendant l'attente ; à la borne, la durée réglée est dite | `lots.test.mjs` « CI du lot encore en cours après 60 min : … » |
| Une PR seule : la durée réglée est dite, et la boucle met toujours la PR de côté | `fusionner.test.mjs` « passer.sh sous `attenteCi` : … » |
| La veille allonge sa marge d'autant ; `--marge` l'emporte | `veille.test.mjs` « marge par défaut : … » |
