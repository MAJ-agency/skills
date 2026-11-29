// Ticket 3 de « socles CI CircleCI » : sous une CI exigée CircleCI (statuts `ci/circleci: <job>`, organisation OAuth),
// le capitaine ne fusionne pas sur des verts qu'un pipeline a posés avant que la PR soit ouverte et prête : le job
// `perimetre` d'un projet les a arrêtés verts sans rien vérifier (cas vécu : anchorpost#435). La marque : le dernier
// pipeline du sommet est créé au moins 60 s après le moment où la PR est devenue prête (A-1) ; sinon le capitaine
// déclenche un pipeline sur la branche (POST project/gh/<owner>/<repo>/pipeline) et l'attend sur CircleCI (A-2).
// CircleCI qui refuse (401, 403, 404 : aucun jeton dans l'environnement) : renvoi, consigne de pousser. CircleCI en
// panne : sortie 5. Une CI qui n'est pas CircleCI : aucun appel.
// CircleCI est simulé par un faux `curl` mis en tête de PATH, écrit par ce banc ; GitHub par le faux `gh` du jouet.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
// Posé dans un projet, depot-jouet.mjs est à côté (scripts/chaine/) ; dans le plugin, il est dans le skill sujet.
const { depotJouet, script } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url))
    ? "./depot-jouet.mjs"
    : "../../sujet/scripts/depot-jouet.mjs"
);

const PASSER = script("fusionner", "passer.sh");
const SUJET = script("sujet", "sujet.sh");
const QUALITE = "ci/circleci: qualite";

// Faux CircleCI : l'état dans $FAUX_CIRCLECI/etat.json, chaque appel journalisé dans journal.jsonl.
//   pipelines  [{ id, number, branch, created_at, revision, workflows: [{ name, status, jobs: [{ name, status }] }] }]
//   declenche  { created_at, revision, workflows } : le pipeline que crée un POST (revision par défaut : la tête de la
//              branche dans le dépôt nu du jouet)
//   refus      code HTTP rendu à tout appel (401, 403, 404) ; panne : true, curl sort en 7 (connexion refusée) ;
//              proxy : true, curl sort en 56 sur le CONNECT 403 du proxy de la session (hôte non permis)
const FAUX_CURL = String.raw`
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { join } from "node:path";
const dossier = process.env.FAUX_CIRCLECI;
const fichier = join(dossier, "etat.json");
const etat = JSON.parse(readFileSync(fichier, "utf8"));
const args = process.argv.slice(2);
let methode = "GET", corps = "", url = "";
for (let i = 0; i < args.length; i++) {
  const a = args[i];
  if (a === "-X") methode = args[++i];
  else if (a === "--data") corps = args[++i];
  else if (a === "-H" || a === "-w" || a === "--max-time") i++;
  else if (!a.startsWith("-")) url = a;
}
const route = url.replace(process.env.CIRCLECI_API + "/", "");
appendFileSync(join(dossier, "journal.jsonl"), JSON.stringify({ methode, route, corps }) + "\n");
if (etat.panne) { process.stderr.write("curl: (7) Failed to connect\n"); process.exit(7); }
if (etat.proxy) { process.stderr.write("curl: (56) CONNECT tunnel failed, response 403\n"); process.exit(56); }
const repondre = (code, objet) => { process.stdout.write(JSON.stringify(objet) + "\n" + code); process.exit(0); };
if (etat.refus) repondre(etat.refus, { message: "Project not found" });
const pipelines = etat.pipelines ?? [];
const vue = (p) => ({ id: p.id, number: p.number, state: "created", created_at: p.created_at, vcs: { branch: p.branch, revision: p.revision } });
let m;
if ((m = route.match(/^project\/gh\/maj\/jouet\/pipeline\?branch=(.*)$/)) && methode === "GET") {
  const branche = decodeURIComponent(m[1]);
  repondre(200, { items: pipelines.filter((p) => p.branch === branche).sort((a, b) => b.number - a.number).map(vue), next_page_token: null });
}
if (route === "project/gh/maj/jouet/pipeline" && methode === "POST") {
  const { branch } = JSON.parse(corps);
  const d = etat.declenche ?? {};
  const revision = d.revision ?? execFileSync("git", ["--git-dir", process.env.FAUX_GH_ORIGINE, "rev-parse", "refs/heads/" + branch], { encoding: "utf8" }).trim();
  const number = Math.max(0, ...pipelines.map((p) => p.number)) + 1;
  const p = { id: "declenche-" + number, number, branch, created_at: d.created_at ?? "2026-11-17T12:30:00.123Z", revision, workflows: d.workflows ?? [{ name: "pr", status: "success", jobs: [] }] };
  etat.pipelines = [...pipelines, p];
  writeFileSync(fichier, JSON.stringify(etat));
  repondre(201, { id: p.id, number, state: "pending", created_at: p.created_at });
}
if ((m = route.match(/^pipeline\/([^/]+)$/))) { const p = pipelines.find((x) => x.id === m[1]); if (p) repondre(200, vue(p)); }
if ((m = route.match(/^pipeline\/([^/]+)\/workflow$/))) {
  const p = pipelines.find((x) => x.id === m[1]);
  if (p) repondre(200, { items: p.workflows.map((w, i) => ({ id: p.id + "-w" + i, name: w.name, status: w.status })), next_page_token: null });
}
if ((m = route.match(/^workflow\/(.+)-w(\d+)\/job$/))) {
  const p = pipelines.find((x) => x.id === m[1]);
  if (p) repondre(200, { items: p.workflows[Number(m[2])].jobs, next_page_token: null });
}
repondre(404, { message: "faux CircleCI : route inconnue " + methode + " " + route });
`;

