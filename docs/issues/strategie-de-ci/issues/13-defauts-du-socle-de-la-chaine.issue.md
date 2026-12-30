# Les défauts du socle de la chaîne, dans un dépôt sans API

Status: Fait — PR MAJ-agency/skills#410
Type: bug
Modèle: opus — il modifie la garde des commandes (`regles.mjs`) : une erreur y ouvrirait un contournement des hooks git.
Blocked by: —
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/socle-chaine-de-production/SKILL.md`, `skills/chaine/socle-chaine-de-production/references/` (`ci/ci.yml`, `ci/pr-titre.yml`, `circleci/config.yml`, `chaine.json`, `docs-agents/pieges.md`, `agent/regles.mjs` et son banc), `skills/chaine/socle-chaine-de-production/scripts/changer-de-ci.mjs` et son banc, `skills/monorepo/socle-tests/references/actions/mutation.yml`, `.github/workflows/` (`ci.yml`, `attribution.yml`, `publier-paquet.yml`), `skills/chaine/revue-de-ticket/scripts/contexte-ticket.test.mjs`, `skills/chaine/tickets/references/scripts/verify/` (`tickets-gate.test.mjs`, `tickets.test.mjs`), `scripts/pose-du-socle-textes.test.mjs`, `scripts/socle-pose-passe-son-gate.test.mjs`, `scripts/depot.test.mjs`, `scripts/bancs-lisent.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (A-32, A-33). Suite des tickets [11](11-pose-du-socle-sans-blocage.issue.md) et [12](12-racine-sans-api-et-hooks-graphify.issue.md). Les défauts de `socle-monorepo` sont au ticket [14](14-defauts-de-la-racine-du-socle.issue.md), et le formulaire de CI au ticket [17](17-formulaire-de-ci-sans-api.issue.md).

## Le défaut

Relevé le 2026-12-29, en posant la 10.9.0 sur le dépôt d'essai, neuf et sans API, sous GitHub Actions. Relu le 2026-12-30 sur la 10.10.0 : chaque défaut y est encore. « Étape n » désigne une étape de `socle-chaine-de-production`.

1. **`test-db` est vert sans rien tester.** Sans API, `pnpm --filter @<scope>/<projet>-api test:db` écrit « No projects matched the filters » et sort en 0. Il fait de même si le paquet de l'API change de nom.
2. **`pr-titre` est rouge sur la PR de la pose.** Il exige une section de revue, et aucune étape ne parle de cette PR.
3. **Le message de commit imposé pour les ADR est refusé.** L'étape 4 impose un en-tête de 153 caractères ; `commitlint.config.mjs` en accepte 120.
4. **Aucune étape ne dit où pousser la pose.** L'étape 2, point 9, crée `develop` depuis `main` ; les commits de la chaîne viennent après, à l'étape 4, qui ne nomme ni branche, ni push, ni PR.
5. **Le compte des hooks est périmé.** L'étape 3 attend « quatre hooks présents (deux graphify, deux agent) ». Le fragment de la chaîne en porte six, la racine ajoute `garde-documentation`, et graphify 0.9.138 en a posé trois.
6. **La recherche des repères oubliés trouve des fichiers corrects.** L'étape 3 cherche `{{[A-Z_]+}}` partout : elle trouve les gabarits de `docs/agents/gabarits/` et le banc `double-relecture.test.mjs`, qui doivent garder leurs repères.
7. **La pose réclame un Relecteur inutile.** L'étape 3 finit par demander un Relecteur avant la première PR, alors que le gabarit `chaine.json` pose `relecture.mode` à `suspendue`. Dans l'étape 2, point 2, la phrase sur `mode` attache « ni Relecteur ni session de relecture » à `active`. Le `$comment` de `chaine.json` dit que le gabarit vaut `active`.
8. **L'en-tête des deux gabarits de CI dit que les deux CI sont posées.** `ci/ci.yml` : « Posée avec .circleci/config.yml : une seule des deux est active ». `circleci/config.yml` porte la phrase inverse. L'étape 2, point 6, n'en pose qu'une.
9. **Des bancs du plugin comptent comme des preuves du projet.** `maj-preuves` lit des titres étiquetés dans les textes d'essai de `contexte-ticket.test.mjs`, `tickets-gate.test.mjs` et `tickets.test.mjs`. `check:tickets` écrit trois avertissements à chaque passage. Plus grave : une règle du projet nommée `RULE_ALL_SOC-1`, avec un cas `nominal`, est rendue « prouvée » par `tickets-gate.test.mjs`, sans aucun test du projet.
10. **`/graphify` est refusé une fois la chaîne posée.** `garde-commandes` refuse trois blocs du skill de graphify 0.9.138 : celui qui écrit `graphify-out/.graphify_python` au début, celui qui l'écrit s'il manque, et celui du nettoyage final. Deux causes : la garde compte `2>/dev/null` comme un fichier écrit, et elle refuse un programme donné par une variable affectée plusieurs fois.
11. **Trois actions visent Node.js 20**, que GitHub a déclaré obsolète : chaque run porte l'avertissement. Ce sont `actions/checkout` v4.4.0 et `actions/setup-node` v4.4.0, dans `ci.yml`, `pr-titre.yml` et le `mutation.yml` de `socle-tests`. S'y ajoute `actions/upload-artifact` v4.6.2, dans `mutation.yml` seul. Les trois workflows du dépôt `skills` portent les mêmes versions des deux premières. Leur quatrième action, `pnpm/action-setup` v4.4.0, tourne déjà sous Node.js 24.

