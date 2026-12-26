import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import {
  bancsLourds,
  fichiersDuGroupe,
  GROUPES,
  lirePart,
  LOURDS,
  motifs,
  tousLesBancs,
  VARIABLE_PART,
} from "./bancs.mjs";
import {
  aDesSousTests,
  choisir,
  conclure,
  nomsDesTests,
  ordre,
  repartir,
  travaux,
} from "./tranches.mjs";

const RACINE = fileURLToPath(new URL("..", import.meta.url));

test("les groupes de la CI sont une partition exacte des bancs de pnpm test", () => {
  const tous = tousLesBancs();
  assert.ok(tous.length > 50, `trop peu de bancs lus : ${tous.length}`);
  const vus = GROUPES.flatMap((g) => fichiersDuGroupe(g, tous));
  assert.deepEqual(
    [...vus].sort(),
    tous,
    "chaque banc dans un seul groupe, aucun oublié",
  );
  for (const f of Object.values(LOURDS).flat())
    assert.ok(
      tous.includes(f),
      `${f} : banc lourd absent des motifs de pnpm test`,
    );
});

test("motifs : lus entre apostrophes dans le script test", () => {
  assert.deepEqual(motifs("node --test 'a/*.test.mjs' 'b/*/c.test.mjs'"), [
    "a/*.test.mjs",
    "b/*/c.test.mjs",
  ]);
  assert.deepEqual(motifs("node --test"), []);
});

test("groupe inconnu refusé", () => {
  assert.throws(() => fichiersDuGroupe("tout", []), /groupe inconnu/);
});

test("les bancs de pose ne sautent que sur la documentation seule", () => {
  assert.equal(bancsLourds([]), true, "diff vide : tout joue");
  assert.equal(
    bancsLourds([
      "skills/chaine/sujet/SKILL.md",
      "NOTES-DE-VERSION.md",
      "docs/issues/x/1-y.issue.md",
    ]),
    false,
  );
  assert.equal(bancsLourds(["README.md", "CLAUDE.md"]), false);
  // Tout ce qui est posé, ou qui pose, fait jouer les bancs de pose.
  assert.equal(
    bancsLourds([
      "skills/chaine/sujet/SKILL.md",
      "skills/chaine/sujet/references/x.md",
    ]),
    true,
  );
  assert.equal(
    bancsLourds(["skills/chaine/fusionner/scripts/passer.sh"]),
    true,
  );
  assert.equal(bancsLourds(["scripts/pose-du-socle.mjs"]), true);
  assert.equal(bancsLourds(["package.json"]), true);
  assert.equal(bancsLourds([".github/workflows/ci.yml"]), true);
  // Voisins piégés : un SKILL.md hors de skills/<famille>/<skill>/, un .md de références.
  assert.equal(bancsLourds(["skills/SKILL.md"]), true);
  assert.equal(bancsLourds(["skills/a/b/c/SKILL.md"]), true);
  assert.equal(bancsLourds(["docsx/a.md"]), true);
});

// Les deux parts de `poses` (spec `strategie-de-ci`, A-8).
const travail = (banc, poids) => ({
  banc,
  args: [banc],
  noms: Array.from({ length: poids }, (_, i) => `${banc} ${i}`),
  sorte: "entier",
  poids,
  borne: 300_000,
});
const bancsDes = (liste) => liste.map((t) => t.banc);
const PARTS = [
  { i: 1, n: 2 },
  { i: 2, n: 2 },
];

test("--part : 1/2 et 2/2 seules, absente tout joue", () => {
  assert.deepEqual(lirePart("1/2"), { i: 1, n: 2 });
  assert.deepEqual(lirePart("2/2"), { i: 2, n: 2 });
  assert.equal(lirePart(undefined), null);
  for (const mal of ["3/2", "0/2", "a/2", "1/3", "1", "", " 1/2", "1/2\n", "1/20"])
    assert.throws(() => lirePart(mal), /part mal écrite/, JSON.stringify(mal));
});

test("jouer --part : une part mal écrite, sans valeur ou hors de poses est refusée avant de rien jouer", () => {
  const jouer = (...args) =>
    spawnSync(process.execPath, ["scripts/bancs.mjs", "jouer", ...args], {
      cwd: RACINE,
      encoding: "utf8",
    });
  for (const mal of ["3/2", "0/2", "a/2"]) {
    const r = jouer("poses", "--part", mal);
    assert.equal(r.status, 2, mal);
    assert.match(r.stderr, /part mal écrite/);
  }
  assert.equal(jouer("poses", "--part").status, 2, "sans valeur");
  const ailleurs = jouer("references", "--part", "1/2");
  assert.equal(ailleurs.status, 2);
  assert.match(ailleurs.stderr, /ne vaut que pour poses/);
});

