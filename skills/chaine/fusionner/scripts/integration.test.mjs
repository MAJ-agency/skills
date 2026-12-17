// Banc de integration.mjs (skill fusionner, « Intégration ») : node --test.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { aLigneSecurite } from "./revue-exigee.mjs";
import { cheminSur, choisir, resoudre, section, fautive, numeroMigration } from "./integration.mjs";

const ICI = dirname(fileURLToPath(import.meta.url));
const pr = (numero, autres = {}) => ({ numero, base: "develop", ci: "prête", migrations: [], ...autres });

test("numeroMigration lit les chiffres en tête du nom", () => {
  assert.equal(numeroMigration("apps/api/migrations/0244-licences.ts"), "0244");
  assert.equal(numeroMigration("202612121030_x"), "202612121030");
  assert.equal(numeroMigration("README.md"), null);
});

test("plus de 3 PR prêtes : assez pour une intégration", () => {
  const r = choisir({ candidates: [pr(1), pr(2), pr(3), pr(4)] });
  assert.deepEqual(r.reunies, [1, 2, 3, 4]);
  assert.equal(r.assez, true);
  assert.equal(choisir({ candidates: [pr(1), pr(2), pr(3)] }).assez, false);
});

test("une PR en passage n'est pas réunie, même sans à-fusionner (cas #770)", () => {
  const r = choisir({ candidates: [pr(770, { passage: "capitaine abc depuis 10:02" }), pr(2)] });
  assert.deepEqual(r.reunies, [2]);
  assert.match(r.ecartees[0].motif, /passage déjà commencé/);
});

test("une PR rouge, en cours ou sous-PR est écartée", () => {
  const r = choisir({
    candidates: [pr(1, { ci: "CI rouge : tests" }), pr(2, { ci: "CI en cours" }), pr(3, { sousPr: true }), pr(4, { livraison: true }), pr(5, { base: "main" })],
  });
  assert.deepEqual(r.reunies, []);
  assert.equal(r.ecartees.length, 5);
});

