// Le module de décision du diff de documentation seule : le classement, la forme des chemins déclarés, chaque repli,
// la lecture du diff et le contrôle des déclarations (`--verifier`).
import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  branchesPoussees,
  choisirBase,
  classer,
  controlesDuPrePush,
  correspond,
  decider,
  deciderLesBancs,
  etapesDeCheck,
  lireDiff,
  valider,
  verifier,
} from "./documentation-seule.mjs";

const SCRIPT = fileURLToPath(new URL("./documentation-seule.mjs", import.meta.url));
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});
// L'environnement des bancs du socle (`scripts/docs/` dans un projet posé, `socle-monorepo` dans le plugin), sans
// variable de branche de la CI, avec un auteur pour les commits.
const ICI = fileURLToPath(new URL(".", import.meta.url));
const { environnementDeBanc } = await import(
  existsSync(join(ICI, "../docs/environnement-de-banc.mjs"))
    ? "../docs/environnement-de-banc.mjs"
    : "../../../../socle-monorepo/references/scripts/docs/environnement-de-banc.mjs"
);
// Le classement : posé, celui du projet (scripts/chemins-documentation.json) ; dans le plugin, le gabarit du skill.
const GABARIT = JSON.parse(
  readFileSync(join(ICI, existsSync(join(ICI, "../chemins-documentation.json")) ? "../chemins-documentation.json" : "../../chemins-documentation.json"), "utf8"),
);
const { CIRCLE_BRANCH, GITHUB_HEAD_REF, PRE_PUSH_REFS, CHECK_BASE, ...SANS_CI } = environnementDeBanc();
const ENV = { ...SANS_CI, GIT_CONFIG_NOSYSTEM: "1", GIT_AUTHOR_NAME: "banc", GIT_AUTHOR_EMAIL: "banc@exemple.invalid", GIT_COMMITTER_NAME: "banc", GIT_COMMITTER_EMAIL: "banc@exemple.invalid" };

const CHEMINS = {
  prefixes: ["docs/"],
  extensions: [".md"],
  exclus: ["scripts/", "apps/", "packages/"],
  controles: [
    { nom: "build", lit: [] },
    { nom: "check:contexte", lit: ["docs/", "**/*.md"] },
    { nom: "check:tickets", lit: ["docs/**/issues/*.issue.md"] },
    { nom: "check:adr", lit: ["docs/adr/"] },
  ],
};

test("classer : un ticket, une ADR, un README sont de la documentation ; un .md sous apps/, un diff mêlé ou vide n'en sont pas", () => {
  assert.equal(classer(["docs/issues/x/issues/1-a.issue.md"], CHEMINS), "documentation");
  assert.equal(classer(["docs/adr/ADR_ALL_ARC-1.md", "README.md"], CHEMINS), "documentation");
  assert.equal(classer(["apps/api/README.md"], CHEMINS), "code");
  assert.equal(classer(["scripts/notes.md"], CHEMINS), "code");
  assert.equal(classer(["docs/adr/a.md", "scripts/check.mjs"], CHEMINS), "code");
  assert.equal(classer([], CHEMINS), "code");
  assert.equal(classer(null, CHEMINS), "code");
  assert.equal(classer(["docs/a.md"], null), "code");
});

test("le gabarit classe tout docs/ et tout .md, hors des préfixes exclus de la règle 1", () => {
  assert.equal(classer(["docs/agents/gabarits/ticket.md", "docs/methode/nomenclature.md", "GLOSSARY.md"], GABARIT), "documentation");
  for (const f of ["scripts/x.md", ".claude/rules/a.md", ".github/a.md", ".husky/a.md", ".circleci/a.md", "apps/api/a.md", "packages/contracts/a.md"])
    assert.equal(classer([f], GABARIT), "code", f);
  assert.ok(valider(GABARIT), "le gabarit a la forme attendue");
});

