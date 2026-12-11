# L'interrupteur de la relecture indépendante

État : décisions du produit du 2026-12-09 et du 2026-12-10, transmises par l'architecte. Part de `main` (9.42.0), main (9.45.0) fusionné ensuite ; version 9.48.0 (9.46.0 et 9.47.0 sont prises par deux autres PR ouvertes).

## Le problème

La relecture indépendante (régime 8) s'allume par la clé `relecture` du contrat `.claude/chaine.json` et ne s'éteint qu'en la retirant, ce qui fait aussi tomber les gardes du régime 8 (fichiers sensibles) et repasse les PR ouvertes au régime 7. Un projet qui veut arrêter de relire un temps n'a pas de geste simple et réversible.

## La décision

Une sous-clé `relecture.mode` : `active` (le défaut, sans elle : rien ne change pour un projet existant) ou `suspendue`. Changer de mode est une PR d'une ligne dans le projet. Une autre valeur rend la clé illisible, chez le capitaine comme chez le Relecteur.

En mode `suspendue`, une PR reste en régime 8, mais personne ne la relit ; le mode retire la session de relecture indépendante, le verdict et le Relecteur, rien d'autre :

- l'architecte (skill `architecte`) ne lance ni Relecteur ni session de relecture, et archive le Relecteur vivant ;
- la session qui code (consignes de fille de `docs/agents/chaine-de-production.md`, skill `chantier`) joue sa revue de ticket (skill `revue-de-ticket`, exigée pour toute PR de code ; une PR de pure documentation, aucun fichier qui exige la revue, en est dispensée — décision du 2026-12-10), tous les tests que demande la criticité des règles de son ticket et `pnpm check`, puis le pré-contrôle, puis pose elle-même `à-fusionner`, sans demande de relecture ni ligne `À relire` ;
- le capitaine (skill `fusionner`) fusionne une PR `à-fusionner` dès que ses contrôles exigés sont verts, sans verdict ; il contrôle, comme en régime 7, la section de revue de ticket d'une PR de code (et sa ligne `/security-review` sur un chemin sensible) ; les autres conditions restent (à jour, checks exigés, gardes des fichiers sensibles, sujets, ordre de la file) ;
- le skill `relecteur`, s'il est lancé quand même, le dit et s'arrête ; une session de relecture (`relecture`) s'arrête à l'étape 2 (sortie 16).

Le mode se lit sur la base de la PR (`origin/develop` ou `origin/sujet/<nom>`), au moment du geste, jamais de mémoire.

## Les endroits qui décident du régime 8

| Endroit | Ce qui change |
| --- | --- |
| `revue-exigee.mjs` (`lireCleRelecture`, `regimeDeLaPr`, `motifsDuCapitaine`, CLI) | `mode` lu et validé ; `suspendue: true` ; les motifs du régime 7 (section de revue, ligne `/security-review`) ; la CLI sort en 0 sans verdict |
| `github.sh` (`relecture_suspendue_sur`, `revue_du_capitaine`) | lecture du mode sur la base relue ; commentaires non lus |
| `passer.sh`, `sujet.sh fusionner`, `boucle.sh`, `lot.sh` | inchangés : ils jugent par `revue_du_capitaine` |
| `pre-controle.sh` | « poser `à-fusionner` » ; `fusion-bloquée` à retirer soi-même |
| `renvoyer.sh` | la suite du renvoi : remettre `à-fusionner` |
| `sujet.sh demarrer` (`demande_de_relecture`) | aucune demande, l'étiquette posée par la session |
| `relecteur.mjs` (`contrat`, `decision`) | `hors-regime`, raison `relecture suspendue` |
| `relecture/scripts/gestes.sh` (`etape2`) | sortie 16 |
| `pr-titre.mjs` (socle) | la note du régime 8 suspendu ; la section de revue jugée comme le capitaine |
| hooks d'agent (`regles.mjs`), gates `settings-json` et `tickets` | inchangés : ce sont des gardes du régime 8 qui restent |

## Tickets

1. [L'interrupteur `relecture.mode`](issues/1-interrupteur-relecture-mode.issue.md)
