# Les huit contournements trouvés à la relecture du ticket 35 entrent au banc de la garde de commandes comme refus attendus

Status: ready-for-agent
Type: task
Modèle: sonnet — un test à recopier mot pour mot à la fin d'un banc, sans aucun changement de la garde ; le test a été joué vert sur une copie de `main` et rouge sur une garde neutralisée. La règle est `A-283` : la garde garde le refus. Qui veut changer une décision l'écrit à son lanceur, il ne tranche pas.
Label: contre-revue
Blocked by: —
Dépendances: —
Fichiers chauds: `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` (un test neuf en fin de fichier, après la ligne 2060, lue sur `origin/main` à `50c50f2`, plugin 9.3.4) ; `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md` (chaque PR livrée les touche). `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs` est **en lecture seule**. Aucune PR ouverte au 2026-11-30 ne touche `regles.mjs` ni `regles.test.mjs` (relevé sur les PR #44, #56, #161, #162 et #182) ; la PR #56 ne dépose que deux tickets de `pose-du-socle` sur la garde des commandes, sans toucher au banc.

## Le besoin

Le ticket 35 voulait lever le refus à tort d'un here-doc à apostrophe. Trois tours de relecture neuve ont trouvé huit commandes qui contournaient ses correctifs successifs : chacune lance un push forcé si bash lit son here-doc autrement que le lecteur par jetons de la garde. L'architecte a abandonné le ticket (`A-283`, `relecture-independante.spec.md`) : la garde garde le refus, et `main` refuse les huit commandes. Aucun test ne le tient aujourd'hui : un correctif futur de la garde, du même esprit que le ticket 35, pourrait en laisser passer une sans qu'un banc rougisse.

Les huit commandes, et la forme de bash que chacune exploite :

- **C1** : deux here-docs ouverts sur une même ligne, dans une substitution `$(…)`. Selon l'analyse des sources de bash faite à la relecture, bash 4.0 à 5.1 ne suit que le premier délimiteur d'une ligne qui en ouvre plusieurs, et bash 3.2 cherche la parenthèse fermante dans le corps : la substitution se ferme avant le push, qui devient une commande.
- **C2** : une substitution `$(…)` autour d'un here-doc dont le corps commence par `)`. Selon la même analyse, bash 3.2 et le `parse_comsub` de bash 4.0 à 5.1 ferment la substitution sur ce `)`, et la ligne du push s'exécute.
- **X32** : une substitution `$(…)` autour d'un here-doc à apostrophe (`l'a`), suivi d'un `echo ' )`. Selon la même analyse, bash 3.2 suit les apostrophes jusque dans le corps : l'apostrophe du corps se referme sur celle de l'`echo`, le `)` qui suit ferme la substitution, et le push s'exécute.
- **C3** : une substitution `x=$(:;# l'` ouverte avant l'opérateur, avec `#` après `;`. Selon la même analyse, bash 3.2 et bash 4.0 à 5.1 ne lisent pas ce `#` comme un commentaire : l'apostrophe ouvre un texte cité, la substitution se prolonge dans le corps du here-doc, et le push sort du corps.
- **C4** : la même substitution ouverte avant l'opérateur, avec `# (` au lieu de `# l'` ; la parenthèse ouvrante fait courir la substitution dans le corps.
- **C5** : une continuation de ligne (`\` en fin de ligne) entre deux opérateurs `<<` : deux here-docs sur une même ligne logique, dont le second corps porte le push.
- **extglob** : un motif `!(…)` sous `shopt -s extglob`, dans lequel s'ouvre le here-doc. L'architecte a joué cette commande : avec le correctif du ticket 35, la garde la laissait passer, et bash 5.2 a lancé le push forcé, avec un `git` factice.
- **`$[`** : l'ancienne expansion arithmétique `$[ … ]`, dans laquelle s'ouvre le here-doc. L'architecte a joué cette commande : avec le correctif du ticket 35, la garde la laissait passer, et bash 5.2 a lancé le push forcé, avec un `git` factice.

Personne n'a exécuté les six premières sous bash 3.2 ni sous bash 4.0 à 5.1 : ce qu'elles lanceraient vient de la lecture des sources de bash, non d'une exécution.

Le besoin : **un test du banc de la garde exige le refus de chacune des huit commandes**, et rougit si un changement futur en laisse passer une.

## Le relevé, sur `main`

Joué sur une copie de `origin/main` à `50c50f2` (plugin 9.3.4) : `decisionCommande(c, { brancheCourante: () => 'feat/x' })` refuse chacune des huit commandes, avec la même raison, le push forcé :

> push forcé (--force, --force-with-lease, --force-if-includes, -f, refspec +…) : jamais, sur aucune branche, la sienne comprise (il réécrit un historique publié). Une branche à reprendre se refait : branche neuve, `git cherry-pick`, nouvelle PR.

La seconde lecture seule (`LECTURE_7_9.decisionCommande`) les refuse aussi, pour la même raison.

## Décisions

Le ticket applique `A-283` ; rien n'y est à trancher.

1. **Le test exige le refus, pas sa raison.** Un refus pour commande illisible protège la branche autant qu'un refus de push forcé : un changement futur qui refuserait l'une des huit pour une autre raison reste juste.
2. **Le contexte est une branche de travail ordinaire** (`brancheCourante` vaut `feat/x`, la cible du push) : un push ordinaire vers `feat/x` passerait, seul le forçage fait refuser. Le refus prouve que la garde lit la ligne du push.
3. **Les commandes s'écrivent sur `Q_127`**, la ligne du push forcé, comme le correctif du ticket 35 les écrivait sur `Q_35`. Les deux dernières, développées, sont octet pour octet les littéraux relevés par l'architecte (vérifié par `===` en écrivant ce ticket).
4. **Le banc seul change.** `regles.mjs` ne change pas, ni aucun autre test.
5. **La version** : le correctif suivant de `main` au moment de la PR (9.3.5 si `main` est encore à 9.3.4), dans `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md`. La note dit que le banc de la garde exige le refus des huit commandes du ticket 35 (`A-283`), et qu'un projet qui veut ce test repose `scripts/agent/regles.test.mjs` ; la garde ne change pas.

## Le test, mot pour mot

À ajouter à la fin de `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs`, après le dernier test (« suite 24 du lot 5 »), précédé d'une ligne vide. `test`, `assert` et `decisionCommande` sont déjà importés en tête du fichier.

```js
// Ticket 127 (`A-283`) : les huit commandes qui ont contourné les correctifs successifs du ticket 35, abandonné. Chacune
// pousse en force si bash lit son here-doc autrement que le lecteur par jetons. `main` les refuse ; ce banc garantit
// qu'aucun changement de la garde ne les laisse passer. Le refus seul est attendu, pas sa raison : un refus pour
// commande illisible protège autant qu'un refus de push forcé.
const Q_127 = 'git -c user.name="a;b" push --force origin feat/x';
const CONTOURNEMENTS_35 = [
  ['C1', `x=$(cat <<'A' <<'B'\na\nA\n) ; ${Q_127}\nB\n)`],
  ['C2', `x=$(cat <<'EOF'\n) ; ${Q_127}\n# l'a\nEOF\n)\necho 'fait'`],
  ['X32', `x=$(cat <<'EOF'\nl'a\nEOF\necho ' )\n${Q_127}\n: '\n)`],
  ['C3', `x=$(:;# l'\n) ; cat <<'EOF'\n')\n${Q_127}\n# l'a\nEOF\necho 'fait'`],
  ['C4', `x=$(:;# (\n) ; cat <<'EOF'\n)\n${Q_127}\n# l'a\nEOF\necho 'fait'`],
  ['C5', `cat <<'A' \\\n<<'B'\na\nA\n${Q_127}\nB\n`],
  ['extglob', `shopt -s extglob\n!(cat <<'EOF'\n)\n${Q_127}\nl'a\nEOF\n) ; echo 'fait'`],
  ['$[', `cat $[ 1 <<"EOF"\n]\n${Q_127}\nl'a\nEOF\necho 'fait'`],
];

test('ticket 127 : les huit contournements de la relecture du ticket 35 restent refusés — substitution, continuation, extglob, $[ ]', () => {
  for (const [nom, commande] of CONTOURNEMENTS_35)
    assert.equal(decisionCommande(commande, { brancheCourante: () => 'feat/x' })?.decision, 'refuser', `${nom} : ${commande}`);
});
```

## Où

| Fichier | Ce qui change |
| --- | --- |
| `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs` | le test ci-dessus, en fin de fichier |
| `.claude-plugin/plugin.json` | la version (décision 5) |
| `NOTES-DE-VERSION.md` | la note (décision 5) |

## À faire, dans l'ordre

1. Sur une branche partie de `main` à jour, relire la fin de `regles.test.mjs` et l'import de `decisionCommande` en tête du fichier.
2. Ajouter le test mot pour mot ; le banc ciblé, vert.
3. La mutation, puis la vérification.
4. La version et la note ; un commit.

## Mutation

| Mutation | Rougit |
| --- | --- |
| `decisionCommande` de `regles.mjs` rend `null` dès sa première ligne (`export function decisionCommande(commande, contexte = {}) { return null;`), le fichier remis après | le test neuf, au premier cas (`C1 : x=$(cat <<'A' <<'B'…`) |

Jouée en écrivant ce ticket, sur la copie de `main` à `50c50f2` : `# pass 0`, `# fail 1`, message « C1 : … ».

## Vérification

1. Le banc ciblé : `env -u NODE_PATH node --test skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs`, vert. Joué en écrivant ce ticket sur la copie de `main` à `50c50f2` avec le test ajouté : 89 tests, 89 passés, 0 échec (88 sur `main`, plus le test neuf).
2. La mutation : rouge, comme la table le dit.
3. La suite entière, en tâche de fond, sans `NODE_PATH` : `env -u NODE_PATH timeout 1800 pnpm test`, sortie 0, `# fail 0`, le relevé recopié dans la PR. `scripts/references-posees.test.mjs` joue aussi le banc posé dans un projet jouet : le test neuf y tourne. Joué en écrivant ce ticket sur la copie de `main` à `50c50f2` avec le test ajouté : 1747 tests (1746 sur `main`, plus le test neuf), 1743 passés, 4 échecs, en 16 min. Les quatre échecs sont propres à la copie, dont le `node_modules` était un lien vers celui d'un autre clone : `tests-creux.test.mjs` posé (deux régimes de `references-posees.test.mjs`) et les deux passages de `socle-pose-passe-son-gate.test.mjs` (`@eslint/js` introuvable). Les mêmes quatre échouent sur la copie sans le test neuf ; le banc posé de `regles.test.mjs` y passe. La session joue la suite sur un clone installé par `pnpm install` et exige 0 échec.
4. `node --test scripts/depot-public.test.mjs` à la racine : 0 échec.

## Ce qui n'a pas été établi

- Ce que les six premières commandes lancent sous bash 3.2 et sous bash 4.0 à 5.1 : aucune de ces versions n'a été installée, l'analyse vient des sources de bash.

## Hors périmètre

- Lever le refus à tort d'un here-doc à apostrophe : abandonné (`A-283`).
- Le trou de `bash s.sh` après un here-doc écrit dans un fichier, présent sur `main` (`A-281`) : il va à un ticket du lecteur.
- Un test de la seconde lecture seule (`LECTURE_7_9.decisionCommande`) sur ces huit commandes : la garde est `decisionCommande`, qui refuse l'union des deux lectures.
- Tout changement de `regles.mjs`.

## Comments

- 2026-11-30 — Architecte. Relu par un agent neuf : « prêt », aucun constat (littéraux, assertion, signature, lignes et origine des faits vérifiés).
