# {{TITRE}}

{{DESCRIPTION}}

> **Se construit au grilling.** Le langage ubiquitaire du projet n'est pas établi d'avance — il se construit **pendant** le grilling, terme par terme, au moment où chacun se cristallise. Ne pas le pré-remplir depuis les documents sources : un terme n'entre ici qu'une fois **tranché**. Ce fichier s'appelle `GLOSSARY.md` parce que c'est le nom qu'attendent les skills de Matt Pocock (`grill-with-docs`, `domain-modeling`) : ils le lisent et le complètent tels quels.

## Règles de tenue

Ce fichier est **un glossaire et rien d'autre** : ni spec, ni brouillon, ni dépôt de décisions d'implémentation.

- **L'entrée est le nom en code** (`ADR_ALL_ARC-4`) : l'identifiant anglais, généraliste, tel qu'il apparaît en base et dans le domaine. Le libellé français affiché à l'utilisateur suit après le tiret. La définition est en français.
- **Être tranchant.** Quand plusieurs mots existent pour le même concept, en choisir un et lister les autres sous `_Éviter_`.
- **Définitions serrées.** Une à deux phrases maximum. Définir ce que la chose **est**, pas ce qu'elle fait.
- **Des mots, jamais des règles.** Une entrée dit ce que le mot désigne, son nom en code, les mots à éviter, ce qu'il ne faut pas confondre avec lui. Jamais un énoncé de règle (ce qui bloque, compte, est refusé, est obligatoire ou permis, une condition, un calcul, un seuil, une valeur par défaut), jamais un renvoi à une décision (`A-n`, `P-n`), à une règle (`RULE_…`), à une ADR ou à une spec. Une règle s'écrit une seule fois, dans son fichier de règle ; la spec et les tickets la citent par son identifiant. Une PR qui touche une entrée en retire les énoncés de règle et les renvois. Le gate `glossaire` (`pnpm check:contexte`) le vérifie hors de cette section.
- **Seulement les termes propres à ce contexte.** Les concepts génériques de programmation n'y ont pas leur place. Le test : _est-ce un concept propre au projet, ou un concept général ?_
- **Mise à jour en ligne**, au moment où un terme est tranché — jamais en lot après coup.
- **Challenger.** Un terme employé en séance qui entre en conflit avec ce fichier se signale immédiatement.
- Un nom en code marqué _(proposé)_ a été posé par l'agent et attend un geste humain ; le terme, lui, est tranché.

Détail : [`docs/methode/decisions.md`](docs/methode/decisions.md#glossarymd--le-langage-ubiquitaire).

## Langage

<!-- Format :

**code_name** — terme français :
Une ou deux phrases. Ce que la chose est.
_Éviter_ : synonyme rejeté, autre synonyme rejeté

-->

_À remplir pendant le grilling._