function jouet() {
  const d = depotJouet();
  const faux = join(d.racine, "faux-circleci");
  mkdirSync(faux);
  writeFileSync(join(faux, "curl.mjs"), FAUX_CURL);
  writeFileSync(join(d.racine, "bin", "curl"), `#!/bin/sh\nexec node ${JSON.stringify(join(faux, "curl.mjs"))} "$@"\n`);
  chmodSync(join(d.racine, "bin", "curl"), 0o755);
  d.env.FAUX_CIRCLECI = faux;
  d.env.CIRCLECI_API = "https://circleci.invalide/api/v2";
  const circleci = (etat) => writeFileSync(join(faux, "etat.json"), JSON.stringify(etat));
  const appels = () => {
    const f = join(faux, "journal.jsonl");
    return existsSync(f) ? readFileSync(f, "utf8").trim().split("\n").filter(Boolean).map((l) => JSON.parse(l)) : [];
  };
  const declenchements = () => appels().filter((a) => a.methode === "POST");
  circleci({});
  return { d, circleci, appels, declenchements };
}

// Une PR vers develop, à jour (aucune mise à jour, aucun push du capitaine), ouverte à 11:00, sortie du brouillon à 11:30.
function prAJour({ exiges = [QUALITE] } = {}) {
  const j = jouet();
  const sommet = j.d.branche("docs/v", "origin/develop", { "docs/v.md": "v\n" });
  j.d.git("switch", "-q", "--detach", "origin/develop");
  j.d.github({
    exiges,
    checks: { "*": Object.fromEntries(exiges.map((e) => [e, "SUCCESS"])) },
    pulls: [{
      number: 60, title: "docs(demo): v", head: "docs/v", base: "develop", labels: ["à-fusionner"],
      created_at: "2026-11-17T11:00:00Z",
      evenements: [{ event: "ready_for_review", created_at: "2026-11-17T11:30:00Z" }],
    }],
  });
  return { ...j, sommet };
}
const pipeline = (sommet, created_at, autres = {}) => ({
  id: "p-" + created_at, number: 7, branch: "docs/v", created_at, revision: sommet,
  workflows: [{ name: "pr", status: "success", jobs: [] }], ...autres,
});
const fusions = (d) => d.journal().filter((e) => e.methode === "PUT" && /merge$/.test(e.route));

test("passer.sh : un pipeline CircleCI du sommet créé après la sortie du brouillon fait foi : fusion, aucun déclenchement", () => {
  const { d, circleci, declenchements, sommet } = prAJour();
  circleci({ pipelines: [pipeline(sommet, "2026-11-17T11:35:00.456Z")] });
  const r = d.lancer(PASSER, "60");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stderr, /#60 : pipeline CircleCI 7 du sommet [0-9a-f]{7} créé après que la PR est devenue prête : il l'a vérifiée/);
  assert.match(r.stdout, /FUSIONNÉE/);
  assert.deepEqual(declenchements(), []);
});

