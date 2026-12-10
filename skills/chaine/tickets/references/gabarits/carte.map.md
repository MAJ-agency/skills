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
Gel:

## Decisions-so-far

- A-1 — {{décision}} `[terme]` s'il fixe un terme du glossaire

<!-- Une décision ne s'efface pas : remplacée, elle se barre (`- ~~A-2 — …~~`) ou le dit (`- A-2 — … (remplacée par A-5)`), et la nouvelle peut l'écrire (`- A-5 — remplace A-2 : …`). Un ticket qui cite encore une décision remplacée est refusé par `check:tickets` (coherence-doc.mjs). -->

## Fog

- {{ce qui reste flou}}

## Vagues

| Vague | Ticket | Objet | Modèle | Fichiers chauds | Session |
| ----- | ------ | ----- | ------ | --------------- | ------- |

## Coût

<!-- Rôles : fille, conducteur, architecte, capitaine, relecture (une session de relecture d'une PR), forme (une session de passe de forme). Le gate `tickets` ne juge au plafond que fille et conducteur. La colonne « Session » porte le libellé de la session, unique dans le dépôt : « <rôle> <ticket, chantier ou programme> du <date> » (« fille 3 du 2026-11-29 », « conducteur demo du 2026-11-29 », « forme demo du 2026-11-29 »), jamais son identifiant ; on la retrouve par `list_sessions` et ses étiquettes. C'est aussi la clé de la section des dépassements : une session qui en suit une autre du même libellé (conducteur de suite, fille relancée le même jour) ajoute un rang, « conducteur demo du 2026-11-29 (2) », jamais le libellé de la précédente. -->

| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |
| ---- | ------ | ------- | ------ | ------------ | ------ |

## Dépassements

Une session au plafond (`plafonds` de `.claude/chaine.json`) y a sa ligne : sans elle, le gate `tickets` refuse la ligne de `## Coût` qui le dépasse. Elle n'est jamais interrompue : le plafond d'une fille se signale, le produit décide, et sa décision s'écrit ici ; pour le conducteur, la décision est « relève d'office » dès la ligne écrite.

| Session | Ticket | Mesure | Décision du produit | Date |
| ------- | ------ | ------ | ------------------- | ---- |

## Journal

- {{AAAA-MM-JJ}} — {{ce qui s'est passé : gel, interruption des filles, dégel}}
