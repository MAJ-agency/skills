# Une lecture commune de `Blocked by:`

Programme : [`../../programmes/lecture-blocked-by.programme.md`](../../programmes/lecture-blocked-by.programme.md). État : validée par le produit le 2026-12-06.

## Le problème

Une session écrit la ligne `Blocked by:` d'un ticket. Le contrôle `tickets` du plugin la lit avant le push. `anchorpost check` la relit en CI. Les deux ne la lisent pas de la même façon : le contrôle `tickets` laisse passer des lignes qu'Anchorpost refuse.

Le 2026-12-01, sur un projet, cinq pipelines de PR de documentation ont échoué sur `anchorpost check`. Deux tickets portaient une ligne `Blocked by:` écrite en phrase. Le contrôle `tickets` l'avait laissée passer avant le push. Exemple de cette forme :

```
Blocked by: service de remboursement du chantier ticket SPEC_ALL_SOC-3
```

Le plugin porte en plus quatre lectures de cette ligne, chacune un peu différente. Le contrôle, le tableau d'avancement, `sujet.sh demarrer` et `renvois.mjs` ne voient donc pas toujours les mêmes bloquants.

## Faits établis

Lus le 2026-12-02 dans le plugin 9.3.4 et dans Anchorpost (`MAJ-agency/anchorpost`, `origin/develop` 42f8219). Ce code d'Anchorpost est celui de la CLI publiée `@maj-agency/anchorpost` 2.0.3 ; la dernière version publiée est la 2.0.4. Relu le 2026-12-06 sur `main` (plugin 9.23.0) : une quatrième lecture est apparue en 9.19.0, `bloquants` de `skills/chaine/tickets/references/scripts/docs/renvois.mjs`, qui importe `ticketsCites` du gate.

1. **Anchorpost trouve la ligne dans l'en-tête seul.** `apps/cli/src/read/tracking/headers.ts`, fonction `headerValue` : la lecture s'arrête à la première ligne qui commence par `## `. La clé `Blocked by` est sensible à la casse. Une puce `- ` ou `* ` est permise devant, des `**` autour de la clé aussi. La première ligne trouvée fait foi. Une ligne dont la valeur porte un `\r` (fin de ligne CRLF), un U+2028 ou un U+2029 est passée, et la lecture continue à la ligne suivante.
2. **Anchorpost découpe la valeur en cibles.** `apps/cli/src/read/tracking/tickets.ts`, fonction `parseBlockedBy`. La valeur s'arrête au premier « — » entouré d'espaces, puis à la première `(`. Elle s'arrête aussi au premier `;` suivi d'une espace et d'un mot qui n'est pas une cible (`isTarget` : un nombre, ou `SPEC_<CTX>_<TRI>-<n>.<NN>`). Ce qui reste se coupe aux virgules et aux blancs. Chaque mot est une cible, une fois retirés les `` ` `` et les `*` (`bare`). Les mots de `NO_BLOCKER` (`""`, `—`, `-`, `aucun`, `aucune`, `none`, sans égard à la casse) ne comptent pas. Un nombre nu `n` devient `<spec du ticket>.<n sur deux chiffres au moins>`.
3. **Anchorpost refuse toute cible qui n'est pas un ticket existant.** `apps/cli/src/check/targets.ts`, fonction `missingTargets` : le message est « `` `Blocked by:` `` cite `<cible>`, ticket absent(e). ». Les tickets existants sont ceux que rend `loadTickets` (`tickets.ts`, par `locate` de `locate.ts`) : non archivés, rangés sous `issues/` d'un contexte déclaré dans `anchorpost/manifest.json`. Un ticket archivé (`issues/archive/`) ou d'un contexte non déclaré est absent.
4. **Les tests d'Anchorpost fixent ces cas.** `apps/cli/src/read/tracking/tickets.spec.ts` : le tiret cadratin, la parenthèse, le point-virgule suivi de texte ou d'une cible, `02;03`, `(rien)`, `02(glose collée)`, la puce et le gras, l'en-tête seul, et la lecture en temps linéaire.
5. **Le contrôle `tickets` lit autrement.** `skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs` :
   - `BLOCKED_BY`, construit par `enTete`, est insensible à la casse et n'admet que la puce `- ` ;
   - `chercher` lit tout le fichier, corps compris, et retire le `\r` final ;
   - `ticketsCites` prend tout identifiant complet de ticket, où qu'il soit dans la ligne, et les numéros courts (`\.?\d{2}`) d'une liste de tête seulement. Le reste est ignoré.
   L'existence est jugée par `existe`, que `skills/chaine/tickets/references/scripts/verify/tickets.mjs` construit sur tous les tickets suivis par git, archives comprises. Le message dit « Blocked by cite `<id>`, qui n'existe pas ».
6. **Le tableau d'avancement a sa propre lecture.** `skills/chaine/tickets/references/scripts/docs/avancement-regles.mjs`, fonction `bloquants`, appelée par `lireTicket`. `lireTicket` sert `avancement.mjs` et `vagues.mjs`. La ligne est cherchée dans tout le fichier, sans égard à la casse.
7. **`sujet.sh` a la sienne, en bash.** `skills/chaine/sujet/scripts/sujet.sh`, fonction `bloquants`, appelée par `verifier_ticket`, elle-même appelée par `demarrer`. Elle prend la première ligne du fichier entier, retire les parenthèses et les `` ` ``, et accepte `néant` comme « aucun bloquant ». Une ligne sans ticket est signalée (« ne cite aucun ticket : le vérifier à la main »), sans refus.
8. **Deux textes disent qu'un ticket archivé reste citable.** `skills/chaine/tickets/references/agents/issue-tracker.md`, § « Archivage » : « Il reste citable par un `Blocked by:` ». L'en-tête de `skills/chaine/tickets/references/scripts/docs/archiver-tickets.mjs` : « un `Blocked by:` peut toujours le citer ». Anchorpost refuse cette citation (fait 3).
9. **La migration écrit déjà le bon format.** `skills/chaine/tickets/references/scripts/docs/migrer-tickets.mjs`, fonction `reecrire` : `Blocked by: NN, NN — raison`.
10. **Un banc de parité existe déjà, dans un seul dépôt.** `skills/chaine/revue-adversariale/scripts/chemins-sensibles.test.mjs`, test « parité : même verdict que motifSensibleTouche du gate » : il compare deux copies d'une même règle, toutes deux dans le dépôt `skills`.
11. **Une dépendance nouvelle attend l'accord d'un humain.** `skills/chaine/architecte/references/lancement.md`, § « Les consignes du produit, dans chaque prompt », ligne « Intangibles ». Le dépôt `skills` n'a aujourd'hui que des dépendances de développement d'outillage (`package.json`).

