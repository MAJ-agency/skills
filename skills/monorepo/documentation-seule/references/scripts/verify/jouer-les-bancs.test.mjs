// `check:bancs` (jouer-les-bancs.mjs) : la décision de jouer ou de sauter les tests des scripts installés, puis le témoin
// des lectures. Chaque cas se joue dans un dépôt jouet qui porte les vrais scripts et un test qui note son passage.
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const ICI = fileURLToPath(new URL(".", import.meta.url));
const { environnementDeBanc } = await import(
  existsSync(join(ICI, "../docs/environnement-de-banc.mjs"))
    ? "../docs/environnement-de-banc.mjs"
    : "../../../../socle-monorepo/references/scripts/docs/environnement-de-banc.mjs"
);
const { CIRCLE_BRANCH, GITHUB_HEAD_REF, CHECK_BASE, CHECK_DOC_SEULE, ...SANS_CI } = environnementDeBanc();
const ENV = { ...SANS_CI, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "banc", GIT_AUTHOR_EMAIL: "banc@exemple.invalid", GIT_COMMITTER_NAME: "banc", GIT_COMMITTER_EMAIL: "banc@exemple.invalid" };
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});

// La liste posée pour `check:bancs` ; `scripts/depot.test.mjs` du plugin la compare à celle que pose le socle.
const HORS = ["scripts/", ".github/", ".circleci/", ".husky/", ".claude/chaine.json", ".gitattributes", "commitlint.config.mjs", "package.json", "pnpm-lock.yaml", "*/package.json", "*/pnpm-lock.yaml", ".nvmrc", "apps/api/stryker.config.mjs", "apps/api/stryker.regles.config.mjs"];
const declarations = (bancs = { lit: [], horsDocumentation: HORS }) =>
  JSON.stringify({ prefixes: ["docs/"], extensions: [".md"], exclus: ["scripts/", ".claude/", "apps/"], controles: [{ nom: "build", lit: [] }, { nom: "check:bancs", ...bancs }] });
const LISTE = "scripts/chemins-documentation.json";
const MODULE = "scripts/verify/documentation-seule.mjs";
const PERIMETRE = "scripts/ci/perimetre.mjs";
const NOTEUR = 'import { appendFileSync } from "node:fs";\nimport { test } from "node:test";\ntest("passage", () => appendFileSync(process.env.PASSAGES, "x"));\n';

/** Un dépôt jouet sur `claude/travail`, au sommet de `origin/develop`, `origin/main` et `origin/staging`. */
function depot(fichiers = {}) {
  const racine = mkdtempSync(join(tmpdir(), "jouer-les-bancs-banc-"));
  DOSSIERS.push(racine);
  const projet = join(racine, "le projet");
  const git = (...args) => execFileSync("git", args, { cwd: projet, env: ENV, encoding: "utf8" });
  const ecrire = (f, texte) => {
    mkdirSync(dirname(join(projet, f)), { recursive: true });
    writeFileSync(join(projet, f), texte);
  };
  mkdirSync(join(projet, "scripts/verify"), { recursive: true });
  for (const f of ["documentation-seule.mjs", "jouer-les-bancs.mjs", "jouer-les-bancs-temoin.cjs"]) copyFileSync(join(ICI, f), join(projet, "scripts/verify", f));
  ecrire(LISTE, declarations());
  ecrire("scripts/a.test.mjs", NOTEUR);
  ecrire("apps/api/a.ts", "a\n");
  for (const [f, texte] of Object.entries(fichiers)) ecrire(f, texte);
  git("init", "-q", "-b", "claude/travail");
  git("add", "-A");
  git("commit", "-q", "-m", "racine");
  for (const b of ["develop", "main", "staging"]) git("update-ref", `refs/remotes/origin/${b}`, "HEAD");
  const passages = join(racine, "passages");
  /** Joue `check:bancs` : `{ status, stdout, stderr, joues }`, `joues` vrai si le test qui note son passage a tourné. */
  const jouer = (env = {}, args = ["scripts/*.test.mjs"]) => {
    rmSync(passages, { force: true });
    const r = spawnSync(process.execPath, ["scripts/verify/jouer-les-bancs.mjs", ...args], { cwd: projet, env: { ...ENV, PASSAGES: passages, CHECK_BASE: "origin/develop", ...env }, encoding: "utf8" });
    return { ...r, joues: existsSync(passages) };
  };
  const nettoyer = () => {
    git("reset", "-q", "--hard");
    git("clean", "-fdq");
  };
  return { racine, projet, git, ecrire, jouer, nettoyer };
}
const sautes = (r, motif) => {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.joues, false, r.stdout);
  assert.match(r.stdout, /^check:bancs — tests des scripts installés sautés, base /);
  assert.doesNotMatch(r.stdout, /tests \d/, "aucun `node --test`");
  if (motif) assert.match(r.stdout, motif);
};
const joues = (r, motif, dire) => {
  assert.equal(r.status, 0, `${dire ?? ""} ${r.stdout}${r.stderr}`);
  assert.equal(r.joues, true, `${dire ?? ""} ${r.stdout}`);
  assert.match(r.stdout, /^check:bancs — tests des scripts installés joués, base /);
  assert.match(r.stdout, motif, dire);
};

