// `sujet.sh` sur le dépôt jouet partagé (depot-jouet.mjs) : garde-fous de `demarrer`,
// `ouvrir` sans protection de branche, `regrouper-series` et `livrer-prets`.
// GitHub est simulé par le faux `gh` du dépôt jouet ; aucun réseau.
import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { GRAMMAIRE, brancheAuCommitRecu, depotJouet, outilsDeMacos, script, sousPrQuiARecuDevelop } from "./depot-jouet.mjs";

const SCRIPT = script("sujet", "sujet.sh");
const { ecrireSegment, ecrireVerdict } = await import(
  pathToFileURL(script("fusionner", "verdict.mjs")).href
);
const SPEC = "docs/features/demo/all/SPEC_ALL_DEM-1-demo.spec.md";
const ticket = (nn) =>
  `docs/features/demo/all/issues/SPEC_ALL_DEM-1-demo.${nn}.issue.md`;

const demarrer = (d, id) => d.lancer(SCRIPT, "demarrer", id);

// Sujet ouvert, spec et deux tickets dessus, `.02` bloqué par `.01`.
function sujetAvecTickets(blocage = "01") {
  const d = depotJouet();
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\n- **Sujet :** sujet/demo\n");
  d.ecrire(ticket("01"), "# .01\n\nStatus: ready-for-agent\nBlocked by: —\n");
  d.ecrire(
    ticket("02"),
    `# .02\n\nStatus: ready-for-agent\nBlocked by: ${blocage}\n`,
  );
  d.commit("docs: specs");
  d.git("push", "-q", "origin", "HEAD:develop", "HEAD:refs/heads/sujet/demo");
  d.git("switch", "-q", "-c", "feat/spec-all-dem-1-02-travail", "origin/develop");
  return d;
}

test("demarrer refuse un ticket dont le Blocked by: n’est pas fait sur le sujet", () => {
  const d = sujetAvecTickets("01");
  const r = demarrer(d, "SPEC_ALL_DEM-1.02");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(
    r.stdout,
    /bloqué par SPEC_ALL_DEM-1\.01, pas encore fait sur sujet\/demo/,
  );
});

test("demarrer accepte le ticket une fois son bloquant fait sur le sujet", () => {
  const d = sujetAvecTickets("01");
  d.git("switch", "-q", "-c", "tmp", "origin/sujet/demo");
  d.ecrire(ticket("01"), "# .01\n\nStatus: Fait — PR #1\nBlocked by: —\n");
  d.commit("feat: .01");
  d.git("push", "-q", "origin", "HEAD:sujet/demo");
  d.git("switch", "-q", "feat/spec-all-dem-1-02-travail");
  const r = demarrer(d, "SPEC_ALL_DEM-1.02");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^base=sujet\/demo$/m);
});

test("demarrer accepte un bloquant fait même quand son fichier dépasse le tampon d'un tube (SIGPIPE sous pipefail)", () => {
  const d = sujetAvecTickets("01");
  d.git("switch", "-q", "-c", "tmp", "origin/sujet/demo");
  d.ecrire(ticket("01"), "# .01\n\nStatus: Fait — PR #1\nBlocked by: —\n" + "x".repeat(1024 * 1024) + "\n");
  d.commit("feat: .01");
  d.git("push", "-q", "origin", "HEAD:sujet/demo");
  d.git("switch", "-q", "feat/spec-all-dem-1-02-travail");
  const r = demarrer(d, "SPEC_ALL_DEM-1.02");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^base=sujet\/demo$/m);
});

test("demarrer : un Status en CRLF, sans fin de ligne finale, est lu ; « En cours — Fait » et un Status plus bas ne comptent pas", () => {
  const essai = (contenu) => {
    const d = sujetAvecTickets("01");
    d.git("switch", "-q", "-c", "tmp", "origin/sujet/demo");
    d.ecrire(ticket("01"), contenu);
    d.commit("feat: .01");
    d.git("push", "-q", "origin", "HEAD:sujet/demo");
    d.git("switch", "-q", "feat/spec-all-dem-1-02-travail");
    return demarrer(d, "SPEC_ALL_DEM-1.02");
  };
  assert.equal(essai("# .01\r\n\r\nStatus: Fait\r\nBlocked by: —").status, 0);
  assert.equal(essai("# .01\n\nStatus: En cours — Fait demain\n").status, 4);
  assert.equal(essai("# .01\n\nStatus: ready-for-agent\nStatus: Fait\n").status, 4);
});

test("demarrer lit les identifiants complets et ignore les parenthèses", () => {
  const d = sujetAvecTickets("— (SPEC_ALL_DEM-1.01 conseillé avant)");
  assert.equal(demarrer(d, "SPEC_ALL_DEM-1.02").status, 0);
  const e = sujetAvecTickets("SPEC_ALL_DEM-1.01 (registre)");
  const r = demarrer(e, "SPEC_ALL_DEM-1.02");
  assert.equal(r.status, 4);
  assert.match(r.stdout, /bloqué par SPEC_ALL_DEM-1\.01/);
});

test("demarrer signale une ligne Blocked by: qui ne cite aucun ticket, sans refuser", () => {
  const d = sujetAvecTickets("tous les tickets du sujet");
  const r = demarrer(d, "SPEC_ALL_DEM-1.02");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /ne cite aucun ticket/);
});

test("demarrer refuse quand la spec du ticket n’est pas encore sur le sujet", () => {
  const d = depotJouet();
  // Le sujet existe depuis avant la spec, entrée ensuite dans develop seulement.
  d.git("push", "-q", "origin", "HEAD:refs/heads/sujet/demo");
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\nSujet: sujet/demo\n");
  d.ecrire(ticket("01"), "# .01\n\nStatus: ready-for-agent\nBlocked by: —\n");
  d.commit("docs: specs");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("switch", "-q", "-c", "feat/spec-all-dem-1-01-travail", "origin/develop");
  const r = demarrer(d, "SPEC_ALL_DEM-1.01");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stdout, /spec SPEC_ALL_DEM-1 n'est pas encore sur sujet\/demo/);
  // A-69 (lot 5c) : une session ne reporte jamais develop dans un sujet ; c'est le capitaine qui le fait.
  assert.match(r.stdout, /le capitaine la reporte dans le sujet de lui-même dès que sa\nfile vers develop est vide \(A-69\) : attendre, ou l'écrire à ton conducteur \(à qui t'a lancé\), qui le demande au capitaine ; une session ne lance jamais `sujet\.sh rafraichir`\./);
  assert.doesNotMatch(r.stdout, /`sujet\.sh rafraichir demo`/);
});

test("demarrer refuse un ticket dont la spec n’est que sur une branche de specs", () => {
  const d = depotJouet();
  d.git("switch", "-q", "-c", "docs/demo-specs");
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\nSujet: sujet/demo\n");
  d.ecrire(ticket("01"), "# .01\n\nStatus: ready-for-agent\nBlocked by: —\n");
  d.commit("docs: specs");
  d.git("push", "-q", "origin", "HEAD:refs/heads/docs/demo-specs");
  d.git("switch", "-q", "-c", "feat/spec-all-dem-1-01-travail");
  const r = demarrer(d, "SPEC_ALL_DEM-1.01");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stdout, /ni sur develop ni sur un sujet/);
});

// Branche de ticket partie de develop, deux commits, déjà poussée, alors que le ticket déclare un
// sujet qui a avancé ; develop a avancé aussi, et la branche l'a fusionné (commit de merge).
const TRAVAIL = "feat/spec-all-dem-1-01-travail";
function brancheParteDeDevelop() {
  const d = sujetAvecTickets("—");
  d.git("switch", "-q", "-c", "tmp", "origin/sujet/demo");
  d.ecrire("sujet.txt", "sujet\n");
  d.commit("feat: le sujet avance");
  d.git("push", "-q", "origin", "HEAD:sujet/demo");
  d.git("switch", "-q", "-c", TRAVAIL, "origin/develop");
  d.ecrire("a.txt", "a\n");
  d.commit("feat: a");
  d.git("switch", "-q", "-c", "tmp2", "origin/develop");
  d.ecrire("develop.txt", "develop\n");
  d.commit("feat: develop avance");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", TRAVAIL);
  d.git("merge", "-q", "--no-edit", "origin/develop");
  d.ecrire("b.txt", "b\n");
  d.commit("feat: b");
  d.git("push", "-q", "-u", "origin", `HEAD:refs/heads/${TRAVAIL}`);
  return d;
}

test("demarrer d'une branche poussée partie de develop : refus 4, consigne sans rebase ni push forcé, branche intacte", () => {
  const d = brancheParteDeDevelop();
  const avant = { tete: d.git("rev-parse", "HEAD"), distante: d.git("ls-remote", "--heads", "origin", TRAVAIL) };
  const r = demarrer(d, "SPEC_ALL_DEM-1.01");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /\brebase\b.*origin|--force|push -f|\+HEAD|reset --hard|--amend/);
  assert.match(r.stdout, /^ {2}git switch --no-track -c feat\/spec-all-dem-1-01-travail-sur-sujet origin\/sujet\/demo$/m);
  assert.match(r.stdout, /^ {2}git cherry-pick --no-merges origin\/develop\.\.feat\/spec-all-dem-1-01-travail$/m);
  assert.match(r.stdout, /^ {2}git push -u origin feat\/spec-all-dem-1-01-travail-sur-sujet$/m);
  assert.match(r.stdout, /^En conflit : résoudre, git add, git cherry-pick --continue \(ou --abort : rien n'est perdu, l'ancienne branche reste ; après --abort, feat\/spec-all-dem-1-01-travail-sur-sujet existe déjà : la reprendre par git switch feat\/spec-all-dem-1-01-travail-sur-sujet, pas par -c\)\.$/m);
  assert.equal(d.git("rev-parse", "HEAD"), avant.tete);
  assert.equal(d.git("rev-parse", "--abbrev-ref", "HEAD"), TRAVAIL);
  assert.equal(d.git("ls-remote", "--heads", "origin", TRAVAIL), avant.distante);
});

test("la consigne de demarrer, jouée telle quelle, reprend les commits sur une branche neuve partie du sujet", () => {
  const d = brancheParteDeDevelop();
  const distante = d.git("ls-remote", "--heads", "origin", TRAVAIL);
  const consigne = demarrer(d, "SPEC_ALL_DEM-1.01").stdout.split("\n").filter((l) => l.startsWith("  git "));
  assert.equal(consigne.length, 3, consigne.join("\n"));
  d.git(...consigne[0].trim().split(/\s+/).slice(1));
  assert.throws(() => d.git("rev-parse", "--abbrev-ref", "@{u}"), undefined, "la branche neuve ne suit pas le sujet");
  for (const ligne of consigne.slice(1)) d.git(...ligne.trim().split(/\s+/).slice(1));
  assert.equal(d.git("rev-parse", "--abbrev-ref", "@{u}"), `origin/${TRAVAIL}-sur-sujet`);
  const r = demarrer(d, "SPEC_ALL_DEM-1.01");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^base=sujet\/demo$/m);
  assert.equal(d.git("log", "--format=%s", "origin/sujet/demo..HEAD"), "feat: b\nfeat: a");
  assert.equal(d.git("rev-parse", "HEAD"), d.git("rev-parse", `origin/${TRAVAIL}-sur-sujet`));
  assert.equal(d.git("ls-remote", "--heads", "origin", TRAVAIL), distante);
});

test("ouvrir crée le sujet par git push et ne tente aucun appel de protection", () => {
  const d = depotJouet();
  const r = d.lancer(SCRIPT, "ouvrir", "demo");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^sujet\/demo ouverte sur develop \([0-9a-f]+\)$/m);
  assert.doesNotMatch(r.stdout, /protég|admin/);
  assert.equal(
    d.git("ls-remote", "--heads", "origin", "sujet/demo").split("\t")[0],
    d.git("rev-parse", "origin/develop"),
  );
  assert.deepEqual(
    d.journal(),
    [],
    "aucune écriture GitHub, protection comprise",
  );
});

