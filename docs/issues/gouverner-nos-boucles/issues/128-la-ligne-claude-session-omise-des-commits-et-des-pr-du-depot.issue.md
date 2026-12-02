# La ligne `Claude-Session:` est omise de tous les commits et corps de PR du dépôt, et un workflow refuse une PR qui la porte

Status: ready-for-agent
Type: task
Modèle: sonnet — un script, son banc et un workflow à recopier mot pour mot, une section du `CLAUDE.md` et une phrase du `README.md` ; tout a été joué sur une copie de `main` en écrivant ce ticket, rouge puis vert. La règle est `P-69` ; qui veut changer une décision l'écrit à son lanceur, il ne tranche pas.
Label: contre-revue
Blocked by: —
Dépendances: —
Fichiers chauds: `CLAUDE.md` (une section neuve en fin de fichier) ; `README.md` (une phrase après la ligne 211, lue sur `origin/main` à `29fb692`, plugin 9.3.4) ; `scripts/attribution.mjs`, `scripts/attribution.test.mjs` et `.github/workflows/attribution.yml` (neufs) ; `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md` (chaque PR livrée les touche : les PR ouvertes #44, #161, #162 et #182, et les sessions qui livrent les tickets 126 et 127). Aucune PR ouverte ne touche `CLAUDE.md`, `README.md`, `package.json`, `.github/workflows/` ni `scripts/attribution*`. `skills/` est **en lecture seule** : aucun gabarit, aucun prompt de lancement ne change (décision 1).

## Le besoin

Le harnais des sessions cloud demande d'ajouter à chaque message de commit et à chaque corps de PR une ligne d'attribution `Claude-Session:` qui porte l'identifiant réel de la session. Le capitaine fusionne par squash, et le message du squash concatène ceux des commits de la branche : la ligne entre ainsi dans l'historique de `main`. Au relevé (`origin/main` à `29fb692`), les messages de `main` en portent 464. Le dépôt est public, et sa règle d'écriture (`A-275`) interdit tout identifiant de session dans l'arbre ; l'historique le publie quand même.

Le produit a tranché (`P-69`, journal de `map.md`, 2026-12-02) : **la ligne est omise de tous les commits et corps de PR du dépôt**. Le titre de la PR, le ticket et la carte suffisent à retrouver qui a fait quoi. Les lignes déjà dans l'historique restent (`P-63` (2)). Le ticket 125, décision 8, avait appliqué la règle à sa seule PR, et les prompts de ce programme la répètent depuis par une ligne de situation particulière.

Le besoin : **toute session qui écrit dans ce dépôt reçoit la consigne, et une PR dont un commit ou le corps porte la ligne est refusée par la CI**.

## Le relevé, sur `main`

- `skills/chaine/architecte/references/lancement.md` (l. 103-113) donne aux sessions lancées par un architecte la ligne « Commits : jamais `git commit --amend` ; une correction est un commit de plus. », après les deux lignes du produit ; `skills/chaine/socle-chaine-de-production/references/docs-agents/chaine-de-production.md` § 5 (l. 113) la porte dans le gabarit d'une fille, et `skills/chaine/relecteur/references/prompt-session.md` (l. 16) dans le prompt d'une session de relecture. Les bancs `scripts/depot.test.mjs` (l. 572-573) et `scripts/relecteur.test.mjs` (l. 155, 165) exigent que ces lignes soient identiques d'un fichier à l'autre, mot pour mot.
- Ces trois textes sont des **gabarits du plugin** : `socle-chaine-de-production` pose `chaine-de-production.md` dans chaque projet client, et les architectes des projets lancent leurs sessions avec `lancement.md`. Les dépôts des projets sont privés ; `P-69` vaut pour le dépôt `skills`.
- Aucun texte du plugin ne nomme la ligne `Claude-Session:` (`git grep` : seuls des tickets, la carte, la passation et deux annexes d'essai, dont les valeurs sont `<session>`).
- `CLAUDE.md` à la racine de `skills` ne porte aucune règle sur les commits.
- La CI de PR est `.github/workflows/ci.yml` : un job `bancs`, déclenché par `pull_request` vers `main` sans `types` (donc `opened`, `synchronize`, `reopened`), extraction à profondeur 1, puis `pnpm test`, qui dure de 16 à 22 minutes. `.github/workflows/depot-public.yml` ne tourne qu'au push sur `main`.
- Le banc du dépôt public (`scripts/depot-public.test.mjs`) lit l'arbre, jamais l'historique ni les PR (ticket 125, décisions 4 et 8) : il ne peut pas voir un message de commit.

## Décisions

1. **La consigne vit dans le `CLAUDE.md` de `skills`, et dans aucun gabarit.** Toute session dont l'arbre de travail contient ce dépôt charge son `CLAUDE.md` : la session de ticket, le capitaine, la session de relecture, la session de l'architecte, et une session à plusieurs dépôts, qui charge le `CLAUDE.md` de chacun. La consigne d'attribution du harnais dit elle-même que les instructions de l'utilisateur sur ces lignes, « such as a CLAUDE.md », passent avant elle. Les gabarits (`lancement.md`, `chaine-de-production.md` § 5, `prompt-session.md`) restent tels quels pour trois raisons : ils sont posés et recopiés dans des projets privés, où `P-69` ne vaut pas ; leurs lignes de consignes sont gardées mot pour mot par deux bancs, et les changer changerait le contrat de tous les projets ; une ligne conditionnelle (« dans un dépôt public… ») ajouterait aux prompts de tous les projets une règle qui ne sert qu'ici. C'est la solution la plus étroite qui couvre toute session qui écrit dans `skills`.
2. **Le texte de la section**, ajouté en fin de `CLAUDE.md`, mot pour mot (« Le code, mot pour mot », 4). Il dit la règle, sa raison, ce qui reste (`Co-Authored-By:`) et le contrôle.
3. **Le contrôle est un workflow à part, `attribution.yml`, et non une étape de `ci.yml`.** Le corps d'une PR change sans push : seul l'événement `edited` le revoit. Ajouter `edited` à `ci.yml` relancerait les 16 à 22 minutes de `pnpm test` à chaque édition du titre ou du corps, et sa concurrence (`cancel-in-progress: true`) annulerait le job `bancs` en cours. Un workflow à part se rejoue à `opened`, `edited`, `synchronize` et `reopened` en quelques secondes, sans toucher aux bancs.
4. **Le script lit la PR comme `actions/checkout` l'extrait.** Sur `pull_request`, l'extraction est `refs/pull/<n>/merge`, un commit de fusion dont le premier parent est `main` et le second la tête de la PR : les commits de la PR sont `HEAD^1..HEAD^2`, ceux de la branche et eux seuls, merges de `main` dans la branche compris, l'historique de `main` exclu. L'extraction est à `fetch-depth: 0`, faute de quoi `HEAD^2` manque : le script sort alors en 2, jamais en vert muet. Le corps se lit dans le fichier de l'événement (`GITHUB_EVENT_PATH`, `pull_request.body`) et n'est jamais interpolé dans une commande ; le workflow n'a que `contents: read` et aucun secret, et une PR de fourche y passe comme une autre. Hors CI, le même script lit `origin/main..HEAD`, sans corps : une session le joue avant un push.
5. **La forme refusée est une ligne qui commence par `Claude-Session:`**, casse et blancs de tête ignorés, blancs admis avant le deux-points. Une mention du nom en cours de ligne (« la ligne `Claude-Session:` est omise », dans un ticket ou une note) passe : c'est la ligne d'attribution qui publie l'identifiant, non le mot. `Co-Authored-By:` passe. Un refus nomme le commit (12 caractères) ou « corps de la PR », et le numéro de ligne, jamais la valeur.
6. **Les lignes déjà dans l'historique restent** (`P-63` (2)) : le contrôle ne lit que les commits de la PR, jamais `main`. Le banc le prouve : le commit de base de son jouet porte la ligne, et le cas vert passe.
7. **Un banc dans `pnpm test`**, `scripts/attribution.test.mjs`, prouve le script sur un dépôt jouet construit comme l'extraction d'une PR, et garde la section du `CLAUDE.md` et la forme du workflow (« Le code, mot pour mot », 2). Le chemin CI du script (`GITHUB_EVENT_PATH` vers un événement de PR, `HEAD` à deux parents) est éprouvé par `pnpm test` : chaque cas « sur une PR » du test 2 pose `GITHUB_EVENT_PATH` vers l'événement factice que le banc écrit dans son jouet, dont `HEAD` est un commit de fusion. **Le banc vide `GITHUB_EVENT_PATH` dans son environnement de base** (`GITHUB_EVENT_PATH: ""` dans `ENV`) : `environnementDeBanc()` (`socle-monorepo/references/scripts/docs/environnement-de-banc.mjs`, l. 12-18) la garde, et dans le job `bancs` d'une PR elle vise l'événement réel ; sans ce vidage, l'appel « hors CI » du banc lirait l'événement réel et sortirait en 2. Le script lit une valeur vide comme absente. Le workflow lui-même ne se joue qu'en CI : la preuve vivante est sur la PR (« Vérification », 4).
8. **Le `README.md` le dit**, une phrase à la suite de la ligne 211, qui décrit les deux couches du banc du dépôt public (« Le code, mot pour mot », 5).
9. **Les commits de la session et le corps de sa PR ne portent pas la ligne** (décision 2, et ticket 125, décision 8) ; le workflow neuf le vérifie sur la PR même qui l'ajoute.
10. **La version** : le correctif suivant de `main` au moment de la PR, au troisième chiffre (9.3.5 si `main` est encore à 9.3.4 ; les tickets 126 et 127 livrent en même temps : la session lit `main` juste avant de pousser), dans `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md`. Motif : ticket 125, décision 9, une PR qui ajoute un banc sous `scripts/` n'est plus de documentation seule. La note dit, sous « Ce qui change », que les commits et corps de PR du dépôt `skills` ne portent plus la ligne `Claude-Session:` (`P-69`), que le workflow « Attribution » refuse une PR qui la porte, et qu'aucun gabarit ne change ; sous « Ce qu'un projet fait pour en profiter » : rien, la règle ne vaut que pour ce dépôt.

## Le code, mot pour mot

1. `scripts/attribution.mjs`, neuf :

````js
// Le contrôle de la ligne d'attribution (ticket 128 de gouverner-nos-boucles, P-69) : aucun commit d'une PR et aucun
// corps de PR du dépôt ne porte une ligne `Claude-Session:`, qui publierait un identifiant de session dans l'historique
// de `main` (le squash recopie les messages des commits). Joué par `.github/workflows/attribution.yml` sur chaque PR
// vers `main`, et à la main avant de pousser (`node scripts/attribution.mjs` : `origin/main..HEAD`, sans corps).
// Un refus nomme le commit et le numéro de ligne, jamais la valeur.
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Les numéros (dès 1) des lignes d'un texte qui commencent par `Claude-Session:`, casse et blancs de tête ignorés. */
export function lignesDAttribution(texte) {
  return String(texte ?? "")
    .split(/\r?\n/)
    .flatMap((ligne, i) => (/^\s*claude-session\s*:/i.test(ligne) ? [i + 1] : []));
}

/** Les commits de `plage` dont le message porte la ligne : `[{ sha, lignes }]`. */
export function commitsFautifs(racine, plage, env) {
  const sortie = execFileSync("git", ["log", "--format=%H%x00%B%x1e", plage], {
    cwd: racine,
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  });
  return sortie
    .split("\x1e")
    .map((bloc) => bloc.replace(/^\n/, ""))
    .filter(Boolean)
    .flatMap((bloc) => {
      const [sha, message] = bloc.split("\0");
      const lignes = lignesDAttribution(message);
      return lignes.length ? [{ sha, lignes }] : [];
    });
}

/**
 * Sur une PR (`GITHUB_EVENT_PATH`) : les commits de `HEAD^1..HEAD^2` (l'extraction de `refs/pull/<n>/merge`, à
 * profondeur 0) et le corps lu dans l'événement. Hors CI : `origin/main..HEAD`. Sortie 0, 1 (trouvaille), 2 (illisible).
 */
export function principal(env = process.env, racine = process.cwd()) {
  let plage = "origin/main..HEAD";
  let corps = null;
  if (env.GITHUB_EVENT_PATH) {
    const evenement = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
    if (!evenement.pull_request) {
      console.error("attribution : l'événement n'est pas une PR");
      return 2;
    }
    plage = "HEAD^1..HEAD^2";
    corps = evenement.pull_request.body ?? "";
  }
  let commits;
  try {
    commits = commitsFautifs(racine, plage, env);
  } catch {
    console.error(`attribution : git log ${plage} illisible : l'extraction de la PR doit être à fetch-depth 0`);
    return 2;
  }
  const fautes = commits.map(({ sha, lignes }) => `commit ${sha.slice(0, 12)}, ligne ${lignes.join(", ")} : ligne Claude-Session:`);
  if (corps !== null) fautes.push(...lignesDAttribution(corps).map((n) => `corps de la PR, ligne ${n} : ligne Claude-Session:`));
  for (const f of fautes) console.error(f);
  console.log(`attribution : ${fautes.length} trouvaille(s), ${plage}${corps === null ? "" : " et le corps de la PR"}`);
  return fautes.length ? 1 : 0;
}

/** Vrai quand ce module est lancé en ligne de commande, par quelque chemin que ce soit (`A-50`). */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) process.exitCode = principal();
````

2. `scripts/attribution.test.mjs`, neuf :

````js
// Le banc du contrôle de la ligne d'attribution (ticket 128 de gouverner-nos-boucles, P-69) : `scripts/attribution.mjs`
// rougit sur un commit de la PR ou un corps de PR qui porte la ligne `Claude-Session:`, passe sans, et ne lit pas
// l'historique de `main`. La ligne s'écrit ici en morceaux : ce fichier ne la porte pas en tête de ligne.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { environnementDeBanc } from "../skills/chaine/sujet/scripts/depot-jouet.mjs";
import { lignesDAttribution } from "./attribution.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const SCRIPT = join(ICI, "attribution.mjs");
const LIGNE = "Claude" + "-Session: https://claude.ai/code/<session>";
// `environnementDeBanc()` garde `GITHUB_EVENT_PATH` : dans le job `bancs` d'une PR, il vise l'événement réel. Le banc
// le vide, et chaque cas « sur une PR » le pose vers l'événement factice de son jouet.
const ENV = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "t", GIT_AUTHOR_EMAIL: "t@example.org", GIT_COMMITTER_NAME: "t", GIT_COMMITTER_EMAIL: "t@example.org", GITHUB_EVENT_PATH: "" };