test("migrations au numéro en collision : avec develop, puis entre PR (la première dans la file garde le sien)", () => {
  const r = choisir({
    migrationsDevelop: ["m/0244-a.ts"],
    candidates: [pr(1, { migrations: ["m/0244-b.ts"] }), pr(2, { migrations: ["m/0245-c.ts"] }), pr(3, { migrations: ["m/0245-d.ts"] }), pr(4, { migrations: ["m/0246-e.ts"] })],
  });
  assert.deepEqual(r.reunies, [2, 4]);
  assert.match(r.ecartees.find((e) => e.numero === 1).motif, /0244 déjà pris par develop/);
  assert.match(r.ecartees.find((e) => e.numero === 3).motif, /0245 déjà pris par #2/);
});

const conflit = (nous, base, eux) =>
  ["avant", "<<<<<<< HEAD", ...nous, "||||||| base", ...base, "=======", ...eux, ">>>>>>> pr", "après"].join("\n");

test("deux ajouts au même endroit (liste des migrations) : les deux côtés gardés", () => {
  assert.equal(resoudre(conflit(["  m0245,"], [], ["  m0246,"])), "avant\n  m0245,\n  m0246,\naprès");
});

test("deux ajouts après la même base (modules) : base, nous, eux, chacun entier", () => {
  const t = conflit(["  A,", "  { b: 1", "  },"], ["  A,"], ["  A,", "  { c: 1", "  },"]);
  assert.equal(resoudre(t), "avant\n  A,\n  { b: 1\n  },\n  { c: 1\n  },\naprès");
});

test("un ajout identique des deux côtés est gardé une fois", () => {
  assert.equal(resoudre(conflit(["  m2,"], [], ["  m2,"])), "avant\n  m2,\naprès");
});

test("CRLF : les marqueurs se lisent, les fins de ligne restent", () => {
  const t = conflit(["  m1,\r"], [], ["  m2,\r"]).replace(/^(<{7}.*|\|{7}.*|={7}|>{7}.*)$/gm, "$1\r");
  assert.equal(resoudre(t), "avant\n  m1,\r\n  m2,\r\naprès");
});

test("huit signes ne sont pas un marqueur ; un conflit sans fin ne se résout pas", () => {
  for (const faux of ["========", "<<<<<<<<", "||||||||", ">>>>>>>>", "<<<<<<<x", ">>>>>>>x"])
    assert.equal(resoudre(`a\n${faux}\nb`), `a\n${faux}\nb`);
  assert.equal(resoudre(["<<<<<<< HEAD", "a", "||||||| base", "=======", "b"].join("\n")), null);
});

test("ajouts avant la même base : gardés avant elle", () => {
  assert.equal(resoudre(conflit(["import b;", "];"], ["];"], ["import c;", "];"])), "avant\nimport b;\nimport c;\n];\naprès");
});

test("une ligne modifiée des deux côtés n'est pas additive : null", () => {
  assert.equal(resoudre(conflit(["x = 2"], ["x = 1"], ["x = 3"])), null);
});

test("sans base diff3, on ne juge pas : null", () => {
  assert.equal(resoudre(["<<<<<<< HEAD", "a", "=======", "b", ">>>>>>> pr"].join("\n")), null);
});

test("la section de revue renvoie à la revue de chaque PR réunie", () => {
  const s = section({ depot: "o/r", prs: [{ numero: 12, titre: "feat: x", sommet: "abcdef1234567890" }, { numero: 13, titre: "fix: y", sommet: "1234" }] });
  assert.match(s, /^## Revue adversariale/);
  assert.match(s, /#12 feat: x — sommet `abcdef123456` — revue : https:\/\/github.com\/o\/r\/pull\/12/);
  assert.match(s, /#13 fix: y/);
});

test("la section reprend « /security-review : lancée » quand une PR réunie l'a lancée, et la nomme", () => {
  const corps = (l) => `## Revue adversariale\n\n- Résultat : rien\n${l}\n`;
  const s = section({
    depot: "o/r",
    prs: [
      { numero: 12, titre: "feat: x", sommet: "abc", corps: corps("- `/security-review` : lancée (chemins : apps/api/src/paiement/)") },
      { numero: 13, titre: "fix: y", sommet: "def", corps: corps("- `/security-review` : non requise.") },
    ],
  });
  assert.ok(aLigneSecurite(s), s);
  assert.match(s, /lancée par #12 sur sa propre PR/);
  assert.doesNotMatch(s, /#13 sur sa propre PR/);
});

test("aucune PR réunie ne l'a lancée : la section ne porte pas la ligne", () => {
  const s = section({ prs: [{ numero: 13, titre: "fix: y", sommet: "def", corps: "## Revue adversariale\n\n- `/security-review` : non requise." }] });
  assert.equal(aLigneSecurite(s), false);
});

test("fautive : la PR qui touche les chemins désignés ; égalité ou rien : null", () => {
  const prs = [{ numero: 1, fichiers: ["a.ts", "b.ts"] }, { numero: 2, fichiers: ["c.ts"] }];
  assert.equal(fautive({ chemins: ["a.ts", "b.ts"], prs }).fautive, 1);
  assert.equal(fautive({ chemins: ["a.ts", "c.ts"], prs }).fautive, null);
  assert.equal(fautive({ chemins: ["z.ts"], prs }).fautive, null);
});

test("CLI : resoudre réécrit le fichier, sortie 1 sans le toucher s'il n'est pas additif", () => {
  const d = mkdtempSync(join(tmpdir(), "integration-"));
  const f = join(d, "migrate.ts");
  writeFileSync(f, conflit(["  m1,"], [], ["  m2,"]));
  execFileSync("node", [join(ICI, "integration.mjs"), "resoudre", "migrate.ts"], { cwd: d });
  assert.equal(readFileSync(f, "utf8"), "avant\n  m1,\n  m2,\naprès");
  const g = join(d, "autre.ts");
  const brut = conflit(["x = 2"], ["x = 1"], ["x = 3"]);
  writeFileSync(g, brut);
  assert.throws(() => execFileSync("node", [join(ICI, "integration.mjs"), "resoudre", "autre.ts"], { cwd: d, stdio: "ignore" }));
  assert.equal(readFileSync(g, "utf8"), brut);
});

test("CLI : choisir lit le JSON sur l'entrée", () => {
  const sortie = execFileSync("node", [join(ICI, "integration.mjs"), "choisir"], { input: JSON.stringify({ seuil: 1, candidates: [pr(1), pr(2)] }) });
  assert.deepEqual(JSON.parse(sortie), { reunies: [1, 2], ecartees: [], assez: true });
});

test("resoudre ne suit ni un lien symbolique ni un chemin hors du dépôt", () => {
  const dehors = mkdtempSync(join(tmpdir(), "dehors-"));
  const cible = join(dehors, "secret.ts");
  const brut = conflit(["  m1,"], [], ["  m2,"]);
  writeFileSync(cible, brut);
  const d = mkdtempSync(join(tmpdir(), "depot-"));
  symlinkSync(cible, join(d, "lien.ts"));
  assert.equal(cheminSur("lien.ts", d), null);
  assert.equal(cheminSur("../" + cible, d), null);
  assert.equal(cheminSur("absent.ts", d), null);
  assert.throws(() => execFileSync("node", [join(ICI, "integration.mjs"), "resoudre", "lien.ts"], { cwd: d, stdio: "ignore" }));
  assert.equal(readFileSync(cible, "utf8"), brut);
});