Les écarts entre le contrôle `tickets` et Anchorpost, pour un ticket `SPEC_ALL_SOC-1.06` :

| Ligne | Contrôle `tickets` aujourd'hui | Anchorpost |
| --- | --- | --- |
| `Blocked by: service de remboursement du chantier ticket SPEC_ALL_SOC-3` | aucune cible | sept cibles, toutes absentes : `service`, `de`, `remboursement`, `du`, `chantier`, `ticket`, `SPEC_ALL_SOC-3` |
| `Blocked by: .03` | `SPEC_ALL_SOC-1.03` | `.03`, absente |
| `Blocked by: 5` | aucune cible | `SPEC_ALL_SOC-1.05` |
| `Blocked by: 02 ; 03` | `SPEC_ALL_SOC-1.02` | `SPEC_ALL_SOC-1.02`, `SPEC_ALL_SOC-1.03` |
| `Blocked by: SPEC_ALL_SOC-3` | aucune cible | `SPEC_ALL_SOC-3`, absente |
| `Blocked by: 02 (après SPEC_ALL_SOC-1.04)` | `.02`, `.04` | `.02` |
| `Blocked by: 02 — livré par SPEC_ALL_SOC-1.04` | `.02`, `.04` | `.02` |
| `Blocked by: SPEC_ALL_SOC-1.03, 01, 02` | `.03` | `.03`, `.01`, `.02` |
| `blocked by: 02` | `.02` | ligne non lue |
| `* Blocked by: 02` | ligne non lue | `.02` |
| une ligne `Blocked by:` après le premier `## ` | lue | non lue |
| `Blocked by: 02` en fin CRLF | `.02` | ligne passée |
| `Blocked by: SPEC_ALL_SOC-1.07`, ticket archivé | admise | absente |

## Ce qui change, vu par le produit

- Une ligne `Blocked by:` que la CI refuserait est refusée avant le push, avec la cause et le format attendu.
- Une ligne que la CI accepte n'est jamais refusée avant le push.
- Un ticket cité entre parenthèses ou après « — » ne bloque plus personne : ni le contrôle, ni l'avancement, ni `sujet.sh demarrer`.
- Citer un ticket archivé est refusé.

## La règle

