# Le pré-contrôle ne se bloque plus sur une entrée standard muette

Status: Fait — PR #384
Type: bug
Modèle: sonnet — la cause est lue et reproduite ; la correction tient dans deux fichiers, avec un banc.
Blocked by: 7
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/github.sh` (`regime_de_la_pr`), `skills/chaine/fusionner/scripts/pre-controle.sh`, un banc de `skills/chaine/fusionner/scripts/`, `scripts/bancs-lisent.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`, `graphify-out/`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (règle 1 ; A-25).

## Le défaut

`pre-controle.sh`, lancé au premier plan dans une session cloud, attend sans fin. L'entrée standard y est ouverte et n'envoie rien.

- **La cause.** `regime_de_la_pr` importe `revue-exigee.mjs` par `node -e`, avec le chemin du module en premier argument. `estPointEntree()` compare ce premier argument au module : elle répond vrai, et le module lit l'entrée standard comme s'il était lancé en commande.
- **La reproduction.** `sleep 20 | timeout 6 node --input-type=module -e 'await import(process.argv[1])' <chemin de revue-exigee.mjs>` s'arrête sur le délai (code 124). Avec `</dev/null`, la même commande finit aussitôt, en succès.
- **La portée.** `regime_de_la_pr` sert aussi à `passer.sh`, `renvoyer.sh` et `sujet.sh`.

## Ce qui est à faire

1. **`regime_de_la_pr`** n'ajoute plus le chemin du module en premier argument : le module ne se croit plus lancé en commande. L'appel lit aussi `/dev/null`, et ne prend donc rien de l'entrée standard de son appelant.
2. **`pre-controle.sh`** ne lit rien sur son entrée standard : il la remplace par `/dev/null` dès son début, avant de charger `github.sh`. Il charge ensuite le `github.sh` de la base, qui peut être l'ancien : il finit donc aussi avec lui. Il finit de la même façon, que son entrée standard soit muette, fermée ou vide.
3. **Rien d'autre ne change** : mêmes sorties et mêmes codes de `regime_de_la_pr` pour un régime 7, un régime 8 et une clé illisible. `revue-exigee.mjs` lancé en commande lit toujours ses fichiers sur l'entrée standard.
4. **La version** : le correctif suivant de `main`, avec sa note. La note dit aux projets posés que `scripts/chaine/github.sh` se reprend du plugin.

## Tests attendus

- `regime_de_la_pr`, avec une entrée standard ouverte et muette, rend le régime 7, puis le régime 8, avant un délai fixé par le test. Le même test échoue sur le code d'avant : la PR le montre.
- `regime_de_la_pr`, appelée dans une boucle `while read`, ne consomme aucune ligne de cette boucle.
- Une clé illisible rend toujours `illisible`.
- `pre-controle.sh`, avec une entrée standard ouverte et muette, puis fermée (`<&-`), finit avec la même sortie et le même code qu'avec `</dev/null`. Le test avec l'entrée muette se joue deux fois : avec le `github.sh` corrigé sur la base, et avec l'ancien.
- `revue-exigee.mjs` lancé en commande : ses bancs restent verts, sans être modifiés.

## Hors périmètre

- Le nombre et l'ordre des contrôles du pré-contrôle.

## Comments

2026-12-26 — Relu seul avant le code, deux passages par deux agents neufs : chaque bloquant du premier est corrigé dans le ticket. Second passage : aucun écart — maj-skills:axe-de-relecture, Opus

2026-12-26 — Choix de la session : `regime_de_la_pr` passe le chemin du module en dernier argument de `node`, après la base et la date d'ouverture. L'ancien `github.sh` que joue le banc du pré-contrôle est reconstruit depuis l'actuel : le banc échoue, avec un message, si l'appel change de forme.
