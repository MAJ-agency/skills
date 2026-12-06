# Une session de relecture arrêtée après `/security-review` est relancée sans attendre l'architecte

Status: needs-triage
Type: défaut
Modèle: à fixer au triage
Blocked by: —
Dépendances: — (aucune dépendance nouvelle)
Fichiers chauds: `skills/chaine/relecteur/SKILL.md` (« L'état des sessions », geste `reecrire`), `skills/chaine/relecteur/references/prompt-session.md`, `skills/chaine/relecture/SKILL.md` (étape 5, `C4`)

Relevé par l'architecte d'un programme les 2026-12-05 et 2026-12-06 (plugin 9.13.0 et 9.14.0).

## Le besoin

**Le défaut.** Le ticket 1 a ajouté une consigne : le compte rendu de `/security-review` n'est pas la fin du tour. La consigne ne suffit pas. Sur deux tours de relecture d'une PR qui touche un chemin sensible, les deux sessions ont fini leur tour sur le compte rendu de `/security-review`, sans publier de verdict. Leur dernier résumé parle seulement de la revue de sécurité. La PR est restée `à-relire` pendant 45 minutes, jusqu'à ce que l'architecte remarque le silence.

Au premier tour, l'architecte a archivé les deux sessions. Le Relecteur n'en remplace qu'une par tour : la PR est passée en « Relecture en panne », et il a fallu la fermer et en rouvrir une autre au même sommet. Au second tour, l'architecte a envoyé à chaque session un message lui demandant de reprendre sa relecture et de publier son verdict. Les deux sessions ont repris et publié leur verdict dans les minutes suivantes.

**Quand le ticket est fait.** À confirmer au triage :

- le Relecteur repère une session de relecture vivante, inactive, sans verdict pour le sommet de sa distribution, dont le dernier résumé suit `C4` ; il lui envoie le message de relance de `prompt-session.md`, une fois par tour, sans l'archiver ni la compter morte ;
- une session qui reste sans verdict après cette relance suit le chemin actuel (morte, remplacée) ;
- la note de version dit comment constater la correction : sur une PR à chemin sensible, aucun tour ne reste sans verdict plus d'un réveil du Relecteur après la fin de `C4`.

## Comments

- 2026-12-06 — Ouvert par l'architecte d'un programme. Suite du ticket 1 (PR #210).