test("passer.sh : un pipeline CircleCI antérieur à la sortie du brouillon (ou dans la marge de 60 s) ne fait pas foi : le capitaine déclenche un pipeline sur la branche, l'attend, puis fusionne", () => {
  for (const cree of ["2026-11-17T10:59:00.000Z", "2026-11-17T11:30:30.000Z"]) {
    const { d, circleci, declenchements, sommet } = prAJour();
    circleci({ pipelines: [pipeline(sommet, cree)] });
    const r = d.lancer(PASSER, "60");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stderr, /est antérieur à l'ouverture de la PR ou à sa sortie du brouillon : rien ne prouve qu'il l'a vérifiée, pipeline déclenché sur docs\/v/);
    assert.match(r.stderr, /pipeline CircleCI 8 déclenché sur [0-9a-f]{7}, attendu/);
    assert.deepEqual(declenchements().map((a) => [a.route, JSON.parse(a.corps)]), [["project/gh/maj/jouet/pipeline", { branch: "docs/v" }]]);
    assert.equal(fusions(d).length, 1);
    assert.equal(JSON.parse(fusions(d)[0].entree).sha, sommet, "le sommet testé, sans aucun commit de plus");
  }
});

test("passer.sh : une PR ouverte (pas en brouillon) après le pipeline de son sommet, aucun événement : déclenchement ; une PR rouverte se juge sur sa réouverture", () => {
  let j = prAJour();
  j.d.github({ pulls: [{ ...j.d.etat().pulls[0], created_at: "2026-11-17T11:00:00Z", evenements: [] }] });
  j.circleci({ pipelines: [pipeline(j.sommet, "2026-11-17T10:00:00Z")] });
  let r = j.d.lancer(PASSER, "60");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(j.declenchements().length, 1);

  j = prAJour();
  j.d.github({ pulls: [{ ...j.d.etat().pulls[0], evenements: [{ event: "reopened", created_at: "2026-11-17T11:50:00Z" }] }] });
  j.circleci({ pipelines: [pipeline(j.sommet, "2026-11-17T11:40:00Z")] });
  r = j.d.lancer(PASSER, "60");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(j.declenchements().length, 1, "pipeline postérieur à la sortie du brouillon, antérieur à la réouverture");
});

