// Banc du pivot des règles (skill criticite, étape 1) : le contrat `.claude/chaine.json` d'abord (clé
// `regles.schema`), sinon l'index Anchorpost commis, sinon « absent ». Un projet qui retire Anchorpost garde
// le format strict des règles et le skill par la seule clé du contrat.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { auPivot3, pivotDesRegles } from "./pivot-regles.mjs";

const SCRIPT = fileURLToPath(new URL("./pivot-regles.mjs", import.meta.url));
const tmp = mkdtempSync(join(tmpdir(), "pivot-regles-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;
/** Un projet jouet : chaque fichier, chemin depuis la racine ; un objet est écrit en JSON. */
function projet(fichiers) {
  const racine = join(tmp, `p${n++}`);
  mkdirSync(racine, { recursive: true });
  for (const [chemin, contenu] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), typeof contenu === "string" ? contenu : JSON.stringify(contenu));
  }
  return racine;
}
const lancer = (racine, ...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: racine, encoding: "utf8" });
const CONTRAT = ".claude/chaine.json";
const INDEX = "anchorpost/anchorpost.json";

test("cas 1 — la clé du contrat, sans index Anchorpost : pivot 3", () => {
  const racine = projet({ [CONTRAT]: { fillesParVague: 6, regles: { schema: 3 } } });
  assert.deepEqual(pivotDesRegles(racine), { schema: "3", source: "contrat" });
  assert.equal(auPivot3(racine), true);
  const r = lancer(racine);
  assert.equal(r.status, 0);
  assert.equal(r.stdout, "3\n");
  assert.match(r.stderr, /lu dans \.claude\/chaine\.json, clé regles\.schema/);
});

test("cas 1 — la clé du contrat décide seule, même contre l'index ; chaîne de chiffres acceptée", () => {
  assert.deepEqual(pivotDesRegles(projet({ [CONTRAT]: { regles: { schema: 3 } }, [INDEX]: { schema: "2" } })), { schema: "3", source: "contrat" });
  assert.deepEqual(pivotDesRegles(projet({ [CONTRAT]: { regles: { schema: 2 } }, [INDEX]: { schema: "3" } })), { schema: "2", source: "contrat" });
  assert.deepEqual(pivotDesRegles(projet({ [CONTRAT]: { regles: { schema: "3" } } })), { schema: "3", source: "contrat" });
  const r = lancer(projet({ [CONTRAT]: { regles: { schema: 2 } }, [INDEX]: { schema: "3" } }));
  assert.equal(r.status, 0);
  assert.equal(r.stdout, "2\n");
});

test("cas 2 — sans la clé du contrat, l'index Anchorpost s'il existe (rétrocompatibilité)", () => {
  for (const contrat of [undefined, { fillesParVague: 6 }, { regles: {} }]) {
    const racine = projet({ ...(contrat ? { [CONTRAT]: contrat } : {}), [INDEX]: { schema: "3", rules: [] } });
    assert.deepEqual(pivotDesRegles(racine), { schema: "3", source: "index" }, JSON.stringify(contrat));
    const r = lancer(racine);
    assert.equal(r.status, 0);
    assert.equal(r.stdout, "3\n");
    assert.match(r.stderr, /lu dans l'index anchorpost\/anchorpost\.json/);
  }
  assert.deepEqual(pivotDesRegles(projet({ [INDEX]: { schema: "2" } })), { schema: "2", source: "index" });
  assert.deepEqual(pivotDesRegles(projet({ [INDEX]: { rules: [] } })), { schema: null, source: "index" }, "index sans schema");
  assert.equal(auPivot3(projet({ [INDEX]: { schema: "2" } })), false);
});

test("cas 3 — ni la clé du contrat ni l'index : pas au pivot 3, « absent »", () => {
  for (const fichiers of [{}, { [CONTRAT]: { fillesParVague: 6 } }]) {
    const racine = projet(fichiers);
    assert.deepEqual(pivotDesRegles(racine), { schema: null, source: "aucune" });
    assert.equal(auPivot3(racine), false);
    const r = lancer(racine);
    assert.equal(r.status, 0);
    assert.equal(r.stdout, "absent\n");
    assert.match(r.stderr, /ni regles\.schema dans \.claude\/chaine\.json, ni index/);
  }
});

test("un contrat ou un index illisible, une clé de mauvaise forme : refus, sortie 2, rien ne se devine", () => {
  const illisibles = [
    [{ [CONTRAT]: "{ pas du json", [INDEX]: { schema: "3" } }, /\.claude\/chaine\.json illisible/],
    [{ [INDEX]: "{ pas du json" }, /anchorpost\/anchorpost\.json illisible/],
    [{ [CONTRAT]: { regles: 3 } }, /n'est pas un objet/],
    [{ [CONTRAT]: { regles: [3] } }, /n'est pas un objet/],
    [{ [CONTRAT]: { regles: { schema: "trois" } }, [INDEX]: { schema: "3" } }, /regles\.schema` illisible/],
    [{ [CONTRAT]: { regles: { schema: 3.5 } } }, /regles\.schema` illisible/],
    [{ [CONTRAT]: { regles: { schema: null } } }, /regles\.schema` illisible/],
  ];
  for (const [fichiers, motif] of illisibles) {
    const racine = projet(fichiers);
    assert.throws(() => pivotDesRegles(racine), motif, JSON.stringify(fichiers));
    const r = lancer(racine);
    assert.equal(r.status, 2, JSON.stringify(fichiers));
    assert.equal(r.stdout, "");
    assert.match(r.stderr, motif);
  }
});

test("un argument de trop : usage, sortie 2", () => {
  const r = lancer(projet({}), "RULE_ALL_LIC-3");
  assert.equal(r.status, 2);
  assert.match(r.stderr, /usage/);
});