1. **La ligne.** Dans l'en-tête seul, avant la première ligne qui commence par `## `. La clé s'écrit `Blocked by`, à cette casse. Une puce `- ` ou `* ` est permise devant, des `**` autour de la clé aussi. La première ligne trouvée fait foi ; une ligne dont la valeur porte un `\r` est passée.
2. **Les cibles.** La valeur s'arrête au premier « — » entouré d'espaces, puis à la première `(`, puis au premier `;` suivi d'une espace et d'un mot qui n'est pas une cible. Chaque mot qui reste, séparé par des virgules ou des blancs, est une cible. `aucun`, `aucune`, `none`, `—` et `-` ne sont pas des cibles.
3. **Les numéros courts.** Un nombre nu `n` désigne le ticket `n` de la même spec : `5` et `05` désignent `SPEC_ALL_SOC-1.05`. `.03` n'est pas un nombre.
4. **L'existence.** Chaque cible est un ticket existant : non archivé et, dans un projet qui a `anchorpost/manifest.json`, rangé dans un contexte déclaré. Sinon la ligne est refusée.

Format attendu :

```
Blocked by: SPEC_ALL_SOC-1.02, 03 — le texte libre, s'il y en a
Blocked by: aucun
```

## Mesure sur les projets

Relevée le 2026-12-02 sur `origin/develop` des trois projets qui ont posé le skill : « le premier projet », « anchorpost » et « le deuxième projet ».

| | Le premier projet | anchorpost | Le deuxième projet |
| --- | --- | --- | --- |
| Tickets avec une ligne `Blocked by:` | 1232 | 214 | 10 |
| Tickets qui deviendraient rouges | 0 | 0 | 0 |
| Tickets dont la liste des bloquants change, sans rouge | 11 | 0 | 0 |
| `anchorpost check` en CI | oui (CLI 2.0.3 épinglée) | oui | non (pas de manifeste) |

- Aucun ticket ne cite une cible absente au sens d'Anchorpost. Aucun ticket n'est archivé. Aucun écart d'en-tête (casse, puce `* `, ligne dans le corps, `\r`) n'existe dans ces dépôts.
- Les 11 tickets du premier projet dont la liste change : 10 citent un identifiant entre parenthèses ou après « — » (« recommandé avant », « livré par », « de préférence après »). Le plugin le compte aujourd'hui comme bloquant, Anchorpost non. Le onzième cite des numéros courts après des identifiants complets : le plugin les ignore, Anchorpost les compte.
- Les trois projets ont `scripts/verify/tickets-dette.json`. Aucune entrée n'y gèle une erreur `Blocked by:` : la clé `tickets` ne dispense que du format prêt pour agent.

Conclusion : aucune dette à geler, rien à corriger dans les projets.

## Décisions de conception (architecte)

A-1 et A-2 sont dans la carte du programme.

- **A-3 — La lecture de référence est celle d'Anchorpost** : `headerValue`, `parseBlockedBy`, et l'ensemble des tickets que `check/targets.ts` juge existants. Le plugin la suit, il ne la redéfinit pas. Raison : c'est elle qui juge en CI ; la lecture d'avant le push n'a de valeur que si elle rend le même verdict.
- **A-4 — Le plugin n'a plus qu'une lecture de `Blocked by:`** : un module unique, lu par le contrôle `tickets`, par `avancement` et `vagues`, par `sujet.sh demarrer` et par `renvois.mjs` (ajouté le 2026-12-06). Raison : le plugin en porte quatre aujourd'hui (faits 5, 6 et 7, et `renvois.mjs`) ; aligner l'une sans les autres recréerait l'écart à l'intérieur du plugin.
- **A-5 — Le contrôle refuse ce qu'Anchorpost refuse, et rien de plus.** Raison : un contrôle plus strict que la CI rendrait rouges des tickets que la CI accepte, sans bénéfice.
- **A-6 — La parité se garde par une table de cas et par un banc qui joue chaque cas contre la CLI publiée** `@maj-agency/anchorpost`, dépendance de développement du dépôt `skills`, jamais posée dans un projet. Raison : le banc de parité des chemins sensibles (fait 10) compare deux copies d'un même dépôt ; ici la référence vit dans un autre dépôt, et seule la CLI publiée est ce que la CI des projets exécute.
- **A-7 — La décision s'écrit dans `docs/adr/` du dépôt `skills`**, son premier ADR : [`../../adr/0001-lecture-commune-de-blocked-by.md`](../../adr/0001-lecture-commune-de-blocked-by.md). Raison : la règle devient commune aux deux outils ; `docs/agents/domain.md` place les ADR dans `docs/adr/`.
- **A-8 — La lecture unique vaut aussi pour `avancement`, `vagues` et `sujet.sh demarrer`** : un identifiant cité dans une parenthèse ou après « — » ne bloque plus. Raison : c'est le sens qu'Anchorpost donne déjà à ces lignes en CI ; dans le premier projet, les dix tickets concernés le citent comme recommandation, pas comme blocage.
- **A-9 — Un ticket existe au sens d'Anchorpost** : non archivé et, dans un projet qui a `anchorpost/manifest.json`, rangé dans un contexte déclaré. Citer un ticket archivé est refusé, avec un message qui le dit. Les phrases du fait 8 sont corrigées. Raison : Anchorpost refuse déjà ces lignes en CI ; aucun projet n'a de ticket archivé aujourd'hui.
- **A-10 — L'en-tête se reconnaît comme Anchorpost** : avant la première ligne `## `, `Blocked by` sensible à la casse, puce `- ` ou `* `, `**` permis, première ligne trouvée, ligne dont la valeur porte un `\r` passée (fait 1).
- **A-11 — Le message.** Pour chaque cible absente : `Blocked by cite « <cible> », qui n'est pas un ticket existant`, suivi d'une raison selon la cible :
  - un mot qui n'a pas la forme d'un ticket (ni nombre, ni `SPEC_<CTX>_<TRI>-<n>.<NN>`) : « le texte libre va après « — » » ;
  - un identifiant de spec sans `.NN` : « un identifiant de spec n'est pas un ticket » ;
  - un ticket archivé : « ticket archivé » ;
  - sinon : « ticket introuvable ».
  Une fois par ligne, le format attendu : `Format attendu : Blocked by: <identifiants de tickets, séparés par des virgules> — <texte libre>, ou Blocked by: aucun`.