// File du capitaine : une série de 3 PR (SPEC_ALL_DEM-2), une pile de 2 (#5 ← #6), une série de 3 dont
// une prio:haute (SPEC_ALL_DEM-3), une série de 3 dont une hors-sujet (SPEC_ALL_DEM-4, il en reste 2).
function fileAvecSeries() {
  const d = depotJouet();
  const pr = (number, head, autres = {}) => ({
    number,
    title: `feat(demo): ${head}`,
    head,
    base: "develop",
    labels: [],
    ...autres,
  });
  d.github({
    pulls: [
      pr(1, "feat/spec-all-dem-2-01-a"),
      pr(2, "feat/spec-all-dem-2-02-b"),
      pr(3, "feat/spec-all-dem-2-03-c"),
      pr(5, "feat/racine"),
      pr(6, "feat/etage", { base: "feat/racine" }),
      pr(7, "feat/spec-all-dem-3-01-a"),
      pr(8, "feat/spec-all-dem-3-02-b", { labels: ["prio:haute"] }),
      pr(9, "feat/spec-all-dem-3-03-c"),
      pr(10, "feat/spec-all-dem-4-01-a"),
      pr(11, "feat/spec-all-dem-4-02-b"),
      pr(12, "feat/spec-all-dem-4-03-c", { labels: ["hors-sujet"] }),
    ],
  });
  return d;
}
const numeros = (liste) => liste.trim().split(" ").sort().join(" ");

