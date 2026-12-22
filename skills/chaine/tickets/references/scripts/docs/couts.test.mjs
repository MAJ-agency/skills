import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ENV, depotJouet, module, script } from "./depot-jouet.mjs";

const { bilan, enMarkdown, messagesIllisibles } = await module("docs/couts.mjs");
const { enEuros, lireCarte, lireFichierDeCouts, lireTransition, montant, table } = await module("docs/couts-regles.mjs");

/** Les tables sont alignées : on compare le contenu, espaces de remplissage écrasés. */
const plat = (md) => md.replace(/ {2,}/g, " ");

const COLONNES = "| Session | Rôle | Ticket | Tokens | Coût $ |\n| --- | --- | --- | --- | --- |\n";
/** Un fichier de coûts : `entete` est sa ligne `Sujet:` ou `Programme:`. */
const couts = (entete, lignes, suite = "") => `# Coûts : x\n\n${entete}\n\n${COLONNES}${lignes.map((l) => `| ${l.join(" | ")} |\n`).join("")}${suite}`;
const fichier = (nom, lignes, entete = `Sujet: sujet/${nom}`) => lireFichierDeCouts(`docs/couts/${nom}.md`, couts(entete, lignes));

const carte = (sujet, lignes) =>
  `# X — Carte\n\nSujet: sujet/${sujet}\n\n## Fiche\n\nPhase: 4-vague-2\n\n## Coût\n\n` +
  "| Rôle | Ticket | Session | Modèle | Contexte max | Coût $ |\n| --- | --- | --- | --- | --- | --- |\n" +
  lignes.map((l) => `| ${l.join(" | ")} |`).join("\n") +
  "\n\n## Rétro\n\nRien.\n";

test("un montant à virgule ou à point est lu, un texte ou un gabarit ne l'est pas", () => {
  assert.equal(montant("68,92"), 68.92);
  assert.equal(montant(" 4.08 "), 4.08);
  assert.equal(montant("{{coût}}"), null);
  assert.equal(montant("—"), null);
  assert.equal(enEuros(3.5), "3,50");
});

test("un fichier de coûts rend ses sujets et une ligne par session ; `à relever` et `—` y sont admis sans montant", () => {
  const f = fichier("demo", [
    ["fille 1 du 2026-11-29", "fille", "SPEC_ALL_SOC-9.01", "200 k", "3,00"],
    ["fille 2 du 2026-11-29", "fille", "SPEC_ALL_SOC-9.02", "—", "à relever"],
    ["conducteur demo du 2026-11-29", "conducteur", "—", "300 123", "10,50"],
    ["capitaine du 2026-11-29", "capitaine", "—", "à relever", "—"],
  ], "Sujet: sujet/a, sujet/demo");
  assert.deepEqual(f.erreurs, []);
  assert.deepEqual(f.sujets, ["a", "demo"]);
  assert.equal(f.nom, "a, demo");
  assert.deepEqual(f.lignes.map((l) => [l.ligne, l.role, l.cout]), [[7, "fille", 3], [8, "fille", null], [9, "conducteur", 10.5], [10, "capitaine", null]]);
  const p = fichier("prog", [], "Programme: prog");
  assert.deepEqual([p.erreurs, p.programme, p.nom], [[], "prog", "programme prog"]);
  assert.deepEqual(fichier("prog-programme", [], "Programme: prog").erreurs, []);
  assert.deepEqual(lireFichierDeCouts("docs/couts/x.md", couts("Sujet: sujet/x", [], "\nUne note libre.\n").replace(/\n/g, "\r\n")).erreurs, [], "CRLF et texte libre");
});