## Ce qui est à faire

1. **`test-db`**, dans `ci/ci.yml` et `circleci/config.yml`. L'étape « Suites Postgres de l'API (test:db) » regarde d'abord si `apps/api/` existe. Absent : elle écrit « Aucune API dans ce dépôt : test-db n'a rien à vérifier. » et sort en 0. Présent : elle joue `pnpm --filter @{{SCOPE}}/{{PROJET}}-api --fail-if-no-match test:db`. L'option se place avant le nom du script : jouée le 2026-12-30 sur pnpm 12.23.0, sans paquet correspondant, la commande sort en 1 ; avec l'option après `test:db`, elle sort en 0. `scripts/ci/perimetre.mjs` ne change pas. `changer-de-ci.mjs` lit `{{SCOPE}}` et `{{PROJET}}` dans cette commande : son expression, son message et la phrase de « Changer de CI » acceptent l'ancienne forme et la nouvelle.
2. **La PR de la pose**, à l'étape 4. Avant le premier commit : `git switch -c chore/chaine-de-production origin/develop`. Après le dernier : pousser cette branche et ouvrir une PR en brouillon vers `develop`. Jamais de push direct dans `develop`. L'étape dit aussi comment cette PR entre : sa description dit qu'elle entre sans revue ; `pr-titre` y reste rouge et ne bloque pas ; l'administrateur du dépôt la sort du brouillon, attend que les contrôles exigés soient verts sur ce sommet, puis la fusionne. Un vert obtenu sur un brouillon ne suffit pas : des jobs n'y jouent pas. La session ne sort pas la PR du brouillon et ne la fusionne pas.
3. **Le message des ADR** devient `docs(adr): consigne la chaîne de production, les sujets, la recette, la relecture indépendante et la CI`.
4. **Les hooks**, à l'étape 3 : les nommer au lieu de les compter. Le texte demande les six du fragment `settings-hooks.json`, `garde-documentation`, ceux de graphify, et `pnpm check:settings` vert.
5. **Les repères**, à l'étape 3 : la recherche devient `git grep -nE '\{\{[A-Z_]+\}\}' -- ':!docs/agents/gabarits' ':!scripts/**/*.test.mjs'`, jouée après `git add -A`, et ne rend rien.
6. **Le Relecteur.** L'étape 3 ne demande d'en lancer un que si `relecture.mode` vaut `active`. L'étape 2, point 2, dit d'abord ce que fait `suspendue`, la valeur du gabarit, puis ce que fait `active`. Le `$comment` de `chaine.json` dit que le gabarit vaut `suspendue`, et que `active` est la valeur lue sans la sous-clé.
7. **L'en-tête des gabarits de CI** : dire que le dépôt ne porte que cette CI, et que l'entrée `changer-de-ci` du skill la remplace par l'autre.
8. **Les textes d'essai des trois bancs** : leurs titres étiquetés s'écrivent en deux morceaux réunis à l'exécution, pour que `titresEtiquetes` de `paquet/preuves.mjs` n'en lise aucun dans le fichier. Le comportement testé ne change pas, et le paquet non plus.
9. **graphify et la garde.**
   - Dans `regles.mjs`, `ecritPuisExecute` ne compte plus comme un fichier écrit une redirection dont la cible est écrite littéralement `/dev/null`. Une cible donnée par une variable compte toujours, même si elle vaut `/dev/null`. Rien d'autre ne change dans la garde. Le bloc du nettoyage final passe alors.
   - `docs-agents/pieges.md` donne la commande qui remplace les deux blocs restants. La garde l'accepte, et elle a été jouée le 2026-12-30 :

     ```bash
     mkdir -p graphify-out && uv tool run --from graphifyy python -c "import os, sys; open('graphify-out/.graphify_python', 'w', encoding='utf-8').write(sys.executable); open('graphify-out/.graphify_root', 'w', encoding='utf-8').write(os.getcwd())"
     ```