test("correspond : dossier terminé par /, motif à * et **/, fichier exact", () => {
  assert.ok(correspond("docs/adr/", "docs/adr/ADR_ALL_ARC-1.md"));
  assert.ok(!correspond("docs/adr/", "docs/adrs.md"));
  assert.ok(correspond("docs/*.md", "docs/a.md"));
  assert.ok(!correspond("docs/*.md", "docs/sous/a.md"), "* ne traverse pas /");
  assert.ok(correspond("docs/**/issues/*.issue.md", "docs/issues/x/issues/1-a.issue.md"));
  assert.ok(correspond("docs/**/a.md", "docs/a.md"), "**/ vaut aussi zéro dossier");
  assert.ok(correspond("**/*.md", "README.md"));
  assert.ok(correspond("**/*.md", "docs/a/b/c.md"));
  assert.ok(correspond("README.md", "README.md"));
  assert.ok(!correspond("README.md", "docs/README.md"));
  assert.ok(!correspond("docs/a.md", "docs/a.mdx"));
  assert.ok(!correspond("docs/a+b.md", "docs/aab.md"), "un caractère spécial reste littéral");
});

const joue = (d) => d.etapes.filter((e) => e.joue).map((e) => e.nom);

test("decider : un diff qui ne touche qu'un ticket joue ce qui le lit, saute ce qui ne lit rien ou d'autres chemins", () => {
  const d = decider({ branche: "claude/x", fichiers: ["docs/issues/x/issues/1-a.issue.md"], chemins: CHEMINS, etapes: ["build", "check:contexte", "check:tickets", "check:adr", "test"] });
  assert.equal(d.tout, false);
  assert.deepEqual(joue(d), ["check:contexte", "check:tickets", "test"]);
  const raison = Object.fromEntries(d.etapes.map((e) => [e.nom, e.raison]));
  assert.match(raison.build, /ne lit aucun fichier de documentation/);
  assert.match(raison["check:adr"], /ne touche aucun des chemins/);
  assert.match(raison.test, /non déclarée/);
});

test("decider : sans `etapes`, les noms déclarés", () => {
  assert.deepEqual(decider({ branche: "x", fichiers: ["docs/adr/a.md"], chemins: CHEMINS }).etapes.map((e) => e.nom), ["build", "check:contexte", "check:tickets", "check:adr"]);
});

test("decider : chaque repli de la règle 3 fait tout jouer, et le dit", () => {
  const etapes = ["build", "check:adr"];
  const cas = [
    [{ branche: "develop", fichiers: ["docs/a.md"], chemins: CHEMINS }, /branche develop/],
    [{ branche: "main", fichiers: ["docs/a.md"], chemins: CHEMINS }, /branche main/],
    [{ branche: ["claude/x", "sujet/demo"], fichiers: ["docs/a.md"], chemins: CHEMINS }, /branche sujet\/demo/],
    [{ branche: "livraison/v1", fichiers: ["docs/a.md"], chemins: CHEMINS }, /branche livraison\/v1/],
    [{ branche: "x", fichiers: [], chemins: CHEMINS }, /diff vide ou illisible/],
    [{ branche: "x", fichiers: null, chemins: CHEMINS }, /diff vide ou illisible/],
    [{ branche: "x", fichiers: ["docs/a.md"], chemins: null }, /illisible/],
    [{ branche: "x", fichiers: ["docs/a.md"], chemins: { prefixes: ["docs/"], etapes: ["build"] } }, /sans clé « controles »/],
    [{ branche: "x", fichiers: ["docs/a.md", "apps/api/src/a.ts"], chemins: CHEMINS }, /apps\/api\/src\/a\.ts/],
  ];
  for (const [entree, raison] of cas) {
    const d = decider({ ...entree, etapes });
    assert.equal(d.tout, true, JSON.stringify(entree));
    assert.deepEqual(joue(d), etapes);
    assert.match(d.raison, raison);
  }
  assert.equal(decider({ branche: "developpement", fichiers: ["docs/a.md"], chemins: CHEMINS, etapes }).tout, false, "le nom exact, pas un préfixe");
});

test("valider : une forme fausse est illisible, l'ancienne forme est rendue telle quelle", () => {
  assert.equal(valider(null), null);
  assert.equal(valider({ prefixes: "docs/" }), null);
  assert.equal(valider({ controles: {} }), null);
  assert.equal(valider({ controles: [{ nom: "a" }] }), null);
  assert.equal(valider({ controles: [{ nom: "a", lit: "docs/" }] }), null);
  assert.equal(valider({ controles: [{ nom: "a", lit: [] }, { nom: "a", lit: [] }] }), null, "un nom deux fois");
  assert.deepEqual(valider({ prefixes: ["docs/"], etapes: ["x"] }), { prefixes: ["docs/"], etapes: ["x"] });
});