test("regrouper-series --dry-run : série de 3 et pile de 2 annoncées, prio:haute et hors-sujet exclues, rien d’écrit", () => {
  const d = fileAvecSeries();
  const r = d.lancer(SCRIPT, "regrouper-series", "--dry-run");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const lignes = r.stdout.trim().split("\n");
  assert.equal(lignes.length, 2, r.stdout);
  const [, cle, nom, prs] = lignes[0].match(
    /^série « (.+) » → sujet\/(\S+) : ([#0-9 ]+) \(--dry-run/,
  );
  assert.deepEqual(
    [cle, nom, numeros(prs)],
    ["spec SPEC_ALL_DEM-2", "spec-all-dem-2", "#1 #2 #3"],
  );
  const [, cleP, nomP, prsP] = lignes[1].match(
    /^série « (.+) » → sujet\/(\S+) : ([#0-9 ]+) \(--dry-run/,
  );
  assert.deepEqual([cleP, nomP, numeros(prsP)], ["pile #5", "pile-5", "#5 #6"]);
  assert.deepEqual(d.journal(), []);
  assert.equal(
    d.git("ls-remote", "--heads", "origin", "sujet/*"),
    "",
    "aucun sujet ouvert",
  );
});

test("regrouper-series recible la série et la racine de la pile, puis s’arrête", () => {
  const d = fileAvecSeries();
  const r = d.lancer(SCRIPT, "regrouper-series");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const bases = Object.fromEntries(
    d.etat().pulls.map((p) => [p.number, p.base]),
  );
  assert.deepEqual(bases, {
    1: "sujet/spec-all-dem-2",
    2: "sujet/spec-all-dem-2",
    3: "sujet/spec-all-dem-2",
    5: "sujet/pile-5",
    6: "feat/racine",
    7: "develop",
    8: "develop",
    9: "develop",
    10: "develop",
    11: "develop",
    12: "develop",
  });
  const etiquetees = d
    .etat()
    .pulls.filter((p) => p.labels.includes("sujet-auto"))
    .map((p) => p.number);
  assert.deepEqual(etiquetees, [1, 2, 3, 5]);
  assert.match(
    d.git("ls-remote", "--heads", "origin", "sujet/*"),
    /sujet\/pile-5[\s\S]*sujet\/spec-all-dem-2/,
  );
});

// Quatre sujets sans sous-PR ouverte : prêt (tickets déclarés et faits), sujet-manuel, un ticket
// sans PR (cas #575), ni tickets déclarés ni sujet-auto.
function sujetsALivrer() {
  const d = depotJouet();
  const spec = (n, nom) => ({
    [`docs/features/demo/all/SPEC_ALL_DEM-${n}-demo.spec.md`]: `# SPEC_ALL_DEM-${n}\n\nSujet: sujet/${nom}\n`,
  });
  const tk = (n, nn, statut, sujet = "") => ({
    [`docs/features/demo/all/issues/SPEC_ALL_DEM-${n}-demo.${nn}.issue.md`]: `# .${nn}\n\nStatus: ${statut}\n${sujet ? `Sujet: sujet/${sujet}\n` : ""}`,
  });
  d.branche(
    "sujet/pret",
    "origin/develop",
    { ...spec(5, "pret"), ...tk(5, "01", "Fait — PR #60") },
    "feat(demo): pret (#60)",
  );
  d.branche(
    "sujet/manuel",
    "origin/develop",
    { ...spec(6, "manuel"), ...tk(6, "01", "Fait — PR #61") },
    "feat(demo): manuel (#61)",
  );
  d.branche(
    "sujet/inacheve",
    "origin/develop",
    // Le ticket 02 déclare le sujet ET appartient à la spec qui le déclare : compté une fois.
    {
      ...spec(7, "inacheve"),
      ...tk(7, "01", "Fait — PR #62"),
      ...tk(7, "02", "ready-for-agent", "inacheve"),
    },
    "feat(demo): inacheve (#62)",
  );
  d.branche(
    "sujet/libre",
    "origin/develop",
    { "docs/libre.md": "libre\n" },
    "fix(demo): libre (#63)",
  );
  const fermee = (number, base, labels = []) => ({
    number,
    title: `feat(demo): ${number}`,
    head: `feat/sous-${number}`,
    base,
    labels,
    state: "closed",
    merged_at: "2026-10-19T00:00:00Z",
  });
  d.github({
    pulls: [
      fermee(60, "sujet/pret"),
      fermee(61, "sujet/manuel", ["sujet-manuel"]),
      fermee(62, "sujet/inacheve"),
      fermee(63, "sujet/libre"),
    ],
  });
  d.git("switch", "-q", "--detach", "origin/develop");
  return d;
}

test("livrer-prets --dry-run : seul le sujet prêt est annoncé, rien n’est ouvert", () => {
  const d = sujetsALivrer();
  const r = d.lancer(SCRIPT, "livrer-prets", "--dry-run");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(
    r.stdout,
    /^sujet\/pret prêt : livrerait « feat\(demo\): sujet\/pret — 1 sous-PR » \(--dry-run/m,
  );
  assert.match(r.stdout, /^sujet\/manuel prêt, mais label sujet-manuel/m);
  assert.match(
    r.stdout,
    /^sujet\/libre sans sous-PR ouverte, mais ni tickets déclarés ni sujet-auto/m,
  );
  assert.doesNotMatch(
    r.stdout,
    /inacheve/,
    "un ticket sans PR : le sujet est « en cours »",
  );
  assert.deepEqual(d.journal(), []);
  assert.match(
    d.lancer(SCRIPT, "etat").stdout,
    /^inacheve\t1\t0\t—\tSPEC_ALL_DEM-7\.02 \ten cours$/m,
  );
});

test("livrer-prets ouvre la PR du seul sujet prêt, étiquetée à-fusionner", () => {
  const d = sujetsALivrer();
  const r = d.lancer(SCRIPT, "livrer-prets");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(
    r.stdout,
    /^PR #64 ouverte \(sujet\/pret → develop\), étiquetée à-fusionner$/m,
  );
  assert.deepEqual(
    d
      .journal()
      .map(
        (e) =>
          `${e.methode} ${e.route} ${e.champs.head ?? e.champs["labels[]"]}`,
      ),
    ["POST pulls sujet/pret", "POST issues/64/labels à-fusionner"],
  );
});

test("livrer-prets ne rouvre pas un sujet dont la livraison intermédiaire est déjà ouverte", () => {
  const d = sujetsALivrer();
  const etat = d.etat();
  etat.pulls.push({
    number: 70,
    title: "feat(demo): sujet pret — 1 sous-PR",
    head: "livraison/pret-20261109-2245",
    base: "develop",
    labels: ["fusion-bloquée"],
  });
  d.github(etat);
  const r = d.lancer(SCRIPT, "livrer-prets");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /ouverte \(/, "aucune nouvelle livraison");
  assert.deepEqual(d.journal(), []);
  assert.match(d.lancer(SCRIPT, "etat").stdout, /^pret\t.*\tlivré #70$/m);
});

// Passe de forme avant la livraison (ticket 3 de passe-de-forme, A-15) : le sujet `pret` de `sujetsALivrer()`
// reçoit un contrat avec la clé `relecture` (`depuis` avant la sous-PR #60) et, si `carte`, une carte de chantier
// qui le nomme ; le faux `gh` porte sur #60 un verdict dont la rubrique « Pour la passe de forme » a une correction.
const CARTE_PRET = "docs/features/demo/all/SPEC_ALL_DEM-5-demo.map.md";
const verdictAvecForme = () =>
  `${ecrireVerdict({ sommet: "a".repeat(40), tour: 1, verdict: "validé", bloquants: 0, session: "session_r1" })}\n\n` +
  `Pour la passe de forme : 1.\n- \`${CARTE_PRET}:1\` : \`D2\`, un défaut de forme — remplacer ${ecrireSegment("# carte")} par ${ecrireSegment("# Carte")}`;
function sujetDeChantier({ carte = true, marque = null } = {}) {
  const d = sujetsALivrer();
  d.branche(
    "sujet/pret",
    "origin/sujet/pret",
    {
      ".claude/chaine.json": JSON.stringify({ relecture: { depuis: "2026-11-01T00:00:00Z" } }),
      ...(carte ? { [CARTE_PRET]: "# carte\n\nSujet: sujet/pret\n\nPhase: 5-livraison\n" } : {}),
    },
    "docs(demo): carte et contrat",
  );
  d.git("switch", "-q", "--detach", "origin/develop");
  const etat = d.etat();
  const pr60 = etat.pulls.find((p) => p.number === 60);
  pr60.commentaires = [verdictAvecForme(), ...(marque ? [marque] : [])];
  d.github(etat);
  return d;
}
// Le compte de la base, joué directement : prouve qu'une correction y est bien en attente.
const compterForme = (d, base) =>
  spawnSync(
    process.execPath,
    [script("fusionner", "corrections-de-forme.mjs"), "compter", base, "--seuil", "1"],
    { cwd: d.travail, env: d.env, encoding: "utf8" },
  );
const POSES = ["POST pulls sujet/pret", "POST issues/%n/labels à-fusionner"];
const posesDe = (d) =>
  d.journal().map((e) => `${e.methode} ${e.route} ${e.champs.head ?? e.champs["labels[]"]}`);

test("livrer-prets ne livre pas un sujet de chantier dont une correction de forme est en attente", () => {
  const d = sujetDeChantier();
  const r = d.lancer(SCRIPT, "livrer-prets");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(
    r.stdout,
    /^sujet\/pret prêt, mais passe de forme due : livraison après sa fusion$/m,
  );
  assert.doesNotMatch(r.stdout, /ouverte \(/);
  assert.deepEqual(d.journal(), []);
  assert.match(d.lancer(SCRIPT, "etat").stdout, /^pret\t.*\tprêt à livrer/m, "etat ne change pas");
});

test("livrer-prets --dry-run annonce le refus de la passe de forme due, sans rien ouvrir", () => {
  const d = sujetDeChantier();
  const r = d.lancer(SCRIPT, "livrer-prets", "--dry-run");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(
    r.stdout,
    /^sujet\/pret prêt, mais passe de forme due : livraison après sa fusion$/m,
  );
  assert.doesNotMatch(r.stdout, /livrerait/);
  assert.deepEqual(d.journal(), []);
});

test("livrer-prets livre le sujet de chantier une fois la passe de forme fusionnée", () => {
  const d = sujetDeChantier({ marque: "Forme — passe #65" });
  const etat = d.etat();
  etat.pulls.push({
    number: 65,
    title: "docs: passe de forme pret",
    head: "forme/pret-20261117-100000",
    base: "sujet/pret",
    labels: [],
    state: "closed",
    merged_at: "2026-11-17T10:30:00Z",
  });
  d.github(etat);
  const r = d.lancer(SCRIPT, "livrer-prets");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const m = r.stdout.match(/^PR #(\d+) ouverte \(sujet\/pret → develop\), étiquetée à-fusionner$/m);
  assert.ok(m, r.stdout);
  assert.deepEqual(posesDe(d), POSES.map((p) => p.replace("%n", m[1])));
});

test("livrer-prets : un compte de forme illisible (GitHub en échec) retient la livraison, la ligne exacte de la garde", () => {
  const d = sujetDeChantier();
  d.github({ pannes: [{ route: "^issues/60/comments", fois: 100 }] });
  // La dernière ligne que le compte rend dans cette panne, lue par le même script et le même faux.
  const compte = compterForme(d, "sujet/pret");
  assert.notEqual(compte.status, 0, compte.stdout + compte.stderr);
  const derniere = `${compte.stdout}${compte.stderr}`.trim().split("\n").at(-1);
  d.github({ pannes: [{ route: "^issues/60/comments", fois: 100 }] });
  const r = d.lancer(SCRIPT, "livrer-prets");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(
    r.stdout.split("\n").includes(
      `sujet/pret prêt, mais corrections de forme illisibles (${derniere}) : livraison reprise au tour suivant`,
    ),
    r.stdout,
  );
  assert.doesNotMatch(r.stdout, /ouverte \(|passe de forme due/);
  assert.deepEqual(d.journal(), []);
});

test("livrer-prets : corrections-de-forme.mjs introuvable retient la livraison d'un sujet de chantier", () => {
  const d = sujetDeChantier();
  // Une copie isolée de sujet.sh, sans corrections-de-forme.mjs ni à côté ni dans ../../fusionner/scripts/.
  const tmp = join(d.racine, "isole");
  mkdirSync(join(tmp, "chaine"), { recursive: true });
  mkdirSync(join(tmp, "docs"), { recursive: true });
  copyFileSync(SCRIPT, join(tmp, "chaine", "sujet.sh"));
  copyFileSync(script("fusionner", "github.sh"), join(tmp, "chaine", "github.sh"));
  copyFileSync(script("fusionner", "identifiant.mjs"), join(tmp, "chaine", "identifiant.mjs"));
  copyFileSync(GRAMMAIRE, join(tmp, "docs", "identifiants.mjs"));
  const r = d.lancer(join(tmp, "chaine", "sujet.sh"), "livrer-prets");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(
    r.stdout.split("\n").includes(
      "sujet/pret prêt, mais corrections de forme illisibles (corrections-de-forme.mjs introuvable : reposer l'étape 0 de fusionner) : livraison reprise au tour suivant",
    ),
    r.stdout,
  );
  assert.deepEqual(d.journal(), []);
});

test("livrer-prets livre un sujet sans carte de chantier malgré une correction de forme en attente", () => {
  const d = sujetDeChantier({ carte: false });
  assert.match(compterForme(d, "sujet/pret").stdout, /: 1 \(1 PR\), seuil 1 : passe due$/m, "une correction en attente");
  const r = d.lancer(SCRIPT, "livrer-prets");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /forme/);
  const m = r.stdout.match(/^PR #(\d+) ouverte \(sujet\/pret → develop\), étiquetée à-fusionner$/m);
  assert.ok(m, r.stdout);
  assert.deepEqual(posesDe(d), POSES.map((p) => p.replace("%n", m[1])));
});

test("livrer-prets livre un sujet sujet-auto malgré une correction de forme en attente", () => {
  const d = sujetsALivrer();
  d.branche(
    "sujet/libre",
    "origin/sujet/libre",
    { ".claude/chaine.json": JSON.stringify({ relecture: { depuis: "2026-11-01T00:00:00Z" } }) },
    "docs(demo): contrat",
  );
  d.git("switch", "-q", "--detach", "origin/develop");
  const etat = d.etat();
  const pr63 = etat.pulls.find((p) => p.number === 63);
  pr63.labels = ["sujet-auto"];
  pr63.commentaires = [verdictAvecForme()];
  d.github(etat);
  assert.match(compterForme(d, "sujet/libre").stdout, /: 1 \(1 PR\), seuil 1 : passe due$/m, "une correction en attente");
  const r = d.lancer(SCRIPT, "livrer-prets");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /forme/);
  assert.match(r.stdout, /^PR #\d+ ouverte \(sujet\/libre → develop\), étiquetée à-fusionner$/m);
  assert.ok(posesDe(d).includes("POST pulls sujet/libre"), JSON.stringify(posesDe(d)));
});

// Un autre contexte que ALL se lit pareil ; l'ancienne forme (SOC-1.01) n'est plus un identifiant.
test("demarrer lit un ticket d'un autre contexte, et ne lit plus l'ancienne forme", () => {
  const d = depotJouet();
  d.ecrire(
    "docs/features/socle/nord/SPEC_NORD_SOC-1-socle.spec.md",
    "# SPEC_NORD_SOC-1\n\nSujet: sujet/socle\n",
  );
  d.ecrire(
    "docs/features/socle/nord/issues/SPEC_NORD_SOC-1-socle.01.issue.md",
    "# .01\n\nStatus: ready-for-agent\n",
  );
  // Une spec restée à l'ancienne forme : aucun script ne la lit, elle ne déclare donc aucun sujet.
  d.ecrire(
    "docs/features/vieux/SOC-2-vieux.spec.md",
    "# SOC-2\n\nSujet: sujet/vieux\n",
  );
  d.commit("docs: specs");
  d.git("push", "-q", "origin", "HEAD:develop", "HEAD:refs/heads/sujet/socle");
  d.git(
    "switch",
    "-q",
    "-c",
    "feat/spec-nord-soc-1-01-travail",
    "origin/develop",
  );
  const r = demarrer(d, "SPEC_NORD_SOC-1.01");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^base=sujet\/socle$/m);
  assert.equal(
    d.lancer(SCRIPT, "de", "SPEC_NORD_SOC-1.01").stdout.trim(),
    "socle",
  );
  assert.equal(
    d.lancer(SCRIPT, "carte").stdout,
    "SPEC_NORD_SOC-1\tsocle\n",
    "la carte ne porte que des identifiants de la grammaire",
  );
  const ancien = demarrer(d, "SOC-1.01");
  assert.equal(ancien.status, 4, ancien.stdout + ancien.stderr);
  assert.match(ancien.stdout, /nom de sujet en kebab-case attendu : SOC-1\.01/);
});

// `regrouper` et `demarrer` ne rouvrent pas un sujet livré.
function sujetLivre(phase = "fini") {
  const d = depotJouet();
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\n- **Sujet :** sujet/demo\n");
  d.ecrire(ticket("01"), "# .01\n\nStatus: ready-for-agent\nBlocked by: —\n");
  d.ecrire(
    "docs/features/demo/all/SPEC_ALL_DEM-1-demo.map.md",
    `# carte\n\nSujet: sujet/demo\n\nPhase: ${phase}\n`,
  );
  d.commit("docs: specs et carte");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("switch", "-q", "-c", "feat/spec-all-dem-1-01-travail", "origin/develop");
  return d;
}
const sujetsDistants = (d) => d.git("ls-remote", "--heads", "origin", "sujet/*");

test("regrouper refuse un sujet livré, sans créer de branche", () => {
  const d = sujetLivre();
  const r = d.lancer(SCRIPT, "regrouper", "demo", "5");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stdout, /sujet\/demo est livré/);
  assert.equal(sujetsDistants(d), "");
});

test("demarrer d'un ticket de sujet livré part de develop, sans rouvrir le sujet", () => {
  const d = sujetLivre("6-nettoyage");
  const r = demarrer(d, "SPEC_ALL_DEM-1.01");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^base=develop$/m);
  assert.match(r.stdout, /déjà livré/);
  assert.equal(sujetsDistants(d), "");
});

// Sans carte : le sujet est livré quand sa branche a disparu et que develop contient le commit de
// merge que la chaîne écrit vraiment (passer.sh), jamais un message forgé pour le test.
test("sujet livre : sans carte, livré par passer.sh puis branche supprimée, demarrer ne le rouvre pas", () => {
  const d = depotJouet();
  assert.equal(d.lancer(SCRIPT, "livre", "demo").status, 1, "rien : pas livré");
  d.branche("sujet/demo", "origin/develop", { "docs/x.md": "x\n" }, "docs(demo): x (#1)");
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({
    exiges: ["qualite"],
    checks: { "*": { qualite: "SUCCESS" } },
    pulls: [
      {
        number: 2,
        title: "docs(demo): sujet/demo — 1 sous-PR",
        head: "sujet/demo",
        base: "develop",
        labels: ["à-fusionner"],
      },
    ],
  });
  const passe = d.lancer(script("fusionner", "passer.sh"), "2");
  assert.equal(passe.status, 0, passe.stdout + passe.stderr);
  assert.equal(d.lancer(SCRIPT, "livre", "demo").status, 1, "branche encore là : pas livré");
  // GitHub supprime la branche du sujet à la fusion de sa PR finale.
  d.git("push", "-q", "origin", ":refs/heads/sujet/demo");
  assert.equal(d.lancer(SCRIPT, "livre", "demo").status, 0, "livré");
  assert.equal(d.lancer(SCRIPT, "livre", "dem").status, 1, "un préfixe n'est pas le sujet");
  d.git("switch", "-q", "-c", "feat/travail", "origin/develop");
  const r = demarrer(d, "demo");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stdout, /sujet\/demo est livré dans develop : on ne le rouvre pas/);
  assert.equal(sujetsDistants(d), "", "sujet/demo pas recréé");
});

test("sujet livre : une fusion faite sur GitHub (message par défaut) compte, un autre sujet au nom plus long non", () => {
  const d = depotJouet();
  d.git("switch", "-q", "-c", "sujet/demo-2", "origin/develop");
  d.ecrire("x.md", "x\n");
  d.commit("feat: x");
  d.git("switch", "-q", "develop");
  d.git("merge", "-q", "--no-ff", "-m", "Merge pull request #3 from org/sujet/demo-2", "sujet/demo-2");
  d.git("push", "-q", "origin", "develop");
  assert.equal(d.lancer(SCRIPT, "livre", "demo-2").status, 0, "livré par l'interface de GitHub");
  assert.equal(d.lancer(SCRIPT, "livre", "demo").status, 1, "sujet/demo n'est pas sujet/demo-2");
});

// Ticket 108 (A-246) : la carte entre dans develop avec la livraison, dans la phase où elle était (`4-vague-2`).
// Branche du sujet supprimée et fusion de livraison dans develop : livré, quelle que soit la phase de la carte.
// `fusion` : la livraison entre par le message par défaut de GitHub ; sans elle, la carte arrive par un commit
// ordinaire. `branche` : sujet/demo reste (livraison intermédiaire).
function carteEnRetard({ fusion = true, branche = false } = {}) {
  const d = depotJouet();
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\nSujet: sujet/demo\n");
  d.ecrire(ticket("01"), "# .01\n\nStatus: Fait — PR #1\nBlocked by: —\n");
  d.commit("docs: spec");
  d.git("push", "-q", "origin", "HEAD:develop");
  const carte = {
    "docs/features/demo/all/SPEC_ALL_DEM-1-demo.map.md": "# carte\n\nSujet: sujet/demo\n\nPhase: 4-vague-2\n",
  };
  if (fusion) {
    d.branche("sujet/demo", "origin/develop", carte, "docs(demo): carte (#1)");
    d.git("switch", "-q", "develop");
    d.git("merge", "-q", "--no-ff", "-m", "Merge pull request #3 from org/sujet/demo", "sujet/demo");
    d.git("push", "-q", "origin", "develop");
    if (!branche) d.git("push", "-q", "origin", ":refs/heads/sujet/demo");
  } else {
    d.branche("develop", "origin/develop", carte, "docs(demo): carte");
  }
  // Un ticket ajouté après la livraison, sur develop.
  d.branche("develop", "origin/develop", { [ticket("02")]: "# .02\n\nStatus: ready-for-agent\nBlocked by: —\n" }, "docs: .02");
  d.git("fetch", "-q", "--prune", "origin");
  d.git("switch", "-q", "-c", "feat/spec-all-dem-1-02-travail", "origin/develop");
  return d;
}

test("livre : carte en 4-vague-2 sur develop, branche supprimée, fusion de livraison : livré ; demarrer d'un ticket ajouté ensuite part de develop", () => {
  const d = carteEnRetard();
  assert.equal(d.lancer(SCRIPT, "livre", "demo").status, 0, "livré, quelle que soit la phase de la carte");
  const r = demarrer(d, "SPEC_ALL_DEM-1.02");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^base=develop$/m);
  assert.match(r.stdout, /déjà livré/);
  assert.equal(sujetsDistants(d), "", "sujet/demo pas recréé");
});

test("livre : une lecture de origin en panne (git ls-remote sort en 128) n'est pas une branche absente : pas livré, la panne dite", () => {
  const d = carteEnRetard();
  const vrai = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
  const faux = join(d.racine, "bin", "git");
  writeFileSync(faux, `#!/bin/sh\nif [ "$1" = ls-remote ] && [ "$2" = --exit-code ]; then echo "fatal: unable to access origin: The requested URL returned error: 403" >&2; exit 128; fi\nexec ${JSON.stringify(vrai)} "$@"\n`);
  chmodSync(faux, 0o755);
  const r = d.lancer(SCRIPT, "livre", "demo");
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.match(r.stderr, /sujet\/demo : lecture de origin en échec \(git ls-remote, sortie 128\) : lu non livré/);
});

test("livre : carte en 4-vague-2, branche présente (livraison intermédiaire) : pas livré, comme avant", () => {
  const d = carteEnRetard({ branche: true });
  assert.equal(d.lancer(SCRIPT, "livre", "demo").status, 1);
});

test("livre : carte en 4-vague-2, branche absente, aucune fusion de livraison dans develop : pas livré", () => {
  const d = carteEnRetard({ fusion: false });
  assert.equal(sujetsDistants(d), "");
  assert.equal(d.lancer(SCRIPT, "livre", "demo").status, 1);
});

// A-256 (6) : une série dont le sujet choisi est livré est sautée ; la série suivante est regroupée au même appel.
// Série « spec SPEC_ALL_DEM-2 » (#21, #22) : une PR fermée de la spec a visé sujet/demo, livré, carte en retard.
// Série « spec SPEC_ALL_DEM-1 » (#1, #2, #3) : nouvelle, elle ouvre sujet/spec-all-dem-1. « DEM-2 » passe avant.
function seriesAvecSujetLivre() {
  const d = carteEnRetard();
  const pr = (number, head, autres = {}) => ({
    number,
    title: `feat(demo): ${head}`,
    head,
    base: "develop",
    labels: [],
    ...autres,
  });
  d.github({
    pulls: [
      pr(20, "feat/spec-all-dem-2-01-a", { base: "sujet/demo", state: "closed", merged_at: "2026-11-20T00:00:00Z" }),
      pr(21, "feat/spec-all-dem-2-02-b"),
      pr(22, "feat/spec-all-dem-2-03-c"),
      pr(1, "feat/spec-all-dem-1-01-a"),
      pr(2, "feat/spec-all-dem-1-02-b"),
      pr(3, "feat/spec-all-dem-1-03-c"),
    ],
  });
  return d;
}

test("regrouper-series saute la série au sujet livré (carte en retard) et regroupe la suivante ; regrouper à la main refuse (4)", () => {
  const d = seriesAvecSujetLivre();
  const r = d.lancer(SCRIPT, "regrouper-series");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /sujet\/demo/, "rien de journalisé pour la série sautée");
  const bases = Object.fromEntries(d.etat().pulls.map((p) => [p.number, p.base]));
  assert.deepEqual(bases, {
    20: "sujet/demo",
    21: "develop",
    22: "develop",
    1: "sujet/spec-all-dem-1",
    2: "sujet/spec-all-dem-1",
    3: "sujet/spec-all-dem-1",
  });
  assert.doesNotMatch(sujetsDistants(d), /sujet\/demo$/m, "sujet/demo pas recréé");
  const main = d.lancer(SCRIPT, "regrouper", "demo", "21");
  assert.equal(main.status, 4, main.stdout + main.stderr);
  assert.match(main.stdout, /sujet\/demo est livré/);
  assert.doesNotMatch(sujetsDistants(d), /sujet\/demo$/m);
});

test("regrouper-series --dry-run : le saut d'une série au sujet livré se dit sur la sortie d'erreur, rien sur la sortie standard pour elle", () => {
  const d = seriesAvecSujetLivre();
  const r = d.lancer(SCRIPT, "regrouper-series", "--dry-run");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const [, prs] = r.stderr.match(/^sujet\/demo livré : PR ([#0-9 ]+) laissées vers develop \(hors-sujet\)$/m) ?? [];
  assert.equal(numeros(prs ?? ""), "#21 #22", r.stderr);
  assert.doesNotMatch(r.stderr, /^série/m);
  const lignes = r.stdout.trim().split("\n");
  assert.equal(lignes.length, 1, r.stdout);
  assert.match(lignes[0], /^série « spec SPEC_ALL_DEM-1 » → sujet\/spec-all-dem-1 : /);
  assert.deepEqual(d.journal().filter((e) => e.methode !== "GET"), []);
});

// une livraison intermédiaire ne met pas la branche du sujet en jeu.
function sujetAvecCarte(phase) {
  const d = depotJouet();
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\nSujet: sujet/demo\n");
  d.ecrire(
    "docs/features/demo/all/SPEC_ALL_DEM-1-demo.map.md",
    `# carte\n\nSujet: sujet/demo\n\nPhase: ${phase}\n`,
  );
  d.commit("docs: spec et carte");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.branche("sujet/demo", "origin/develop", { "docs/x.md": "x\n" }, "feat(demo): x (#1)");
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ pulls: [] });
  return d;
}
const teteDeLaPR = (d) => d.journal().find((e) => e.methode === "POST" && e.route === "pulls");

test("livrer : la carte qui n'existe que sur le sujet (phase 4) donne une livraison intermédiaire", () => {
  const d = depotJouet();
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\nSujet: sujet/demo\n");
  d.commit("docs: spec");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.branche(
    "sujet/demo",
    "origin/develop",
    {
      "docs/features/demo/all/SPEC_ALL_DEM-1-demo.map.md":
        "# carte\n\nSujet: sujet/demo\n\nPhase: 4-vague-2\n",
    },
    "docs(demo): carte (#1)",
  );
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ pulls: [] });
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison intermédiaire");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(teteDeLaPR(d).champs.head, /^livraison\/demo-\d{8}-\d{4}$/);
  assert.match(d.git("ls-remote", "--heads", "origin", "sujet/demo"), /refs\/heads\/sujet\/demo/);
});

test("livrer en phase 4 : la PR part d'une branche jetable, sujet/<nom> reste", () => {
  const d = sujetAvecCarte("4-vagues");
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison intermédiaire");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const pr = teteDeLaPR(d);
  assert.match(pr.champs.head, /^livraison\/demo-\d{8}-\d{4}$/);
  assert.match(pr.champs.body, /Livraison intermédiaire/);
  assert.match(d.git("ls-remote", "--heads", "origin", "sujet/demo"), /refs\/heads\/sujet\/demo/);
  assert.match(d.git("ls-remote", "--heads", "origin", pr.champs.head), /livraison\/demo-/);
});

test("livrer en 5-livraison : la PR part de sujet/<nom>, comme avant", () => {
  const d = sujetAvecCarte("5-livraison");
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const pr = teteDeLaPR(d);
  assert.equal(pr.champs.head, "sujet/demo");
  assert.doesNotMatch(pr.champs.body, /intermédiaire/);
  assert.equal(d.git("ls-remote", "--heads", "origin", "livraison/*"), "");
});

test("livrer ouvre la PR sans à-fusionner, et le dit", () => {
  const d = sujetAvecCarte("5-livraison");
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^PR #\d+ ouverte \(sujet\/demo → develop\), sans à-fusionner : le poser après la relecture de la PR$/m);
  const j = d.journal();
  assert.equal(j.filter((e) => e.methode === "POST" && e.route === "pulls").length, 1);
  assert.deepEqual(j.filter((e) => /labels$/.test(e.route)), []);
});

test("livrer sans gh utilisable : sortie 14, fichier de titre et de corps hors de l'arbre, aucune PR, l'aide MCP affichée", () => {
  const d = sujetAvecCarte("5-livraison");
  d.github({ pulls: [], compteIllisible: true });
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison");
  assert.equal(r.status, 14, r.stdout + r.stderr);
  assert.match(r.stdout, /PR NON OUVERTE \(compte illisible \(gh: Resource not accessible by integration \(HTTP 403\)\)\)/);
  assert.match(r.stdout, /rejouer une fois les appels REST ci-dessous, puis l'outil GitHub MCP s'il est chargé, sinon écrire l'échec à qui a lancé la session/);
  assert.match(r.stdout, /gh api "repos\/[^/]+\/[^/]+\/pulls\?state=open&base=sujet\/demo&per_page=100&page=1" ne rend rien/);
  assert.match(r.stdout, /gh api repos\/[^/]+\/[^/]+\/pulls -f base=develop -f head=sujet\/demo -f title="\$\(head -n 1 /);
  assert.match(r.stdout, /list_pull_requests\(owner: "[^"]+", repo: "[^"]+", base: "sujet\/demo", state: "open"\)/);
  assert.match(r.stdout, /create_pull_request\(owner: "[^"]+", repo: "[^"]+", base: "develop", head: "sujet\/demo"/);
  const chemin = /Fichier : (\S+)/.exec(r.stdout)[1];
  assert.ok(chemin.startsWith("/"));
  const fichier = readFileSync(chemin, "utf8").split("\n");
  assert.equal(fichier[0], "feat(demo): livraison");
  assert.equal(fichier[1], "");
  assert.match(fichier.slice(2).join("\n"), /## Sous-PR/);
  assert.equal(chemin, join(d.git("rev-parse", "--path-format=absolute", "--git-common-dir").trim(), "livraison-demo.md"));
  assert.deepEqual(d.journal().filter((e) => e.methode === "POST"), []);
  assert.equal(d.git("status", "--porcelain").trim(), "");
});

test("livrer : une lecture des sous-PR vide n'est pas « des sous-PR ouvertes » mais « sans gh » (14), aucune PR", () => {
  const d = sujetAvecCarte("5-livraison");
  d.github({ pulls: [], pannes: [{ route: "^pulls\\?state=open", code: 0, erreur: "" }] });
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison");
  assert.equal(r.status, 14, r.stdout + r.stderr);
  assert.doesNotMatch(r.stdout, /des sous-PR visent encore/);
  assert.deepEqual(d.journal().filter((e) => e.methode === "POST"), []);
});

test("livrer sans gh utilisable en phase 4 : aucune branche jetable poussée, l'aide dit de la pousser d'abord", () => {
  const d = sujetAvecCarte("4-vagues");
  d.github({ pulls: [], compteIllisible: true });
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison intermédiaire");
  assert.equal(r.status, 14, r.stdout + r.stderr);
  const tete = /head: "(livraison\/demo-\d{8}-\d{4})"/.exec(r.stdout)[1];
  assert.match(r.stdout, new RegExp(`git push origin origin/sujet/demo:refs/heads/${tete}`));
  assert.equal(d.git("ls-remote", "--heads", "origin", "livraison/*"), "");
  assert.deepEqual(d.journal().filter((e) => e.methode === "POST"), []);
});

test("livrer en phase 4 : un POST refusé (422) sort en 14 avec sa cause et retire la branche jetable poussée", () => {
  const d = sujetAvecCarte("4-vagues");
  d.github({ pulls: [], refusPost: "gh: Validation Failed (HTTP 422)" });
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison intermédiaire");
  assert.equal(r.status, 14, r.stdout + r.stderr);
  assert.match(r.stdout, /PR NON OUVERTE \(POST refusé \(gh: Validation Failed \(HTTP 422\)\)\)/);
  assert.equal(d.git("ls-remote", "--heads", "origin", "livraison/*"), "");
});

// Ticket 109 (A-248, A-256 (7)) : `livrer` régénère les index de la tête qu'il va livrer, avant d'ouvrir la PR.
// Sujet `demo` dont l'index (docs/adr/README.md, la liste des ADR du jouet) est périmé : une sous-PR a ajouté un ADR
// sans le régénérer. `tickets` : un ticket fait, que `livrer-prets` voit « prêt à livrer ».
const REGENERE = "docs: régénère les index avant la livraison";
function sujetIndexPerime(phase) {
  const d = sujetAvecCarte(phase);
  d.branche("sujet/demo", "origin/sujet/demo", { "docs/adr/ADR_0001-x.md": "# ADR 1\n" }, "docs(demo): adr (#2)");
  d.git("switch", "-q", "--detach", "origin/develop");
  return d;
}
const sommetDe = (d, ref) => d.git("ls-remote", "origin", `refs/heads/${ref}`).split(/\s/)[0];
const sujetDistant = (d) => sommetDe(d, "sujet/demo");
const sujet = (d, ...a) => d.git("show", "-s", ...a);
const hookPrePush = (d, corps) => {
  const dir = join(d.racine, "hooks-livrer");
  d.git("config", "core.hooksPath", dir);
  d.ecrire("../hooks-livrer/pre-push", `#!/bin/sh\n${corps}\n`);
  chmodSync(join(dir, "pre-push"), 0o755);
};
const posts = (d) => d.journal().filter((e) => e.methode === "POST");

test("livrer, livraison complète, index périmé : le commit de régénération est sur origin/sujet/<nom> avant la PR, que le corps liste ; la branche d'avant rendue", () => {
  const d = sujetIndexPerime("5-livraison");
  const avant = sujetDistant(d);
  d.git("switch", "-q", "-c", "travail", "origin/develop");
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const sommet = sujetDistant(d);
  assert.notEqual(sommet, avant);
  assert.equal(sujet(d, "--format=%s", sommet), REGENERE);
  assert.equal(sujet(d, "--format=%P", sommet), avant, "un seul commit de plus, sur le sommet lu");
  assert.equal(d.git("show", `${sommet}:docs/adr/README.md`), "- ADR_0001-x.md");
  const pr = teteDeLaPR(d);
  assert.equal(pr.champs.head, "sujet/demo");
  assert.ok(pr.champs.body.split("\n").includes(`- ${REGENERE}`), pr.champs.body);
  assert.equal(d.git("branch", "--show-current"), "travail", "la branche d'avant rendue");
  assert.equal(d.git("status", "--porcelain"), "");
});

test("livrer-prets : le titre compte les sous-PR sans le commit de régénération", () => {
  const d = sujetIndexPerime("5-livraison");
  d.branche("sujet/demo", "origin/sujet/demo", { [ticket("01")]: "# .01\n\nStatus: Fait — PR #3\nBlocked by: —\n" }, "feat(demo): .01 (#3)");
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ pulls: [{ number: 3, title: "feat(demo): .01", head: "feat/x", base: "sujet/demo", labels: [], state: "closed", merged_at: "2026-11-20T00:00:00Z" }] });
  const r = d.lancer(SCRIPT, "livrer-prets");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const pr = teteDeLaPR(d);
  assert.ok(pr, r.stdout + r.stderr);
  assert.match(pr.champs.title, /— 3 sous-PR$/);
  assert.equal(sujet(d, "--format=%s", sujetDistant(d)), REGENERE);
});

test("livrer-prets : un git switch en échec dans livrer arrête tout, rien poussé ni étiqueté", () => {
  const d = sujetIndexPerime("5-livraison");
  d.branche("sujet/demo", "origin/sujet/demo", { [ticket("01")]: "# .01\n\nStatus: Fait — PR #3\nBlocked by: —\n" }, "feat(demo): .01 (#3)");
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ pulls: [{ number: 3, title: "feat(demo): .01", head: "feat/x", base: "sujet/demo", labels: [], state: "closed", merged_at: "2026-11-20T00:00:00Z" }] });
  // `git switch -C` refusé (branche prise ailleurs, droits, disque plein) : un faux git devant le vrai.
  const vrai = execFileSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).trim();
  const faux = join(d.racine, "bin", "git");
  writeFileSync(faux, `#!/bin/sh\nif [ "$1" = switch ] && [ "$3" = -C ]; then echo "fatal: 'sujet/demo' is already used by worktree" >&2; exit 128; fi\nexec ${JSON.stringify(vrai)} "$@"\n`);
  chmodSync(faux, 0o755);
  const avant = sujetDistant(d);
  const r = d.lancer(SCRIPT, "livrer-prets");
  assert.notEqual(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(posts(d), [], "aucune PR ouverte, aucun label posé");
  assert.equal(sujetDistant(d), avant, "rien poussé");
  assert.equal(d.git("ls-remote", "--heads", "origin", "livraison/*"), "");
});

test("livrer, livraison intermédiaire, index périmé : la branche jetable porte le commit, origin/sujet/<nom> n'a pas bougé", () => {
  const d = sujetIndexPerime("4-vague-2");
  const avant = sujetDistant(d);
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison intermédiaire");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const pr = teteDeLaPR(d);
  assert.match(pr.champs.head, /^livraison\/demo-\d{8}-\d{4}$/);
  const jetable = sommetDe(d, pr.champs.head);
  assert.equal(sujet(d, "--format=%s", jetable), REGENERE);
  assert.equal(sujet(d, "--format=%P", jetable), avant);
  assert.equal(sujetDistant(d), avant, "sujet/demo n'est pas poussé");
  assert.equal(d.git("rev-parse", "refs/heads/sujet/demo"), avant, "aucun commit local laissé sur sujet/demo");
  assert.equal(d.git("rev-parse", "HEAD"), d.git("rev-parse", "origin/develop"), "la tête détachée d'avant rendue");
});

test("livrer : arbre pas propre, sortie 6, aucune PR ni branche poussée ; propre, la tête d'avant est rendue, branche puis tête détachée", () => {
  const d = sujetIndexPerime("4-vague-2");
  const avant = sujetDistant(d);
  d.ecrire("sale.md", "sale\n");
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison intermédiaire");
  assert.equal(r.status, 6, r.stdout + r.stderr);
  assert.match(r.stdout, /arbre de travail pas propre.*aucune PR ouverte/);
  assert.deepEqual(posts(d), []);
  assert.equal(d.git("ls-remote", "--heads", "origin", "livraison/*"), "");
  assert.equal(sujetDistant(d), avant);
  assert.equal(d.lire("sale.md"), "sale\n");
  // Propre : livraisons complètes (deux livraisons intermédiaires dans la même minute viseraient la même branche jetable).
  const p = sujetIndexPerime("5-livraison");
  p.git("switch", "-q", "-c", "travail", "origin/develop");
  const x = p.lancer(SCRIPT, "livrer", "demo", "feat(demo): x");
  assert.equal(x.status, 0, x.stdout + x.stderr);
  assert.equal(p.git("branch", "--show-current"), "travail", "la branche d'avant rendue");
  const detachee = p.git("rev-parse", "HEAD");
  p.git("switch", "-q", "--detach", "HEAD");
  const y = p.lancer(SCRIPT, "livrer", "demo", "feat(demo): y");
  assert.equal(y.status, 0, y.stdout + y.stderr);
  assert.equal(p.git("branch", "--show-current"), "", "tête détachée rendue détachée");
  assert.equal(p.git("rev-parse", "HEAD"), detachee);
});

test("livrer : une branche locale sujet/<nom> aux commits non poussés, sortie 4, aucune PR, le commit local intact", () => {
  const d = sujetIndexPerime("5-livraison");
  const avant = sujetDistant(d);
  d.git("switch", "-q", "-C", "sujet/demo", "origin/sujet/demo");
  d.ecrire("docs/local.md", "local\n");
  d.commit("docs: local");
  const local = d.git("rev-parse", "HEAD");
  d.git("switch", "-q", "--detach", "origin/develop");
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stdout, /commits locaux non poussés sur sujet\/demo : rien n'est livré/);
  assert.deepEqual(posts(d), []);
  assert.equal(d.git("rev-parse", "refs/heads/sujet/demo"), local);
  assert.equal(sujetDistant(d), avant);
});

test("livrer : la régénération refusée par le pre-push sort en 3 ; le sujet qui bouge pendant la livraison, en 5 ; aucune PR", () => {
  const refus = sujetIndexPerime("5-livraison");
  const avant = sujetDistant(refus);
  hookPrePush(refus, 'echo "pre-push jouet : refus" >&2\necho "husky - pre-push script failed (code 1)"\nexit 1');
  const r = refus.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison");
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /aucune PR ouverte/);
  assert.deepEqual(posts(refus), []);
  assert.equal(sujetDistant(refus), avant);
  assert.equal(refus.git("status", "--porcelain"), "");

  const course = sujetIndexPerime("5-livraison");
  const ailleurs = course.git("rev-parse", "origin/develop");
  hookPrePush(course, `git --git-dir=${JSON.stringify(course.origine)} update-ref refs/heads/sujet/demo ${ailleurs}\nexit 1`);
  const c = course.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison");
  assert.equal(c.status, 5, c.stdout + c.stderr);
  assert.match(c.stdout, /a bougé.*aucune PR ouverte/);
  assert.deepEqual(posts(course), []);
});

test("livrer sans gh utilisable, livraison complète : le commit de régénération est poussé avant la sortie 14", () => {
  const d = sujetIndexPerime("5-livraison");
  d.github({ pulls: [], compteIllisible: true });
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison");
  assert.equal(r.status, 14, r.stdout + r.stderr);
  assert.equal(sujet(d, "--format=%s", sujetDistant(d)), REGENERE);
  assert.deepEqual(posts(d), []);
});

test("livrer sans gh utilisable, livraison intermédiaire avec un commit de régénération : la consigne nomme son sha, rien de poussé", () => {
  const d = sujetIndexPerime("4-vague-2");
  const avant = sujetDistant(d);
  d.github({ pulls: [], compteIllisible: true });
  const r = d.lancer(SCRIPT, "livrer", "demo", "feat(demo): livraison intermédiaire");
  assert.equal(r.status, 14, r.stdout + r.stderr);
  const [, sha, tete] = /git push origin ([0-9a-f]{40}):refs\/heads\/(livraison\/demo-\d{8}-\d{4})/.exec(r.stdout) ?? [];
  assert.ok(sha, r.stdout);
  assert.ok(r.stdout.includes(`head: "${tete}"`), r.stdout);
  assert.equal(sujet(d, "--format=%s", sha), REGENERE);
  assert.equal(sujet(d, "--format=%P", sha), avant);
  assert.doesNotMatch(r.stdout, /git push origin origin\/sujet\/demo:/);
  assert.equal(d.git("ls-remote", "--heads", "origin", "livraison/*"), "");
  assert.equal(sujetDistant(d), avant);
  assert.deepEqual(posts(d), []);
});

// =============================================================================
// Gel d'un chantier (A-11) : ligne `Gel:` de la fiche de la carte, sur origin/sujet/<nom>.
// =============================================================================
const CARTE_GEL = "docs/features/demo/all/SPEC_ALL_DEM-1-demo.map.md";
const fiche = (gel = "") =>
  `# SPEC_ALL_DEM-1 — Carte\n\nSujet: sujet/demo\n\n## Fiche\n\nPhase: 4-vague-1\nConducteur: session_y\n${gel}\n## Decisions-so-far\n\n- A-1 — x\n`;
const gelSur = (d) =>
  d.git("show", `origin/sujet/demo:${CARTE_GEL}`).match(/^Gel ?:.*$/m)?.[0];
const AUJOURDHUI = /^Gel: \d{4}-\d{2}-\d{2} — le produit change d'avis$/;

// Sujet demo avec sa carte (et sa spec), un ticket par sujet ; la branche de travail part du sujet.
function sujetGelable(gel = "", { carte = true } = {}) {
  const d = depotJouet();
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\nSujet: sujet/demo\n");
  d.ecrire(ticket("01"), "# .01\n\nStatus: ready-for-agent\nBlocked by: —\n");
  if (carte) d.ecrire(CARTE_GEL, fiche(gel));
  d.commit("docs: specs et carte");
  d.git("push", "-q", "origin", "HEAD:develop", "HEAD:refs/heads/sujet/demo");
  d.git("fetch", "-q", "origin");
  d.git("switch", "-q", "-c", "feat/spec-all-dem-1-01-travail", "origin/develop");
  return d;
}
const geler = (d, ...a) => d.lancer(SCRIPT, "geler", "demo", ...a);

test("geler écrit la ligne Gel: datée dans la carte du sujet, sans toucher la branche courante ni l'arbre de travail", () => {
  const d = sujetGelable();
  d.ecrire("src/en-cours.ts", "export const x = 1;\n");
  const avant = {
    tete: d.git("rev-parse", "HEAD"),
    branche: d.git("rev-parse", "--abbrev-ref", "HEAD"),
    statut: d.git("status", "--porcelain"),
  };
  const r = geler(d, "le produit change d'avis");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(gelSur(d), AUJOURDHUI);
  const carte = d.git("show", `origin/sujet/demo:${CARTE_GEL}`);
  assert.ok(carte.indexOf("Gel:") < carte.indexOf("## Decisions-so-far"), "la ligne est dans la fiche");
  assert.match(carte, /Conducteur: session_y\nGel: /, "ajoutée après la dernière ligne de la fiche");
  assert.match(d.git("log", "-1", "--format=%s", "origin/sujet/demo"), /gèle le chantier sujet\/demo/);
  assert.equal(d.git("rev-parse", "HEAD"), avant.tete);
  assert.equal(d.git("rev-parse", "--abbrev-ref", "HEAD"), avant.branche);
  assert.equal(d.git("status", "--porcelain"), avant.statut);
  const g = d.lancer(SCRIPT, "gel", "demo");
  assert.equal(g.status, 0);
  assert.match(g.stdout.trim(), /^\d{4}-\d{2}-\d{2} — le produit change d'avis$/);
});

test("geler remplace la ligne Gel: vide de la fiche en place", () => {
  const d = sujetGelable("Gel:\n");
  assert.equal(geler(d, "le produit change d'avis").status, 0);
  const carte = d.git("show", `origin/sujet/demo:${CARTE_GEL}`);
  assert.equal(carte.match(/^Gel/gm).length, 1);
  assert.match(carte, AUJOURDHUI_DANS_FICHE);
});
const AUJOURDHUI_DANS_FICHE = /Conducteur: session_y\nGel: \d{4}-\d{2}-\d{2} — le produit change d'avis\n\n## Decisions-so-far/;

test("degeler vide la ligne Gel: ; sur un sujet non gelé, il ne pousse rien", () => {
  const d = sujetGelable();
  const avant = d.git("rev-parse", "origin/sujet/demo");
  const rien = d.lancer(SCRIPT, "degeler", "demo");
  assert.equal(rien.status, 0, rien.stdout + rien.stderr);
  assert.equal(d.git("ls-remote", "origin", "refs/heads/sujet/demo").split("\t")[0], avant);
  assert.equal(geler(d, "le produit change d'avis").status, 0);
  assert.equal(d.lancer(SCRIPT, "gel", "demo").status, 0);
  const r = d.lancer(SCRIPT, "degeler", "demo");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /prévenir/, "dit qui prévenir");
  assert.equal(gelSur(d), "Gel:");
  assert.equal(d.lancer(SCRIPT, "gel", "demo").status, 1);
});

test("geler refuse un sujet sans carte, une raison vide et un sujet déjà gelé, sans rien pousser", () => {
  const sans = sujetGelable("", { carte: false });
  const tete = sans.git("rev-parse", "origin/sujet/demo");
  const r = geler(sans, "raison");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stdout, /pas de carte/);
  assert.equal(sans.git("rev-parse", "origin/sujet/demo"), tete);

  const d = sujetGelable();
  const vide = geler(d, "  ");
  assert.equal(vide.status, 4);
  assert.match(vide.stdout, /raison est obligatoire/);
  assert.equal(geler(d).status, 4, "sans raison");
  assert.equal(gelSur(d), undefined, "rien d'écrit");

  assert.equal(geler(d, "le produit change d'avis").status, 0);
  const apres = d.git("rev-parse", "origin/sujet/demo");
  const deux = geler(d, "autre raison");
  assert.equal(deux.status, 4);
  assert.match(deux.stdout, /déjà gelé : Gel: \d{4}-\d{2}-\d{2} — le produit change d'avis/);
  assert.equal(d.git("rev-parse", "origin/sujet/demo"), apres);

  const inconnu = d.lancer(SCRIPT, "geler", "absent", "raison");
  assert.equal(inconnu.status, 4);
});

test("demarrer refuse un sujet gelé, sortie 4, la raison du gel citée", () => {
  const d = sujetGelable("Gel: 2026-11-13 — pause du produit\n");
  const r = demarrer(d, "SPEC_ALL_DEM-1.01");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stdout, /sujet\/demo est gelé \(Gel: 2026-11-13 — pause du produit\)/);
  assert.equal(d.git("rev-parse", "--abbrev-ref", "HEAD"), "feat/spec-all-dem-1-01-travail", "la branche n'a pas bougé");
  assert.equal(demarrer(d, "demo").status, 4, "par le nom du sujet aussi");
  // Une fois dégelé, demarrer repasse.
  assert.equal(d.lancer(SCRIPT, "degeler", "demo").status, 0);
  assert.equal(demarrer(d, "SPEC_ALL_DEM-1.01").status, 0);
});

