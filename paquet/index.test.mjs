// Banc du paquet @maj-agency/skills (paquet-des-skills : ticket 1, décisions 1 à 3 ; ticket 2, décisions 1 et 2) : node --test, sans dépendance.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const lire = (chemin) => readFileSync(new URL(chemin, import.meta.url), "utf8");
const manifeste = JSON.parse(lire("./package.json"));

test("package.json porte exactement les clés de la décision 1", () => {
  assert.deepEqual(manifeste, {
    name: "@maj-agency/skills",
    version: "0.1.2",
    type: "module",
    engines: { node: ">=22" },
    exports: { ".": "./index.mjs", "./preuves": "./preuves.mjs" },
    bin: { "maj-preuves": "./maj-preuves.mjs", "maj-scripts": "./maj-scripts.mjs" },
    files: ["index.mjs", "preuves.mjs", "preuves-grille.json", "en-tete-de-regle.mjs", "maj-preuves.mjs", "maj-scripts.mjs", "scripts"],
    license: "UNLICENSED",
    publishConfig: { registry: "https://npm.pkg.github.com" },
  });
  for (const cle of ["dependencies", "private", "scripts", "repository"]) assert.equal(cle in manifeste, false, `clé ${cle} interdite`);
});

test("index.mjs n'exporte que version, égale à celle de package.json", async () => {
  const module = await import("./index.mjs");
  assert.deepEqual(Object.keys(module), ["version"]);
  assert.equal(module.version, "0.1.2");
  assert.equal(module.version, manifeste.version);
});

test("pnpm-workspace.yaml ne déclare que paquet/", () => {
  assert.equal(lire("../pnpm-workspace.yaml"), "packages:\n  - paquet\n");
});
