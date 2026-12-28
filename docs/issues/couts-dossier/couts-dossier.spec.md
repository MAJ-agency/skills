# Les coûts quittent les cartes pour `docs/couts/`

Status: ready-for-agent

## Le besoin

Le coût de chaque session s'écrit aujourd'hui dans la section « Coût » de la carte de son chantier. Le script `couts.mjs` rassemble ces sections dans un registre. Le produit a décidé le 2026-12-22 de sortir ce suivi des cartes : chaque chantier et chaque programme a son fichier de coûts, dans un dossier `docs/couts/` du dépôt qui reçoit la chaîne.

Deux défauts disparaissent avec ce changement :

- Le script demandait à git la liste entière de `docs/`. Dans un dépôt réel, cette liste dépasse 1 Mio et le script s'arrête (`ENOBUFS`).
- Le coût des sessions qu'aucun chantier ne compte restait dans la carte du programme, que le registre ne lisait pas.

## Périmètre

Dedans : le script de l'index et ses règles, le gate `tickets`, le geste `sujet.sh carte`, un script de reprise pour un dépôt existant, les gabarits et les skills qui parlent des coûts.

Dehors : les cartes de ce dépôt-ci, qui ne reçoit pas la chaîne (il n'a pas de `.claude/chaine.json`) ; la section `## Dépassements`, qui reste dans la carte du chantier.

## Décisions de conception

- A-1 — 2026-12-22. Un fichier par chantier (`docs/couts/<nom du sujet>.md`, avec la ligne `Sujet:` de sa carte) et un par programme (`docs/couts/<nom du programme>.md`, avec une ligne `Programme:`). Un programme qui porte le nom d'un sujet prend `<nom>-programme.md`. Le nom et la ligne d'en-tête se vérifient l'un par l'autre.
- A-2 — 2026-12-22. Le tableau a cinq colonnes : session, rôle, ticket, tokens, coût. Le modèle n'y est plus. Le coût est un montant, `à relever` ou `—` (non relevé).
- A-3 — 2026-12-22. La fiche de la carte porte une ligne `Coûts:` qui nomme le fichier. Elle remplace la section « Coût », exigée jusqu'ici dès `4-vague-1`. Le fichier naît avec la carte, dans la PR de cadrage : `sujet.sh carte` ne crée donc toujours aucun fichier.
- A-4 — 2026-12-22. `sujet.sh carte <nom>` accepte aussi un commit qui modifie le fichier de coûts de ce sujet. Sans cela, un conducteur ne pourrait pas l'écrire : c'est son seul geste d'écriture sur un sujet.
- A-5 — 2026-12-22. La forme d'un fichier de coûts et les plafonds se jugent dans le gate `tickets`, joué par `check:tickets` et par `sujet.sh carte`. L'index périmé se juge par `couts.mjs --verify` et, en CI, par `index-a-jour.sh`, comme tout index généré. Le gate `tickets` ne juge pas l'index : le capitaine le régénère après chaque fusion, et un coût poussé sur un sujet rendrait sinon rouges toutes les PR de ce sujet.
- A-6 — 2026-12-22. La transition est une clé du contrat, `"couts": { "transition": true }` dans `.claude/chaine.json`, lue par l'index et par le gate. Le gabarit ne la porte pas. Sans elle, le gate refuse une carte qui porte encore des lignes de coût : aucun coût ne sort de l'index sans bruit.
- A-7 — 2026-12-22. La reprise d'un dépôt déplace les cartes des chantiers finis et celles des programmes. Une carte en cours vit sur la branche de son sujet : elle garde sa section jusqu'à la clôture, sauf demande contraire (`--en-cours`).
- A-8 — 2026-12-22. La reprise n'écrit rien si le total ou le nombre de lignes chiffrées diffère avant et après. Un libellé absent, en double ou qui porte un identifiant de session est remplacé, et chaque remplacement est affiché.

## Tickets

- `issues/1-index-et-gate.issue.md`
- `issues/2-reprise-d-un-depot.issue.md`
- `issues/3-methode-et-gabarits.issue.md`