test("lignesDAttribution : la ligne, sa casse, ses blancs de tête ; pas Co-Authored-By ni une mention en cours de ligne", () => {
  assert.deepEqual(lignesDAttribution(`fix: x\n\nCo-Authored-By: C <n@example.org>\n${LIGNE}`), [4]);
  assert.deepEqual(lignesDAttribution(`a\r\n  claude-session : x`), [2]);
  assert.deepEqual(lignesDAttribution("la ligne `Claude-Session:` est omise"), []);
  assert.deepEqual(lignesDAttribution(null), []);
});

function jouet(messageDeBranche, corps) {
  const d = mkdtempSync(join(tmpdir(), "attribution-"));
  const g = (...a) => execFileSync("git", a, { cwd: d, env: ENV, encoding: "utf8" }).trim();
  g("init", "-q", "-b", "main");
  writeFileSync(join(d, "a"), "1\n");
  g("add", "a");
  g("commit", "-q", "-m", `base\n\n${LIGNE}`); // l'historique de main porte la ligne : il n'est pas lu
  g("update-ref", "refs/remotes/origin/main", "HEAD");
  g("switch", "-q", "-c", "pr");
  writeFileSync(join(d, "a"), "2\n");
  g("commit", "-q", "-am", messageDeBranche);
  const tete = g("rev-parse", "HEAD");
  g("switch", "-q", "--detach", "main");
  g("merge", "-q", "--no-ff", "-m", "Merge pr into main", tete); // ce qu'extrait actions/checkout
  const evenement = join(d, "evenement.json");
  writeFileSync(evenement, JSON.stringify({ pull_request: { body: corps } }));
  return { d, evenement, local: () => { g("switch", "-q", "pr"); } };
}
const jouer = (cwd, env) => spawnSync(process.execPath, [SCRIPT], { cwd, env: { ...ENV, ...env }, encoding: "utf8" });

