---
name: revue-de-ticket
description: Revue d'une branche de ticket par trois sous-agents en contexte vierge, jouée par la session qui pense avoir fini, avant de demander la relecture — axe Règles (la revue adversariale, diff seul contre les critères du projet), axe Ticket (surfaces prouvées, décisions tenues, règles citées avec leurs cas de bord, périmètre), axe Documentation (glossaire, registre, ADR, index générés, README, ticket) — puis une seule section de PR. Et, avant le code, `avant <ID>` : le ticket seul, relu par un sous-agent neuf sur quatre points bloquants (comportement sans test, comportement ambigu, contradiction avec une règle citée, fichier sensible sans `Sensibles:`), dès qu'un ticket passe à `ready-for-agent` et avant le lancement de la session qui le code. À utiliser quand un ticket est « fini », quand on demande une « revue de ticket » ou « est-ce que ma branche est prête », et avant tout label à-fusionner. `poser` l'installe une fois dans le dépôt.
argument-hint: 'poser | <SPEC_ALL_SOC-1.03> | avant <SPEC_ALL_SOC-1.03>'
---

# Revue de ticket

La session qui a codé un ticket est la plus mal placée pour dire qu'il est fini. Trois sous-agents vierges relisent sa branche, chacun contre une **liste fermée** et depuis un angle différent, et ne rendent que des écarts. La revue adversariale (règles du projet) en est un axe ; les deux autres répondent aux questions qu'elle s'interdit : **le code fait-il ce que le ticket demande, tout, et rien de plus ? et est-ce écrit là où le dépôt le range ?**

Le `code-review` de Matt Pocock relit « standards » et « spec » en deux sous-agents : même idée. Ici les listes sont fermées, le ticket a un format (`Où`, `Décisions`, `Surfaces`, `Vérification`), les règles ont un identifiant, et la sortie est la section de PR que le capitaine lit.

## Étape 0 — poser (une fois par dépôt, `poser`)

`scripts/contexte-ticket.mjs` et son test → `scripts/chaine/` (ils lisent `scripts/docs/identifiants.mjs`, posé par `socle-monorepo`, et, pour un projet au pivot 3 par la clé `regles.schema` de son contrat sans index Anchorpost, le paquet `@maj-agency/skills`, posé par `tickets`). Le skill `revue-adversariale` est posé (`scripts/chaine/diff-revue.sh` et `chemins-sensibles.mjs`, fichier de critères). Puis `docs/agents/issue-tracker.md` § Livrer et `docs/agents/chaine-de-production.md` § 5 nomment cette revue (les gabarits ≥ 3.2 la nomment déjà).

Après la copie, `node scripts/docs/poses-du-plugin.mjs` (posé par `tickets`) écrit ou met à jour le bloc `socle:poses-du-plugin` de `.prettierignore` : Prettier, lint-staged et ESLint ne reformatent jamais les scripts copiés, qui restent des copies conformes du plugin. Il ne touche rien hors du bloc, et un second passage ne change rien. Puis écrire le relevé (skill `tickets`, « Le relevé des scripts posés »).

## Quand