test("une ligne Gel: écrite à la main, sans date, gèle aussi", () => {
  const d = sujetGelable("Gel: pause\n");
  const g = d.lancer(SCRIPT, "gel", "demo");
  assert.equal(g.status, 0);
  assert.equal(g.stdout.trim(), "pause");
  const r = demarrer(d, "SPEC_ALL_DEM-1.01");
  assert.equal(r.status, 4);
  assert.match(r.stdout, /Gel: pause/);
  // Un « Gel: » hors de la fiche ne gèle pas.
  const e = sujetGelable();
  e.git("switch", "-q", "-c", "tmp", "origin/sujet/demo");
  e.ecrire(CARTE_GEL, fiche() + "\n## Fog\n\nGel: ceci est du texte\n");
  e.commit("docs: texte");
  e.git("push", "-q", "origin", "HEAD:sujet/demo");
  assert.equal(e.lancer(SCRIPT, "gel", "demo").status, 1);
});

test("livrer refuse un sujet gelé ; livrer-prets livre le sujet prêt qui le suit", () => {
  const d = sujetsALivrer();
  // `gele` : prêt à livrer (ticket fait) mais gelé ; il précède `pret` dans l'ordre alphabétique.
  d.branche(
    "sujet/gele",
    "origin/develop",
    {
      "docs/features/demo/all/SPEC_ALL_DEM-8-demo.spec.md": "# SPEC_ALL_DEM-8\n\nSujet: sujet/gele\n",
      "docs/features/demo/all/issues/SPEC_ALL_DEM-8-demo.01.issue.md": "# .01\n\nStatus: Fait — PR #64\n",
      "docs/features/demo/all/SPEC_ALL_DEM-8-demo.map.md":
        "# carte\n\nSujet: sujet/gele\n\n## Fiche\n\nPhase: 4-vague-1\nGel: 2026-11-13 — pause\n",
    },
    "feat(demo): gele (#64)",
  );
  d.git("switch", "-q", "--detach", "origin/develop");
  const refus = d.lancer(SCRIPT, "livrer", "gele", "feat(demo): gele");
  assert.equal(refus.status, 4, refus.stdout + refus.stderr);
  assert.match(refus.stdout, /sujet\/gele est gelé/);
  assert.match(d.lancer(SCRIPT, "etat").stdout, /^gele\t.*\tgelé$/m);
  const r = d.lancer(SCRIPT, "livrer-prets");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^PR #\d+ ouverte \(sujet\/pret → develop\), étiquetée à-fusionner$/m);
  assert.doesNotMatch(r.stdout, /gele →/);
  assert.ok(
    d.journal().every((e) => e.methode !== "POST" || e.route !== "pulls" || e.champs.head === "sujet/pret"),
    "aucune PR ouverte pour le sujet gelé",
  );
});

