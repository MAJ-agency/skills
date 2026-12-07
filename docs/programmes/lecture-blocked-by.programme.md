# Lecture commune de `Blocked by:` — carte du programme

Le contrôle `tickets` du plugin refuse avant le push toute ligne `Blocked by:` que `anchorpost check` refuse en CI. Cette carte est la mémoire durable de l'architecte : une session cloud repart d'un conteneur neuf, seul ce qui est commité survit. Une session de suite lit cette carte, puis la source, et reprend à la phase écrite sans reposer une question tranchée.

## Fiche

Phase: ticket — spec validée et dépendance accordée le 2026-12-06 ; ticket 1 relu, prêt à lancer
Responsable: le responsable du produit
Architecte: architecte de la chaîne du 2026-12-06, qui reprend ; précédent : architecte lecture-blocked-by du 2026-12-02 (ouverte par le produit le 2026-12-02, arrêtée sans PR)
Objectif: le contrôle `tickets` du skill refuse avant le push tout ce qu'Anchorpost refuse en CI sur une ligne `Blocked by:`, avec un message qui donne le format attendu.
Dépôts: `MAJ-agency/skills` (skills `tickets` et `sujet`, leurs scripts et bancs, gabarits, note de version) ; lus sans écriture : `MAJ-agency/anchorpost` (la lecture de référence, `apps/cli/src/read/tracking/tickets.ts`), et trois projets qui ont posé le skill, pour la mesure.
Source: le prompt d'ouverture de cette session (2026-12-02), résumé dans `## Source` — entrée brute, ni spec ni décision.
Capitaines: `skills` : aucun ; le produit fusionne lui-même depuis le 2026-12-06
Relecteurs: `skills` : absent (dépôt sans la chaîne)

## Source

Prompt d'ouverture, 2026-12-02. Le contrôle `tickets` du skill `tickets` et `anchorpost check` ne lisent pas la ligne `Blocked by:` de la même façon. Une session écrit une ligne en phrase ; le contrôle `tickets` la laisse passer avant le push, puis `anchorpost check` la refuse en CI. Le 2026-12-01, sur un projet, cette erreur a fait échouer cinq pipelines de PR de documentation, sur deux tickets. Exemple de ligne refusée par Anchorpost et acceptée par le skill :

```
Blocked by: service de remboursement du chantier ticket SPEC_ALL_FIN-3
```

À faire, selon le prompt : spec et ticket dans `docs/issues/`, une décision dans `docs/adr/` si la règle de lecture devient commune aux deux outils ; aligner la lecture du skill sur celle d'Anchorpost, testée sur les cas de `parseBlockedBy` et sur l'exemple, avec un banc de parité ; mesurer l'effet sur les projets et proposer un traitement (dette gelée ou correction) ; version du plugin, note de version, et ce que chaque projet fait pour recevoir le changement.

## Chantiers

| n°  | Chantier | Dépôt | Spec | Carte | Conducteur | État |
| --- | -------- | ----- | ---- | ----- | ---------- | ---- |
| 1   | Lecture commune de `Blocked by:` | `skills` | [`lecture-blocked-by`](../issues/lecture-blocked-by/lecture-blocked-by.spec.md) | sans carte de chantier (A-2) | l'architecte (A-2) | ticket 1 prêt |

## Decisions-so-far

Décisions du produit, par tour du grilling (date de validation) :

- P-1 — (2026-12-06) La spec est validée, et `@maj-agency/anchorpost` entre en dépendance de développement du seul dépôt `skills`, épinglée à la version exacte (2.0.4), pour le banc de parité (`Q-1`).

Décisions de l'architecte (choix techniques, sans effet sur ce que voit un utilisateur), chacune avec sa raison :