test("etapesDeCheck et controlesDuPrePush lisent les noms, hors commentaires", () => {
  const check = 'const steps = [\n  [\n    "build",\n    "turbo run build",\n    "conseil",\n  ],\n  ["lint", "eslint .", "conseil"],\n];\nconst [name, command, hint] = x;\n';
  assert.deepEqual(etapesDeCheck(check), ["build", "lint"]);
  // Un tableau de textes qui n'est pas une étape : les arguments d'un `git`, plus ou moins de trois textes.
  const autres = 'spawnSync("git", ["rev-parse", "--verify", "--quiet", `${ref}^{commit}`]);\nconst a = ["x", "y"];\nconst b = ["p", "q", "r", "s"];\n["avec \\"guillemets\\"", "cmd", "conseil"],\n';
  assert.deepEqual(etapesDeCheck(autres), ['avec \\"guillemets\\"']);
  const hook = '# pnpm run check:exemple dans un commentaire\npnpm run check\nif true; then pnpm run check:coverage --base-auto; fi\npnpm check:preuves\n';
  assert.deepEqual(controlesDuPrePush(hook), ["check:coverage", "check:preuves"]);
  // Fins de ligne CRLF, dernière ligne sans fin de ligne, et la variante voisine qui ne correspond pas.
  assert.deepEqual(etapesDeCheck('const steps = [\r\n  [\r\n    "build",\r\n    "turbo run build",\r\n    "c",\r\n  ],\r\n  ["lint", "eslint .", "c"]'), ["build", "lint"]);
  assert.deepEqual(etapesDeCheck('["build", "turbo run build"],\n'), [], "deux textes ne font pas une étape");
  assert.deepEqual(controlesDuPrePush("# pnpm run check:commente\r\npnpm run check:coverage --base-auto\r\npnpm check:preuves"), ["check:coverage", "check:preuves"]);
  assert.deepEqual(controlesDuPrePush("pnpm run check\r\npnpm run checkout:x\npnpmx check:y"), [], "ni check seul, ni checkout:, ni un autre outil");
});

test("verifier : un contrôle sans déclaration et une déclaration orpheline sont nommés, avec le renvoi à la fiche", () => {
  assert.deepEqual(verifier({ etapes: ["build", "check:contexte", "check:tickets", "check:adr"], chemins: CHEMINS }), []);
  const fautes = verifier({ etapes: ["build", "check:contexte", "check:tickets", "check:nouveau"], chemins: CHEMINS });
  assert.equal(fautes.length, 2);
  assert.match(fautes[0], /^check:nouveau : contrôle sans déclaration .*\.claude\/rules\/documentation-seule\.md/);
  assert.match(fautes[1], /^check:adr : déclaration orpheline .*\.claude\/rules\/documentation-seule\.md/);
  assert.match(verifier({ etapes: [], chemins: null })[0], /absent ou illisible/);
  assert.match(verifier({ etapes: [], chemins: { etapes: [] } })[0], /pas de clé « controles »/);
});

test("branchesPoussees : les branches distantes visées, sans les suppressions", () => {
  const zero = "0".repeat(40);
  const sha = "a".repeat(40);
  assert.deepEqual(branchesPoussees(`refs/heads/x ${sha} refs/heads/sujet/demo ${zero}\n(delete) ${zero} refs/heads/vieille ${sha}\n`), ["sujet/demo"]);
  assert.deepEqual(branchesPoussees(undefined), []);
});

const avecBancs = (bancs) => ({ ...CHEMINS, controles: [...CHEMINS.controles, { nom: "check:bancs", lit: ["docs/lu/"], horsDocumentation: ["scripts/", "*/package.json"], ...bancs }] });
const bancs = (cas) => deciderLesBancs({ base: "origin/develop", branche: "claude/x", fichiers: ["apps/api/src/a.ts"], chemins: avecBancs(), ...cas });

test("deciderLesBancs : un diff hors des chemins déclarés les saute ; un chemin de `horsDocumentation` ou de `lit`, dans un diff mêlé, les joue et se nomme", () => {
  assert.equal(bancs({}).joue, false);
  assert.equal(bancs({ fichiers: ["docs/a.md", "apps/api/src/a.ts"] }).joue, false);
  for (const f of ["docs/lu/a.md", "scripts/x.mjs", "outils/package.json"]) {
    const d = bancs({ fichiers: ["apps/api/src/a.ts", f] });
    assert.deepEqual([d.joue, d.fichier], [true, f]);
    assert.ok(d.raison.includes(f), d.raison);
  }
});