test("passer.sh : aucun pipeline CircleCI du sommet, relu 2 minutes puis déclenché", () => {
  const { d, circleci, appels, declenchements } = prAJour();
  circleci({ pipelines: [] });
  const r = d.lancer(PASSER, "60");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stderr, /#60 : aucun pipeline CircleCI du sommet [0-9a-f]{7} : pipeline déclenché sur docs\/v/);
  assert.equal(appels().filter((a) => a.methode === "GET" && /^project\//.test(a.route)).length, 9, "neuf lectures de la liste");
  assert.equal(declenchements().length, 1);
});

test("passer.sh : le pipeline déclenché rouge renvoie le job nommé (sortie 3, checks rouges), sans fusion", () => {
  const { d, circleci, sommet } = prAJour();
  circleci({
    pipelines: [pipeline(sommet, "2026-11-17T11:00:00Z")],
    declenche: { workflows: [{ name: "pr", status: "failed", jobs: [{ name: "perimetre", status: "success" }, { name: "qualite", status: "failed" }] }] },
  });
  const r = d.lancer(PASSER, "60");
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /checks exigés rouges :\n {2}ci\/circleci: qualite : FAILED/);
  assert.doesNotMatch(r.stdout, /perimetre : /);
  assert.equal(fusions(d).length, 0);
});

test("passer.sh : CircleCI qui refuse (401, 403, 404 : aucun jeton) renvoie la PR avec la consigne de pousser, jamais un commit vide ; à la lecture comme au déclenchement", () => {
  for (const refus of [401, 403, 404]) {
    const { d, circleci } = prAJour();
    circleci({ refus });
    const avant = d.git("ls-remote", "origin", "refs/heads/docs/v");
    const r = d.lancer(PASSER, "60");
    assert.equal(r.status, 4, r.stdout + r.stderr);
    assert.match(r.stderr, new RegExp(`CircleCI refuse \\(GET project/gh/maj/jouet/pipeline\\?branch=docs%2Fv\\) : HTTP ${refus}`));
    assert.match(r.stdout.trim().split("\n").at(-1), /^\[#60\] CircleCI refuse au capitaine de lire ou de déclencher un pipeline .* : pousser un commit réel sur la branche, PR ouverte et prête \(jamais un commit vide\)$/);
    assert.equal(d.git("ls-remote", "origin", "refs/heads/docs/v"), avant, "rien de poussé");
    assert.equal(fusions(d).length, 0);
  }
});

test("passer.sh : le proxy de la session qui refuse circleci.com (CONNECT 403 : aucun network secret) se lit comme un refus de CircleCI : renvoi, consigne de pousser, jamais une pause sans fin", () => {
  const { d, circleci } = prAJour();
  circleci({ proxy: true });
  const r = d.lancer(PASSER, "60");
  assert.equal(r.status, 4, r.stdout + r.stderr);
  assert.match(r.stderr, /CircleCI refuse \(GET project\/gh\/maj\/jouet\/pipeline\?branch=docs%2Fv\) : le proxy de la session refuse circleci\.com \(CONNECT 403\)/);
  assert.match(r.stdout.trim().split("\n").at(-1), /pousser un commit réel sur la branche, PR ouverte et prête \(jamais un commit vide\)$/);
  assert.equal(fusions(d).length, 0);
});

test("passer.sh : CircleCI en panne est une panne (sortie 5), jamais un renvoi ni une fusion", () => {
  const { d, circleci } = prAJour();
  circleci({ panne: true });
  const r = d.lancer(PASSER, "60");
  assert.equal(r.status, 5, r.stdout + r.stderr);
  assert.match(r.stderr, /CircleCI illisible \(GET project\/gh\/maj\/jouet\/pipeline\?branch=docs%2Fv\) : curl en échec \(code 7\)/);
  assert.equal(fusions(d).length, 0);
});

test("passer.sh : le pipeline déclenché porte un autre sommet (la session a poussé) : sortie 5, jamais les verts de l'ancien sommet", () => {
  const { d, circleci, sommet } = prAJour();
  circleci({ pipelines: [pipeline(sommet, "2026-11-17T11:00:00Z")], declenche: { revision: "f".repeat(40) } });
  const r = d.lancer(PASSER, "60");
  assert.equal(r.status, 5, r.stdout + r.stderr);
  assert.match(r.stdout, /la PR a reçu un push pendant le déclenchement du pipeline CircleCI/);
  assert.equal(fusions(d).length, 0);
});

test("passer.sh : une CI exigée qui n'est pas CircleCI n'appelle jamais CircleCI (comportement d'avant)", () => {
  const { d, circleci, appels } = prAJour({ exiges: ["qualite"] });
  circleci({ refus: 401 });
  const r = d.lancer(PASSER, "60");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(appels(), []);
});

test("sujet.sh fusionner : une sous-PR dont le pipeline CircleCI précède sa sortie du brouillon se voit déclencher un pipeline avant d'entrer dans son sujet ; CircleCI qui refuse la renvoie (sortie 3) avec la consigne", () => {
  for (const refus of [undefined, 401]) {
    const j = jouet();
    j.d.branche("sujet/lot", "origin/develop", { "lot.md": "lot\n" });
    const sommet = j.d.branche("docs/sous", "origin/sujet/lot", { "docs/sous.md": "sous\n" });
    j.d.git("switch", "-q", "--detach", "origin/develop");
    j.d.github({
      exiges: [QUALITE],
      checks: { "*": { [QUALITE]: "SUCCESS" } },
      pulls: [{
        number: 80, title: "docs(demo): sous", head: "docs/sous", base: "sujet/lot", labels: ["à-fusionner"],
        body: "## Revue de ticket\n\nRien de bloquant.\n", created_at: "2026-11-17T11:00:00Z",
        evenements: [{ event: "ready_for_review", created_at: "2026-11-17T11:30:00Z" }],
      }],
    });
    j.circleci({ refus, pipelines: [{ ...pipeline(sommet, "2026-11-17T11:10:00Z"), branch: "docs/sous" }] });
    const r = j.d.lancer(SUJET, "fusionner", "80");
    if (refus) {
      assert.equal(r.status, 3, r.stdout + r.stderr);
      assert.match(r.stdout.trim().split("\n").at(-1), /pousser un commit réel sur la branche, PR ouverte et prête \(jamais un commit vide\)$/);
      assert.equal(fusions(j.d).length, 0);
    } else {
      assert.equal(r.status, 0, r.stdout + r.stderr);
      assert.deepEqual(j.declenchements().map((a) => JSON.parse(a.corps)), [{ branch: "docs/sous" }]);
      assert.equal(fusions(j.d).length, 1);
    }
  }
});