- A-1 — La carte et la PR de cadrage vivent sur la branche de travail de cette session, pas sur `docs/lecture-blocked-by-programme`. Raison : l'environnement de la session n'autorise le push que sur sa branche.
- A-2 — Un seul chantier, un ou deux tickets hors chantier lancés par l'architecte, sans conducteur. Raison : le travail tient dans un skill et ses bancs ; un conducteur coûterait plus qu'il ne rapporte.
- A-3 — La lecture de référence est celle d'Anchorpost (`parseBlockedBy`, `headerValue`, et l'ensemble des tickets que `check/targets.ts` juge existants). Le plugin la suit, il ne la redéfinit pas. Raison : c'est elle qui juge en CI ; la lecture d'avant le push n'a de valeur que si elle rend le même verdict.
- A-4 — Le plugin n'a plus qu'une lecture de `Blocked by:` : un module unique, lu par le contrôle `tickets`, par `avancement` et `vagues`, par `sujet.sh demarrer` et par `renvois.mjs` (ajouté le 2026-12-06). Raison : le plugin en porte quatre aujourd'hui, `renvois.mjs` compris (`ticketsCites` dans `tickets-regles.mjs`, `bloquants` dans `avancement-regles.mjs`, `bloquants` dans `sujet.sh`), chacune un peu différente ; aligner l'une sans les autres recréerait l'écart à l'intérieur du plugin.
- A-5 — Le contrôle refuse ce qu'Anchorpost refuse, et rien de plus. Raison : un contrôle plus strict que la CI rendrait rouges des tickets que la CI accepte, sans bénéfice.
- A-6 — La parité se garde par une table de cas commune et par un banc qui joue chaque cas contre la CLI publiée `@maj-agency/anchorpost` (dépendance de développement du dépôt `skills`, jamais posée dans un projet). Raison : le banc de parité des chemins sensibles (`chemins-sensibles.test.mjs`) compare deux copies d'un même dépôt ; ici la référence vit dans un autre dépôt, et seule la CLI publiée est ce que la CI des projets exécute.
- A-7 — La décision de lecture commune s'écrit dans `docs/adr/` du dépôt `skills`, son premier ADR. Raison : la règle devient commune aux deux outils (prompt d'ouverture) ; `docs/agents/domain.md` place les ADR dans `docs/adr/`, créé à la première décision.
- A-8 — La lecture unique vaut aussi pour `avancement`, `vagues` et `sujet.sh demarrer` : un identifiant cité dans une parenthèse ou après « — » ne bloque plus. Raison : c'est le sens qu'Anchorpost donne déjà à ces lignes en CI ; dans le premier projet, les dix tickets concernés le citent comme recommandation, pas comme blocage.
- A-9 — Un ticket existe au sens d'Anchorpost : non archivé, et rangé dans un contexte déclaré quand le projet a un manifeste Anchorpost. Citer un ticket archivé est refusé, et les phrases qui le disent « citable » sont corrigées. Raison : Anchorpost refuse déjà ces lignes en CI ; aucun projet n'a de ticket archivé aujourd'hui.
- A-10 — L'en-tête se reconnaît comme Anchorpost : avant la première section `## `, `Blocked by` sensible à la casse, puce `- ` ou `* `, gras `**` admis, ligne qui porte un `\r` passée, première ligne lue seule. Raison : A-5 ; la mesure ne trouve aucun ticket concerné.
- A-11 — Le message nomme chaque cible absente, dit pourquoi (texte libre hors de sa place, identifiant de spec, ticket archivé, ticket introuvable) et donne le format attendu. Raison : la session qui écrit la ligne corrige sans chercher la règle.
- A-12 — Le module vit dans le skill `tickets` (`scripts/docs/blocked-by.mjs` des projets), avec sa table de cas ; le banc de parité contre la CLI est propre au dépôt `skills`. Raison : le banc d'un projet ne dépend de rien ; seul le dépôt `skills` a la CLI.
- A-13 — Version : la mineure suivante de celle de `main` à la livraison (9.24.0 attendue si aucune autre PR ne la prend avant). Ce qu'un projet fait : mettre à jour le plugin, reposer les scripts des skills `tickets` et `sujet`, puis `pnpm check:tickets`. Raison : un projet qui ne repose pas ne voit rien changer ; la mesure ne prévoit aucun rouge.

## Fog

- _(tranché par la mesure du 2026-12-02)_ Ce que deviennent les tickets existants qui deviendraient rouges : aucun ne le devient (1232, 214 et 10 tickets à `Blocked by:` dans les trois projets) ; ni dette ni correction. Une entrée de `tickets-dette.json` ne gèle d'ailleurs pas une erreur `Blocked by` aujourd'hui.
- _(tranché le 2026-12-06, P-1)_ La dépendance de développement `@maj-agency/anchorpost` dans le dépôt `skills` (A-6).
- Une table de cas lue aussi par les tests d'Anchorpost (parité dans les deux sens) : hors de ce programme, à proposer à Anchorpost si le banc côté `skills` ne suffit pas.

## Coût

<!-- La colonne « Session » porte le libellé de la session, unique dans le dépôt : « <rôle> <ticket, chantier ou programme> du <date> », jamais son identifiant ; on la retrouve par `list_sessions` et ses étiquettes. -->

| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |
| ---- | ------ | ------- | ------ | ------------ | ------ |

## Passation

(aucune)

## Journal

- 2026-12-02 — Programme ouvert. Environnement vérifié : plugin `maj-skills` 9.3.4, chargé et au marketplace ; `graphify` présent ; outils de session chargés ; pas d'outil GitHub MCP, GitHub lu par `gh api` (REST). Lectures relevées à la source : `ticketsCites` (skill) et `parseBlockedBy` (Anchorpost, `origin/develop` 42f8219) ; trois lecteurs dans le plugin (A-4). Relevé sur les trois projets lancé.
- 2026-12-02 — Mesure sur les trois projets (`origin/develop`) : aucun ticket ne deviendrait rouge ; onze tickets du premier projet changent de lecture sans rougir (A-8) ; aucun ticket archivé ; le premier projet joue `anchorpost check` en CI avec la CLI 2.0.3, dont `parseBlockedBy` est celui de `develop`. Décisions A-8 à A-13. Spec, ticket et ADR confiés à un sous-agent de rédaction.
- 2026-12-06 — Programme repris par l'architecte de la chaîne : le travail du 2026-12-02 (carte, spec, ticket, ADR) était resté sur une branche sans PR. Remis sur `main` 9.23.0 : une quatrième lecture de `Blocked by:` apparue en 9.19.0 (`renvois.mjs`) entre dans le ticket ; la CLI est épinglée en 2.0.4, la dernière publiée. Le produit valide la spec et accorde la dépendance (P-1).