test("l'aide nomme geler, degeler et gel, et sort en 4", () => {
  const d = depotJouet();
  const r = d.lancer(SCRIPT);
  assert.equal(r.status, 4);
  assert.match(r.stdout, /geler <nom> "<raison>" \| degeler <nom> \| gel <nom>/);
});

test("gel et geler lisent une carte en CRLF, sans fin de ligne finale, et ignorent les variantes proches", () => {
  const ecrireCarte = (d, texte) => {
    d.git("switch", "-q", "-c", "tmp", "origin/sujet/demo");
    d.ecrire(CARTE_GEL, texte);
    d.commit("docs: carte");
    d.git("push", "-q", "origin", "HEAD:sujet/demo");
  };
  const crlf = sujetGelable();
  ecrireCarte(crlf, fiche("Gel: pause\n").replaceAll("\n", "\r\n"));
  const g = crlf.lancer(SCRIPT, "gel", "demo");
  assert.equal(g.status, 0);
  assert.equal(g.stdout.trim(), "pause", "CRLF");
  const fin = sujetGelable();
  ecrireCarte(fin, "# c\n\nSujet: sujet/demo\n\n## Fiche\n\nPhase: 4\nGel: pause");
  assert.equal(fin.lancer(SCRIPT, "gel", "demo").stdout.trim(), "pause", "dernière ligne sans fin de ligne");
  const voisines = sujetGelable();
  ecrireCarte(voisines, fiche("Gelé: non\nGel sans deux-points\nDégel: non\n"));
  assert.equal(voisines.lancer(SCRIPT, "gel", "demo").status, 1, "variantes proches : pas gelé");
  // geler sur une fiche qui finit sans fin de ligne ajoute la ligne proprement.
  const sans = sujetGelable();
  ecrireCarte(sans, "# c\n\nSujet: sujet/demo\n\n## Fiche\n\nPhase: 4");
  assert.equal(geler(sans, "raison").status, 0);
  assert.match(sans.git("show", `origin/sujet/demo:${CARTE_GEL}`), /Phase: 4\nGel: \d{4}-\d{2}-\d{2} — raison/);
});

