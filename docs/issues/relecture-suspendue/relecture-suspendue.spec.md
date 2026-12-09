# L'interrupteur de la relecture indépendante

État : décision du produit du 2026-12-09, transmise par l'architecte. Part de `main` (9.42.0) ; version 9.44.0 (une autre PR ouverte prend 9.43.0).

## Le problème

La relecture indépendante (régime 8) s'allume par la clé `relecture` du contrat `.claude/chaine.json` et ne s'éteint qu'en la retirant, ce qui fait aussi tomber les gardes du régime 8 (fichiers sensibles, section de revue non exigée) et repasse les PR ouvertes au régime 7. Un projet qui veut arrêter de relire un temps n'a pas de geste simple et réversible.

## La décision

Une sous-clé `relecture.mode` : `active` (le défaut, sans elle : rien ne change pour un projet existant) ou `suspendue`. Changer de mode est une PR d'une ligne dans le projet. Une autre valeur rend la clé illisible, chez le capitaine comme chez le Relecteur.

En mode `suspendue`, une PR reste en régime 8, mais personne ne la relit :

- l'architecte (skill `architecte`) ne lance ni Relecteur ni session de relecture, et archive le Relecteur vivant ;
- la session qui code (consignes de fille de `docs/agents/chaine-de-production.md`, skill `chantier`, et `revue-de-ticket`, qui n'est alors plus exigée) joue tous les tests que demande la criticité des règles de son ticket et `pnpm check`, puis le pré-contrôle, puis pose elle-même `à-fusionner`, sans demande de relecture ni ligne `À relire` ;
- le capitaine (skill `fusionner`) fusionne une PR `à-fusionner` dès que ses contrôles exigés sont verts, sans verdict ; les autres conditions restent (à jour, checks exigés, gardes des fichiers sensibles, sujets, ordre de la file) ;
- le skill `relecteur`, s'il est lancé quand même, le dit et s'arrête ; une session de relecture (`relecture`) s'arrête à l'étape 2 (sortie 16).

Le mode se lit sur la base de la PR (`origin/develop` ou `origin/sujet/<nom>`), au moment du geste, jamais de mémoire.

## Les endroits qui décident du régime 8

| Endroit | Ce qui change |
| --- | --- |
| `revue-exigee.mjs` (`lireCleRelecture`, `regimeDeLaPr`, CLI) | `mode` lu et validé ; `suspendue: true` ; la CLI sort en 0 sans verdict |
| `github.sh` (`relecture_suspendue_sur`, `revue_du_capitaine`) | lecture du mode sur la base relue ; commentaires non lus |
| `passer.sh`, `sujet.sh fusionner`, `boucle.sh`, `lot.sh` | inchangés : ils jugent par `revue_du_capitaine` |
| `pre-controle.sh` | « poser `à-fusionner` » ; `fusion-bloquée` à retirer soi-même |
| `renvoyer.sh` | la suite du renvoi : remettre `à-fusionner` |
| `sujet.sh demarrer` (`demande_de_relecture`) | aucune demande, l'étiquette posée par la session |
| `relecteur.mjs` (`contrat`, `decision`) | `hors-regime`, raison `relecture suspendue` |
| `relecture/scripts/gestes.sh` (`etape2`) | sortie 16 |
| `pr-titre.mjs` (socle) | la note du régime 8 suspendu |
| hooks d'agent (`regles.mjs`), gates `settings-json` et `tickets` | inchangés : ce sont des gardes du régime 8 qui restent |

## Tickets

1. [L'interrupteur `relecture.mode`](issues/1-interrupteur-relecture-mode.issue.md)
