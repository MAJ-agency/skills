# Le paquet installé dans un dossier à part

Status: Fait
Type: feature
Label: contre-revue
Blocked by: 4

Spec : [`../paquet-des-skills.spec.md`](../paquet-des-skills.spec.md), `A-29`.

## Surfaces

- `scripts/docs/paquet-des-skills.mjs` (skill `tickets`), le réglage, la lecture du paquet et `installer` — banc `paquet-des-skills.test.mjs`.
- `tickets.mjs` et `contexte-ticket.mjs` importent le paquet par ce module — bancs `tickets-gate.test.mjs` et `contexte-ticket.test.mjs`.
- `sujet.sh carte` et `jouer_dans_worktree` (`github.sh`) lient `node_modules` du dossier — bancs `sujet-carte.test.mjs` et `github.test.mjs`.
- `depot-jouet.mjs` trouve le paquet dans ce dossier, pour les bancs d'un projet.
- Skill `tickets`, `admin.md`, le commentaire du gabarit `chaine.json` : la marche à suivre ; la repose d'un projet qui déclare la CLI dans plusieurs `package.json`, ou qui n'a pas `check:tickets`.

## Vérification

- Dans un projet jouet, avec le paquet 0.1.2 du registre et pnpm 12.30.1 : `pnpm install` à la racine installe le dossier ; après suppression de `outils/node_modules`, `pnpm check:tickets` le réinstalle et passe.

## Hors périmètre

- `maj-scripts` dans ce dossier : `A-30` de la spec [`tickets-et-documentation-dans-le-paquet`](../../tickets-et-documentation-dans-le-paquet/tickets-et-documentation-dans-le-paquet.spec.md).