test("un diff hors de ce que lisent les tests les saute ; le journal dit la base et la raison", () => {
  const { ecrire, jouer } = depot();
  ecrire("apps/api/a.ts", "b\n");
  sautes(jouer(), /base origin\/develop : aucun des 1 fichier\(s\) du diff n'est lu par ces tests/);
  ecrire("docs/a.md", "a\n");
  sautes(jouer(), /aucun des 2 fichier\(s\)/);
});

test("un diff de documentation seule les saute, vers develop comme vers main ; sur la branche staging, ils jouent", () => {
  const { git, ecrire, jouer } = depot();
  ecrire("docs/a.md", "a\n");
  sautes(jouer(), /base origin\/develop/);
  sautes(jouer({ CHECK_BASE: "origin/main" }), /base origin\/main/);
  git("switch", "-q", "-c", "staging");
  joues(jouer(), /base origin\/develop : branche staging/);
});

test("un fichier sous chacun des chemins déclarés les fait jouer, et le journal le nomme", () => {
  const { ecrire, jouer, nettoyer } = depot({ "commitlint.config.mjs": "export default {};\n", "package.json": "{}\n" });
  const fichiers = ["scripts/chaine/x.sh", ".github/workflows/ci.yml", ".circleci/config.yml", ".husky/pre-push", ".claude/chaine.json", ".gitattributes", "commitlint.config.mjs", "package.json", "pnpm-lock.yaml", "outils/package.json", "outils/pnpm-lock.yaml", ".nvmrc", "apps/api/stryker.config.mjs", "apps/api/stryker.regles.config.mjs"];
  assert.equal(fichiers.length, HORS.length);
  for (const f of fichiers) {
    ecrire(f, f.endsWith(".json") ? '{ "private": true }\n' : "# x\n");
    const r = jouer();
    assert.ok(r.stdout.includes(`joués, base origin/develop : le diff touche ${f}, que ces tests lisent.`), `${f} : ${r.stdout}`);
    joues(r, /./, f);
    nettoyer();
  }
  for (const f of ["apps/api/package.json", ".claude/settings.json", "outils/x.mjs"]) {
    ecrire(f, "{}\n");
    sautes(jouer());
    nettoyer();
  }
});

test("un script déplacé de scripts/ vers apps/ compte pour ses deux chemins : ils jouent", () => {
  const { git, jouer } = depot({ "scripts/outil.mjs": "export const long = 'un contenu assez long pour que git y lise un renommage';\n" });
  git("mv", "scripts/outil.mjs", "apps/outil.mjs");
  git("commit", "-q", "-m", "déplacé");
  joues(jouer(), /le diff touche scripts\/outil\.mjs/);
});

test("dans le doute, ils jouent, et le journal dit pourquoi : la base", () => {
  const { git, ecrire, jouer } = depot();
  joues(jouer(), /diff vide ou illisible/, "diff vide");
  ecrire("apps/api/a.ts", "b\n");
  sautes(jouer());
  joues(jouer({ CHECK_BASE: undefined }), /base absente : CHECK_BASE absente ou vide/, "absente");
  joues(jouer({ CHECK_BASE: "" }), /base absente : CHECK_BASE absente ou vide/, "vide");
  joues(jouer({ CHECK_BASE: "origin/inconnue" }), /base origin\/inconnue : CHECK_BASE ne désigne aucun commit du clone/, "inconnue");
  for (const b of ["main", "staging"]) joues(jouer({ CHECK_BASE: `origin/${b}` }), /base de promotion, et le diff n'est pas de documentation seule/, b);
  const seul = git("commit-tree", "-m", "sans ancêtre", git("rev-parse", "HEAD^{tree}").trim()).trim();
  git("update-ref", "refs/remotes/origin/etrangere", seul);
  joues(jouer({ CHECK_BASE: "origin/etrangere" }), /diff vide ou illisible/, "sans ancêtre commun");
});

test("dans le doute, ils jouent, et le journal dit pourquoi : le module, la liste, le périmètre", () => {
  const avec = (fichiers, retires = []) => {
    const d = depot(fichiers);
    if (retires.length) {
      d.git("rm", "-q", ...retires);
      d.git("commit", "-q", "-m", "retrait");
      d.git("update-ref", "refs/remotes/origin/develop", "HEAD");
    }
    d.ecrire("apps/api/a.ts", "b\n");
    return d.jouer();
  };
  joues(avec({}, [MODULE]), /documentation-seule\.mjs absent ou illisible/, "module absent");
  joues(avec({ [MODULE]: "export const x = ;\n" }), /documentation-seule\.mjs absent ou illisible/, "erreur de syntaxe");
  joues(avec({ [MODULE]: "export const decider = () => {};\n" }), /documentation-seule\.mjs est d’avant cette décision/, "sans la fonction");
  joues(avec({}, [LISTE]), /chemins-documentation\.json absent, illisible/, "liste absente");
  joues(avec({ [LISTE]: '{ "controles": ' }), /chemins-documentation\.json absent, illisible/, "liste illisible");
  for (const [bancs, dire] of [[{ lit: [] }, "clé absente"], [{ lit: [], horsDocumentation: [] }, "clé vide"], [{ lit: [], horsDocumentation: "scripts/" }, "clé mal formée"], [{ lit: [], horsDocumentation: ["scripts/", 3] }, "un chemin qui n'est pas un texte"]])
    joues(avec({ [LISTE]: declarations(bancs) }), /« horsDocumentation » de check:bancs absente, vide ou mal formée/, dire);
  for (const texte of ["export const x = 1;\n", "// export const BANCS_SI_TOUCHES = true;\n", "export const BANCS_SI_TOUCHES = false;\n"])
    joues(avec({ [PERIMETRE]: texte }), /perimetre\.mjs est d'avant cette règle/, texte);
  sautes(avec({ [PERIMETRE]: "const a = 1;\nexport const BANCS_SI_TOUCHES = true;\n" }));
});

/** Un test vert qui joue `corps` ; `fs`, `cp` et `RACINE` y sont liés. */
const banc = (corps) => `import * as fs from "node:fs";\nimport * as cp from "node:child_process";\nimport { test } from "node:test";\nconst RACINE = process.cwd();\ntest("vert", async () => {\n${corps}\n});\n`;
const fautes = (r) => r.stderr.split("\n").filter((l) => l.startsWith("✗ check:bancs — ")).map((l) => l.slice("✗ check:bancs — ".length));

test("le témoin refuse un test vert qui lit un fichier non déclaré, par chaque chemin de lecture, et nomme le fichier, le script et la clé", () => {
  const lus = Object.fromEntries(["lu", "teste", "copie", "promesse", "flux", "enfant", "enfant-sans-env", "petit-enfant", "lien"].map((n) => [`config/${n}.json`, "{}\n"]));
  const { jouer } = depot({
    ...lus,
    "config/importe.mjs": "export {};\n",
    "config/requis.cjs": "module.exports = 1;\n",
    "config/dossier/x.json": "{}\n",
    ".claude/chaine.json": "{}\n",
    "docs/a.md": "a\n",
    "scripts/lecteur.mjs": 'import { readFileSync } from "node:fs";\nreadFileSync(process.argv[2]);\n',
    "scripts/lu.test.mjs": banc('fs.readFileSync("config/lu.json");'),
    "scripts/teste.test.mjs": banc('fs.existsSync(new URL("../config/teste.json", import.meta.url));'),
    "scripts/copie.test.mjs": banc('fs.copyFileSync("config/copie.json", process.env.PASSAGES + ".copie");'),
    "scripts/promesse.test.mjs": banc('await fs.promises.readFile("config/promesse.json");'),
    "scripts/flux.test.mjs": banc('for await (const _ of fs.createReadStream("config/flux.json"));'),
    "scripts/importe.test.mjs": banc('await import("../config/importe.mjs");'),
    "scripts/requis.test.mjs": banc('(await import("node:module")).createRequire(import.meta.url)("../config/requis.cjs");'),
    "scripts/liste.test.mjs": banc('fs.readdirSync("config/dossier"); fs.readdirSync(".claude"); fs.readdirSync(RACINE);'),
    "scripts/enfant.test.mjs": banc('cp.execFileSync(process.execPath, ["scripts/lecteur.mjs", "config/enfant.json"]);'),
    "scripts/sansenv.test.mjs": banc('const env = { PATH: process.env.PATH };\ncp.spawnSync(process.execPath, ["scripts/lecteur.mjs", "config/enfant-sans-env.json"], { env });\nawait new Promise((f) => cp.spawn("sh", ["-c", `"${process.execPath}" scripts/lecteur.mjs config/petit-enfant.json`], { env }).on("close", f));'),
    "scripts/lien.test.mjs": banc('const l = process.env.PASSAGES + ".lien";\nfs.symlinkSync(RACINE + "/config/lien.json", l);\nfs.readFileSync(l);'),
    "scripts/doc.test.mjs": banc('fs.readFileSync("docs/a.md"); fs.readdirSync("docs");'),
  });
  const r = jouer({ CHECK_BASE: "" });
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stdout, /fail 0/, "tous les tests sont verts");
  const suite = (cle) => `, que check:bancs ne déclare pas. Compléter « ${cle} » de check:bancs dans ${LISTE} (.claude/rules/documentation-seule.md).`;
  const hors = suite("horsDocumentation");
  assert.deepEqual(
    fautes(r),
    [
      `scripts/lu.test.mjs lit config/lu.json${hors}`,
      `scripts/teste.test.mjs teste l'existence de config/teste.json${hors}`,
      `scripts/copie.test.mjs copie config/copie.json${hors}`,
      `scripts/promesse.test.mjs lit config/promesse.json${hors}`,
      `scripts/flux.test.mjs lit config/flux.json${hors}`,
      `scripts/importe.test.mjs importe config/importe.mjs${hors}`,
      `scripts/requis.test.mjs importe config/requis.cjs${hors}`,
      `scripts/liste.test.mjs liste le dossier config/dossier/${hors}`,
      `scripts/liste.test.mjs liste le dossier .claude/${hors}`,
      "scripts/liste.test.mjs liste la racine du projet : aucun chemin de « horsDocumentation » ne peut la couvrir. Lister un dossier précis, et l'y déclarer.",
      `scripts/lecteur.mjs lit config/enfant.json${hors}`,
      `scripts/lecteur.mjs lit config/enfant-sans-env.json${hors}`,
      `scripts/lecteur.mjs lit config/petit-enfant.json${hors}`,
      `scripts/lien.test.mjs lit config/lien.json${hors}`,
      `scripts/doc.test.mjs lit docs/a.md${suite("lit")}`,
      `scripts/doc.test.mjs liste le dossier docs/${suite("lit")}`,
    ].sort(),
  );
});

test("un fichier de documentation lu demande `lit`, même couvert par `horsDocumentation` ; déclaré dans `lit`, il passe", () => {
  const lecteur = { "docs/a.md": "a\n", "scripts/doc.test.mjs": banc('fs.readFileSync("docs/a.md");') };
  const refuse = depot({ ...lecteur, [LISTE]: declarations({ lit: [], horsDocumentation: [...HORS, "docs/"] }) }).jouer({ CHECK_BASE: "" });
  assert.equal(refuse.status, 1);
  assert.match(fautes(refuse).join("\n"), /^scripts\/doc\.test\.mjs lit docs\/a\.md, .*Compléter « lit » de check:bancs/);
  joues(depot({ ...lecteur, [LISTE]: declarations({ lit: ["docs/"], horsDocumentation: HORS }) }).jouer({ CHECK_BASE: "" }), /./);
});

test("le témoin accepte ce qui est déclaré, absent, hors du projet, sous .git/ ou node_modules/, et un test d'existence sur un dossier", () => {
  const { projet, ecrire, jouer } = depot({
    ".claude/chaine.json": "{}\n",
    "outils/package.json": "{}\n",
    "scripts/chaine/x.sh": "x\n",
    "scripts/admis.test.mjs": banc(
      [
        'fs.readFileSync(".claude/chaine.json"); fs.readFileSync("outils/package.json");',
        'fs.readdirSync("scripts"); fs.readdirSync("scripts/chaine");',
        'fs.existsSync("config/absent.json"); fs.existsSync("apps"); fs.statSync(RACINE); fs.accessSync(".claude");',
        'fs.readFileSync(process.execPath, { flag: "r" }).length; fs.readdirSync("..");',
        'fs.readFileSync(".git/HEAD"); fs.readdirSync(".git");',
        'for (const d of ["node_modules", "outils/node_modules"]) { fs.readdirSync(d); fs.readFileSync(d + "/p/index.js"); }',
        'fs.writeFileSync("apps/ecrit.txt", "x");',
      ].join("\n"),
    ),
  });
  for (const d of ["node_modules", "outils/node_modules"]) ecrire(`${d}/p/index.js`, "module.exports = 1;\n");
  const r = jouer({ CHECK_BASE: "" });
  assert.deepEqual(fautes(r), []);
  joues(r, /./);
  assert.ok(existsSync(join(projet, "apps/ecrit.txt")), "le test a joué jusqu'au bout");
});

test("un test rouge garde sa sortie et son code ; sans clé valide, les tests jouent sans témoin et leur code est rendu", () => {
  const rouge = 'import assert from "node:assert/strict";\nimport { readFileSync } from "node:fs";\nimport { test } from "node:test";\ntest("rouge", () => {\n  readFileSync("config/lu.json");\n  assert.equal(1, 2, "raison du rouge");\n});\n';
  const config = { "config/lu.json": "{}\n" };
  const avecTemoin = depot({ ...config, "scripts/r.test.mjs": rouge }).jouer({ CHECK_BASE: "" });
  assert.equal(avecTemoin.status, 1);
  assert.match(avecTemoin.stdout, /raison du rouge/);
  assert.equal(fautes(avecTemoin).length, 1, "la lecture est dite aussi");
  const liste = { [LISTE]: declarations({ lit: [] }) };
  const sansTemoin = depot({ ...config, ...liste, "scripts/r.test.mjs": rouge }).jouer({ CHECK_BASE: "" });
  assert.equal(sansTemoin.status, 1);
  assert.match(sansTemoin.stdout, /raison du rouge/);
  assert.deepEqual(fautes(sansTemoin), []);
  joues(depot({ ...config, ...liste, "scripts/v.test.mjs": banc('fs.readFileSync("config/lu.json");') }).jouer({ CHECK_BASE: "" }), /./);
});

test("un relevé que personne n'a écrit est une faute ; un appel sans fichier est un usage faux", async () => {
  const { lecturesNonDeclarees, lireLeReleve } = await import("./jouer-les-bancs.mjs");
  const module = await import("./documentation-seule.mjs");
  const lus = lireLeReleve(join(tmpdir(), "jouer-les-bancs-absent", "releve.jsonl"));
  assert.equal(lus, null);
  assert.match(lecturesNonDeclarees(lus, JSON.parse(declarations()), module)[0], /le témoin n'a rien noté/);
  const r = depot().jouer({}, []);
  assert.equal(r.status, 2);
  assert.match(r.stderr, /^usage : /);
});