- **Obligatoire** avant la demande de relecture (régime 8), ou avant la pose de `à-fusionner` (régime 7), une PR qui réalise un ticket ; la PR reste en brouillon dans les deux régimes (P-79) et touche du code ou ce que la chaîne exécute (la liste de `revue-exigee.mjs`, skill `fusionner` : `apps/`, `packages/`, `scripts/`, `e2e/`, un segment à point, un fichier de la racine hors Markdown, un `package.json` (ou `package.json5`, `package.yaml`, `package.yml`), un fichier exécutable ou un nom de configuration à toute profondeur, un `CLAUDE.md` ou `CLAUDE.local.md`, `docs/agents/`, le fichier des critères, un chemin sensible du contrat de la base) ; refaite pour une PR renvoyée (`fusion-bloquée`) dont la correction touche du code. **Relecture suspendue** (`relecture.mode` à `suspendue` sur la base, `docs/agents/chaine-de-production.md`, « L'interrupteur de la relecture ») : elle reste **obligatoire** pour toute PR de code, avant la pose de `à-fusionner`, comme en régime 7 : le capitaine et le pré-contrôle exigent sa section dans la description ; seule une PR de pure documentation en est dispensée ; puis les tests que demande la criticité des règles du ticket et `pnpm check`, puis `à-fusionner`, posé par la session.
- **Axe Règles seul** (`revue-adversariale`) pour une PR de code sans ticket (correctif isolé, outillage) : la section de PR le dit.
- **Avant le code, le ticket seul** (`avant <ID>`, section « Avant le code : le ticket seul ») : obligatoire pour tout ticket passé à `ready-for-agent`, avant le lancement de la session qui le code.
- **Non requise** pour une PR de documentation seule (hors `docs/agents/`, `CLAUDE.md`, `CLAUDE.local.md`, dossier à point, fichier exécutable ou de configuration : la liste ci-dessus).

## Étape 1 — préparer

```bash
REVUE_DIR=<scratchpad>/revue bash scripts/chaine/diff-revue.sh [<base>]
node scripts/chaine/contexte-ticket.mjs <ID> > <scratchpad>/revue/contexte.md
```

Base `origin/develop`, ou `origin/sujet/<nom>` pour une sous-PR de sujet. `diff-revue.sh` sort en 1 si la base ne se rapatrie pas ou si le diff est vide : s'arrêter et le lire, aucun sous-agent sur un diff vide. L'identifiant est celui de la branche (`feat/spec-all-soc-1-03-…` → `SPEC_ALL_SOC-1.03`). Un ticket dont `## Surfaces` est vide ou dont une règle de la ligne `Règles:` est « introuvable » dans le contexte : **s'arrêter**, c'est un défaut du ticket, à corriger dans le ticket avant de relire le code. Chemins sensibles : comme la revue adversariale (étape 2 de son SKILL). **Les index générés d'abord** : avant tout sous-agent, jouer le gate de chaque index généré du projet (`scripts/docs/index-generes.json` ; pour l'index Anchorpost, le gate Anchorpost du projet). Un index périmé arrête la revue ici : il se régénère par sa commande, et ce n'est aucun des deux tours de l'étape 4.

## Étape 2 — trois sous-agents, en parallèle

Outil **Agent**, agent `maj-skills:axe-de-relecture` (paramètre `subagent_type`), sans paramètre `model` : trois sous-agents neufs, lecture seule, lancés dans le même tour, sans l'historique de la session. La définition fixe leurs outils (Read, Grep, Glob), leur modèle (Opus) et un contexte sans les consignes du projet : chaque prompt leur fait lire d'abord les règles du projet. Chaque lancement essaie ce nom. Si l'outil répond « Agent type 'maj-skills:axe-de-relecture' not found » (une session partie d'un instantané du plugin antérieur à 8.4.0), la session relance le même message, entier, par l'agent générique, sans paramètre `model`, et le dit dans la section de PR (ligne « Agent des relecteurs : ») ; ce repli n'est pas un échec de l'outil : l'axe est joué.