10. **Les actions**, dans les trois gabarits et dans les trois workflows de `skills`, épinglées à des versions qui tournent sous Node.js 24. Les empreintes ont été lues le 2026-12-30 dans le dépôt de chaque action, par `git ls-remote --tags` et le `action.yml` de chaque étiquette :
    - `actions/checkout@3d3c42e5aac5ba805825da76410c181273ba90b1 # v7.0.1` ;
    - `actions/setup-node@249970729cb0ef3589644e2896645e5dc5ba9c38 # v6.5.0` ;
    - `actions/upload-artifact@b7c566a772e6b6bfb58ed0dc250532a479d7789f # v6.0.0`, dans `mutation.yml` : son `action.yml` ne diffère de la v4.6.2 que par la version de Node.js, et son code source est le même.

    Seules les lignes `uses:` changent. Dans `publier-paquet.yml`, `setup-node` écrit les mêmes lignes de registre et de jeton ; il n'écrit plus `always-auth`, que ce workflow n'utilise pas.
11. **La version** : le correctif suivant de `main`, avec sa note. Un projet déjà posé reprend les gabarits de sa CI, `scripts/agent/regles.mjs`, `docs/agents/pieges.md` et les trois bancs.

## Tests attendus

| Comportement | Preuve |
| --- | --- |
| Sous chaque CI, la commande de l'étape `test:db`, lue dans le fichier posé et jouée avec un faux `pnpm` : sans `apps/api/`, la phrase, la sortie 0 et aucun appel à `pnpm` ; avec `apps/api/`, un seul appel, dont la liste entière des arguments est `--filter`, `@<scope>/<projet>-api`, `--fail-if-no-match`, `test:db` ; `pnpm` en échec, l'étape en échec | `scripts/socle-pose-passe-son-gate.test.mjs`, test neuf |
| Le `ci.yml` et le `config.yml` posés passent `check:actions` ou `check:circleci`, et `check:ci` | `scripts/socle-pose-passe-son-gate.test.mjs`, ses tests actuels, pour `check:actions` et `check:circleci` ; `scripts/references-posees.test.mjs`, son test actuel, qui joue `check:ci` sous chaque CI ; `scripts/depot.test.mjs`, ses deux assertions sur la commande mises à jour |
| `changer-de-ci` lit les deux formes de la commande, dans les deux sens | `skills/chaine/socle-chaine-de-production/scripts/changer-de-ci.test.mjs`, test neuf |
| Chaque en-tête de commit imposé par l'étape 4 a 120 caractères au plus | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| L'étape 4 nomme la branche, son départ d'`origin/develop`, le push de cette branche et la PR en brouillon vers `develop` ; elle interdit le push direct dans `develop`, et aucune de ses commandes n'en fait un | même fichier, test neuf |
| L'étape 4 dit que la description annonce l'absence de revue, que `pr-titre` reste rouge sans bloquer ; elle donne dans cet ordre les gestes de l'administrateur : sortir du brouillon, attendre les contrôles exigés verts sur ce sommet, fusionner ; elle dit qu'un vert de brouillon ne suffit pas, et que la session ne sort pas la PR du brouillon ni ne la fusionne | même fichier, test neuf |
| L'étape 3 nomme chaque script de `settings-hooks.json`, lu dans le fragment, `garde-documentation`, les hooks de graphify et `pnpm check:settings` vert, sans aucun compte | même fichier, test neuf |
| La commande de recherche, lue dans l'étape 3 et jouée sur la chaîne posée, ne rend rien ; un repère ajouté à `docs/agents/chaine-admin.md` est trouvé | `scripts/socle-pose-passe-son-gate.test.mjs`, test neuf |
| L'étape 3 lie le Relecteur à `active` ; l'étape 2, point 2, attache « ni Relecteur ni session de relecture » à `suspendue` ; l'étape 2 et le `$comment` donnent au gabarit la valeur que porte sa clé `relecture.mode`, et le `$comment` dit que `active` est la valeur lue sans la sous-clé | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| L'en-tête de chacun des deux gabarits de CI dit que le dépôt ne porte que cette CI et que `changer-de-ci` la remplace par l'autre ; aucun ne dit être posé avec l'autre | même fichier, même test |
| Aucun banc posé ne porte de titre que `titresEtiquetes` lit ; une règle fictive `RULE_ALL_SOC-1`, ajoutée au projet posé, n'est pas « prouvée » | `scripts/socle-pose-passe-son-gate.test.mjs`, test neuf |
| Chaque commande de la section « Les commandes du test de la garde » reçoit son verdict, et son motif quand elle est refusée. Les refus de `ECRIT_PUIS_EXECUTE` restent des refus | `skills/chaine/socle-chaine-de-production/references/agent/regles.test.mjs`, test neuf et ses tests actuels |
| `pieges.md` donne la commande de remplacement, et la garde l'accepte : le test lit la commande dans le bloc de ce fichier | `scripts/pose-du-socle-textes.test.mjs`, test neuf ; pas dans `regles.test.mjs`, qui se pose dans les projets, où `pieges.md` a un autre chemin |
| Les trois gabarits et les trois workflows de `skills` portent les empreintes du point 10, et aucune v4 de ces trois actions | `scripts/depot.test.mjs`, test neuf ; son test actuel sur les empreintes communes aux gabarits et à la CI de `skills` |
| `publier-paquet.yml` publie encore | `scripts/publier-paquet.test.mjs` pour sa forme ; la publication elle-même sans test : lue sur un essai à blanc du workflow, puis sur la première version publiée |
| L'avertissement Node.js 20 a disparu | sans test : seul un run réel l'écrit ; lu sur la première CI du dépôt d'essai après sa repose |
| La note nomme les fichiers qu'un projet déjà posé reprend, ceux du point 11 | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| La première note est celle de la version de `plugin.json` | `scripts/depot.test.mjs`, ses tests actuels |
| La version monte | sans test : aucun contrôle du dépôt ne la compare à celle de `main` ; lue sur le diff de la PR |
| La conduite d'une session qui suit ces textes | sans test : aucun banc ne joue une session |