for (const [nom, message, corps, attendu] of [
  ["sans la ligne : vert", "fix: x\n\nCo-Authored-By: C <n@example.org>", "Résumé\n\n🤖 Generated", 0],
  ["un commit de la PR la porte : rouge", `fix: x\n\n${LIGNE}`, "Résumé", 1],
  ["le corps la porte : rouge", "fix: x", `Résumé\n\n${LIGNE}`, 1],
]) {
  test(`attribution sur une PR, ${nom}`, () => {
    const j = jouet(message, corps);
    try {
      const r = jouer(j.d, { GITHUB_EVENT_PATH: j.evenement });
      assert.equal(r.status, attendu, r.stdout + r.stderr);
      assert.ok(!(r.stdout + r.stderr).includes("<session>"), "la valeur ne s'écrit pas");
      j.local();
      const l = jouer(j.d, {});
      assert.equal(l.status, message.includes(LIGNE) ? 1 : 0, "hors CI : origin/main..HEAD, sans corps");
    } finally {
      rmSync(j.d, { recursive: true, force: true });
    }
  });
}

test("attribution sur une PR extraite sans son commit de fusion : sortie 2, jamais un vert muet", () => {
  const j = jouet("fix: x", "Résumé");
  try {
    j.local();
    const r = jouer(j.d, { GITHUB_EVENT_PATH: j.evenement });
    assert.equal(r.status, 2, r.stdout + r.stderr);
    assert.match(r.stderr, /fetch-depth 0/);
  } finally {
    rmSync(j.d, { recursive: true, force: true });
  }
});