| Axe | Prompt | Reçoit |
| --- | --- | --- |
| Règles | `revue-adversariale/references/prompt.md` | les critères du projet (`criteresRevue` de `.claude/chaine.json`) + `diff.patch` — **ni ticket, ni intention** |
| Ticket | [`references/prompt-ticket.md`](references/prompt-ticket.md) | [`criteres-ticket.md`](references/criteres-ticket.md) + `contexte.md` + `diff.patch` |
| Documentation | [`references/prompt-documentation.md`](references/prompt-documentation.md) | [`criteres-documentation.md`](references/criteres-documentation.md) + `diff.patch` + la section `## Criticité` du corps de la PR, telle que GitHub la rend (`gh api 'repos/{owner}/{repo}/pulls/<n>' --jq .body`, ou `pull_request_read` si l'outil GitHub MCP est chargé), et les commentaires qu'elle lie (« aucune section » si la PR n'en a pas) |

`{{PROJET}}` substitué ; les critères sont le bloc de code entier du fichier, jamais réduit. Un diff de plus de 2 000 lignes se découpe par zone, comme en revue adversariale, pour les trois axes.

## Étape 3 — trier

Chaque constat est relu dans le code, ligne ouverte. **Sans critère cité** : écarté. **Faux** : écarté, raison en une phrase dans la section de PR. **Juste** : gardé avec sa gravité. Un constat de l'axe Ticket qui révèle un trou du ticket (surface oubliée, règle non citée) se corrige **dans le ticket aussi** : la fille note la surface ou la règle, le chantier apprend.

## Étape 4 — corriger, répondre, relancer

1. Bloquants corrigés, chacun avec le test qui l'aurait attrapé ; à corriger : corrigés, ou laissés avec une raison écrite ; doutes : une ligne de réponse chacun.
2. Si une correction déborde des lignes signalées : nouveau tour, trois sous-agents neufs, lancés par `maj-skills:axe-de-relecture` comme à l'étape 2 (même repli : la session relance le même message, entier, par l'agent générique, et le dit dans la section de PR). **Deux tours au plus** ; au-delà, le dire au conducteur du chantier (sans chantier, au produit).
3. Un bloquant de l'axe Ticket ouvert après deux tours : la PR reste en brouillon, le ticket repasse `en cours`, le conducteur est prévenu.
4. Deux constats de `T3` ne se corrigent pas en entier dans la session : un cas dit technique jugé métier, et un cas de bord de l'énoncé qu'aucun cas déclaré ne porte. Elle ne change ni le `scope` ni le titre d'un cas (fiche `.claude/rules/anchorpost.md`), et n'en écrit aucun sous `cases` : cela seul attend le skill `criticite`. Le test du cas de bord, étiqueté de la règle sans nom de cas, se livre dans la PR. Le constat reste dans la section de PR et la session le dit au conducteur du chantier (sans chantier, au produit) ; le premier, bloquant, garde la PR en brouillon.
5. Si le relecteur de l'axe Ticket voit malgré l'étape 1 un index que le diff n'a pas régénéré (`T5`, les signes de `T3` (d)), l'index se régénère par sa commande, puis l'axe Ticket seul se rejoue. Ce n'est aucun des deux tours. Ce rejeu se lance de même par `maj-skills:axe-de-relecture` (même repli : la session relance le même message, entier, par l'agent générique).

## Étape 5 — la section de PR, le pré-contrôle, puis le label

Une seule section, [`references/section-pr.md`](references/section-pr.md), titre `## Revue de ticket` hors bloc de code, ajoutée au corps de la PR sans effacer ce qui y est (lire, concaténer, réécrire : `gh api 'repos/{owner}/{repo}/pulls/<n>' --jq .body`, puis `gh api -X PATCH 'repos/{owner}/{repo}/pulls/<n>' -F 'body=@body.md'` ; l'outil GitHub MCP, s'il est chargé : `pull_request_read` puis `update_pull_request`). Elle remplace `## Revue adversariale` : le capitaine accepte l'un ou l'autre titre, et renvoie une PR de code qui n'a ni l'un ni l'autre. Sa ligne « Contrôle des preuves » dit qui a joué `T3` : la revue de ticket, pour toutes les criticités, tant que le relecteur indépendant d'une règle moyenne ou haute n'est pas posé ([`references/criteres-ticket.md`](references/criteres-ticket.md), « Qui joue `T3` »). Sa ligne « Cas laissés à un autre ticket » reprend chaque « cas … porté par … » que l'axe Ticket a rendu, ou « aucun ». Sa ligne « Agent des relecteurs » (la dernière des lignes de tête, après « Résultat ») nomme l'agent des relecteurs, ou le repli. Sur une PR qui touche un chemin sensible, la ligne « `/security-review` : lancée » est exigée par le capitaine, qui renvoie la PR sans elle (`revue-exigee.mjs`). La PR reste en brouillon : le capitaine l'en sort. Puis `Status: Fait — PR #<n>` en dernier push, **puis le pré-contrôle** : `bash scripts/chaine/pre-controle.sh <n>` (skill `fusionner`, « Pré-contrôle de la session auteur » ; absent du projet : `bash ~/.claude/plugins/marketplaces/maj/skills/chaine/fusionner/scripts/pre-controle.sh <n>`), en lecture seule, qui joue les contrôles du capitaine par ses propres scripts (cette section selon les chemins touchés, la ligne `/security-review`, la cible, la pile, le titre ; en régime 8, les chemins sensibles contre la ligne `Sensibles:` du ticket). **Vert (sortie 0), alors seulement le label** : `à-fusionner` en régime 7 (`docs/agents/issue-tracker.md` § Livrer), la demande de relecture puis `à-relire` en régime 8. Sortie 4 : sa dernière ligne est le motif que le capitaine écrirait, avec la correction ; corriger, pousser, le rejouer. Sortie 7 : le capitaine la sauterait sans renvoi, la ligne dit quoi attendre.

**Le relecteur humain** doit pouvoir expliquer le diff à partir de cette section et du ticket. S'il n'y arrive pas, il retire `à-fusionner` et pose sa question sur la PR.

**Coût** : trois sous-agents, parfois six ; dans la session, sur l'abonnement.

## Avant le code : le ticket seul (`avant <ID>`)

Un ticket écrit sans dire quel test prouve chaque comportement se découvrait à la relecture de la PR, plusieurs tours plus tard. Cette étape le fait apparaître au moment du ticket. Elle est **obligatoire** pour tout ticket passé à `ready-for-agent`, avant le lancement de la session qui le code : le conducteur la joue sur chaque ticket au découpage (skill `chantier`, § 3, point 2 bis), avant la validation ; l'architecte, sur un ticket hors chantier, avant de lancer sa session ; toute autre session qui passe un ticket à `ready-for-agent`, avant de le confier.

1. `node scripts/chaine/contexte-ticket.mjs <ID> > <scratchpad>/avant/contexte.md`, sur la branche où le ticket est écrit, après un `pnpm check:tickets` vert (le gate juge déjà que chaque ligne de `## Surfaces` nomme un test ou `sans test : <raison>`). Une règle « introuvable » dans le contexte : s'arrêter, c'est un défaut du ticket.
2. Un seul sous-agent : outil **Agent**, agent `maj-skills:axe-de-relecture` (paramètre `subagent_type`), **avec `model: "sonnet"`** : le ticket seul et ses règles citées, quatre critères fermés, aucun diff ; l'Opus de la définition est réservé à la relecture du code. Prompt [`references/prompt-ticket-seul.md`](references/prompt-ticket-seul.md), `{{PROJET}}` substitué, `<critères>` le bloc de code entier de [`references/criteres-ticket-seul.md`](references/criteres-ticket-seul.md), `<contexte>` le fichier de l'étape 1. Si l'outil répond « Agent type 'maj-skills:axe-de-relecture' not found », la session relance le même message, entier, par l'agent générique, avec le même `model`, et le note dans la ligne du point 4.
3. Seuls les quatre critères bloquent : un comportement sans test qui le prouve (A1), un comportement qui admet deux lectures (A2), une contradiction avec une règle citée (A3), un fichier sensible touché sans la marque que le régime du dépôt exige, `Sensibles:` en régime 8, `Label: contre-revue` en régime 7 (A4). Chaque bloquant se relit dans le ticket ; juste, il se corrige **dans le ticket**, avant la vague ; faux, il s'écarte avec sa raison. Un doute reçoit une ligne de réponse, ou repasse le ticket en `needs-info` quand la réponse est une décision du produit. Après une correction, un seul nouveau passage, même sous-agent neuf ; un bloquant encore ouvert : le ticket repasse `needs-triage` et le conducteur le dit (sans chantier, au produit).
4. Une ligne sous `## Comments` du ticket : `<AAAA-MM-JJ> — Relu seul avant le code : aucun bloquant (<n> écarté(s), <n> doute(s) répondu(s)) — maj-skills:axe-de-relecture, Sonnet` (au repli, « agent générique, maj-skills:axe-de-relecture introuvable (repli) »). Elle part avec le ticket, dans la PR de cadrage ou de documentation qui le pose.

**Coût** : un sous-agent Sonnet par ticket, parfois deux après une correction ; il lit le ticket, ses règles citées, le contrat et au plus les fichiers que le ticket nomme, jamais le dépôt entier ni un diff. L'étape ne remplace ni le gate `tickets`, ni l'axe Tickets de la relecture de la PR de cadrage, ni l'axe Ticket de la revue du code : elle déplace avant le code les quatre constats qui y coûtaient un tour.

## Ne jamais

- Donner à l'axe Règles le ticket, l'intention ou la description de la PR.
- Réduire une liste de critères, ou ajouter « et toute autre remarque utile ».
- Corriger une « amélioration » hors critères, ou ajouter un test « pour être sûr » que ni le ticket ni une règle ne demandent.
- Poser `à-fusionner` avec un bloquant ouvert, ou sans section `## Revue de ticket` sur une PR qui réalise un ticket.
- Poser `à-fusionner` (ou `à-relire`) avant un pré-contrôle vert sur le dernier sommet poussé.
- Lancer la revue en CI ou par une Action GitHub.
- Lancer la session qui code un ticket `ready-for-agent` avant sa relecture seul (`avant <ID>`) sans bloquant ouvert.