## Les commandes du test de la garde

Chacune a été jouée le 2026-12-30 par `decisionCommande`, sur la garde de la 10.10.0 et sur une copie qui porte le seul correctif du point 9. « Écrit puis exécuté » et « hooks git » sont les motifs de refus de `RAISON_ECRIT_PUIS_EXECUTE` et de `RAISON_HOOKS_GIT`.

| Commande | Garde actuelle | Après le correctif |
| --- | --- | --- |
| `rm x 2>/dev/null; $(cat p.txt) s.py` | refusée, écrit puis exécuté | acceptée |
| `rm x 2>/dev/null; $P s.py` | refusée, écrit puis exécuté | acceptée |
| `rm x 2>/dev/null; $P -c 'print(1)'` | refusée, écrit puis exécuté | acceptée |
| le bloc du nettoyage final de graphify, ci-dessous | refusée, écrit puis exécuté | acceptée |
| la commande de `pieges.md`, au point 9 | acceptée | acceptée |
| `rm x 2>/dev/null; P=a; P=b; $P s.py` | refusée, écrit puis exécuté | refusée, hooks git |
| `rm x 2>/dev/null; P=$(cat p.txt); $P s.py` | refusée, écrit puis exécuté | refusée, hooks git |
| `rm x > s.sh; $(cat p.txt) s.py` | refusée, écrit puis exécuté | refusée, écrit puis exécuté |
| `rm x > s.sh; $P s.py` | refusée, écrit puis exécuté | refusée, écrit puis exécuté |
| `rm x 2>/dev/null > s.sh; $P s.py` | refusée, écrit puis exécuté | refusée, écrit puis exécuté |
| `rm x 2>$F; $P s.py` | refusée, écrit puis exécuté | refusée, écrit puis exécuté |
| `F=/dev/null; rm x 2>$F; $P s.py` | refusée, écrit puis exécuté | refusée, écrit puis exécuté |
| `printf x > /dev/nullx; $P s.py` | refusée, écrit puis exécuté | refusée, écrit puis exécuté |