test("le CLAUDE.md du dépôt porte la consigne, et le workflow joue le script à profondeur 0, corps édité compris", () => {
  const claude = readFileSync(join(ICI, "..", "CLAUDE.md"), "utf8");
  assert.match(claude, /^## Dépôt public$/m);
  assert.ok(claude.includes("jamais la ligne d'attribution `Claude-Session:`"), "la consigne de P-69");
  const flux = readFileSync(join(ICI, "..", ".github", "workflows", "attribution.yml"), "utf8");
  assert.match(flux, /types: \[opened, edited, synchronize, reopened\]/);
  assert.match(flux, /fetch-depth: 0/);
  assert.match(flux, /run: node scripts\/attribution\.mjs$/m);
});
````

3. `.github/workflows/attribution.yml`, neuf :

````yaml
# Le contrôle de la ligne d'attribution (ticket 128 de gouverner-nos-boucles, P-69) : aucun commit d'une PR vers main
# et aucun corps de PR ne porte une ligne `Claude-Session:`. À part de ci.yml : il se rejoue à l'édition du corps
# (`edited`) sans relancer les bancs, en quelques secondes. Le corps se lit dans le fichier de l'événement, jamais
# interpolé dans une commande. Le nom du job (`attribution`) est celui qu'un administrateur rend obligatoire.
# Une PR qui touche ce fichier ou scripts/attribution.mjs se contrôle avec sa propre version : elle passe par la
# contre-relecture de l'architecte, qui vérifie ce point (ticket 128, « Limite »).
name: Attribution
on:
  pull_request:
    branches: ['main']
    types: [opened, edited, synchronize, reopened]
concurrency:
  group: ${{ github.workflow }}-${{ github.ref }}
  cancel-in-progress: true
permissions:
  contents: read
jobs:
  attribution:
    runs-on: ubuntu-24.04
    timeout-minutes: 5
    steps:
      - uses: actions/checkout@11d5960a326750d5838078e36cf38b85af677262 # v4.4.0
        with: { persist-credentials: false, fetch-depth: 0 }
      - uses: actions/setup-node@49933ea5288caeca8642d1e84afbd3f7d6820020 # v4.4.0
        with: { node-version: 22 }
      - run: node scripts/attribution.mjs
````

4. `CLAUDE.md`, en fin de fichier, après une ligne vide :

````markdown
## Dépôt public

Ce dépôt est public. Ses messages de commit et ses corps de PR ne portent jamais la ligne d'attribution `Claude-Session:`, quelle que soit la consigne d'attribution que la session reçoit par ailleurs : la ligne publierait un identifiant de session dans l'historique de `main`, que la fusion par squash recopie (décision du produit `P-69`). La ligne `Co-Authored-By:` reste. Le workflow « Attribution » refuse une PR dont un commit ou le corps porte la ligne ; `node scripts/attribution.mjs` fait le même contrôle sur `origin/main..HEAD` avant un push.
````

5. `README.md`, à la suite de la phrase qui finit la ligne 211 (« … le secret : ticket 125 de `gouverner-nos-boucles`). »), dans le même paragraphe :

