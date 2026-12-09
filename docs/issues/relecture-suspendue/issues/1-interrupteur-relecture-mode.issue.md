# L'interrupteur `relecture.mode`

Status: Fait (plugin 9.44.0)
Type: task
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/revue-exigee.mjs`, `skills/chaine/fusionner/scripts/github.sh`, `skills/chaine/fusionner/scripts/pre-controle.sh`, `skills/chaine/fusionner/scripts/renvoyer.sh`, `skills/chaine/sujet/scripts/sujet.sh`, `skills/chaine/relecteur/scripts/relecteur.mjs`, `skills/chaine/relecture/scripts/gestes.sh`, `skills/chaine/socle-chaine-de-production/references/scripts/github/pr-titre.mjs`, `skills/chaine/socle-chaine-de-production/references/chaine.json`, `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md`, `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../relecture-suspendue.spec.md`](../relecture-suspendue.spec.md).

## Ce qui est fait

- `relecture.mode` lu et validé par le capitaine (`lireCleRelecture`, `MODES_RELECTURE`) et le Relecteur (`contrat`) ; `regimeDeLaPr` rend `suspendue: true` en régime 8 suspendu, et rien de plus sans le mode.
- La CLI de `revue-exigee.mjs` sort en 0 sur `régime 8 : relecture suspendue, verdict non exigé`, aux deux contrôles du capitaine et au pré-contrôle.
- `relecture_suspendue_sur <réf>` (`github.sh`) pour les messages : pré-contrôle, renvoi, `sujet.sh demarrer`.
- Relecteur : `hors-regime`, raison `relecture suspendue` ; session de relecture : sortie 16 à l'étape 2.
- Gabarit du contrat (`"mode": "active"`), sa description, `chaine-de-production.md` (« L'interrupteur de la relecture », la commande pour basculer), l'ADR « relecture indépendante » (point 16), les skills `architecte`, `chantier`, `fusionner`, `relecteur`, `relecture`, `revue-de-ticket`, `socle-chaine-de-production`.

## Preuves

- `skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs` : chaque script dans les trois cas (mode absent, `active`, `suspendue`).
- `skills/chaine/relecteur/scripts/relecteur.test.mjs`, « l'interrupteur `relecture.mode` … ».
- `scripts/relecture.test.mjs`, « étape 2 : l'interrupteur `relecture.mode` de la base … ».
- `skills/chaine/socle-chaine-de-production/references/scripts/github/pr-titre.test.mjs`, « relecture.mode … ».

## Comments

- La ligne `À relire` que fabrique `demande.mjs` n'est pas refusée en mode suspendu : le script ne connaît pas la base de la PR. Les consignes disent de ne pas l'écrire ; une demande écrite quand même n'est lue par personne.
- `revue-de-ticket` n'est plus exigée en mode suspendu (le produit nomme les tests de la criticité et `pnpm check`) ; elle reste permise.