Le bloc du nettoyage final, recopié tel quel du `skill.md` de graphify 0.9.138 (paquet `graphifyy`, licence Apache-2.0) :

```bash
$(cat graphify-out/.graphify_python) -c "
import json
from pathlib import Path
from datetime import datetime, timezone
from graphify.detect import save_manifest

# Save manifest for --update
detect = json.loads(Path('graphify-out/.graphify_detect.json').read_text(encoding=\"utf-8\"))
extract = json.loads(Path('graphify-out/.graphify_extract.json').read_text(encoding=\"utf-8\"))
INPUT_PATH = Path('graphify-out/.graphify_root').read_text(encoding=\"utf-8-sig\").strip()
# In --update mode, 'all_files' carries the full corpus; 'files' is the changed
# subset. Full-rebuild mode populates only 'files', so the fallback handles that.
# root= relativizes the manifest keys to the scan root (same base as the build),
# so the on-disk manifest is portable across clones/machines and a later --update
# matches cached files instead of missing every one (#1417).
#
# Only stamp semantic files (docs/papers/images) that ACTUALLY produced output:
# a detected file whose chunk failed or was omitted must stay unstamped so the
# next --update re-queues it, otherwise it is marked done and its content is lost
# forever (#2015). This mirrors the library extract path exactly
# (cli._stamped_manifest_files + clear_semantic + scan_corpus); do not stamp the
# raw corpus. Code files are always stamped (AST is deterministic); only semantic
# types are gated on output.
from graphify.cli import _stamped_manifest_files
_corpus = detect.get('all_files') or detect['files']
# A file a subagent only partly read DID produce output, so the stamp filter alone would
# keep it - but its node set covers just the head of the file, and stamping it means
# detect_incremental reads it as done and never re-queues it, leaving the truncated graph
# live forever. Name those files so they stay unstamped and are retried next run (#2225).
_pf = Path('graphify-out/.graphify_partial.txt')
_partial = {l.strip() for l in _pf.read_text(encoding=\"utf-8\").splitlines() if l.strip()} if _pf.exists() else set()
_manifest_files = _stamped_manifest_files(_corpus, extract, Path(INPUT_PATH), partial_source_files=_partial)
# Files dispatched this run (the changed subset) but NOT stamped above still carry
# a stale semantic_hash from a prior run; clear it so detect_incremental re-queues
# them instead of reading them as unchanged (#1948).
_sem_types = ('document', 'paper', 'image')
_dispatched = {f for t, fl in detect['files'].items() if t in _sem_types for f in fl}
_stamped = {f for fl in _manifest_files.values() for f in fl}
_cleared = _dispatched - _stamped
# scan_corpus = the RAW full corpus (not the stamp-filtered subset) so in-root
# files newly excluded since last run are dropped rather than masquerading as
# deletions; untouched files' prior rows are still preserved (#1908).
_scan = {f for fl in _corpus.values() for f in fl}
save_manifest(_manifest_files, root=INPUT_PATH, scan_corpus=_scan, clear_semantic=_cleared or None)

# Update cumulative cost tracker
input_tok = extract.get('input_tokens', 0)
output_tok = extract.get('output_tokens', 0)

cost_path = Path('graphify-out/cost.json')
if cost_path.exists():
    cost = json.loads(cost_path.read_text(encoding=\"utf-8\"))
else:
    cost = {'runs': [], 'total_input_tokens': 0, 'total_output_tokens': 0}

cost['runs'].append({
    'date': datetime.now(timezone.utc).isoformat(),
    'input_tokens': input_tok,
    'output_tokens': output_tok,
    'files': detect.get('total_files', 0),
})
cost['total_input_tokens'] += input_tok
cost['total_output_tokens'] += output_tok
cost_path.write_text(json.dumps(cost, indent=2, ensure_ascii=False), encoding=\"utf-8\")

print(f'This run: {input_tok:,} input tokens, {output_tok:,} output tokens')
print(f'All time: {cost[\"total_input_tokens\"]:,} input, {cost[\"total_output_tokens\"]:,} output ({len(cost[\"runs\"])} runs)')
"
rm -f graphify-out/.graphify_detect.json graphify-out/.graphify_extract.json graphify-out/.graphify_ast.json graphify-out/.graphify_semantic.json graphify-out/.graphify_analysis.json graphify-out/.graphify_partial.txt
find graphify-out -maxdepth 1 -name '.graphify_chunk_*.json' -delete 2>/dev/null
rm -f graphify-out/.needs_update 2>/dev/null || true
```