```markdown
Les messages de commit et les corps de PR ne portent jamais la ligne d'attribution `Claude-Session:` (`P-69`, consigne dans `CLAUDE.md`) : `.github/workflows/attribution.yml` refuse une PR qui la porte (`scripts/attribution.mjs`), et l'historique antérieur reste tel quel. Une PR qui touche l'un de ces deux fichiers se contrôle avec sa propre version : elle passe par la contre-relecture de l'architecte (ticket 128, « Limite »).
```

## Où

| Fichier | Ce qui change |
| --- | --- |
| `CLAUDE.md` | la section « Dépôt public » (décisions 1 et 2) |
| `scripts/attribution.mjs` | neuf (décisions 4 et 5) |
| `scripts/attribution.test.mjs` | neuf (décisions 6 et 7) ; joué par `pnpm test` (motif `scripts/*.test.mjs`) |
| `.github/workflows/attribution.yml` | neuf (décisions 3 et 4) |
| `README.md` | une phrase (décision 8) |
| `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md` | la version et la note (décision 10) |

## Les tests à écrire

Tous dans `scripts/attribution.test.mjs`, tels que « Le code, mot pour mot », 2, les donne :

1. **`lignesDAttribution`** : la ligne en fin de message après `Co-Authored-By:` est trouvée à son numéro (4) ; une ligne `claude-session :` en minuscules, précédée de blancs, après un retour `\r\n`, aussi (2) ; une mention en cours de ligne ne l'est pas ; `null` donne `[]`.
2. **Sur une PR, trois cas**, dans un dépôt jouet dont `main` porte déjà la ligne, extrait comme `actions/checkout` le fait (un commit de fusion détaché, `main` en premier parent, la branche en second), avec un fichier d'événement :
   - aucun commit de la branche ni le corps ne porte la ligne : sortie 0 ;
   - le commit de la branche la porte : sortie 1 ;
   - le corps la porte : sortie 1 ;
   - dans les trois cas, la sortie n'écrit pas la valeur (`<session>`) ; puis, sans `GITHUB_EVENT_PATH`, sur la branche (`origin/main..HEAD`) : sortie 1 si le commit la porte, 0 sinon.
