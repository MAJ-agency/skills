# Le pré-contrôle joue les scripts de la base

Status: Fait — PR #341
Type: défaut
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/fusionner/scripts/pre-controle.sh` (en-tête, chargement des scripts l. 37-41, délégation l. 107-112, sorties), `skills/chaine/fusionner/scripts/pre-controle.test.mjs`, `skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs`, `skills/chaine/fusionner/SKILL.md` (« Pré-contrôle de la session auteur »), `skills/chaine/fusionner/references/CONTENU.md` (`scripts/pre-controle.sh`, liste des bancs), `NOTES-DE-VERSION.md`, `.claude-plugin/plugin.json`

Spec : [`../defauts-capitaine-precontrole.spec.md`](../defauts-capitaine-precontrole.spec.md), défaut 3, décision `A-3`. Part de `main`.

## Le besoin

`pre-controle.sh` promet les motifs du capitaine, mot pour mot, mais joue `github.sh`, `passer.sh` et `sujet.sh` de son propre dossier (l. 37-41, l. 109-111) : dans un projet, la copie de `scripts/chaine/` que porte la branche de la session. Le capitaine joue celle de develop (`boucle.sh`, `rafraichir_outils`). Une branche partie avant une mise à niveau de la chaîne garde une copie ancienne : son pré-contrôle sort vert sur un motif que le capitaine, qui joue develop, renvoie. C'est la cause probable du défaut 3 de la spec, que rien n'empêche de revenir à chaque mise à niveau.

## Où

- `pre-controle.sh` : une fois la PR lue, `origin/*` rapatrié et la base du régime connue (`base_du_regime`, l. 67-68 : `develop` pour une PR vers develop ou une pile, le sujet pour une sous-PR), le pré-contrôle extrait `scripts/chaine/` d'`origin/<base du régime>` par `outils_de_la_base` de `github.sh` (l. 802-809) et joue, depuis ce dossier, tout ce qui juge : `github.sh` (dont `regime_de_la_pr`, `relecture_suspendue_sur`, `sujet_declare_du_ticket`), `passer.sh --pre-controle` et `sujet.sh fusionner --pre-controle` ou `carte`. La forme est libre : relance (`exec`) de la copie de la base sur elle-même, marquée par une variable d'environnement pour ne pas reboucler, comme `boucle.sh` se relance sur la version de develop (`rafraichir_outils`), ou appels des scripts de ce dossier. Le dossier temporaire est retiré à chaque sortie.
- Les retours d'`outils_de_la_base`, lus comme ses autres appelants (`revue_du_capitaine`, `garde_des_sensibles`, `juger` de `sujet.sh fusionner`) : 1 (la base ne porte pas `scripts/chaine/revue-exigee.mjs` : un banc du plugin, ou des scripts joués depuis le plugin), les scripts d'à côté ; 2 (extraction impossible), sortie 3, `pré-contrôle #<n> : scripts de la chaîne illisibles sur origin/<base> : rejouer après \`git fetch origin <base>\` ; ne pas poser le label à l'aveugle`. Le code rendu par les scripts de la base suit la décision des sorties ci-dessous.
- L'en-tête de `pre-controle.sh` dit d'où viennent les scripts joués, et sa liste de sorties la sortie 3 nouvelle.
- `skills/chaine/fusionner/SKILL.md`, « Pré-contrôle de la session auteur » : « par les scripts du capitaine » devient « par les scripts du capitaine, lus sur `origin/<base>` comme il les lit » ; la sortie 3 dit aussi les scripts illisibles. `references/CONTENU.md` (`## scripts/pre-controle.sh`, l. 25, et la ligne de `pre-controle.test.mjs`, l. 99) suit.
- Appelants qui héritent sans changement : la session de travail (`chaine-de-production.md` § 5, étape 5, et les fiches qui renvoient au pré-contrôle) ; le chemin de repli `~/.claude/plugins/marketplaces/maj/skills/chaine/fusionner/scripts/pre-controle.sh`, joué hors de `scripts/chaine/`, juge lui aussi par les scripts de la base.
- Modèle à imiter : le banc « P-79 » de `verdict-du-capitaine.test.mjs`, où `passer.sh`, sur une PR qui récrit `revue-exigee.mjs` pour refuser, joue la version de la base ; et `publierChaine` du dépôt jouet (`skills/chaine/sujet/scripts/depot-jouet.mjs`), qui publie les vrais scripts sur develop.

## Décisions

- `A-3` de la spec : la règle.
- La base est celle que le capitaine lit pour juger la PR : `origin/develop` pour une PR vers develop ou une pile, `origin/sujet/<nom>` pour une sous-PR ou une PR de mise à jour d'un sujet, comme `base_du_regime` et `outils_de_la_base`.
- Les codes 0, 4, 5, 7 et 69 des scripts de la base sont repassés tels quels (5 : lecture illisible, à rejouer ; 69 : outil absent) ; tout autre code, dont celui d'une copie de la base qui ne connaît pas `--pre-controle`, donne la sortie 3, avec une ligne qui nomme le code reçu et la commande `git fetch origin <base>`, jamais un vert.
- Le défaut voisin du pré-contrôle sur un projet resté au régime 7 est le point 6 de `repose-regime-8-defauts` ; ce ticket ne le traite pas.
- Le plugin monte sa version (mineure), avec sa note dans `NOTES-DE-VERSION.md` : ce qu'une session gagne, et que le projet n'a rien à reposer d'autre que la copie de `pre-controle.sh`.

## Surfaces

| Surface | Preuve |
| --- | --- |
| Le défaut vu dans un projet : la branche porte une copie ancienne de `scripts/chaine/` (un `passer.sh --pre-controle` qui sort toujours 0), develop les scripts du plugin (`publierChaine`) ; une PR de code sans section de revue, relecture suspendue : le pré-contrôle joué depuis la copie de la branche sort 4 avec le motif du capitaine, mot pour mot (rouge sur `main` : vert) | `skills/chaine/fusionner/scripts/pre-controle.test.mjs` « pre-controle.sh : joué depuis une copie ancienne de la branche, il juge par les scripts d'origin/develop et sort 4 comme le capitaine » |
| Le même banc en régime 7, sur un chemin sensible sans ligne `/security-review` : 4, le motif du capitaine | `pre-controle.test.mjs` « pre-controle.sh : régime 7, la copie de la branche ne dispense pas de la ligne `/security-review` » |
| Une sous-PR : les scripts se lisent sur `origin/sujet/<nom>`, jamais sur develop ni sur la branche (un sujet dont `sujet.sh` diffère de celui de develop : c'est celui du sujet qui juge) | `pre-controle.test.mjs` « pre-controle.sh : une sous-PR est jugée par les scripts d'origin/sujet/<nom> » |
| Scripts de la base illisibles (extraction impossible) : sortie 3, la ligne qui nomme `git fetch origin <base>`, aucun vert | `pre-controle.test.mjs` « pre-controle.sh : scripts de la base illisibles, sortie 3 avec la commande qui les reprend » |
| Une copie de la base qui ne connaît pas `--pre-controle` et sort en 1 : sortie 3, la ligne nomme « sortie 1 » et `git fetch origin develop`, jamais 0 | `pre-controle.test.mjs` « pre-controle.sh : une copie de la base qui sort en 1 donne la sortie 3, avec le code reçu et git fetch » |
| La même copie qui sort en 2 (usage) : sortie 3, la ligne nomme « sortie 2 » et `git fetch origin develop` | `pre-controle.test.mjs` « pre-controle.sh : une copie de la base qui sort en 2 donne la sortie 3, avec le code reçu et git fetch » |
| Sur une base qui porte `scripts/chaine/` (`publierChaine`), les codes 0 (PR éligible), 4 (le défaut vu), 5 (lecture illisible), 7 (PR empilée sur une parente ouverte) et 69 (outil absent) des scripts de la base sont repassés tels quels | `pre-controle.test.mjs` « pre-controle.sh : les sorties 0, 4, 5, 7 et 69 des scripts de la base sont repassées telles quelles » |
| Une pile (PR empilée sur une PR vers develop) : les scripts se lisent sur `origin/develop`, jamais sur la branche ni sur la parente | `pre-controle.test.mjs` « pre-controle.sh : une pile est jugée par les scripts d'origin/develop » |
| Une PR de mise à jour d'un sujet (vers `sujet/<nom>`) : les scripts se lisent sur `origin/sujet/<nom>` | `pre-controle.test.mjs` « pre-controle.sh : une PR de mise à jour d'un sujet est jugée par les scripts d'origin/sujet/<nom> » |
| Le chemin de repli : `pre-controle.sh` copié hors de `scripts/chaine/` (comme sous `~/.claude/plugins/marketplaces/maj/skills/chaine/fusionner/scripts/`), joué sur le dépôt jouet, juge par les scripts d'`origin/develop` et sort 4 sur la PR du défaut vu | `pre-controle.test.mjs` « pre-controle.sh : joué hors de scripts/chaine/, comme depuis le plugin installé, il juge par les scripts de la base » |
| Aucune écriture sur GitHub et aucun dossier temporaire laissé, dans chacun des cas ci-dessus | les tests ci-dessus, par `aucuneEcriture` et la lecture de `TMPDIR` |
| Une base sans `scripts/chaine/revue-exigee.mjs` (les bancs du plugin) : les scripts d'à côté, les bancs existants restent verts | `pre-controle.test.mjs` et `skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs` entiers, inchangés |
| La version du plugin monte (mineure) | sans test : la montée se juge contre la version de `main` au moment de livrer, que la branche ne connaît pas ; le test d'ascendance de `scripts/depot.test.mjs` « la règle d'ascendance du plugin 7.16.0 : version, note de version en tête, renvoi du README » tient seulement que la note de tête porte la version de `.claude-plugin/plugin.json` |
| La note en tête de `NOTES-DE-VERSION.md` dit ce qu'une session gagne et que le projet ne repose que la copie de `pre-controle.sh` | sans test : texte libre, jugé à la relecture |
| `SKILL.md` (« Pré-contrôle de la session auteur ») et `references/CONTENU.md` disent d'où viennent les scripts joués et la sortie 3 nouvelle | sans test : que ces phrases disent vrai ne se juge qu'en les lisant contre le code ; un test de présence de phrase ne prouverait que les mots, la relecture juge le reste (critère « Redite » de `.claude/rules/documentation.md`) ; la longueur de `SKILL.md` est tenue par `scripts/depot.test.mjs` « aucun SKILL.md ne dépasse 200 lignes » |

## Vérification

`node --test skills/chaine/fusionner/scripts/pre-controle.test.mjs skills/chaine/fusionner/scripts/relecture-suspendue.test.mjs`, puis `pnpm test`, `node scripts/verify/documentation.mjs`, `node scripts/attribution.mjs`. Le test du défaut vu se voit rouge sur `main` avant le correctif.

## Comments

- 2026-12-19 — Ticket ouvert par `A-3`, qui tranche `Q-2`.
- 2026-12-19 — Relu seul avant le code : 4 bloquant(s) corrigé(s), 1 doute(s) répondu(s) — maj-skills:axe-de-relecture, Sonnet ; second passage à suivre.
- 2026-12-19 — Second passage, Sonnet : 1 bloquant(s) et 0 doute(s), corrigés dans le ticket par l'architecte ; pas de troisième passage.
- 2026-12-19 — Forme choisie, que « Où » laissait libre : pas de relance (`exec`) sur la copie de la base ; une fois la base du régime connue, `pre-controle.sh` source le `github.sh` du dossier extrait par `outils_de_la_base` et appelle `passer.sh` et `sujet.sh` de ce dossier, retiré par une trappe à la sortie. Raison : une copie de la base antérieure à ce ticket n'a pas de `pre-controle.sh` qui connaisse la marque de non-rebouclage ; la forme choisie juge par ses scripts quand même. Avant la base connue, seuls `pr_json` et le `git fetch` viennent de la copie jouée.
- 2026-12-19 — Choix prudent : une base qui porte `scripts/chaine/revue-exigee.mjs` mais pas `sujet.sh` ne retombe pas sur le `sujet.sh` de la branche : la lecture de la carte est vide (comme un `sujet.sh` en erreur aujourd'hui), et une sous-PR sort en 3, jamais en vert.
