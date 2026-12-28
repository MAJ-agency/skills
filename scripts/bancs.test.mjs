import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { environnementDeBanc } from "../skills/chaine/sujet/scripts/depot-jouet.mjs";
import {
  bancsLourds,
  choisirBancs,
  DECLARATIONS,
  DUREES,
  ecartsDesDeclarations,
  fichiersDuGroupe,
  GROUPES,
  lireDeclarations,
  lireDurees,
  lirePart,
  LOURDS,
  motifs,
  principal,
  repartirBancs,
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

// La documentation seule (spec `strategie-de-ci`, A-7) : chaque banc déclare ce qu'il lit.
test("chaque banc du dépôt a sa déclaration, et chaque déclaration son banc", () => {
  assert.deepEqual(ecartsDesDeclarations(tousLesBancs(), lireDeclarations()), []);
});

test("le contrôle des déclarations refuse chaque écart en nommant le banc", () => {
  const poses = LOURDS.poses[0];
  const tous = ["scripts/a.test.mjs", "scripts/b.test.mjs", poses];
  const ecarts = (controles, inconnus = []) =>
    ecartsDesDeclarations(tous, { controles: controles.map(([nom, ...lit]) => ({ nom, lit })), inconnus });
  const conformes = [["scripts/a.test.mjs", "docs/"], ["scripts/b.test.mjs"], [poses]];
  assert.deepEqual(ecarts(conformes), []);
  assert.deepEqual(ecarts([conformes[0], conformes[2]], ["scripts/b.test.mjs"]), [], "un inconnu est déclaré");
  const seul = (liste, nom, motif) => {
    assert.equal(liste.length, 1, liste.join("\n"));
    assert.ok(liste[0].startsWith(`${nom} : `), liste[0]);
    assert.match(liste[0], motif);
  };
  seul(ecarts([conformes[0], conformes[2]]), "scripts/b.test.mjs", /banc sans déclaration/);
  seul(ecarts([...conformes, ["scripts/c.test.mjs"]]), "scripts/c.test.mjs", /déclaration sans banc/);
  seul(ecarts(conformes, ["scripts/c.test.mjs"]), "scripts/c.test.mjs", /déclaration sans banc/);
  seul(ecarts(conformes, ["scripts/a.test.mjs"]), "scripts/a.test.mjs", /à la fois/);
  seul(ecarts([conformes[0], conformes[1], [poses, "README.md"]]), poses, /poses ou de references/);
  seul(ecarts([conformes[0], conformes[1]], [poses]), poses, /poses ou de references/);
  seul(ecartsDesDeclarations(tous, null), DECLARATIONS, /absent, illisible ou mal formé/);
});

test("choisirBancs : sur la documentation seule, les bancs qui lisent un fichier du diff, les non déclarés et les inconnus ; sinon tous", () => {
  const bancs = ["docs", "skill", "rien", "oublie", "inconnu"];
  const declarations = {
    controles: [
      { nom: "docs", lit: ["docs/"] },
      { nom: "skill", lit: ["skills/*/*/SKILL.md"] },
      { nom: "rien", lit: [] },
    ],
    inconnus: ["inconnu"],
  };
  const choisis = (fichiers, d = declarations) => choisirBancs(bancs, fichiers, d).choisis;
  assert.deepEqual(choisis(["docs/issues/x/issues/1-y.issue.md"]), ["docs", "oublie", "inconnu"]);
  assert.deepEqual(choisis(["skills/chaine/sujet/SKILL.md"]), ["skill", "oublie", "inconnu"]);
  assert.deepEqual(choisis(["README.md"]), ["oublie", "inconnu"]);
  assert.deepEqual(choisis(["docs/a.md", "scripts/x.mjs"]), bancs, "diff mêlé");
  assert.deepEqual(choisis([]), bancs, "diff vide");
  assert.deepEqual(choisis(null), bancs, "diff illisible");
  assert.deepEqual(choisis(["docs/a.md"], null), bancs, "déclarations illisibles");
});

test("sur le vrai dépôt : un ticket seul fait jouer les bancs qui lisent docs/, un SKILL.md ceux qui le lisent, et aucun des autres", () => {
  const rapides = fichiersDuGroupe("rapides", tousLesBancs());
  const pour = (f) => choisirBancs(rapides, [f], lireDeclarations()).choisis;
  const ticket = pour("docs/issues/strategie-de-ci/issues/2-documentation-seule-de-skills.issue.md");
  assert.ok(ticket.includes("scripts/depot-public.test.mjs"), "depot-public lit tout fichier suivi");
  assert.ok(!ticket.includes("scripts/veille-du-capitaine.test.mjs"), "ne lit que le SKILL.md de fusionner");
  const skill = pour("skills/chaine/fusionner/SKILL.md");
  assert.ok(skill.includes("scripts/veille-du-capitaine.test.mjs"));
  for (const choisis of [ticket, skill]) {
    assert.ok(!choisis.includes("scripts/tranches.test.mjs"), "ne lit aucune documentation");
    assert.ok(choisis.length < rapides.length / 2, `${choisis.length} bancs sur ${rapides.length}`);
  }
});

// Un dépôt jouet qui porte le vrai `bancs.mjs`, trois bancs de deux tests et leurs déclarations. Chaque test écrit son
// nom dans un journal hors du dépôt : c'est lui qui dit ce qui a tourné, et combien de fois.
const MODULE = "skills/monorepo/documentation-seule/references/scripts/verify/documentation-seule.mjs";
const depotJouet = (t) => {
  const d = mkdtempSync(join(tmpdir(), "bancs-"));
  t.after(() => rmSync(d, { recursive: true, force: true }));
  const racine = join(d, "depot");
  const journal = join(d, "journal");
  const env = {
    ...environnementDeBanc(),
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_AUTHOR_NAME: "t",
    GIT_AUTHOR_EMAIL: "t@example.org",
    GIT_COMMITTER_NAME: "t",
    GIT_COMMITTER_EMAIL: "t@example.org",
    JOURNAL: journal,
  };
  const ecrire = (f, texte) => {
    mkdirSync(dirname(join(racine, f)), { recursive: true });
    writeFileSync(join(racine, f), texte);
  };
  const git = (...args) => {
    const r = spawnSync("git", args, { cwd: racine, env, encoding: "utf8" });
    assert.equal(r.status, 0, r.stderr);
  };
  const commit = () => {
    git("add", "-A");
    git("commit", "-q", "-m", "x");
  };
  for (const f of ["scripts/bancs.mjs", "scripts/bancs-durees-releve.mjs", "scripts/tranches.mjs", MODULE]) {
    mkdirSync(dirname(join(racine, f)), { recursive: true });
    cpSync(join(RACINE, f), join(racine, f));
  }
  ecrire("package.json", JSON.stringify({ type: "module", scripts: { test: "node --test 'scripts/*.test.mjs'" } }));
  for (const n of ["docs", "notes", "rien"])
    ecrire(
      `scripts/${n}.test.mjs`,
      `import { appendFileSync } from "node:fs";\nimport { test } from "node:test";\nfor (const i of [1, 2]) test(\`${n} \${i}\`, () => appendFileSync(process.env.JOURNAL, \`${n} \${i}\\n\`));\n`,
    );
  ecrire(
    DECLARATIONS,
    JSON.stringify({
      controles: [
        { nom: "scripts/docs.test.mjs", lit: ["docs/"] },
        { nom: "scripts/notes.test.mjs", lit: ["docs/notes/", "README.md"] },
        { nom: "scripts/rien.test.mjs", lit: [] },
      ],
      inconnus: [],
    }),
  );
  ecrire("scripts/outil.mjs", "export const outil = 1;\n".repeat(20));
  ecrire("docs/notes/a.md", "une note\n".repeat(20));
  ecrire("README.md", "lisez-moi\n");
  ecrire("CONTEXT.md", "glossaire\n");
  git("init", "-q", "-b", "main");
  commit();
  git("branch", "base");
  const jouer = (...args) => {
    writeFileSync(journal, "");
    const r = spawnSync(process.execPath, ["scripts/bancs.mjs", "jouer", ...args], { cwd: racine, env, encoding: "utf8" });
    return {
      code: r.status,
      sortie: r.stdout,
      erreur: r.stderr,
      ligne: r.stdout.split("\n").find((l) => l.startsWith("rapides, ")),
      joues: readFileSync(journal, "utf8").split("\n").filter(Boolean).sort(),
    };
  };
  const lourds = () =>
    spawnSync(process.execPath, ["scripts/bancs.mjs", "lourds", "--base", "base"], { cwd: racine, env: { ...env, GITHUB_OUTPUT: "" }, encoding: "utf8" }).stdout;
  const deplacer = (de, vers) => {
    mkdirSync(dirname(join(racine, vers)), { recursive: true });
    renameSync(join(racine, de), join(racine, vers));
  };
  const avancerLaBase = () => git("branch", "-f", "base");
  const mesurer = () =>
    spawnSync(process.execPath, ["scripts/bancs.mjs", "mesurer"], { cwd: racine, env, encoding: "utf8" });
  const lire = (f) => readFileSync(join(racine, f), "utf8");
  return { racine, ecrire, commit, jouer, lourds, deplacer, avancerLaBase, mesurer, lire };
};
const testsDe = (...bancs) => bancs.flatMap((b) => [`${b} 1`, `${b} 2`]).sort();
const TOUS = testsDe("docs", "notes", "rien");

test("jouer rapides --base : un document seul ne joue que ses bancs, un diff mêlé, vide ou illisible joue tout, comme sans --base", (t) => {
  const j = depotJouet(t);
  assert.deepEqual(j.jouer("rapides", "--base", "base").joues, TOUS, "diff vide");
  j.ecrire("docs/issues/é.md", "un ticket\n");
  j.commit();
  const seul = j.jouer("rapides", "--base", "base");
  assert.equal(seul.code, 0, seul.sortie);
  assert.deepEqual(seul.joues, testsDe("docs"));
  assert.equal(seul.ligne, "rapides, documentation seule (1 fichier(s)) — 1 banc(s) choisi(s), 2 sauté(s) : scripts/docs.test.mjs");
  const illisible = j.jouer("rapides", "--base", "absente");
  assert.deepEqual(illisible.joues, TOUS, "diff illisible");
  assert.match(illisible.ligne, /diff illisible : tout joue — 3 banc\(s\) choisi\(s\), 0 sauté/);
  const sansBase = j.jouer("rapides");
  assert.deepEqual(sansBase.joues, TOUS, "sans --base");
  assert.equal(sansBase.ligne, undefined, "sans --base, aucun choix à écrire");
  j.ecrire("scripts/outil.mjs", "export const outil = 2;\n");
  j.commit();
  assert.deepEqual(j.jouer("rapides", "--base", "base").joues, TOUS, "diff mêlé");
});

test("jouer rapides --base : déclarations illisibles ou mal formées, tout joue", (t) => {
  const j = depotJouet(t);
  j.ecrire("docs/b.md", "un document\n");
  j.commit();
  // Non commité : le diff reste de la documentation seule.
  for (const texte of ["{", "null", '{"controles":[]}', '{"controles":[{"nom":"scripts/docs.test.mjs"}],"inconnus":[]}', '{"controles":[],"inconnus":"tous"}']) {
    j.ecrire(DECLARATIONS, texte);
    const r = j.jouer("rapides", "--base", "base");
    assert.deepEqual(r.joues, TOUS, texte);
    assert.match(r.ligne, /bancs-lisent\.json illisible : tout joue/, texte);
  }
});

test("jouer rapides --base : aucun banc choisi, la commande est verte et le dit", (t) => {
  const j = depotJouet(t);
  j.ecrire("CONTEXT.md", "glossaire, suite\n");
  j.commit();
  for (const plus of [[], ["--tranche", "1/2"], ["--tranche", "2/2"]]) {
    const r = j.jouer("rapides", "--base", "base", ...plus);
    assert.equal(r.code, 0);
    assert.deepEqual(r.joues, []);
    assert.equal(r.sortie, "rapides, documentation seule (1 fichier(s)) — 0 banc(s) choisi(s), 3 sauté(s) : aucun\naucun banc à jouer : aucun ne lit un fichier du diff\n");
  }
});

test("jouer rapides --base --tranche : les deux tranches écrivent la même ligne et jouent ensemble chaque test choisi une fois", (t) => {
  const j = depotJouet(t);
  const deuxTranches = () => {
    const [un, deux] = ["1/2", "2/2"].map((n) => j.jouer("rapides", "--tranche", n, "--base", "base"));
    assert.deepEqual([un.code, deux.code], [0, 0]);
    assert.equal(un.ligne, deux.ligne);
    return { ligne: un.ligne, joues: [...un.joues, ...deux.joues].sort() };
  };
  j.ecrire("docs/notes/b.md", "une note\n");
  j.commit();
  const r = deuxTranches();
  assert.match(r.ligne, /2 banc\(s\) choisi\(s\), 1 sauté\(s\) : scripts\/docs\.test\.mjs, scripts\/notes\.test\.mjs$/);
  assert.deepEqual(r.joues, testsDe("docs", "notes"));
});

test("un renommage compte pour ses deux chemins, pour rapides comme pour lourds", (t) => {
  const code = depotJouet(t);
  code.deplacer("scripts/outil.mjs", "docs/outil.mjs");
  code.commit();
  assert.deepEqual(code.jouer("rapides", "--base", "base").joues, TOUS, "un script déplacé sous docs/");
  assert.match(code.lourds(), /^lourds=true /);
  const ancien = depotJouet(t);
  ancien.deplacer("docs/notes/a.md", "docs/autres/a.md");
  ancien.commit();
  assert.deepEqual(ancien.jouer("rapides", "--base", "base").joues, testsDe("docs", "notes"), "l'ancien chemin");
  assert.match(ancien.lourds(), /^lourds=false /);
  const nouveau = depotJouet(t);
  nouveau.ecrire("docs/autres/c.md", "un document\n".repeat(20));
  nouveau.commit();
  nouveau.avancerLaBase();
  nouveau.deplacer("docs/autres/c.md", "docs/notes/c.md");
  nouveau.commit();
  assert.deepEqual(nouveau.jouer("rapides", "--base", "base").joues, testsDe("docs", "notes"), "le nouveau chemin");
});

test("jouer --base : sans valeur, ou hors de rapides, refusé avant de rien jouer", (t) => {
  const j = depotJouet(t);
  for (const args of [["rapides", "--base"], ["rapides", "--base", "--tranche", "1/2"]]) {
    const r = j.jouer(...args);
    assert.deepEqual([r.code, r.joues], [2, []], args.join(" "));
    assert.match(r.erreur, /--base demande une référence git/);
  }
  const ailleurs = spawnSync(process.execPath, ["scripts/bancs.mjs", "jouer", "references", "--base", "HEAD"], { cwd: RACINE, encoding: "utf8" });
  assert.equal(ailleurs.status, 2);
  assert.match(ailleurs.stderr, /ne vaut que pour rapides/);
});

// Les tranches de `rapides` réparties selon la durée des bancs (spec `strategie-de-ci`, règle 9 ; A-23).
const tranchesDe = (bancs, durees, n = 2, rapides = bancs) =>
  repartirBancs(bancs, rapides, durees, n).map((t) => t.bancs);

test("sur le vrai dépôt : les deux tranches portent chaque banc de rapides une fois, toujours les mêmes", () => {
  const rapides = fichiersDuGroupe("rapides", tousLesBancs());
  // Un fichier absent ou mal formé ne rend pas ce banc rouge : `mesurer` le joue pour créer le fichier.
  const durees = lireDurees();
  const [un, deux] = tranchesDe(rapides, durees);
  assert.deepEqual([...un, ...deux].sort(), rapides);
  assert.ok(un.length > 0 && deux.length > 0);
  assert.deepEqual(tranchesDe(rapides, durees), [un, deux], "deux appels, la même");
});

test("des durées très inégales : la répartition de repartir, et un banc d'une seconde ne déplace pas les longs", () => {
  const durees = { a: 2, b: 300, c: 1, d: 200, e: 90 };
  const bancs = Object.keys(durees);
  const attendu = repartir(bancs.map((banc) => ({ banc, poids: durees[banc] })), 2).map(bancsDes);
  assert.deepEqual(attendu, [["b"], ["d", "e", "a", "c"]]);
  assert.deepEqual(tranchesDe(bancs, durees), attendu);
  const plus = tranchesDe(["0", ...bancs], { ...durees, 0: 1 });
  for (const long of ["b", "d", "e"])
    assert.equal(plus[0].includes(long), attendu[0].includes(long), long);
});

test("un banc sans durée pèse la médiane des bancs qui existent, ou 1", () => {
  const poids = (choisis, rapides, durees) => repartirBancs(choisis, rapides, durees, 1)[0].poids;
  assert.equal(poids(["x"], ["a", "b", "c", "x"], { a: 1, b: 5, c: 9 }), 5, "nombre impair");
  assert.equal(poids(["x"], ["a", "b", "c", "d", "x"], { a: 1, b: 5, c: 7, d: 9 }), 7, "nombre pair : la plus grande du milieu");
  assert.equal(poids(["x"], ["a", "b", "c", "x"], { a: 1, b: 5, c: 9, disparu: 900, autre: 900 }), 5, "une durée sans banc ne change rien");
  assert.equal(poids(["x", "y"], ["x", "y"], {}), 2, "aucune durée : 1 chacun");
  assert.deepEqual(tranchesDe(["x", "a"], { a: 3 }, 2, ["a", "x"]), [["x"], ["a"]], "un banc sans durée joue");
});

const unePoignee = (t, durees) => {
  const j = depotJouet(t);
  if (durees !== undefined) j.ecrire(DUREES, durees);
  return j;
};
const lancer = (j, args) => {
  const appels = [];
  const code = principal(args, {
    racine: j.racine,
    lancer: (_, a) => {
      appels.push(a);
      return { status: 0 };
    },
  });
  return { code, appels };
};

test("jouer --tranche : fichier de durées absent, illisible ou mal formé, chaque banc pèse 1 et une ligne le dit", (t) => {
  const egaux = [testsDe("docs", "rien"), testsDe("notes")];
  const valides = '{"scripts/docs.test.mjs":1,"scripts/notes.test.mjs":50,"scripts/rien.test.mjs":1';
  const bon = unePoignee(t, `${valides}}`);
  assert.deepEqual(bon.jouer("rapides", "--tranche", "1/2").joues, testsDe("notes"), "des durées valides répartissent");
  for (const texte of [undefined, "{", "[1]", "null", ...["0", "-2", "1.5", '"3"'].map((v) => `${valides},"x":${v}}`)]) {
    const j = unePoignee(t, texte);
    const tranches = ["1/2", "2/2"].map((n) => j.jouer("rapides", "--tranche", n));
    assert.deepEqual(tranches.map((r) => r.joues), egaux, String(texte));
    for (const r of tranches) {
      assert.equal(r.code, 0);
      assert.match(r.sortie, /^scripts\/bancs-durees\.json absent, illisible ou mal formé : chaque banc pèse 1$/m, String(texte));
    }
  }
});

test("jouer --tranche : 1/1 joue tout, les trois tiers jouent chaque banc une fois", (t) => {
  const j = depotJouet(t);
  assert.deepEqual(j.jouer("rapides", "--tranche", "1/1").joues, TOUS);
  const tiers = ["1/3", "2/3", "3/3"].flatMap((n) => j.jouer("rapides", "--tranche", n).joues);
  assert.deepEqual(tiers.sort(), TOUS);
});

test("jouer --tranche : documentation seule, la répartition porte sur les bancs choisis ; une tranche vide ne lance rien", (t) => {
  const j = depotJouet(t);
  j.ecrire("docs/issues/x.md", "un ticket\n");
  j.commit();
  const [un, deux] = ["1/2", "2/2"].map((n) => j.jouer("rapides", "--tranche", n, "--base", "base"));
  assert.deepEqual([un.code, un.joues], [0, testsDe("docs")]);
  assert.deepEqual([deux.code, deux.joues], [0, []]);
  assert.match(deux.sortie, /^tranche 2\/2 vide : aucun banc à jouer$/m);
  const r = lancer(j, ["jouer", "rapides", "--tranche", "2/2", "--base", "base"]);
  assert.deepEqual([r.code, r.appels], [0, []], "node --test n'est pas lancé");
});

test("jouer --tranche : mal écrite, sans valeur ou hors de rapides, refusée avant de rien jouer", (t) => {
  const j = depotJouet(t);
  for (const mal of ["3/2", "0/2", "1/0", "a/2", "1", "1/2/3", ""]) {
    const r = j.jouer("rapides", "--tranche", mal);
    assert.deepEqual([r.code, r.joues], [2, []], mal);
    assert.match(r.erreur, /tranche mal écrite/, mal);
  }
  const sans = j.jouer("rapides", "--tranche");
  assert.deepEqual([sans.code, sans.joues], [2, []], "sans valeur");
  for (const groupe of ["poses", "references"]) {
    const r = spawnSync(process.execPath, ["scripts/bancs.mjs", "jouer", groupe, "--tranche", "1/2"], { cwd: RACINE, encoding: "utf8" });
    assert.equal(r.status, 2, groupe);
    assert.match(r.stderr, /ne vaut que pour rapides/, groupe);
  }
});

test("mesurer et jouer lancent node --test une seule fois, sans option de parallélisme", (t) => {
  const j = depotJouet(t);
  for (const args of [["mesurer"], ["jouer", "rapides"], ["jouer", "rapides", "--tranche", "1/2"]]) {
    const { appels } = lancer(j, args);
    assert.equal(appels.length, 1, args.join(" "));
    assert.equal(appels[0][0], "--test");
    const options = appels[0].slice(1).filter((a) => a.startsWith("-"));
    assert.ok(
      options.every((o) => /^--test-reporter(-destination)?=/.test(o)),
      `${args.join(" ")} : ${options.join(" ")}`,
    );
  }
});

test("mesurer : le fichier est réécrit en entier, trié, à la seconde supérieure ; un banc rouge le laisse tel quel", (t) => {
  const j = unePoignee(t, '{"scripts/disparu.test.mjs":9,"scripts/docs.test.mjs":900}');
  j.ecrire(
    "scripts/lent.test.mjs",
    'import { test } from "node:test";\ntest("lent", () => new Promise((r) => setTimeout(r, 1100)));\n',
  );
  const vert = j.mesurer();
  assert.equal(vert.status, 0, vert.stdout + vert.stderr);
  const texte = j.lire(DUREES);
  const durees = JSON.parse(texte);
  const noms = ["docs", "lent", "notes", "rien"].map((n) => `scripts/${n}.test.mjs`);
  assert.deepEqual(Object.keys(durees), noms);
  assert.equal(durees["scripts/lent.test.mjs"], 2, texte);
  assert.equal(durees["scripts/rien.test.mjs"], 1, texte);
  assert.ok(durees["scripts/docs.test.mjs"] < 900, "rien de l'ancien fichier n'est repris");
  assert.deepEqual(lireDurees(j.racine), durees);
  for (const rouge of ['import { test } from "node:test";\ntest("non", () => { throw new Error("non"); });\n', "process.exit(3);\n"]) {
    j.ecrire("scripts/rouge.test.mjs", rouge);
    const r = j.mesurer();
    assert.equal(r.status, 1, rouge);
    assert.match(r.stderr, /banc\(s\) rouge\(s\) : scripts\/rouge\.test\.mjs ; scripts\/bancs-durees\.json n'est pas réécrit/);
    assert.equal(j.lire(DUREES), texte, rouge);
  }
});