test("chaque écart de forme d'un fichier de coûts est refusé, avec sa ligne", () => {
  const ok = ["fille 1 du 2026-11-29", "fille", "t", "1 k", "1,00"];
  const avec = (i, v) => ok.map((c, j) => (j === i ? v : c));
  const erreurs = (nom, texte) => lireFichierDeCouts(`docs/couts/${nom}.md`, texte).erreurs.map((e) => `${e.ligne} ${e.message}`);
  const cas = [
    ["x", couts("Sujet: sujet/x", [avec(0, "session_01abc")]), /^7 .*identifiant ou une adresse de session/],
    ["x", couts("Sujet: sujet/x", [avec(0, "https://claude.ai/code/1")]), /^7 .*adresse de session/],
    ["x", couts("Sujet: sujet/x", [avec(0, "")]), /^7 session sans libellé/],
    ["x", couts("Sujet: sujet/x", [ok, ok]), /^8 .*déjà écrite ligne 7/],
    ["x", couts("Sujet: sujet/x", [avec(1, "")]), /^7 .*rôle absent/],
    ["x", couts("Sujet: sujet/x", [avec(2, "")]), /^7 .*ticket absent/],
    ["x", couts("Sujet: sujet/x", [avec(3, "beaucoup")]), /^7 tokens « beaucoup » illisibles/],
    ["x", couts("Sujet: sujet/x", [avec(3, "")]), /^7 tokens «  » illisibles/],
    ["x", couts("Sujet: sujet/x", [avec(4, "4,08 $")]), /^7 coût illisible « 4,08 \$ »/],
    ["x", couts("Sujet: sujet/x", [avec(4, "~ 4")]), /^7 coût illisible/],
    ["x", couts("Sujet: sujet/x", [ok.slice(1)]), /^7 4 cellule\(s\), attendu 5/],
    ["x", couts("Sujet: sujet/x", [ok], "\n| a | b | c | 1 k | 1,00 |\n"), /^9 ligne de tableau hors du tableau/],
    ["x", couts("Sujet: sujet/x", [ok]).replace("Tokens", "Contexte"), /^5 en-tête du tableau/],
    ["x", couts("Sujet: sujet/x", [ok]).replace("| --- | --- | --- | --- | --- |\n", ""), /^6 ligne de séparation/],
    ["x", "# x\n\nSujet: sujet/x\n", /^1 tableau absent/],
    ["x", couts("Sujet: sujet/y", [ok]), /^3 le fichier « x\.md » ne porte le nom d'aucun/],
    ["x", couts("Sujet: X y", [ok]), /^3 ligne `Sujet:`/],
    ["x", couts("Programme: y", [ok]), /^3 le fichier « x\.md » ne porte pas le nom de son programme/],
    ["x", couts("Rien", [ok]), /^1 attendu une ligne `Sujet:`/],
    ["x", couts("Sujet: sujet/x\nProgramme: x", [ok]), /^3 attendu une ligne `Sujet:`/],
    ["X_y", couts("Sujet: sujet/x", [ok]), /^1 nom de fichier/],
  ];
  assert.deepEqual(erreurs("x", couts("Sujet: sujet/x", [ok])), []);
  for (const [nom, texte, motif] of cas) assert.match(erreurs(nom, texte)[0] ?? "aucune erreur", motif);
});

test("la clé de transition : absente, false ; mal formée, refusée", () => {
  assert.equal(lireTransition(null), false);
  assert.equal(lireTransition("{}"), false);
  assert.equal(lireTransition('{"couts":{"transition":true}}'), true);
  assert.equal(lireTransition('{"couts":{"transition":false}}'), false);
  for (const mal of ['{"couts":true}', '{"couts":null}', '{"couts":{}}', '{"couts":{"transition":1}}', '{"couts":{"transition":true,"x":1}}', '{"couts":[]}'])
    assert.throws(() => lireTransition(mal), /`couts` doit être/, mal);
  assert.throws(() => lireTransition("{ pas du json"), /illisible/);
});

test("une carte à plusieurs sujets rend tous ses sujets, dans l'ordre, jamais le premier mot avec sa virgule", () => {
  const ligne = [["fille", "SPEC_ALL_SOC-9.01", "s1", "sonnet", "200 k", "3,00"]];
  const c = lireCarte("docs/f/all/SPEC_ALL_SOC-9-demo.map.md", carte("a, sujet/b, sujet/c", ligne));
  assert.equal(c.nom, "a, b, c");
  assert.match(plat(enMarkdown([c])), /\| a, b, c \| 1 \| 1 \|/);
  const mal = lireCarte("docs/f/all/SPEC_ALL_SOC-9-demo.map.md", carte("a sujet/b", ligne));
  assert.equal(mal.nom, "SPEC_ALL_SOC-9-demo", "une ligne mal formée donne le nom du fichier, pas un demi-nom");
});

test("le bilan compte les tickets distincts des filles et leur coût moyen, hors conducteur et hors relecture", () => {
  const f = fichier("demo", [
    ["s1", "fille", "SPEC_ALL_SOC-9.01", "—", "3,00"],
    ["s1b", "fille", "SPEC_ALL_SOC-9.01", "—", "1,00"],
    ["s2", "fille", "SPEC_ALL_SOC-9.02", "—", "6,00"],
    ["s3", "conducteur", "—", "—", "10,00"],
    ["s4", "relecture", "SPEC_ALL_SOC-9.03", "—", "2,00"],
    ["s5", "fille", "SPEC_ALL_SOC-9.04", "—", "à relever"],
  ]);
  assert.deepEqual(bilan(f), { total: 22, filles: 10, tickets: 2, parTicket: 5 });
});

test("l'index totalise chantiers et programmes, triés par chemin, avec une ligne par session chiffrée", () => {
  const b = fichier("beta", [["sb", "fille", "SPEC_ALL_SOC-7.01", "1 k", "2,00"]]);
  const a = fichier("alpha", [["sa", "fille", "SPEC_ALL_SOC-6.01", "1 k", "4,00"], ["sc", "capitaine", "—", "1 k", "0,50"], ["sd", "fille", "SPEC_ALL_SOC-6.02", "1 k", "à relever"]]);
  const p = fichier("prog", [["se", "architecte", "—", "900 k", "1,00"]], "Programme: prog");
  const vide = fichier("vide", []);
  const md = plat(enMarkdown([b, p, vide, a]));
  assert.match(md, /\*\*Total : 7,50 \$\*\* sur 4 session\(s\) et 3 chantier\(s\) ou programme\(s\)\. Filles : 6,00 \$ pour 2 ticket\(s\), soit 3,00 \$ par ticket\./);
  assert.match(md, /\| alpha \| 2 \| 1 \| 4,00 \| 4,50 \| 4,00 \| `docs\/couts\/alpha\.md` \|/);
  assert.match(md, /\| programme prog \| 1 \| 0 \| 0,00 \| 1,00 \| — \|/);
  assert.match(md, /\| beta \| sb \| fille \| SPEC_ALL_SOC-7\.01 \| 1 k \| 2,00 \|/);
  assert.ok(md.indexOf("| alpha |") < md.indexOf("| beta |"));
  assert.doesNotMatch(md, /vide|à relever/);
  assert.equal(enMarkdown([a, b, p]), enMarkdown([p, b, a]));
  assert.match(enMarkdown([]), /\*\*Total : 0,00 \$\*\* sur 0 session\(s\) et 0 chantier/);
});

test("une table est alignée comme Prettier : colonnes à la largeur de la plus longue cellule, au moins 3", () => {
  assert.deepEqual(
    table(
      ["A", "Coût $"],
      [
        ["fille", "4,08"],
        ["—", "68,92"],
      ],
    ),
    ["| A     | Coût $ |", "| ----- | ------ |", "| fille | 4,08   |", "| —     | 68,92  |"],
  );
});

const ligneIllisible =
  "| fille | SPEC_ALL_XYZ-1.01 | s1 | sonnet | 1 k | 4,08 $ |\n| fille | SPEC_ALL_XYZ-1.02 | s2 | sonnet | 1 k | à relever |\n";
const enTete = "## Coût\n\n| R | T | S | M | C | Coût $ |\n| - | - | - | - | - | - |\n";

test("un coût mal écrit dans une carte est rendu sans être compté", () => {
  const c = lireCarte("docs/f/all/X.map.md", `Phase: fini\n\n${enTete}${ligneIllisible}`);
  assert.deepEqual(c.lignes, []);
  assert.equal(c.illisibles.length, 1);
  assert.equal(c.illisibles[0].cout, "4,08 $");
  assert.deepEqual(messagesIllisibles([c]), [
    `couts : docs/f/all/X.map.md — coût illisible « 4,08 $ », ligne ignorée : ${c.illisibles[0].ligne}`,
  ]);
});

test("un en-tête Coût suivi de milliers de blancs se lit en temps linéaire", () => {
  const duree = (n) => {
    const debut = performance.now();
    const c = lireCarte("docs/c.md", `Sujet: sujet/x\n\n## Coût${" ".repeat(n)}x\n`);
    assert.deepEqual(c.lignes, []);
    return performance.now() - debut;
  };
  duree(1_000); // échauffement
  const court = Math.max(duree(20_000), 1);
  const long = duree(200_000);
  // dix fois plus long : un temps linéaire reste proche de dix, un temps quadratique approche cent
  assert.ok(long / court < 40, `${long} ms contre ${court} ms`);
});

/** Un dépôt jouet, et `couts.mjs` joué dedans. */
function jouer(fichiers) {
  const d = depotJouet({ fichiers });
  const lance = (...a) => {
    const r = spawnSync(process.execPath, [script("docs/couts.mjs"), ...a], { cwd: d.travail, env: { ...ENV, PATH: d.bin }, encoding: "utf8" });
    return { code: r.status, out: r.stdout, err: r.stderr };
  };
  return { ...d, lance, ecrire: (f, t) => writeFileSync(join(d.travail, f), t), index: () => readFileSync(join(d.travail, "docs/couts/index.md"), "utf8") };
}
const X = "docs/couts/x.md";
const UNE = (cout) => couts("Sujet: sujet/x", [["fille 1 du 2026-11-29", "fille", "SPEC_ALL_XYZ-1.01", "1 k", cout]]);

test("`--verify` passe sur un index à jour, refuse un index périmé, puis un fichier mal formé même quand l'index est à jour", () => {
  const { lance, ecrire, index } = jouer({ [X]: UNE("3,00") });
  assert.match(lance("--verify").err, /docs\/couts\/index\.md n'est pas à jour/);
  assert.equal(lance().code, 0);
  assert.match(index(), /\*\*Total : 3,00 \$\*\*/);
  const vert = lance("--verify");
  assert.equal(vert.code, 0, vert.err);
  ecrire(X, UNE("5,00"));
  const perime = lance("--verify");
  assert.equal(perime.code, 1);
  assert.match(perime.err, /n'est pas à jour/);
  ecrire(X, UNE("5 $"));
  const ecrit = lance();
  assert.equal(ecrit.code, 0, "l'index s'écrit, le message reste sur stderr");
  assert.match(ecrit.err, /docs\/couts\/x\.md:7 : coût illisible « 5 \$ »/);
  const mal = lance("--verify");
  assert.equal(mal.code, 1);
  assert.match(mal.err, /docs\/couts\/x\.md:7 : coût illisible/);
  assert.doesNotMatch(mal.out, /à jour/);
});

test("les cartes ne se lisent qu'avec la clé de transition ; un coût illisible y fait échouer la vérification, une clé mal formée aussi", () => {
  const lignes = "| fille | SPEC_ALL_XYZ-1.01 | s1 | sonnet | 1 k | 3,00 |\n| fille | SPEC_ALL_XYZ-1.02 | s2 | sonnet | — | à relever |\n| fille | SPEC_ALL_XYZ-1.04 | s4 | sonnet | — | {{coût}} |\n| fille | SPEC_ALL_XYZ-1.05 | s5 | sonnet | — |  |\n";
  const C = "docs/f/all/Échange.map.md";
  const { lance, ecrire, index } = jouer({ [X]: UNE("1,00"), [C]: `Sujet: sujet/y\n\n${enTete}${lignes}`, "docs/agents/gabarits/carte.map.md": `Sujet: sujet/z\n\n${enTete}${lignes}`, ".claude/chaine.json": "{}\n" });
  lance();
  assert.match(index(), /\*\*Total : 1,00 \$\*\*/, "sans la clé, docs/couts/ seul");
  ecrire(".claude/chaine.json", '{"couts":{"transition":true}}\n');
  assert.equal(lance().code, 0);
  assert.match(index(), /\*\*Total : 4,00 \$\*\*/, "avec la clé, la carte aussi, le gabarit jamais");
  const vert = lance("--verify");
  assert.deepEqual([vert.code, vert.err], [0, ""]);
  ecrire(C, `Sujet: sujet/y\n\n${enTete}${ligneIllisible}`);
  lance();
  const mal = lance("--verify");
  assert.equal(mal.code, 1);
  assert.match(mal.err, /change\.map\.md — coût illisible « 4,08 \$ »/);
  ecrire(".claude/chaine.json", '{"couts":"oui"}\n');
  const cle = lance();
  assert.equal(cle.code, 1);
  assert.match(cle.err, /couts : \.claude\/chaine\.json : `couts` doit être/);
});

test("une liste de docs/ de plus de 1 Mio n'arrête pas le script (ENOBUFS)", () => {
  const { lance, travail, index } = jouer({ [X]: UNE("3,00"), "docs/a.md": "a\n" });
  const git = (args, input) => execFileSync("git", args, { cwd: travail, env: ENV, encoding: "utf8", input, maxBuffer: 1 << 26 });
  const blob = git(["hash-object", "docs/a.md"]).trim();
  // 7 000 chemins d'environ 200 caractères, dans l'index de git seul.
  git(["update-index", "--index-info"], Array.from({ length: 7_000 }, (_, i) => `100644 ${blob}\tdocs/long/${"x".repeat(180)}-${i}.md\n`).join(""));
  assert.ok(git(["ls-files", ":/docs"]).length > 1024 * 1024, "la liste dépasse le tampon par défaut");
  const r = lance();
  assert.equal(r.code, 0, r.err);
  assert.match(index(), /\*\*Total : 3,00 \$\*\*/);
});