for (const branche of ["develop", "main", "staging", "sujet/x", "livraison/x"])
  test(`deciderLesBancs : sur ${branche}, ils jouent`, () => {
    const d = bancs({ branche: ["claude/x", branche] });
    assert.equal(d.joue, true);
    assert.equal(d.raison, `branche ${branche}`);
  });

test("deciderLesBancs : vers main ou staging, seul un diff de documentation seule les saute ; un nom proche d'une branche protégée ne compte pas", () => {
  for (const base of ["origin/main", "origin/staging"]) {
    assert.equal(bancs({ base }).joue, true, base);
    assert.equal(bancs({ base, fichiers: ["docs/a.md"] }).joue, false, base);
  }
  assert.equal(bancs({ branche: ["maintenance", "staging-2", "claude/sujet/x"], base: "origin/sujet/main" }).joue, false);
  assert.equal(bancs({ branche: undefined }).joue, false, "sans nom de branche");
});

test("staging ne protège que les tests des scripts installés ; une clé `horsDocumentation` mal formée les fait jouer, sans rien changer aux autres étapes", () => {
  const cas = { branche: "staging", fichiers: ["docs/adr/a.md"] };
  assert.deepEqual(joue(decider({ ...cas, chemins: avecBancs() })), ["check:contexte", "check:adr"]);
  for (const horsDocumentation of [[], "scripts/", null, [""], [3]]) {
    const chemins = avecBancs({ horsDocumentation });
    assert.ok(valider(chemins), "la liste reste lisible");
    assert.deepEqual(joue(decider({ ...cas, chemins })), ["check:contexte", "check:adr", "check:bancs"]);
    assert.equal(bancs({ chemins }).joue, true, JSON.stringify(horsDocumentation));
  }
});

test("verifier : `horsDocumentation` refusée sur une autre entrée, vide ou mal formée, et l'entrée est nommée", () => {
  const etapes = ["build", "check:contexte", "check:tickets", "check:adr", "check:bancs"];
  assert.deepEqual(verifier({ etapes, chemins: avecBancs() }), []);
  for (const horsDocumentation of [[], "scripts/", null, [""]]) {
    const fautes = verifier({ etapes, chemins: avecBancs({ horsDocumentation }) });
    assert.equal(fautes.length, 1, JSON.stringify(horsDocumentation));
    assert.match(fautes[0], /^check:bancs : « horsDocumentation » vide ou mal formée/);
  }
  const ailleurs = avecBancs();
  ailleurs.controles[0] = { ...ailleurs.controles[0], horsDocumentation: ["apps/"] };
  const fautes = verifier({ etapes, chemins: ailleurs });
  assert.equal(fautes.length, 1);
  assert.match(fautes[0], /^build : « horsDocumentation » refusée .*seul check:bancs peut la porter/);
});

/** Un dépôt jouet : `origin` nu, une branche `develop` poussée, puis une branche de travail. */
function depot(fichiers) {
  const racine = mkdtempSync(join(tmpdir(), "documentation-seule-"));
  DOSSIERS.push(racine);
  const origine = join(racine, "origine.git");
  const travail = join(racine, "travail");
  const git = (...args) => execFileSync("git", args, { cwd: travail, env: ENV, encoding: "utf8" });
  execFileSync("git", ["init", "-q", "--bare", "-b", "main", origine], { env: ENV });
  execFileSync("git", ["init", "-q", "-b", "develop", travail], { env: ENV });
  git("remote", "add", "origin", origine);
  const ecrire = (f, texte) => {
    mkdirSync(dirname(join(travail, f)), { recursive: true });
    writeFileSync(join(travail, f), texte);
  };
  ecrire("README.md", "jouet\n");
  ecrire("scripts/chemins-documentation.json", JSON.stringify(CHEMINS));
  ecrire("scripts/check.mjs", 'const steps = [\n  ["build", "turbo run build", "c"],\n  ["check:contexte", "pnpm check:contexte", "c"],\n  ["check:tickets", "pnpm check:tickets", "c"],\n  ["check:adr", "pnpm check:adr", "c"],\n];\n');
  ecrire(".husky/pre-push", "pnpm run check\n");
  git("add", "-A");
  git("commit", "-q", "-m", "racine");
  git("push", "-q", "origin", "develop");
  git("switch", "-q", "-c", "claude/travail");
  for (const [f, texte] of Object.entries(fichiers)) ecrire(f, texte);
  return { travail, git, ecrire };
}
const lancer = (travail, args, env = {}) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: travail, env: { ...ENV, PROJET_RACINE: travail, ...env }, encoding: "utf8" });