## Hors périmètre

- La durée de `check:bancs` : traitée à part.
- Les citations de `apps/api/CLAUDE.md` dans `criteres-revue.md` : l'étape 3 les fait déjà geler.

## Comments

2026-12-30 — Relu seul trois fois avant le code : 7, 2, puis 4 bloquants et 1 doute, tous corrigés. Les dernières corrections ont été relues par l'architecte, sans nouveau passage — maj-skills:axe-de-relecture, Sonnet

2026-12-30 — Choix pris en codant, hors de ce que le ticket écrit :

- Le test de la recherche des repères vit dans `scripts/pose-du-socle-textes.test.mjs`, et non dans le banc de pose : il lit un `SKILL.md`, ce qu'un banc de `references` ne peut pas déclarer (`.claude/rules/documentation-seule.md`).
- La note de version ajoute `regles.test.mjs` aux fichiers à reprendre : le banc change avec sa garde.
- Un quatrième banc posé portait un titre que `titresEtiquetes` lit : `tests-creux.test.mjs` de `socle-tests`, que le ticket ne nomme pas. Il est corrigé de même, sur décision de l'architecte du 2026-12-30. Le test lit tous les bancs posés, sous chaque CI, avec `socle-tests` et Anchorpost, sans liste de noms.
- `references/CONTENU.md` du socle de la chaîne n'est pas dans la liste du ticket. Une phrase y change : elle redisait la commande de `test:db` et serait devenue fausse.