test("geler : une raison contenant des séquences d'échappement littérales reste sur une seule ligne", () => {
  const d = sujetGelable();
  assert.equal(geler(d, "a\\nb\\tc \\\\ d").status, 0);
  const carte = d.git("show", `origin/sujet/demo:${CARTE_GEL}`);
  assert.match(carte, /^Gel: \d{4}-\d{2}-\d{2} — a\\nb\\tc \\\\ d$/m);
  assert.equal(d.git("diff", "--numstat", "origin/sujet/demo~1", "origin/sujet/demo").split("\t").slice(0, 2).join(","), "1,0");
});

// =============================================================================
// Une carte de chantier peut couvrir plusieurs sujets : `Sujet: sujet/a, sujet/b, sujet/c`.
// Chaque commande qui lit la carte d'un sujet la trouve quand l'une des valeurs le nomme.
// =============================================================================
const CARTE_MULTI = "docs/features/demo/all/SPEC_ALL_DEM-1-demo.map.md";
const carteMulti = (ligne = "Sujet: sujet/a, sujet/b, sujet/c", phase = "4-vague-1", suite = "") =>
  `# SPEC_ALL_DEM-1 — Carte\n\n${ligne}\n\n## Fiche\n\nPhase: ${phase}\nConducteur: session_y${suite}\n\n## Decisions-so-far\n\n- A-1 — x\n`;

// Le faux `pnpm` du jouet ne formate rien : un « Prettier » identité, pour `carte <nom>`.
function formateurIdentite(d) {
  const fichier = join(d.racine, "bin", "pnpm");
  writeFileSync(fichier, "#!/bin/sh\ncat\n");
  chmodSync(fichier, 0o755);
}

// Trois sujets a, b, c, chacun avec la carte (trois valeurs sur sa ligne `Sujet:`) et un commit propre ;
// la spec déclare `a`.
function troisSujets(ligne) {
  const d = depotJouet();
  formateurIdentite(d);
  d.ecrire(CARTE_MULTI, carteMulti(ligne));
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\nSujet: sujet/a\n");
  d.ecrire(ticket("01"), "# .01\n\nStatus: ready-for-agent\nBlocked by: —\n");
  d.commit("docs: carte et spec");
  d.git("push", "-q", "origin", "HEAD:develop", "HEAD:refs/heads/sujet/a", "HEAD:refs/heads/sujet/b", "HEAD:refs/heads/sujet/c");
  for (const x of ["a", "b", "c"]) {
    d.branche(`sujet/${x}`, `origin/sujet/${x}`, { [`src/${x}.ts`]: "export {};\n" }, `feat(demo): ${x} (#1)`);
  }
  d.git("switch", "-q", "--detach", "origin/develop");
  return d;
}

test("geler, gel, degeler et etat trouvent la carte qui nomme plusieurs sujets et n'écrivent que sur la branche du sujet visé", () => {
  const d = troisSujets();
  const g = d.lancer(SCRIPT, "geler", "b", "pause");
  assert.equal(g.status, 0, g.stdout + g.stderr);
  assert.equal(d.lancer(SCRIPT, "gel", "b").status, 0);
  assert.equal(d.lancer(SCRIPT, "gel", "a").status, 1, "la copie de la carte sur sujet/a n'est pas touchée");
  assert.equal(d.lancer(SCRIPT, "gel", "c").status, 1);
  assert.match(d.git("show", "origin/sujet/b:" + CARTE_MULTI), /^Gel: \d{4}-\d{2}-\d{2} — pause$/m);
  assert.doesNotMatch(d.git("show", "origin/sujet/a:" + CARTE_MULTI), /^Gel:/m);
  const etat = d.lancer(SCRIPT, "etat").stdout;
  assert.match(etat, /^b\t.*\tgelé$/m);
  assert.match(etat, /^a\t.*\ten cours$/m);
  const r = d.lancer(SCRIPT, "degeler", "b");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(d.lancer(SCRIPT, "gel", "b").status, 1);
});

test("livre : une carte qui nomme plusieurs sujets les donne tous livrés en phase fini sur develop, aucun avant", () => {
  const d = depotJouet();
  d.ecrire(CARTE_MULTI, carteMulti(undefined, "4-vague-1"));
  d.commit("docs: carte");
  d.git("push", "-q", "origin", "HEAD:develop");
  for (const x of ["a", "b", "c"]) assert.equal(d.lancer(SCRIPT, "livre", x).status, 1, `${x} : carte en phase 4`);
  d.ecrire(CARTE_MULTI, carteMulti(undefined, "fini"));
  d.commit("docs: carte finie");
  d.git("push", "-q", "origin", "HEAD:develop");
  for (const x of ["a", "b", "c"]) assert.equal(d.lancer(SCRIPT, "livre", x).status, 0, `${x} : carte finie`);
  assert.equal(d.lancer(SCRIPT, "livre", "d").status, 1, "un sujet que la carte ne nomme pas");
});