3. **Une PR extraite sans son commit de fusion** (`HEAD` n'a qu'un parent) : sortie 2, et l'erreur dit `fetch-depth 0`.
4. **La consigne et le workflow** : `CLAUDE.md` porte le titre `## Dépôt public` et la phrase « jamais la ligne d'attribution `Claude-Session:` » ; `attribution.yml` porte `types: [opened, edited, synchronize, reopened]`, `fetch-depth: 0` et `run: node scripts/attribution.mjs`.

## Mutations

Chacune seule, le fichier remis après. Toutes jouées en écrivant ce ticket, sur une copie de `main` à `29fb692` avec le code ci-dessus.

| Mutation | Rougit |
| --- | --- |
| l'expression de `lignesDAttribution` ne reconnaît plus la ligne (`claude-session\s*:` devient `claude-sessionX:`) | 3 tests sur 6 (test 1, les deux cas rouges du test 2) |
| le corps n'est plus lu (`corps = "";`) | 1 test (le cas « le corps la porte ») |
| la plage devient `HEAD^2..HEAD` (le seul commit de fusion) | 1 test (le cas « un commit de la PR la porte ») |
| `principal` rend toujours 0 | 2 tests (les deux cas rouges) |
| `GITHUB_EVENT_PATH: ""` retiré de `ENV` du banc, le banc lancé avec une variable `GITHUB_EVENT_PATH` réelle qui vise un événement de PR | 3 tests (l'appel « hors CI » des trois cas du test 2 sort en 2) |
| la section « Dépôt public » retirée de `CLAUDE.md` | 1 test (le test 4) |

## Vérification

1. Le banc ciblé, deux fois : `env -u NODE_PATH node --test scripts/attribution.test.mjs`, vert ; puis avec une variable `GITHUB_EVENT_PATH` réelle, comme dans le job `bancs` d'une PR : `echo '{"pull_request":{"body":"x"}}' > "$TMPDIR/evenement.json"` puis `GITHUB_EVENT_PATH="$TMPDIR/evenement.json" env -u NODE_PATH node --test scripts/attribution.test.mjs`, vert. Joué en écrivant ce ticket, sur une copie de `main` à `29fb692` : 6 tests, 6 passés, les deux fois ; sans le vidage de la décision 7, 3 échecs la deuxième fois.
2. Le script sur la copie : un commit sans la ligne au-dessus de `origin/main`, `node scripts/attribution.mjs` sort en 0 (« attribution : 0 trouvaille(s), origin/main..HEAD ») ; un commit de plus qui la porte, sortie 1 (« commit <sha>, ligne 3 : ligne Claude-Session: ») ; lancé par un lien symbolique, même sortie. Avec un événement de PR sur une tête sans commit de fusion, sortie 2 ; avec un événement qui n'est pas une PR, sortie 2. **Joué en écrivant ce ticket, rouge puis vert.** La session ne rejoue pas ce cas sur sa branche : un commit qui porte la ligne entrerait dans l'historique de sa PR.
3. La suite entière, en tâche de fond, sans `NODE_PATH` : `env -u NODE_PATH timeout 1800 pnpm test`, sortie 0, `# fail 0`, le relevé recopié dans la PR (le compte de `main` au départ, plus les six tests neufs). Joué en écrivant ce ticket : `scripts/attribution.test.mjs` et `scripts/depot-public.test.mjs` ensemble, 21 tests, 21 passés ; `scripts/points-d-entree.test.mjs`, 84 sur 84.
4. **La preuve vivante, sur la PR** : le job `bancs` est vert (le banc tourne sous la variable `GITHUB_EVENT_PATH` réelle de la PR, décision 7), et le job `attribution` est vert sur la PR. Puis la session édite le corps de sa PR pour y ajouter, en dernière ligne, la ligne `Claude-Session: <essai du ticket 128>` (une valeur fictive, aucun identifiant), lit le job `attribution` relancé par `edited` : rouge, « corps de la PR, ligne <n> » ; retire la ligne : vert. Les deux liens de jobs vont dans la PR.
5. `node --test scripts/depot-public.test.mjs` à la racine : 0 échec. Les adresses des jouets sont sous `example.org` : une adresse sous un autre domaine y rougit (vu en écrivant ce ticket).
6. `git log origin/main..HEAD --format=%B | grep -ci "^ *claude-session"` sur la branche vaut 0, et `node scripts/attribution.mjs` y sort en 0.

## Le geste de l'administrateur

Le job `attribution` ne bloque une fusion que si la protection de `main` l'exige. Après la fusion, un administrateur ajoute le check `attribution` aux contrôles exigés de `main`, à côté de `bancs` (Settings, Branches, la règle de `main`). D'ici là, le job rougit sans bloquer, et seul le capitaine qui lit les checks de la PR le voit. La PR le dit dans son corps, et l'architecte le porte à la passation.

## Limite

Une PR qui modifie `scripts/attribution.mjs` ou `.github/workflows/attribution.yml` se contrôle avec sa propre version : `pull_request` joue le workflow et le script de la PR, qui peut les neutraliser et passer au vert. Sans `CODEOWNERS`, seule la contre-relecture de l'architecte tient ce point, comme pour `depot-public.yml` (ticket 125, « Limite ») : l'en-tête du workflow et le `README.md` le disent, et le verdict de toute PR qui touche ces fichiers le vérifie.

## Ce qui n'a pas été établi

- Le workflow n'a pas tourné sur GitHub : le jouet reproduit l'extraction de `refs/pull/<n>/merge` (fusion détachée, deux parents), mais la profondeur, la présence de `HEAD^2` à `fetch-depth: 0` et la relance sur `edited` ne se prouvent que sur la PR (« Vérification », 4).
- Le message du squash : le capitaine le compose à partir des commits de la PR (le squash de `29fb692` les concatène) ; un capitaine qui y ajouterait la ligne lui-même ne serait vu par aucun contrôle de PR. La consigne du `CLAUDE.md` le couvre, puisque le capitaine travaille dans ce dépôt.

## Hors périmètre

- Réécrire l'historique de `main` ou retirer les 464 lignes déjà publiées : `P-63` (2) les garde.
- Les gabarits du plugin (`lancement.md`, `chaine-de-production.md` § 5, `relecteur/references/prompt-session.md`) et leurs bancs (décision 1).
- La ligne de situation particulière que les prompts de ce programme portent depuis le ticket 125 : elle devient redondante une fois la section du `CLAUDE.md` sur `main` ; l'architecte décide s'il la garde.
- `docs/agents/issue-tracker.md`, qui décrit la règle d'écriture de l'arbre : la consigne de commit est dans `CLAUDE.md`, le contrôle dans le `README.md`.
- Un contrôle des commentaires de PR : ils n'entrent pas dans l'historique de `main`.

## Comments

- 2026-12-02 — Architecte. Relecture neuve « pas prêt » (banc rouge en CI par `GITHUB_EVENT_PATH`, Vérification 4, limite du contrôle sur sa propre version) ; corrigé par le rédacteur, delta lu par l'architecte. Prêt.
