// Banc de relancer-ci.sh (décision du produit du 2026-12-08, P-79) : la relance du pipeline CircleCI d'une branche par
// l'API, que l'agent capitaine joue juste après avoir sorti une PR du brouillon. Un faux curl en tête de PATH note ses
// arguments et l'en-tête qu'il lit : le jeton n'est jamais un argument, ni écrit ailleurs que dans l'en-tête.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const { dossierTemporaire, environnementDeBanc } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url)) ? "./depot-jouet.mjs" : "../../sujet/scripts/depot-jouet.mjs"
);
const SCRIPT = fileURLToPath(new URL("./relancer-ci.sh", import.meta.url));
const JETON = "jeton-secret-de-banc-0123456789";

// Un dépôt (origin = l'URL donnée), avec ou sans .circleci/config.yml, et un faux curl : il écrit ses arguments, une
// ligne chacun, puis chaque en-tête lu dans un fichier (`-H @<fichier>`), dans le journal ; il rend FAUX_CURL_REPONSE
// et sort en FAUX_CURL_CODE.
function banc({ circleci = true, origine = "https://github.com/maj/jouet.git" } = {}) {
  const racine = dossierTemporaire("relancer-ci-");
  const depot = join(racine, "depot");
  const bin = join(racine, "bin");
  mkdirSync(bin);
  mkdirSync(depot);
  const env = { ...environnementDeBanc(), PATH: `${bin}:${process.env.PATH}`, GIT_CONFIG_GLOBAL: "/dev/null", GIT_CONFIG_NOSYSTEM: "1", FAUX_CURL: join(racine, "curl.log") };
  delete env.CIRCLECI_TOKEN;
  delete env.CIRCLECI_PROJET;
  delete env.CIRCLECI_API;
  spawnSync("git", ["init", "-q", depot], { env });
  spawnSync("git", ["-C", depot, "remote", "add", "origin", origine], { env });
  if (circleci) {
    mkdirSync(join(depot, ".circleci"));
    writeFileSync(join(depot, ".circleci/config.yml"), "version: 2.1\n");
  }
  writeFileSync(
    join(bin, "curl"),
    '#!/bin/bash\nfor a in "$@"; do echo "arg $a" >> "$FAUX_CURL"; done\nprec=""\nfor a in "$@"; do if [ "$prec" = -H ] && [ "${a#@}" != "$a" ]; then echo "entete $(cat "${a#@}")" >> "$FAUX_CURL"; fi; prec=$a; done\nprintf "%s" "${FAUX_CURL_REPONSE:-}"\nexit "${FAUX_CURL_CODE:-0}"\n',
  );
  chmodSync(join(bin, "curl"), 0o755);
  const jouer = (args, plus = {}) => spawnSync("bash", [SCRIPT, ...args], { cwd: depot, env: { ...env, ...plus }, encoding: "utf8" });
  const journal = () => (existsSync(env.FAUX_CURL) ? readFileSync(env.FAUX_CURL, "utf8") : "");
  return { jouer, journal };
}

test("relancer-ci : sous CircleCI, un POST à l'API du projet gh/<propriétaire>/<dépôt> lu sur origin, la branche dans le corps, le jeton dans un en-tête lu sur un descripteur, jamais en argument", () => {
  const b = banc();
  const r = b.jouer(["feat/spec-all-fac-1-03"], { CIRCLECI_TOKEN: JETON, FAUX_CURL_REPONSE: '{"number": 412, "state": "created"}' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), "pipeline CircleCI 412 relancé sur feat/spec-all-fac-1-03");
  const journal = b.journal();
  assert.match(journal, /^arg https:\/\/circleci\.com\/api\/v2\/project\/gh\/maj\/jouet\/pipeline$/m);
  assert.match(journal, /^arg \{"branch":"feat\/spec-all-fac-1-03"\}$/m);
  assert.match(journal, new RegExp(`^entete Circle-Token: ${JETON}$`, "m"), "le jeton part dans l'en-tête");
  assert.ok(!journal.split("\n").filter((l) => l.startsWith("arg ")).some((l) => l.includes(JETON)), "le jeton n'est jamais un argument de curl");
  assert.ok(!r.stdout.includes(JETON) && !r.stderr.includes(JETON), "le jeton n'est jamais écrit");
});

test("relancer-ci : le projet se lit sur une URL SSH ou de proxy ; CIRCLECI_PROJET le donne à la place", () => {
  for (const [origine, attendu] of [
    ["git@github.com:maj/autre.git", "gh/maj/autre/pipeline"],
    ["http://proxy@127.0.0.1:9/git/maj/troisieme", "gh/maj/troisieme/pipeline"],
  ]) {
    const b = banc({ origine });
    const r = b.jouer(["develop"], { CIRCLECI_TOKEN: JETON, FAUX_CURL_REPONSE: '{"number": 1}' });
    assert.equal(r.status, 0, r.stderr);
    assert.ok(b.journal().includes(attendu), `${origine} → ${attendu}`);
  }
  const b = banc();
  const r = b.jouer(["develop"], { CIRCLECI_TOKEN: JETON, CIRCLECI_PROJET: "org/projet", FAUX_CURL_REPONSE: '{"number": 2}' });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(b.journal().includes("/project/gh/org/projet/pipeline"));
});

test("relancer-ci : sans .circleci/config.yml (GitHub Actions), sans objet, sortie 0 et aucun appel", () => {
  const b = banc({ circleci: false });
  const r = b.jouer(["develop"], { CIRCLECI_TOKEN: JETON });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /sans objet/);
  assert.equal(b.journal(), "", "aucun appel");
});

test("relancer-ci : jeton absent, sortie 3, la case de l'admin nommée, aucun appel ; jamais un commit pour relancer", () => {
  const b = banc();
  const r = b.jouer(["develop"]);
  assert.equal(r.status, 3);
  assert.match(r.stderr, /jeton CIRCLECI_TOKEN absent .*chaine-admin\.md, case « Relance CircleCI »/);
  assert.equal(b.journal(), "", "aucun appel");
  assert.doesNotMatch(readFileSync(SCRIPT, "utf8"), /git (commit|push|merge)\b/, "le script ne relance jamais la CI par un commit");
});

test("relancer-ci : appel refusé (curl en échec) ou réponse sans numéro, sortie 5 sans le jeton ; branche d'une forme refusée, sortie 2", () => {
  const b = banc();
  const refus = b.jouer(["develop"], { CIRCLECI_TOKEN: JETON, FAUX_CURL_CODE: "22", FAUX_CURL_REPONSE: '{"message": "Permission denied"}' });
  assert.equal(refus.status, 5);
  assert.match(refus.stderr, /relance CircleCI refusée ou impossible \(gh\/maj\/jouet, develop\) : \{"message": "Permission denied"\}/);
  assert.ok(!refus.stderr.includes(JETON));
  const illisible = b.jouer(["develop"], { CIRCLECI_TOKEN: JETON, FAUX_CURL_REPONSE: "pas du json" });
  assert.equal(illisible.status, 5);
  assert.match(illisible.stderr, /réponse illisible/);
  for (const mauvaise of ["", "-n", "a b", "x;y"]) assert.equal(b.jouer([mauvaise], { CIRCLECI_TOKEN: JETON }).status, 2, JSON.stringify(mauvaise));
});