test("la répartition : du plus lourd au plus léger, chacun à la part la moins chargée, toujours la même", () => {
  const liste = [
    travail("c", 4),
    travail("a", 10),
    travail("e", 1),
    travail("b", 7),
    travail("d", 4),
    travail("f", 1),
  ];
  // a→1 (10) ; b→2 (7) ; c→2 (11) ; d→1 (14) ; e→2 (12) ; f→2 (13)
  const [un, deux] = repartir(liste, 2);
  assert.deepEqual(bancsDes(un), ["a", "d"]);
  assert.deepEqual(bancsDes(deux), ["b", "c", "e", "f"]);
  assert.deepEqual(repartir(liste, 2), [un, deux], "deux appels, la même");
  assert.deepEqual(bancsDes(liste), ["c", "a", "e", "b", "d", "f"], "la liste reçue ne change pas");
  assert.deepEqual(repartir([travail("x", 3), travail("y", 3)], 2).map(bancsDes), [["x"], ["y"]], "à charge égale, la première part");
});

test("les deux parts ensemble portent tous les travaux des bancs posés, sans doublon ; sans part, tout", () => {
  const dossiers = ["skills/chaine/fusionner/scripts", "skills/chaine/sujet/scripts"];
  const liste = dossiers.flatMap((d) =>
    readdirSync(join(RACINE, d))
      .filter((n) => n.endsWith(".test.mjs"))
      .sort()
      .flatMap((n) => {
        const source = readFileSync(join(RACINE, d, n), "utf8");
        return travaux(n, nomsDesTests(source), 10, { entier: aDesSousTests(source), source });
      }),
  );
  assert.ok(liste.length > 20, `${liste.length} travaux lus`);
  const [un, deux] = PARTS.map((p) => choisir(liste, p, { plancher: 150 }));
  assert.equal(un.liste.length + deux.liste.length, liste.length);
  assert.deepEqual(new Set([...un.liste, ...deux.liste]), new Set(liste));
  const bancs = (p) => new Set(bancsDes(p.liste));
  assert.ok([...bancs(un)].some((b) => bancs(deux).has(b)), "un même banc se partage entre les deux parts");
  for (const p of [un, deux]) assert.equal(p.plancher, 75, "la moitié du plancher pour une part");
  const tout = choisir(liste, null, { plancher: 150 });
  assert.deepEqual(tout.liste, ordre(liste));
  assert.equal(tout.plancher, 150, "le plancher entier sans part");
});

test("une part dont un test n'a pas tourné, ou a tourné deux fois, est rouge ; sous son plancher aussi", () => {
  const { liste, plancher } = choisir([travail("a", 5), travail("b", 4), travail("c", 3)], PARTS[0], { plancher: 8 });
  assert.deepEqual(bancsDes(liste), ["a"]);
  const fautes = (noms, p = plancher) =>
    conclure(liste, [{ t: liste[0], code: 0, ms: 1, sortie: "", noms }], { parallele: 1, duree: 1, depasse: false, plancher: p }).fautes;
  const tous = liste[0].noms;
  assert.deepEqual(fautes(tous), []);
  assert.match(fautes(tous.slice(1)).join(), /a tourné 0 fois/);
  assert.match(fautes([...tous, tous[0]]).join(), /a tourné 2 fois/);
  assert.match(fautes(tous, 6).join(), /plancher 6/);
});

test("un saut admis ne se juge que dans la part dont un travail le porte", () => {
  const noms = Array.from({ length: 6 }, (_, i) => `t${i}`);
  const liste = travaux("x", noms, 3, { source: "test(\n".repeat(7) });
  assert.deepEqual(liste.map((t) => t.sorte), ["tranche", "tranche", "reste"]);
  const admis = [{ banc: "x", nom: "t0" }, { banc: "x", nom: "t4" }, { banc: "x", nom: "calculé" }];
  const [un, deux] = PARTS.map((p) => choisir(liste, p, { plancher: 2, admis }).admis.map((a) => a.nom));
  assert.deepEqual([un, deux], [["t0", "calculé"], ["t4"]]);
  assert.deepEqual(choisir(liste, null, { plancher: 2, admis }).admis, admis, "sans part, tous");
});

test("poses.test.mjs : les tests des déclarations tournent dans la part 1, sont sautés dans la part 2, et une part mal écrite est rouge", () => {
  const jouer = (part) => {
    const env = { ...process.env, [VARIABLE_PART]: part };
    delete env.NODE_TEST_CONTEXT;
    const r = spawnSync(
      process.execPath,
      ["--test", "--test-reporter=tap", "--test-name-pattern=^les étapes insérées par la pose", "scripts/poses.test.mjs"],
      { cwd: RACINE, encoding: "utf8", env },
    );
    const compte = (cle) => Number(r.stdout.match(new RegExp(`^# ${cle} (\\d+)$`, "m"))?.[1]);
    return { code: r.status, joues: compte("pass"), sautes: compte("skipped"), sortie: r.stdout };
  };
  const un = jouer("1/2");
  assert.deepEqual([un.code, un.joues, un.sautes], [0, 4, 0], un.sortie);
  const deux = jouer("2/2");
  assert.deepEqual([deux.code, deux.joues, deux.sautes], [0, 0, 4], deux.sortie);
  assert.notEqual(jouer("3/2").code, 0);
});
