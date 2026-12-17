# Passation d'un architecte, et le coût de chaque session sur sa PR

État : décision du produit du 2026-12-17 ; ticket 1 livré (9.55.0).

## Le problème

Le skill `architecte` (§ 6) dit qu'un changement d'architecte se décide par le produit, puis le décrit en trois points, pour le seul cas où le successeur ouvre sa session sur le même compte. Il ne dit rien du cas où le successeur vient d'un autre compte : les sessions de l'ancien compte ne lui sont pas joignables, et elles doivent s'arrêter après avoir poussé leur travail.

Faits du 2026-12-17, lors d'une passation vers un autre compte :

1. La première page de `list_sessions` ne montrait pas toutes les sessions du programme.
2. Une fille qui avait reçu l'arrêt de son conducteur a demandé confirmation à l'architecte.
3. Deux sessions ont poussé leur travail après 17 minutes et plus de 30 minutes de tests d'avant push.
4. Une passation de conducteur citait un sommet périmé.
5. Des décisions de l'architecte, des validations données en conversation et des coûts relevés n'étaient que dans la conversation et dans un fichier de notes de la session.
6. Trois sessions avaient annoncé un coût de 6 à 17 % inférieur à celui que `get_session` donnait.

## Ce que le produit a décidé (2026-12-17)

1. Un skill `passation-architecte`, très précis, pour la meilleure passation d'un architecte à l'autre, relevé des coûts compris.
2. Chaque session fille écrit son coût dans sa PR.

## Ce qui change, vu par le produit

- Une passation d'architecte suit toujours les mêmes gestes, dans le même ordre, sur le même compte ou vers un autre.
- Aucune décision ni aucun chiffre ne reste dans la seule conversation de l'architecte qui part.
- Le coût de chaque session se lit sur sa PR, même quand la session n'est plus joignable.

## Décisions de conception

- A-1 — 2026-12-17. Le skill est à part du skill `architecte`, invoqué par le produit (`disable-model-invocation`), et `architecte` § 6 y renvoie. Raison : la passation est un geste rare et long, que le produit seul déclenche (`P-25`). Écrit dans `skills/chaine/passation-architecte/SKILL.md`, `skills/chaine/architecte/SKILL.md` § 6.
- A-2 — 2026-12-17. Le coût d'une session sur sa PR est un relevé d'étape, écrit à chaque fois qu'elle rend la main ; la ligne de `## Coût` reste celle de `get_session`. Raison : le coût grandit après le relevé, et `get_session` reste la seule source sûre. Écrit dans `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` § 5, étape 7, et § 6, « Relevé des coûts ».

## Tickets

- [1](issues/1-skill-passation-architecte.issue.md) — le skill et le coût sur la PR.