test("lireDiff compte les commits de la branche, l'arbre de travail et les fichiers non suivis ; une base inconnue est illisible", () => {
  const { travail, git, ecrire } = depot({ "docs/adr/a.md": "a\n" });
  git("add", "-A");
  git("commit", "-q", "-m", "adr");
  ecrire("README.md", "modifié\n");
  ecrire("docs/issues/x/issues/1-a.issue.md", "ticket\n");
  assert.deepEqual(lireDiff(travail, "origin/develop"), ["README.md", "docs/adr/a.md", "docs/issues/x/issues/1-a.issue.md"]);
  assert.equal(lireDiff(travail, "origin/inconnue"), null);
  assert.equal(lireDiff(travail, undefined), null);
});

test("--base imprime les étapes qui jouent ; `*` sur un diff de code, une branche develop ou une base illisible", () => {
  const { travail, git, ecrire } = depot({ "docs/issues/x/issues/1-a.issue.md": "ticket\n" });
  const doc = lancer(travail, ["--base", "origin/develop"]);
  assert.equal(doc.status, 0, doc.stderr);
  assert.deepEqual(doc.stdout.trim().split("\n"), ["check:contexte", "check:tickets"]);
  assert.equal(lancer(travail, ["--base", "origin/inconnue"]).stdout.trim(), "*");
  assert.equal(lancer(travail, ["--base", "origin/develop"], { PRE_PUSH_REFS: `refs/heads/claude/travail ${"a".repeat(40)} refs/heads/develop ${"b".repeat(40)}` }).stdout.trim(), "*");
  ecrire("apps/api/src/a.ts", "export {};\n");
  assert.equal(lancer(travail, ["--base", "origin/develop"]).stdout.trim(), "*");
  git("switch", "-q", "develop");
  assert.equal(lancer(travail, ["--base", "origin/develop"]).stdout.trim(), "*", "branche develop");
  assert.equal(lancer(travail, ["--base"]).status, 2);
  assert.equal(lancer(travail, ["--inconnu"]).status, 2);
});

test("--choisir-base : le sujet visé par le push, sinon develop, sinon main", () => {
  const { travail, git } = depot({});
  assert.equal(choisirBase(travail, {}), "origin/develop");
  git("push", "-q", "origin", "develop:sujet/demo");
  git("fetch", "-q", "origin");
  const refs = `refs/heads/claude/travail ${"a".repeat(40)} refs/heads/sujet/demo ${"0".repeat(40)}`;
  assert.equal(lancer(travail, ["--choisir-base"], { PRE_PUSH_REFS: refs }).stdout.trim(), "origin/sujet/demo");
  assert.equal(lancer(travail, ["--choisir-base"]).stdout.trim(), "origin/develop", "à égalité, develop");
  git("push", "-q", "origin", "develop:main");
  git("push", "-q", "origin", "--delete", "develop", "sujet/demo");
  git("fetch", "-q", "--prune", "origin");
  assert.equal(choisirBase(travail, {}), "origin/main");
});

test("--verifier : vert sur un dépôt dont chaque étape est déclarée ; rouge, en sortie 1, sur une étape ajoutée sans déclaration", () => {
  const { travail, ecrire } = depot({});
  const vert = lancer(travail, ["--verifier"]);
  assert.equal(vert.status, 0, vert.stderr);
  assert.match(vert.stdout, /chaque contrôle a sa déclaration/);
  ecrire(".husky/pre-push", "pnpm run check\npnpm run check:coverage --base-auto\n");
  const rouge = lancer(travail, ["--verifier"]);
  assert.equal(rouge.status, 1);
  assert.match(rouge.stderr, /check:coverage : contrôle sans déclaration/);
  assert.match(rouge.stderr, /\.claude\/rules\/documentation-seule\.md/);
});