- **A-12 — Le module.** `skills/chaine/tickets/references/scripts/docs/blocked-by.mjs`, posé en `scripts/docs/blocked-by.mjs` des projets comme les autres scripts du skill. Une fonction pure rend la ligne lue et ses cibles. Un mode ligne de commande lit un ticket sur l'entrée standard et écrit une cible par ligne, pour `sujet.sh`. La table de cas `blocked-by.cas.json` vit à côté : chaque cas porte la valeur, l'identifiant du ticket, les cibles attendues et sa source (le nom du test de `tickets.spec.ts` qu'il reprend, « incident 2026-12-01 » ou « plugin »). Deux bancs :
  - `blocked-by.test.mjs` joue la table contre le module, dans `pnpm check:tickets` des projets ;
  - un banc de parité propre au dépôt `skills`, sous `scripts/`, jamais posé, écrit chaque cas dans un dépôt jouet et compare la lecture du module à `readTickets` de la CLI `@maj-agency/anchorpost`, dépendance de développement épinglée.
  Raison : le banc du projet ne dépend de rien ; seul le dépôt `skills` a la CLI.
- **A-13 — Version : la mineure suivante de celle de `main` au moment de la livraison** (9.24.0 attendue si aucune autre PR ne la prend avant), avec sa note dans `NOTES-DE-VERSION.md`. Ce qu'un projet fait : mettre à jour le plugin, reposer les scripts du skill `tickets` (`/maj-skills:tickets poser`) et `scripts/chaine/sujet.sh` (skill `sujet`, `poser`), puis jouer `pnpm check:tickets`. Raison : un projet qui ne repose pas ne voit rien changer ; la mesure ne prévoit aucun rouge.

## Le ticket

| Ticket | Objet | Dépôt | Modèle |
| --- | --- | --- | --- |
| [1](issues/1-une-lecture-de-blocked-by-alignee-sur-anchorpost.issue.md) | Le module, la table de cas, les quatre lecteurs remplacés, les deux bancs, la version | `skills` | opus |

## Questions au produit

- **`Q-1` — Le dépôt `skills` peut-il prendre `@maj-agency/anchorpost` en dépendance de développement ?** Les intangibles réservent à un humain l'accord pour une dépendance nouvelle (fait 11). **Tranchée le 2026-12-06 : oui**, épinglée à la version exacte 2.0.4, la dernière publiée, sans `^` ; une montée se fait par une PR du dépôt `skills`, qui joue le banc de parité. Avantage : le banc de parité compare le module à ce que la CI des projets exécute ; un écart se voit dans le dépôt `skills`, avant qu'un projet ne le paie en CI. Risque : le dépôt `skills` installe un paquet de plus pour ses bancs ; aucun projet ne le reçoit par le plugin. Si non : la table de cas reste, recopiée à la main des tests d'Anchorpost, et une évolution de `parseBlockedBy` passe inaperçue jusqu'au prochain incident.

## Hors périmètre

- Une table de cas lue aussi par les tests d'Anchorpost, pour une parité dans les deux sens. À proposer à Anchorpost si le banc côté `skills` ne suffit pas.
- Signaler, par `archiver-tickets.mjs`, les tickets ouverts qui citent un ticket qu'il va archiver.
