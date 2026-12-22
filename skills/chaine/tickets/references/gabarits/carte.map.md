# {{ID}} — Carte du chantier : {{objectif}}

Sujet: sujet/{{nom}}

<!-- Un chantier sur plusieurs sujets : une seule ligne, valeurs séparées par des virgules (sujet/a, sujet/b). -->

## Fiche

Phase: 1-grilling
Responsable: {{la personne qui répond du chantier — un nom de personne, jamais l'identifiant d'une session}}
Architecte: {{« architecte <programme> du <date> » — ou retirer la ligne si le chantier n'a pas de programme ; jamais un identifiant de session}}
Conducteur: {{« conducteur <chantier> du <date> », jamais un identifiant de session}}
Objectif: {{une phrase}}
Échéance: {{date ou aucune}}
Grilling: {{complet | court | aucun}}
Filles par vague: {{n}}
Migrations: {{horodatages réservés, séparés par des virgules (AAAAMMJJHHMM, AAAAMMJJHHMM ; AAAAMMJJHHMMSS pour des migrations Prisma) — ou « — » ; ligne lue par check:tickets, jamais deux cartes ouvertes sur le même horodatage}}
Capitaine: {{« capitaine <dépôt> du <date> », ou « absent »}}
Relecteur: {{« Relecteur <dépôt> du <date> » (régime 8), ou « absent »}}
Coûts: docs/couts/{{nom}}.md
Gel:

## Decisions-so-far

- A-1 — {{décision}} `[terme]` s'il fixe un terme du glossaire

<!-- Une décision ne s'efface pas : remplacée, elle se barre (`- ~~A-2 — …~~`) ou le dit (`- A-2 — … (remplacée par A-5)`), et la nouvelle peut l'écrire (`- A-5 — remplace A-2 : …`). Un ticket qui cite encore une décision remplacée est refusé par `check:tickets` (coherence-doc.mjs). -->

## Fog

- {{ce qui reste flou}}

## Vagues

| Vague | Ticket | Objet | Modèle | Fichiers chauds | Session |
| ----- | ------ | ----- | ------ | --------------- | ------- |

## Dépassements

Une session au plafond (`plafonds` de `.claude/chaine.json`) y a sa ligne : sans elle, le gate `tickets` refuse la ligne du fichier de coûts qui le dépasse. La colonne « Session » porte le même libellé que ce fichier. Une session n'est jamais interrompue : le plafond d'une fille se signale, le produit décide, et sa décision s'écrit ici ; pour le conducteur, la décision est « relève d'office » dès la ligne écrite.

| Session | Ticket | Mesure | Décision du produit | Date |
| ------- | ------ | ------ | ------------------- | ---- |

## Journal

- {{AAAA-MM-JJ}} — {{ce qui s'est passé : gel, interruption des filles, dégel}}
