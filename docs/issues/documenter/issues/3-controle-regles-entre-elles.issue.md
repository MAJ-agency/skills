# Le contrôle `documentation` compare les règles entre elles, lit leur en-tête et juge les titres

Status: needs-triage
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Modèle: opus
Fichiers chauds: `skills/chaine/documenter/references/scripts/verify/`, `skills/chaine/documenter/references/documentation.md`, `skills/chaine/documenter/references/consolidation.md`, `skills/chaine/documenter/references/CONTENU.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../documenter.spec.md`](../documenter.spec.md).

## Contexte

Proposition de l'architecte du programme de documentation du premier projet, au premier temps de son second nettoyage (2026-12-17), à trancher par le produit. Le contrôle `documentation` du plugin (9.54.1) laisse passer quatre familles d'écarts que la fiche interdit et que la relecture doit chercher seule :

- **Une règle qui en redit une autre.** `documentation.mjs` retire les fichiers de règle des documents jugés (`estRegle`), et `indexRegles` (`documentation-regles.mjs`) ne garde que la première règle où commence une suite de mots (`if (!index.has(cle))`). Deux règles qui portent le même énoncé passent. Mesure sur le premier projet : 312 couples de règles, 321 règles.
- **Un énoncé redit depuis l'en-tête d'une règle.** Seul le corps est indexé (`corpsRegle`, texte après l'en-tête YAML) : le titre, les titres des cas et `decisions[].text` recopiés ailleurs passent.
- **Un titre de règle recopié.** Un titre a presque toujours moins de douze mots (`SEUIL = 12`) : recopié tel quel dans une spec, un ticket ou le glossaire, il passe.
- **Une entrée du glossaire qui porte une règle sans mot interdit.** « défaut » sans « par », un code de statut HTTP, un délai chiffré, un renvoi à une décision nommée autrement que `P-<n>` ou `A-<n>` (par la fonction de la personne qui l'a prise), un identifiant d'exigence (`FR-034`).

Un dépôt existant ne peut pas adopter d'un coup une famille nouvelle : la dette se gèle une seule fois par clé (`--geler`, ticket 2), et le premier projet nettoie ses règles contexte par contexte.

## À livrer

1. **Règles entre elles** : une suite d'au moins `SEUIL` mots commune au corps de deux fichiers de règle est une redite, signalée une fois par couple ; une règle qui en cite une autre par son identifiant passe.
2. **En-tête des règles** : le titre, les titres des cas et `decisions[].text` entrent dans l'index, avec le numéro de ligne de l'en-tête ; une suite qui y commence, recopiée hors du fichier de la règle, est une redite.
3. **Titres courts** : un titre de règle d'au moins un nombre de mots que la fiche fixe (marque du gabarit, valeur par défaut proposée : 5), recopié tel quel hors du fichier de la règle, est une redite, même sous `SEUIL` ; la citation par identifiant passe.
4. **Glossaire élargi** : le gabarit de fiche (`references/documentation.md`, section « Le glossaire ») porte, à côté de la ligne « Interdit dans une entrée », une ligne de motifs refusés (forme à arrêter : expressions entre accents graves) ; le gabarit la remplit pour « défaut » sans « par », un code de statut HTTP, un délai chiffré, un renvoi à une décision nommée autrement que `P-<n>`/`A-<n>`, un identifiant d'exigence. Sans la ligne, le contrôle juge comme aujourd'hui.
5. **Une dette gelable par famille** : chaque famille nouvelle (règles entre elles, en-tête, titres, motifs du glossaire) a sa clé dans `glossaire-dette.json`, gelée par `--geler <famille>` sans toucher les clés déjà gelées, et réduite par `--elaguer` ; un dépôt peut geler une famille pour une partie de ses fichiers de règle (un motif de chemin, un contexte), puis la suivante.
6. **Documentation** : `consolidation.md` dit l'adoption famille par famille ; `CONTENU.md` et la fiche gabarit (« Ce qui la fait tenir ») disent ce que le contrôle refuse de plus ; note de version.

## Tests

`node --test skills/chaine/documenter/references/scripts/verify/documentation.test.mjs` :

- deux règles qui partagent une suite de `SEUIL` mots : refusé une fois ; une règle qui cite l'autre par identifiant : accepté ;
- une suite du titre, d'un titre de cas ou de `decisions[].text` recopiée dans une spec : refusée, avec la ligne de l'en-tête ;
- un titre recopié tel quel, au-dessus et au-dessous du minimum de mots : refusé, accepté ;
- chaque motif du glossaire : refusé ; ligne de motifs absente : comportement d'avant ;
- `--geler <famille>` qui n'écrase pas une clé gelée ; gel limité à un motif de chemin ; `--elaguer` par famille ;
- chaque cas existant du banc garde son résultat.

## Comments

- 2026-12-17 — Ticket ouvert par l'architecte du programme de documentation du premier projet, comme proposition. `needs-triage` jusqu'à la décision du produit : quelles familles entrent, le minimum de mots d'un titre, la forme de la ligne de motifs du glossaire. Les noms de fonction cités sont ceux de `main` au sommet de la 9.54.1 ; la mesure (312 couples, 321 règles) est celle du premier projet sur sa version 9.53.1 du contrôle.
- 2026-12-17 — Depuis la 9.56.0 (MAJ-agency/skills#324), une règle au statut `obsolete` ou `rejected` n'entre plus dans l'index des redites (`regleRetiree`, `documentation-regles.mjs`). Les quatre familles de ce ticket la laissent de côté de la même façon : une règle découpée n'est pas une redite des règles qui la remplacent.