test("livrer : la carte qui nomme plusieurs sujets, en phase 4 sur le sujet, donne une livraison intermédiaire", () => {
  const d = depotJouet();
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\nSujet: sujet/b\n");
  d.commit("docs: spec");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.branche("sujet/b", "origin/develop", { [CARTE_MULTI]: carteMulti(undefined, "4-vague-2") }, "docs(demo): carte (#1)");
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ pulls: [] });
  const r = d.lancer(SCRIPT, "livrer", "b", "feat(demo): livraison intermédiaire");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(d.journal().find((e) => e.methode === "POST" && e.route === "pulls").champs.head, /^livraison\/b-\d{8}-\d{4}$/);
});

test("carte <nom> pousse la mise à jour d'une carte qui nomme plusieurs sujets, sur chacun des sujets qu'elle nomme, et refuse celui qu'elle ne nomme plus", () => {
  const d = troisSujets();
  for (const x of ["a", "b"]) {
    d.git("switch", "-q", "-C", `docs/carte-${x}`, `origin/sujet/${x}`);
    d.ecrire(CARTE_MULTI, carteMulti(undefined, "4-vague-1", `\nSessions: s-${x}`));
    d.commit(`docs(demo): carte ${x}`);
    const r = d.lancer(SCRIPT, "carte", x);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    d.git("fetch", "-q", "origin");
    assert.match(d.git("show", `origin/sujet/${x}:${CARTE_MULTI}`), new RegExp(`^Sessions: s-${x}$`, "m"));
  }
  assert.doesNotMatch(d.git("show", "origin/sujet/c:" + CARTE_MULTI), /Sessions/);
  d.git("switch", "-q", "-C", "docs/carte-c", "origin/sujet/c");
  d.ecrire(CARTE_MULTI, carteMulti("Sujet: sujet/a, sujet/b"));
  d.commit("docs(demo): c retiré de la carte");
  const refus = d.lancer(SCRIPT, "carte", "c");
  assert.equal(refus.status, 9, refus.stdout + refus.stderr);
  assert.match(refus.stdout, /plus exactement/);
});

test("demarrer refuse un ticket dont la ligne Sujet: nomme plusieurs sujets (sortie 4), le sien d'abord, sinon celle de sa spec", () => {
  const d = depotJouet();
  d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\nSujet: sujet/a, sujet/b\n");
  d.ecrire(ticket("01"), "# .01\n\nStatus: ready-for-agent\nBlocked by: —\n");
  d.ecrire(ticket("02"), "# .02\n\nStatus: ready-for-agent\nSujet: sujet/a\nBlocked by: —\n");
  d.ecrire(ticket("03"), "# .03\n\nStatus: ready-for-agent\nSujet: sujet/a sujet/b\nBlocked by: —\n");
  d.commit("docs: specs");
  d.git("push", "-q", "origin", "HEAD:develop", "HEAD:refs/heads/sujet/a");
  d.git("switch", "-q", "-c", "feat/spec-all-dem-1-01-travail", "origin/develop");
  for (const nn of ["01", "03"]) {
    const r = demarrer(d, `SPEC_ALL_DEM-1.${nn}`);
    assert.equal(r.status, 4, nn + r.stdout + r.stderr);
    assert.match(r.stdout, new RegExp(`SPEC_ALL_DEM-1\\.${nn} déclare plusieurs sujets \\(Sujet: sujet/a`));
    assert.match(r.stdout, /un ticket se démarre sur un seul sujet/);
  }
  const propre = demarrer(d, "SPEC_ALL_DEM-1.02");
  assert.equal(propre.status, 0, propre.stdout + propre.stderr);
  assert.match(propre.stdout, /^base=sujet\/a$/m);
});

// A-132 (lot 5c) : après une livraison intermédiaire, le sujet n'a plus de commit propre ; tant qu'il est en retard sur
// develop et pas livré, `etat` le liste « en cours », et la boucle du capitaine y reporte develop (`rafraichir_sujets`).
test("etat : un sujet sans commit propre ni PR, en retard et pas livré, est listé (A-132) ; livré, ou à jour, il ne l'est pas", () => {
  const monter = (phase) => {
    const d = depotJouet();
    d.ecrire(SPEC, "# SPEC_ALL_DEM-1\n\nSujet: sujet/demo\n");
    d.commit("docs: spec");
    d.git("push", "-q", "origin", "HEAD:develop");
    d.branche("sujet/demo", "origin/develop", { "docs/features/demo/all/SPEC_ALL_DEM-1-demo.map.md": `# carte\n\nSujet: sujet/demo\n\nPhase: ${phase}\n`, "docs/x.md": "x\n" }, "feat(demo): x (#1)");
    // La livraison intermédiaire : develop reçoit le sujet par un commit de merge, puis avance.
    d.git("switch", "-q", "-C", "develop", "origin/develop");
    d.git("merge", "-q", "--no-ff", "-m", "feat(demo): livraison intermédiaire (#2)\n\nSujet: sujet/demo", "origin/sujet/demo");
    d.git("push", "-q", "origin", "HEAD:develop");
    d.git("fetch", "-q", "origin");
    d.github({ pulls: [] });
    return d;
  };
  const d = monter("4-vague-2");
  d.branche("develop", "origin/develop", { "docs/y.md": "y\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  assert.match(d.lancer(SCRIPT, "etat").stdout, /^demo\t0\t2\t—\t—\ten cours$/m, "la livraison et le commit suivant de develop");
  const r = d.lancer(SCRIPT, "rafraichir", "demo", "--abandon-si-conflit");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  d.git("fetch", "-q", "origin");
  assert.equal(d.git("rev-parse", "origin/sujet/demo^2"), d.git("rev-parse", "origin/develop"), "develop reporté dans le sujet par une fusion, jamais en avance rapide");
  assert.equal(d.git("rev-parse", "origin/sujet/demo^{tree}"), d.git("rev-parse", "origin/develop^{tree}"));
  assert.doesNotMatch(d.lancer(SCRIPT, "etat").stdout, /^demo\t/m, "à jour : plus rien à reporter");
  const livre = monter("6-nettoyage");
  livre.branche("develop", "origin/develop", { "docs/y.md": "y\n" });
  livre.git("switch", "-q", "--detach", "origin/develop");
  assert.doesNotMatch(livre.lancer(SCRIPT, "etat").stdout, /^demo\t/m, "livré : jamais rouvert");
});

// Une PR de fourche n'est jamais reciblée sur un sujet : ni par `regrouper`, ni par une série (ticket 121, A-199, A-201).
const prFourche = (number, head, autres = {}) => ({
  number,
  title: `feat(demo): ${head}`,
  head,
  base: "develop",
  labels: [],
  ...autres,
});
const bases = (d) => Object.fromEntries(d.etat().pulls.map((p) => [p.number, p.base]));

test("regrouper : une PR de fourche n'est pas reciblée, les autres le sont, sortie 7 ; une liste de fourches seules n'ouvre ni ne rafraîchit aucun sujet", () => {
  const d = depotJouet();
  d.github({ pulls: [prFourche(1, "feat/fourche", { fourche: "autre/jouet" }), prFourche(2, "feat/autre")] });
  const r = d.lancer(SCRIPT, "regrouper", "demo", "1", "2");
  assert.equal(r.status, 7, r.stdout + r.stderr);
  assert.match(r.stdout, /^#1 : PR de fourche \(autre\/jouet\) : sa tête vit hors du dépôt, jamais reciblée sur un sujet$/m);
  assert.match(r.stdout, /^#2 reciblée sur sujet\/demo$/m);
  assert.deepEqual(bases(d), { 1: "develop", 2: "sujet/demo" });
  assert.deepEqual(d.journal().filter((e) => /^(issues|pulls)\/1\//.test(e.route)), [], "rien d'écrit sur la fourche");
  const seule = depotJouet();
  seule.github({ pulls: [prFourche(1, "feat/fourche", { fourche: "autre/jouet" })] });
  const s = seule.lancer(SCRIPT, "regrouper", "demo2", "1");
  assert.equal(s.status, 7, s.stdout + s.stderr);
  assert.equal(sujetsDistants(seule), "", "aucune branche sujet/demo2");
  assert.deepEqual(seule.journal(), [], "aucune écriture");
});

test("regrouper-series --dry-run : une PR de fourche n'entre dans aucune série (spec, pile)", () => {
  const d = depotJouet();
  d.github({
    pulls: [
      prFourche(1, "feat/spec-all-dem-2-01-a"),
      prFourche(2, "feat/spec-all-dem-2-02-b"),
      prFourche(3, "feat/spec-all-dem-2-03-c", { fourche: "autre/jouet" }),
      prFourche(4, "feat/spec-all-dem-3-01-a"),
      prFourche(5, "feat/spec-all-dem-3-02-b"),
      prFourche(6, "feat/spec-all-dem-3-03-c"),
      prFourche(7, "feat/spec-all-dem-3-04-d", { fourche: "autre/jouet" }),
      prFourche(8, "feat/racine", { fourche: "autre/jouet" }),
      prFourche(9, "feat/etage", { base: "feat/racine" }),
    ],
  });
  const r = d.lancer(SCRIPT, "regrouper-series", "--dry-run");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const lignes = r.stdout.trim().split("\n");
  assert.equal(lignes.length, 1, r.stdout);
  const [, cle, , prs] = lignes[0].match(/^série « (.+) » → sujet\/(\S+) : ([#0-9 ]+) \(--dry-run/);
  assert.deepEqual([cle, numeros(prs)], ["spec SPEC_ALL_DEM-3", "#4 #5 #6"]);
});

test("regrouper : une lecture de PR illisible (GitHub en panne sur pulls/<n>) arrête avant tout : sortie 5, sujet ni ouvert ni rafraîchi, aucune écriture", () => {
  const d = depotJouet();
  d.github({ pulls: [prFourche(1, "feat/fourche", { fourche: "autre/jouet" }), prFourche(2, "feat/autre")], pannes: [{ route: "^pulls/1$" }] });
  const r = d.lancer(SCRIPT, "regrouper", "demo", "2", "1");
  assert.equal(r.status, 5, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /GitHub illisible à la lecture de la PR/);
  assert.equal(sujetsDistants(d), "", "aucun sujet ouvert");
  assert.deepEqual(d.journal(), [], "aucune écriture");
  assert.deepEqual(bases(d), { 1: "develop", 2: "develop" });
});

test("etat avec l'awk de macOS : une PR empilée sur l'une de plusieurs sous-PR fusionnées compte dans le sujet", () => {
  const d = depotJouet();
  outilsDeMacos(d);
  d.branche("sujet/demo", "origin/develop", { "docs/x.md": "x\n" });
  d.branche("feat/pile", "origin/sujet/demo", { "docs/y.md": "y\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  const fusionnee = (number, head) => ({ number, title: `feat(demo): ${number}`, head, base: "sujet/demo", labels: [], state: "closed", merged_at: "2026-11-20T00:00:00Z" });
  d.github({ pulls: [fusionnee(3, "feat/a"), fusionnee(4, "feat/b"), { number: 5, title: "feat(demo): pile", head: "feat/pile", base: "feat/b", labels: [] }] });
  const r = d.lancer(SCRIPT, "etat");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^demo\t1\t0\t#5/m, r.stdout);
});

// ── Une seule base commune avec la cible, sur sa ligne principale (`base_avec_cible` de github.sh) ──────────────
const motifDe = (cible) => ({
  plusieurs: `plusieurs bases communes avec ${cible} : fusionner ${cible} dans la branche, puis redemander la relecture`,
  horsLigne: `la base commune avec ${cible} n'est pas sur sa ligne principale : fusionner ${cible} dans la branche, puis redemander la relecture`,
});
const derniere = (r) => r.stdout.trim().split("\n").at(-1);
const teteDistante = (d, branche) => d.git("ls-remote", "origin", `refs/heads/${branche}`).split("\t")[0];
const avecSujet = () => {
  const d = depotJouet();
  d.branche("sujet/lot", "origin/develop", { "docs/lot.md": "lot\n" });
  return d;
};

test("a-juger : une sous-PR sans une seule base commune avec son sujet, sur sa ligne principale, sort en 4 avec le motif, même si elle n'annule rien ; tant que le sujet n'a pas reçu son develop, la liste", () => {
  for (const annule of [true, false]) {
    const d = depotJouet();
    const { sha, recevoir } = sousPrQuiARecuDevelop(d, "feat/a", "docs/x.md", { annule });
    const avant = d.lancer(SCRIPT, "a-juger", sha, "sujet/lot", "40");
    assert.deepEqual([avant.status, avant.stdout], [0, annule ? "docs/a.md\n" : "docs/a.md\ndocs/x.md\n"], avant.stderr);
    recevoir();
    const r = d.lancer(SCRIPT, "a-juger", sha, "sujet/lot", "40");
    assert.deepEqual([r.status, r.stdout], [4, `#40 : ${motifDe("sujet/lot").plusieurs}\n`], r.stderr);
  }
  const d = avecSujet();
  const { sha, recevoir } = brancheAuCommitRecu(d, "feat/a", "docs/x.md", { cible: "sujet/lot" });
  assert.equal(d.lancer(SCRIPT, "a-juger", sha, "sujet/lot", "40").stdout, "docs/a.md\n");
  recevoir();
  const r = d.lancer(SCRIPT, "a-juger", sha, "sujet/lot", "40");
  assert.deepEqual([r.status, r.stdout], [4, `#40 : ${motifDe("sujet/lot").horsLigne}\n`], r.stderr);
});

test("relancer, avec et sans --brouillon, puis avec un conflit : la base commune hors de la ligne principale sort en 4 avant toute mise à jour et avant le conflit, rien n'est poussé", () => {
  for (const brouillon of [false, true])
    for (const conflit of [false, true])
      for (const cible of brouillon ? ["sujet/lot", "develop"] : ["sujet/lot"]) {
        const d = avecSujet();
        const { sha, recevoir } = brancheAuCommitRecu(d, "feat/a", "docs/x.md", { cible, conflit });
        recevoir();
        d.github({ pulls: [{ number: 40, title: "docs: a", head: "feat/a", base: cible, labels: ["à-fusionner"], draft: brouillon }] });
        const r = d.lancer(SCRIPT, "relancer", ...(brouillon ? ["--brouillon"] : []), "40");
        const cas = `brouillon ${brouillon}, conflit ${conflit}, ${cible}`;
        assert.equal(r.status, 4, `${cas} : ${r.stdout}${r.stderr}`);
        assert.equal(derniere(r), `#40 : ${motifDe(cible).horsLigne}`, cas);
        assert.equal(teteDistante(d, "feat/a"), sha, cas);
      }
});

test("relancer --brouillon : une livraison de sujet, `sujet/<nom>` ou `livraison/<nom>-<date>` prouvée, n'est pas tenue à la règle : mise à jour faite ; un nom de livraison sans sujet, si", () => {
  for (const tete of ["sujet/lot", "livraison/lot-20261117-1200", "livraison/fantome-20261117-1200"]) {
    const d = depotJouet();
    const { sha, recevoir } = brancheAuCommitRecu(d, tete, "docs/x.md");
    if (tete.startsWith("livraison/lot")) d.git("push", "-q", "origin", `${sha}:refs/heads/sujet/lot`);
    recevoir();
    d.github({ pulls: [{ number: 40, title: "feat: lot", head: tete, base: "develop", labels: ["à-fusionner"], draft: true }] });
    const r = d.lancer(SCRIPT, "relancer", "--brouillon", "40");
    if (tete.includes("fantome")) {
      assert.equal(r.status, 4, r.stdout + r.stderr);
      assert.equal(derniere(r), `#40 : ${motifDe("develop").horsLigne}`);
      assert.equal(teteDistante(d, tete), sha);
    } else {
      assert.equal(r.status, 0, `${tete} : ${r.stdout}${r.stderr}`);
      assert.match(r.stdout, /#40 en retard sur develop : mise à jour poussée/);
      assert.notEqual(teteDistante(d, tete), sha);
    }
  }
});

test("regrouper et ouvrir --specs : une PR partie d'un develop que le sujet a reçu par une fusion est reciblée, et son commentaire donne le motif et le remède ; sur un sujet neuf, rien à faire", () => {
  // Le sujet a un commit à lui, puis reçoit le sommet de develop, d'où part la PR.
  const monter = () => {
    const d = avecSujet();
    d.branche("develop", "origin/develop", { "docs/d.md": "d\n" });
    d.branche("feat/a", "origin/develop", { "docs/a.md": "a\n" });
    d.git("switch", "-q", "--detach", "origin/develop");
    d.github({ pulls: [{ number: 40, title: "docs: a", head: "feat/a", base: "develop", labels: [] }] });
    return d;
  };
  const commentaires = (d) => d.etat().pulls[0].commentaires ?? [];
  const { horsLigne } = motifDe("sujet/lot");

  const d = monter();
  const r = d.lancer(SCRIPT, "regrouper", "lot", "40");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(d.etat().pulls[0].base, "sujet/lot");
  assert.equal(commentaires(d).length, 1);
  assert.ok(commentaires(d)[0].includes(horsLigne), commentaires(d)[0]);
  assert.doesNotMatch(commentaires(d)[0], /Rien à faire côté session/);

  const s = monter();
  assert.equal(s.lancer(SCRIPT, "rafraichir", "lot").status, 0);
  s.git("switch", "-q", "--detach", "origin/develop");
  const o = s.lancer(SCRIPT, "ouvrir", "lot", "--specs", "40");
  assert.equal(o.status, 0, o.stdout + o.stderr);
  assert.equal(s.etat().pulls[0].base, "sujet/lot");
  assert.equal(commentaires(s).length, 1);
  assert.ok(commentaires(s)[0].includes(horsLigne), commentaires(s)[0]);

  const neuf = monter();
  assert.equal(neuf.lancer(SCRIPT, "regrouper", "neuf", "40").status, 0);
  assert.match(commentaires(neuf)[0], /avec le reste du sujet\. Rien à faire côté session ; une suite/);
  const specs = monter();
  assert.equal(specs.lancer(SCRIPT, "ouvrir", "neuf", "--specs", "40").status, 0);
  assert.equal(specs.etat().pulls[0].base, "sujet/neuf");
  assert.deepEqual(commentaires(specs), [], "rien à dire : aucun commentaire");
});

test("regrouper : une PR partie de develop à l'ouverture du sujet, qui a depuis ses commits et un develop plus récent, n'a rien à faire, et entre", () => {
  const d = avecSujet();
  const sha = d.branche("feat/a", "origin/develop", { "docs/a.md": "a\n" });
  d.branche("develop", "origin/develop", { "docs/d.md": "d\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ exiges: ["qualite"], checks: { "*": { qualite: "SUCCESS" } }, pulls: [{ number: 40, title: "docs: a", head: "feat/a", base: "develop", labels: ["à-fusionner"], body: "" }] });
  const r = d.lancer(SCRIPT, "regrouper", "lot", "40");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^sujet\/lot à jour avec develop/m, "le sujet a reçu develop par une fusion");
  assert.match(d.etat().pulls[0].commentaires[0], /Rien à faire côté session/);
  assert.equal(d.git("merge-base", "--is-ancestor", d.git("merge-base", sha, "origin/develop"), "origin/sujet/lot"), "", "le sujet contient le point de départ de la PR");
  d.git("switch", "-q", "--detach", "origin/develop");
  const f = d.lancer(SCRIPT, "fusionner", "40");
  assert.equal(f.status, 0, f.stdout + f.stderr);
  assert.match(f.stdout, /#40 fusionnée dans sujet\/lot/);
});

test("relancer --brouillon : origin en panne à la lecture du sujet que nomme une livraison n'est pas « pas une livraison » : sortie 11, aucun renvoi", () => {
  const d = depotJouet();
  const tete = "livraison/lot-20261117-1200";
  const { sha, recevoir } = brancheAuCommitRecu(d, tete, "docs/x.md");
  d.git("push", "-q", "origin", `${sha}:refs/heads/sujet/lot`);
  recevoir();
  d.github({ pulls: [{ number: 40, title: "feat: lot", head: tete, base: "develop", labels: ["à-fusionner"], draft: true }] });
  const vrai = execFileSync("sh", ["-c", "command -v git"], { env: d.env, encoding: "utf8" }).trim();
  writeFileSync(join(d.racine, "bin", "git"), `#!/bin/sh\ncase "$*" in *refs/heads/sujet/lot*) exit 128 ;; esac\nexec ${vrai} "$@"\n`, { mode: 0o755 });
  const r = d.lancer(SCRIPT, "relancer", "--brouillon", "40");
  assert.equal(r.status, 11, r.stdout + r.stderr);
  assert.match(derniere(r), /^#40 : origin illisible à la lecture du sujet que nomme la livraison livraison\/lot-20261117-1200/);
  assert.equal(teteDistante(d, tete), sha);
});

test("demarrer sur un sujet rafraîchi : au sommet de develop sans commit, la branche est replacée sur le sujet ; avec un commit, refus 4 et la consigne ; partie d'un sommet antérieur du sujet, rien ne change ; partie du sujet puis mêlée à ce develop, fusionner le sujet ; git en panne, 11", () => {
  const BRANCHE = "feat/spec-all-dem-1-02-travail";
  // Le sujet a un commit à lui, `ancien`, puis reçoit le sommet de develop par une fusion.
  const monter = () => {
    const d = sujetAvecTickets("—");
    const ancien = d.branche("sujet/demo", "origin/sujet/demo", { "s.txt": "s\n" });
    d.branche("develop", "origin/develop", { "d.txt": "d\n" });
    d.git("switch", "-q", "--detach", "origin/develop");
    assert.equal(d.lancer(SCRIPT, "rafraichir", "demo").status, 0);
    d.git("fetch", "-q", "origin");
    return { d, ancien };
  };
  const partir = (d, depuis, commit) => {
    d.git("switch", "-q", "-C", BRANCHE, depuis);
    if (commit) {
      d.ecrire("a.txt", "a\n");
      d.commit("feat: a");
    }
    return d.git("rev-parse", "HEAD");
  };
  const { d, ancien } = monter();
  partir(d, "origin/develop", false);
  const replacee = demarrer(d, "SPEC_ALL_DEM-1.02");
  assert.equal(replacee.status, 0, replacee.stdout + replacee.stderr);
  assert.equal(d.git("rev-parse", "HEAD"), d.git("rev-parse", "origin/sujet/demo"));

  const surDevelop = partir(d, "origin/develop", true);
  const refusee = demarrer(d, "SPEC_ALL_DEM-1.02");
  assert.equal(refusee.status, 4, refusee.stdout + refusee.stderr);
  assert.match(refusee.stdout, /^ {2}git cherry-pick --no-merges origin\/develop\.\.feat\/spec-all-dem-1-02-travail$/m);
  assert.equal(d.git("rev-parse", "HEAD"), surDevelop);

  const duSujet = partir(d, ancien, true);
  const gardee = demarrer(d, "SPEC_ALL_DEM-1.02");
  assert.equal(gardee.status, 0, gardee.stdout + gardee.stderr);
  assert.equal(d.git("rev-parse", "HEAD"), duSujet);

  const vrai = execFileSync("sh", ["-c", "command -v git"], { env: d.env, encoding: "utf8" }).trim();
  writeFileSync(join(d.racine, "bin", "git"), `#!/bin/sh\ncase "$*" in "merge-base --all HEAD origin/sujet/demo") exit 128 ;; esac\nexec ${vrai} "$@"\n`, { mode: 0o755 });
  const panne = demarrer(d, "SPEC_ALL_DEM-1.02");
  writeFileSync(join(d.racine, "bin", "git"), `#!/bin/sh\nexec ${vrai} "$@"\n`, { mode: 0o755 });
  assert.equal(panne.status, 11, panne.stdout + panne.stderr);

  d.git("merge", "-q", "--no-edit", "origin/develop");
  const melee = d.git("rev-parse", "HEAD");
  const aFusionner = demarrer(d, "SPEC_ALL_DEM-1.02");
  assert.equal(aFusionner.status, 4, aFusionner.stdout + aFusionner.stderr);
  assert.match(aFusionner.stdout, /plusieurs bases communes avec sujet\/demo/);
  assert.match(derniere(aFusionner), /^fusionner le sujet dans la branche \(git merge origin\/sujet\/demo\), puis relancer demarrer$/);
  assert.equal(d.git("rev-parse", "HEAD"), melee);
  d.git("merge", "-q", "--no-edit", "origin/sujet/demo");
  assert.equal(demarrer(d, "SPEC_ALL_DEM-1.02").status, 0, "le remède suffit");
});
