// `regenerer_index` de github.sh (sourcé par sujet.sh, passer.sh et boucle.sh) : les contrôles
// (`verification`) jouent après toutes les régénérations, un échec fait échouer la mise à jour.
// Dépôt jouet partagé (depot-jouet.mjs) ; commandes et contrôles sont des `sh -c` triviaux.
import { test } from "node:test";
import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { chmodSync, existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
// Posé dans un projet, depot-jouet.mjs est à côté (scripts/chaine/) ; dans le plugin, il est dans le skill sujet.
const { depotJouet, script } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url))
    ? "./depot-jouet.mjs"
    : "../../sujet/scripts/depot-jouet.mjs"
);

const GITHUB = script("fusionner", "github.sh");
const SCRIPT_SUJET = script("sujet", "sujet.sh");

const declarer = (d, index) =>
  d.ecrire("scripts/docs/index-generes.json", JSON.stringify({ index }));

const regenerer = (d) =>
  spawnSync("bash", ["-c", `source ${GITHUB}; regenerer_index`], {
    cwd: d.travail,
    env: d.env,
    encoding: "utf8",
  });

test("regenerer_index joue les contrôles après toutes les commandes, dans l’ordre", () => {
  const d = depotJouet();
  declarer(d, [
    { chemin: "a.txt", commande: "echo cmd-a >> trace", verification: "echo ver-a >> trace" },
    { chemin: "b.txt", commande: "echo cmd-b >> trace", verification: "echo ver-b >> trace" },
  ]);
  const r = regenerer(d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(d.lire("trace"), "cmd-a\ncmd-b\nver-a\nver-b\n");
});

test("attente_ci_reglee : la clé `attenteCi` d'origin/develop, de 60 à 100 min ; 60 sans elle ou sans contrat ; mal formée, 60 et une ligne sur la sortie d'erreur", () => {
  const d = depotJouet();
  const lire = () => spawnSync("bash", ["-c", `source ${GITHUB}; attente_ci_reglee`], { cwd: d.travail, env: d.env, encoding: "utf8" });
  const regler = (texte) => {
    d.ecrire(".claude/chaine.json", texte);
    d.commit("chore: contrat");
    d.git("push", "-q", "origin", "HEAD:develop");
    d.git("fetch", "-q", "origin");
  };
  assert.deepEqual([lire().stdout, lire().stderr], ["60\n", ""], "sans contrat");
  // L'arbre de travail ne compte pas : une PR ne règle pas l'attente du capitaine.
  d.ecrire(".claude/chaine.json", JSON.stringify({ attenteCi: 90 }));
  assert.equal(lire().stdout, "60\n");
  for (const [contrat, attendu] of [[{}, "60\n"], [{ attenteCi: 60 }, "60\n"], [{ attenteCi: 90 }, "90\n"], [{ attenteCi: 100 }, "100\n"]]) {
    regler(JSON.stringify(contrat));
    assert.deepEqual([contrat, lire().stdout, lire().stderr], [contrat, attendu, ""]);
  }
  for (const contrat of [...[59, 101, 60.5, "90", null, {}].map((attenteCi) => JSON.stringify({ attenteCi })), "{ cassé"]) {
    regler(contrat);
    const r = lire();
    assert.deepEqual([contrat, r.stdout], [contrat, "60\n"]);
    assert.match(r.stderr, /attenteCi.*60 à 100/, contrat);
  }
});

test("regenerer_index dédoublonne les contrôles identiques", () => {
  const d = depotJouet();
  declarer(d, [
    { chemin: "a.txt", commande: "true", verification: "echo ver >> trace" },
    { chemin: "b.txt", commande: "true", verification: "echo ver >> trace" },
  ]);
  assert.equal(regenerer(d).status, 0);
  assert.equal(d.lire("trace"), "ver\n");
});

test("un contrôle en échec fait échouer regenerer_index, sortie et commande sur stderr", () => {
  const d = depotJouet();
  declarer(d, [{ chemin: "a.txt", commande: "true", verification: "echo types périmés; exit 1" }]);
  const r = regenerer(d);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /\[echo types périmés; exit 1\] types périmés/);
});

test("une entrée sans verification et une entrée en chaîne simple ne changent rien", () => {
  const d = depotJouet();
  declarer(d, ["docs/ancien.md", { chemin: "a.txt", commande: "echo cmd >> trace" }]);
  const r = regenerer(d);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(d.lire("trace"), "cmd\n");
});

test("rafraichir annule la mise à jour quand un contrôle échoue : le sujet reste inchangé", () => {
  const d = depotJouet();
  d.git("push", "-q", "origin", "HEAD:refs/heads/sujet/demo");
  d.ecrire("autre.md", "develop avance\n");
  d.commit("docs: develop avance");
  d.git("push", "-q", "origin", "HEAD:develop");
  declarer(d, [{ chemin: "a.txt", commande: "true", verification: "echo faux; exit 1" }]);
  d.commit("chore: contrôle qui échoue");
  d.git("push", "-q", "origin", "HEAD:develop");
  const avant = d.git("rev-parse", "origin/sujet/demo");
  const r = d.lancer(SCRIPT_SUJET, "rafraichir", "demo");
  assert.equal(r.status, 3, r.stdout + r.stderr);
  assert.match(r.stdout, /gate des index\/registres en échec/);
  assert.match(r.stderr, /\[echo faux; exit 1\] faux/);
  assert.equal(d.git("ls-remote", "origin", "sujet/demo").split("\t")[0], avant);
});

test("regenerer_index montre la sortie d’une commande de régénération en échec, préfixée de la commande", () => {
  const d = depotJouet();
  const commande = "echo base injoignable; echo detail >&2; exit 1";
  declarer(d, [{ chemin: "a.txt", commande }]);
  const r = regenerer(d);
  assert.equal(r.status, 1, r.stdout + r.stderr);
  assert.ok(r.stderr.includes(`[${commande}] base injoignable`), r.stderr);
  assert.ok(r.stderr.includes(`[${commande}] detail`), r.stderr);
});

test("jq absent : github.sh s'arrête dès qu'on le source, sortie 69, une ligne qui dit quoi installer", () => {
  const d = depotJouet();
  const bash = spawnSync("sh", ["-c", "command -v bash"], { encoding: "utf8" }).stdout.trim();
  const vide = join(d.racine, "vide");
  mkdirSync(vide);
  const r = spawnSync(bash, ["-c", `source ${GITHUB}; echo suite`], {
    cwd: d.travail,
    env: { ...d.env, PATH: vide },
    encoding: "utf8",
  });
  assert.equal(r.status, 69, r.stdout + r.stderr);
  assert.equal(r.stdout, "");
  assert.equal(r.stderr.trim().split("\n").length, 1, r.stderr);
  assert.match(r.stderr, /jq est requis/);
  assert.match(r.stderr, /sudo apt install jq/);
});

// `ascendance <testé> <cible>` : la règle d'ascendance, partagée par passer.sh et sujet.sh. Quatre verdicts ; une
// réf absente ne conclut jamais `à-jour`.
const ascendance = (d, teste, cible) =>
  spawnSync("bash", ["-c", `source ${GITHUB}; ascendance "$1" "$2"`, "_", teste, cible], {
    cwd: d.travail,
    env: d.env,
    encoding: "utf8",
  });
const ADR = "docs/adr";
// develop ajoute l'ADR 1 ; `pr` part d'avant et apporte `fichiersPr` ; develop reçoit ensuite `fichiersCible`.
function ascendanceJouet(fichiersPr, fichiersCible) {
  const d = depotJouet();
  d.ecrire("docs/f.md", "0\n");
  d.commit("docs: f");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  const teste = d.branche("feat/pr", "origin/develop", fichiersPr);
  if (fichiersCible) d.branche("develop", "origin/develop", fichiersCible);
  d.git("switch", "-q", "--detach", "origin/develop");
  return { d, teste };
}

test("ascendance : la cible est ancêtre du sommet testé, à-jour", () => {
  const { d, teste } = ascendanceJouet({ "docs/x.md": "x\n" });
  const r = ascendance(d, teste, "origin/develop");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "à-jour\n");
});

test("ascendance : la cible a avancé sans conflit, retard (même pour de la documentation seule)", () => {
  const { d, teste } = ascendanceJouet({ "docs/x.md": "x\n" }, { "docs/guide.md": "g\n" });
  const r = ascendance(d, teste, "origin/develop");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "retard\n");
});

test("ascendance : conflit sur un index généré seul, conflit-index avec le fichier", () => {
  const { d, teste } = ascendanceJouet(
    { [`${ADR}/ADR_ALL_ARC-2-b.md`]: "# 2\n", [`${ADR}/README.md`]: "- ADR_ALL_ARC-2-b.md\n" },
    { [`${ADR}/ADR_ALL_ARC-3-c.md`]: "# 3\n", [`${ADR}/README.md`]: "- ADR_ALL_ARC-3-c.md\n" },
  );
  const r = ascendance(d, teste, "origin/develop");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, `conflit-index\n${ADR}/README.md\n`);
});

test("ascendance : conflit hors index générés, conflit avec les fichiers", () => {
  const { d, teste } = ascendanceJouet(
    { "docs/f.md": "pr\n", [`${ADR}/README.md`]: "- pr\n" },
    { "docs/f.md": "develop\n", [`${ADR}/README.md`]: "- develop\n" },
  );
  const r = ascendance(d, teste, "origin/develop");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, `conflit\n${ADR}/README.md\ndocs/f.md\n`);
});

test("ascendance : la liste des index se lit sur la cible, jamais dans l'arbre de travail", () => {
  const { d, teste } = ascendanceJouet({ "docs/f.md": "pr\n" }, { "docs/f.md": "develop\n" });
  // L'arbre de travail déclare docs/f.md index généré : la cible, elle, ne le déclare pas.
  declarer(d, [{ chemin: "docs/f.md", commande: "true" }]);
  const r = ascendance(d, teste, "origin/develop");
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "conflit\ndocs/f.md\n");
});

test("ascendance : une réf absente sort en 1, motif sur la sortie d'erreur, jamais à-jour", () => {
  const { d, teste } = ascendanceJouet({ "docs/x.md": "x\n" });
  for (const [a, b] of [
    [teste, "origin/absente"],
    ["0".repeat(40), "origin/develop"],
  ]) {
    const r = ascendance(d, a, b);
    assert.equal(r.status, 1, r.stdout);
    assert.equal(r.stdout, "");
    assert.match(r.stderr, /introuvable/);
  }
});

// ── GitHub illisible (ticket 9, A-21) : une lecture qui décide d'un état passe par `lire_github`, qui refuse une réponse
// vide, non JSON, porteuse d'un `message` d'erreur ou à code non nul : sortie 5, jamais un état. ─────────────────────
const fonction = (d, corps, ...args) =>
  spawnSync("bash", ["-c", `source ${GITHUB}; ${corps}`, "_", ...args], {
    cwd: d.travail,
    env: d.env,
    encoding: "utf8",
  });
const PR1 = "repos/{owner}/{repo}/pulls/1";
function avecPr() {
  const d = depotJouet();
  d.github({ pulls: [{ number: 1, title: "t", head: "feat/x", base: "develop", labels: [] }] });
  return d;
}

test("lire_github refuse une réponse vide, non JSON, porteuse de message ou à code non nul : sortie 5 ; un JSON valide passe ; --absent rend son défaut sur un 404 seulement", () => {
  const d = avecPr();
  const refus = [
    { sortie: "", erreur: "gh: Bad Gateway (HTTP 502)", code: 1 },
    { sortie: "<html>502 Bad Gateway</html>", erreur: "gh: Bad Gateway (HTTP 502)", code: 1 },
    { sortie: "", code: 0, erreur: "" },
    { sortie: "  \n", code: 0, erreur: "" },
    { sortie: "<html>502 Bad Gateway</html>", code: 0, erreur: "" },
    { sortie: '{"message":"Server Error","documentation_url":"https://docs.github.com"}', code: 0, erreur: "" },
  ];
  for (const panne of refus) {
    d.github({ pannes: [{ route: "^pulls/1$", ...panne }] });
    const r = fonction(d, 'lire_github "$1"', PR1);
    assert.equal(r.status, 5, `${JSON.stringify(panne)} : ${r.stdout}${r.stderr}`);
    assert.equal(r.stdout, "", JSON.stringify(panne));
    assert.match(r.stderr, /GitHub illisible \(repos\/\{owner\}\/\{repo\}\/pulls\/1\) : /, JSON.stringify(panne));
  }
  const ok = fonction(d, 'lire_github "$1"', PR1);
  assert.equal(ok.status, 0, ok.stderr);
  assert.equal(JSON.parse(ok.stdout).number, 1);
  // Un tableau d'objets n'est jamais refusé pour un champ `message` imbriqué ; des pages concaténées se lisent chacune.
  d.github({ pannes: [{ route: "^pulls/1$", sortie: '[{"message":"commit"}]', code: 0, erreur: "" }] });
  assert.equal(fonction(d, 'lire_github "$1"', PR1).status, 0);
  d.github({ pannes: [{ route: "^pulls/1$", sortie: '[1,2]\n[3]\n', code: 0, erreur: "" }] });
  assert.equal(fonction(d, 'lire_github "$1"', PR1).status, 5, "deux valeurs JSON pour une seule lecture");
  // --absent : un 404 est une réponse (protection absente), tout autre refus reste une panne.
  const absent = fonction(d, `lire_github "$1" --absent '[]'`, "repos/{owner}/{repo}/branches/develop/protection/required_status_checks");
  assert.equal(absent.status, 0, absent.stderr);
  assert.equal(absent.stdout, "[]\n");
  // Une sortie d'erreur en CRLF reste un 404.
  d.github({ pannes: [{ route: "protection/required_status_checks$", erreur: "gh: Branch not protected (HTTP 404)\r" }] });
  assert.equal(fonction(d, `lire_github "$1" --absent '[]'`, "repos/{owner}/{repo}/branches/develop/protection/required_status_checks").stdout, "[]\n");
  // Une dernière ligne sans fin de ligne reste un 404.
  d.github({ pannes: [{ route: "protection/required_status_checks$", erreur: "gh: Branch not protected (HTTP 404)", brute: true }] });
  assert.equal(fonction(d, `lire_github "$1" --absent '[]'`, "repos/{owner}/{repo}/branches/develop/protection/required_status_checks").stdout, "[]\n");
  // Un 404 sans message dans le corps : `gh: HTTP 404`.
  d.github({ pannes: [{ route: "protection/required_status_checks$", erreur: "gh: HTTP 404" }] });
  assert.equal(fonction(d, `lire_github "$1" --absent '[]'`, "repos/{owner}/{repo}/branches/develop/protection/required_status_checks").stdout, "[]\n");
  d.github({ pannes: [{ route: "protection/required_status_checks$", erreur: "gh: HTTP 4040" }] });
  assert.equal(fonction(d, `lire_github "$1" --absent '[]'`, "repos/{owner}/{repo}/branches/develop/protection/required_status_checks").status, 5, "4040 n'est pas un 404");
  d.github({ pannes: [{ route: "protection/required_status_checks$" }] });
  const panne = fonction(d, `lire_github "$1" --absent '[]'`, "repos/{owner}/{repo}/branches/develop/protection/required_status_checks");
  assert.equal(panne.status, 5, panne.stdout + panne.stderr);
  assert.equal(panne.stdout, "");
});

// `pousser` classe un push refusé par la trace de husky 9 (A-22) : 3 avec elle (le hook refuse, la PR est à corriger),
// 4 sans (le distant refuse : échec fermé, jamais un renvoi), 5 quand la branche a bougé.
const TRACE_HUSKY = "husky - pre-push script failed (code 1)";
function hookLocal(d, corps) {
  const dir = join(d.racine, "hooks");
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "pre-push"), `#!/bin/sh\n${corps}\n`);
  chmodSync(join(dir, "pre-push"), 0o755);
  d.git("config", "core.hooksPath", dir);
}
function hookDistant(d, corps) {
  writeFileSync(join(d.origine, "hooks", "pre-receive"), `#!/bin/sh\n${corps}\n`);
  chmodSync(join(d.origine, "hooks", "pre-receive"), 0o755);
}
const pousser = (d, refspec, branche, avant = "") =>
  fonction(d, 'pousser "$1" "$2" "$3"', refspec, branche, avant);

test("pousser rend 4 sur un push refusé sans trace de husky, 3 avec la trace, 5 quand la branche a bougé", () => {
  const distant = depotJouet();
  hookDistant(distant, 'echo "règle du dépôt : refus" >&2; exit 1');
  const quatre = pousser(distant, "HEAD:refs/heads/feat/p", "feat/p");
  assert.equal(quatre.status, 4, quatre.stdout + quatre.stderr);
  assert.match(quatre.stderr, /\[git push -q origin HEAD:refs\/heads\/feat\/p\] remote: règle du dépôt : refus/);
  assert.match(quatre.stderr, /push refusé par le distant \(ou échec sans trace du hook pre-push\) : sortie ci-dessus/);
  assert.doesNotMatch(quatre.stderr, /refusé par le hook pre-push :/);

  // Une trace écrite par le distant (« remote: husky - … ») n'est pas celle du hook local.
  const imite = depotJouet();
  hookDistant(imite, `echo "${TRACE_HUSKY}" >&2; exit 1`);
  assert.equal(pousser(imite, "HEAD:refs/heads/feat/p", "feat/p").status, 4);

  const hook = depotJouet();
  hookLocal(hook, `echo "pnpm check rouge" >&2; echo "${TRACE_HUSKY}"; exit 1`);
  const trois = pousser(hook, "HEAD:refs/heads/feat/p", "feat/p");
  assert.equal(trois.status, 3, trois.stdout + trois.stderr);
  assert.match(trois.stderr, /\] pnpm check rouge/);
  assert.match(trois.stderr, /push refusé par le hook pre-push : sortie ci-dessus ; corriger, jamais en sautant le hook/);
  assert.equal(hook.git("ls-remote", "origin", "refs/heads/feat/p"), "", "rien n'est poussé");

  const bouge = depotJouet();
  const avant = bouge.branche("feat/q", "origin/develop", { "q.md": "q\n" });
  bouge.branche("feat/q", "origin/feat/q", { "q2.md": "q2\n" });
  bouge.git("switch", "-q", "--detach", "origin/develop");
  bouge.ecrire("autre.md", "autre\n");
  bouge.commit("docs: autre");
  const cinq = pousser(bouge, "HEAD:refs/heads/feat/q", "feat/q", avant);
  assert.equal(cinq.status, 5, cinq.stdout + cinq.stderr);

  // Fin de ligne CRLF (hook écrit sous Windows) : encore la trace. Variantes voisines (autre hook, texte après la
  // parenthèse, trace citée au milieu d'une ligne) : jamais la trace.
  for (const [ligne, attendu] of [
    ["printf 'husky - pre-push script failed (code 1)\\r\\n'", 3],
    [`echo "husky - pre-commit script failed (code 1)"`, 4],
    [`echo "husky - pre-push script failed (code 1) ailleurs"`, 4],
    [`echo "voir : husky - pre-push script failed (code 1)"`, 4],
  ]) {
    const v = depotJouet();
    hookLocal(v, `${ligne}\nexit 1`);
    assert.equal(pousser(v, "HEAD:refs/heads/feat/p", "feat/p").status, attendu, ligne);
  }
});

test("masquer_url : le jeton d'un hook distant est masqué dans ce que relaient jouer_ou_dire, pousser et git_masque, et le code de git est gardé", () => {
  const d = depotJouet();
  hookDistant(d, 'echo "refus : https://x:jeton-secret@exemple.test/regles" >&2; exit 1');
  const relais = [
    fonction(d, 'jouer_ou_dire "git push -q origin HEAD:refs/heads/feat/m"'),
    pousser(d, "HEAD:refs/heads/feat/m", "feat/m"),
    fonction(d, "git_masque push -q origin HEAD:refs/heads/feat/m"),
  ];
  for (const r of relais) {
    assert.notEqual(r.status, 0, r.stderr);
    assert.match(r.stderr, /https:\/\/\*\*\*@exemple\.test\/regles/, r.stderr);
    assert.doesNotMatch(r.stdout + r.stderr, /jeton-secret/);
  }
  const brut = spawnSync("git", ["push", "-q", "origin", "HEAD:refs/heads/feat/m"], { cwd: d.travail, env: d.env, encoding: "utf8" });
  assert.equal(relais[2].status, brut.status, "git_masque rend le code de git");
  const masque = fonction(d, "printf '%s\\n' 'https://u@h.test/a ssh://git:t0k3n@h.test/b http://h.test/c' | masquer_url");
  assert.equal(masque.stdout, "https://***@h.test/a ssh://***@h.test/b http://h.test/c\n");
  const fetch = fonction(d, "git_masque fetch -q origin develop; echo \"code $?\"");
  assert.equal(fetch.stderr, "");
  assert.equal(fetch.stdout, "code 0\n");
});

test("checks_exiges : une panne n'est jamais « aucun check exigé » (sortie 5) ; des règles vides et une protection absente rendent [] ; une réponse qui n'est pas un tableau sort en 5", () => {
  const d = depotJouet();
  const exiges = () => fonction(d, "checks_exiges");
  d.github({ exiges: ["qualite", "e2e"] });
  assert.equal(exiges().stdout.replace(/\s/g, ""), '["e2e","qualite"]');
  d.github({ pannes: [{ route: "^rules/branches/develop$" }] });
  let r = exiges();
  assert.equal(r.status, 5, r.stdout + r.stderr);
  assert.equal(r.stdout, "");
  assert.match(r.stderr, /GitHub illisible/);
  d.github({ pannes: [{ route: "^rules/branches/develop$", sortie: '{"total":1}', code: 0, erreur: "" }] });
  r = exiges();
  assert.equal(r.status, 5, r.stdout + r.stderr);
  assert.equal(r.stdout, "");
  d.github({ exiges: [] });
  r = exiges();
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout.trim(), "[]", "règles vides, protection absente (404)");
  d.github({ pannes: [{ route: "protection/required_status_checks$" }] });
  r = exiges();
  assert.equal(r.status, 5, "règles vides, puis protection en panne : jamais []");
  assert.equal(r.stdout, "");
  d.github({ protectionClassique: true, exiges: ["qualite"] });
  assert.equal(exiges().stdout.replace(/\s/g, ""), '["qualite"]');
});

test("checks_commit : un corps vide ou une erreur sort en 5, jamais une liste vide", () => {
  const d = depotJouet();
  const sha = d.git("rev-parse", "HEAD");
  d.github({ checks: { "*": { qualite: "SUCCESS" } } });
  const lire = () => fonction(d, 'checks_commit "$1"', sha);
  assert.equal(lire().stdout, "qualite\tSUCCESS\t\n");
  for (const panne of [
    { route: "/check-runs", sortie: "", code: 0, erreur: "" },
    { route: "/check-runs" },
    { route: "/check-runs", sortie: '{"message":"Server Error"}', code: 0, erreur: "" },
    { route: "/status$" },
  ]) {
    d.github({ pannes: [panne] });
    const r = lire();
    assert.equal(r.status, 5, `${JSON.stringify(panne)} : ${r.stdout}${r.stderr}`);
    assert.equal(r.stdout, "", JSON.stringify(panne));
  }
});

// Ticket 2 de defauts-capitaine-precontrole : la date de la dernière mise à jour de chaque contrôle, en troisième
// colonne : `updated_at` d'un statut de commit, `started_at` d'un check-run en cours.
test("checks_commit : un statut de commit et un check-run portent leur date de mise à jour", () => {
  const d = depotJouet();
  const sha = d.git("rev-parse", "HEAD");
  d.github({
    checks: { "*": { qualite: "IN_PROGRESS", lint: "SUCCESS" } },
    debutsChecks: { [sha]: { qualite: "2026-12-19T08:00:00Z" } },
    statuts: { "*": [{ context: "ci/circleci: couverture", state: "pending", updated_at: "2026-12-19T07:30:00Z" }] },
  });
  const r = fonction(d, 'checks_commit "$1"', sha);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(r.stdout.trim().split("\n").sort(), [
    "ci/circleci: couverture\tPENDING\t2026-12-19T07:30:00Z",
    "lint\tSUCCESS\t",
    "qualite\tIN_PROGRESS\t2026-12-19T08:00:00Z",
  ]);
});

// Verrou du passage (ticket 4 de capitaine-a-jour-et-teste) : `prendre_passage` pose son commentaire, relit, et ne
// cède qu'à la marque vivante d'un autre capitaine posée avant la sienne, d'un compte de l'organisation, de moins de
// 90 minutes. `finir_passage` termine le sien et ses propres marques d'un passage tué.
// Marque d'un autre capitaine : sans epoch (une marque de 7.31.0, datée par son created_at), ou datée dans son corps.
const marque = (id, fin = false, epoch = null) => `Passage du capitaine \`${id}\`.\n<!-- capitaine:passage ${id}${epoch === null ? "" : ` ${epoch}`} -->${fin ? "\n<!-- capitaine:fin -->" : ""}`;
// Secondes depuis l'époque Unix d'une heure du 2026-11-17 (UTC), le jour des dates du faux.
const le17 = (h, m, s) => Date.UTC(2026, 10, 17, h, m, s) / 1000;
const passage = (commentaires) => {
  const d = depotJouet();
  d.github({ pulls: [{ number: 7, title: "t", base: "develop", head: "x", labels: ["à-fusionner"], commentaires }] });
  const r = spawnSync("bash", ["-c", `source ${GITHUB}; prendre_passage 7 && rc=0 || rc=$?; echo "rc=$rc"; echo "motif=$PASSAGE_MOTIF"; finir_passage`], {
    cwd: d.travail,
    env: d.env,
    encoding: "utf8",
  });
  return { d, r, rc: Number(/rc=(\d+)/.exec(r.stdout)?.[1]), motif: /motif=(.*)/.exec(r.stdout)?.[1], ecritures: d.journal().map((e) => `${e.methode} ${e.route}`) };
};

test("prendre_passage : une marque vivante d'un autre capitaine, posée avant, prend la PR ; finie, vieille de 90 minutes, posée après, du même capitaine ou d'un compte hors de l'organisation, elle ne la prend pas", () => {
  // Vivante, d'un autre, posée avant (id 7001 < 7002), datée de la seconde d'avant : la PR est prise.
  const pris = passage([marque("autre")]);
  assert.equal(pris.rc, 1, pris.r.stdout + pris.r.stderr);
  assert.equal(pris.motif, "en passage chez le capitaine autre depuis 2026-11-17T12:00:00Z : sautée sans renvoi");
  assert.deepEqual(pris.ecritures, ["POST issues/7/comments", "DELETE issues/comments/7002"], "son commentaire retiré, rien d'autre");
  // Le POST a posé le commentaire visible et sa marque, avec le pied de page.
  assert.match(pris.d.journal()[0].champs.body, /^Passage du capitaine `capitaine-banc` depuis \d\d:\d\d UTC : un autre capitaine saute cette PR jusqu'à la fin du passage\.\n<!-- capitaine:passage capitaine-banc \d{10} -->\n\n---\n_Generated by \[Claude Code\]/);

  // Libre : le passage est pris, puis terminé (PATCH de fin) par finir_passage.
  const libre = (commentaires, raison) => {
    const p = passage(commentaires);
    assert.equal(p.rc, 0, `${raison} : ${p.r.stdout}${p.r.stderr}`);
    assert.deepEqual(p.ecritures.slice(0, 2), ["POST issues/7/comments", `PATCH issues/comments/${7001 + commentaires.length}`], raison);
    const fin = p.d.journal()[1].champs.body;
    assert.match(fin, /^Passage du capitaine `capitaine-banc` terminé à \d\d:\d\d UTC\.\n<!-- capitaine:passage capitaine-banc \d{10} -->\n<!-- capitaine:fin -->\n\n---\n/, raison);
    return p;
  };
  libre([marque("autre", true)], "finie");
  // Le sien est créé à 12:00:01 ; 90 minutes avant : 10:30:01. « À moins de 90 minutes » : 90 tout juste ne prend plus.
  // L'âge se lit dans le corps (epoch), jamais dans updated_at : une édition récente ne rajeunit pas une vieille marque.
  libre([{ body: marque("autre", false, le17(10, 30, 1)), created_at: "2026-11-17T09:00:00Z", updated_at: "2026-11-17T12:00:00Z" }], "vieille de 90 minutes (epoch)");
  const jeune = passage([{ body: marque("autre", false, le17(10, 30, 2)), created_at: "2026-11-17T09:00:00Z", updated_at: "2026-11-17T09:00:00Z" }]);
  assert.equal(jeune.rc, 1, "rafraîchie à 89 min 59 s (epoch) : vivante, quel que soit updated_at");
  assert.match(jeune.motif, /depuis 2026-11-17T10:30:02Z/);
  // Sans epoch lisible : abandonnée 90 minutes après son created_at.
  libre([{ body: marque("autre"), created_at: "2026-11-17T10:30:01Z", updated_at: "2026-11-17T12:00:00Z" }], "sans epoch, créée il y a 90 minutes");
  assert.equal(passage([{ body: marque("autre"), created_at: "2026-11-17T10:30:02Z" }]).rc, 1, "sans epoch, créée il y a 89 min 59 s : vivante");
  // Un epoch illisible : la marque compte, datée par son created_at.
  assert.equal(passage([{ body: marque("autre", false, "1234567890123") }]).rc, 1, "epoch de 13 chiffres, marque récente : vivante");
  assert.equal(passage([{ body: marque("autre", false, "demain") }]).rc, 1, "epoch en lettres, marque récente : vivante");
  libre([{ body: marque("autre", false, "demain"), created_at: "2026-11-17T10:30:01Z" }], "epoch illisible, créée il y a 90 minutes");
  // Un epoch dans le futur (plus de 5 minutes après la création du sien, à 12:00:01) ne compte pas : datée par son created_at.
  libre([{ body: marque("autre", false, le17(12, 5, 2)), created_at: "2026-11-17T10:00:00Z" }], "epoch dans le futur, créée il y a 2 heures");
  assert.equal(passage([{ body: marque("autre", false, le17(12, 5, 1)), created_at: "2026-11-17T10:00:00Z" }]).rc, 1, "epoch 5 minutes en avance : admis");
  libre([{ body: marque("autre"), association: "NONE" }], "compte hors de l'organisation");
  for (const association of ["MEMBER", "COLLABORATOR"]) assert.equal(passage([{ body: marque("autre"), association }]).rc, 1, association);
  // Du même capitaine (passage précédent tué) : ne prend pas, et se termine avec le sien.
  const meme = libre([marque("capitaine-banc")], "du même capitaine");
  assert.deepEqual(meme.ecritures, ["POST issues/7/comments", "PATCH issues/comments/7002", "PATCH issues/comments/7001"], "l'ancienne marque terminée aussi");

  // Posée après la sienne (id plus grand) : le faux ne sait pas l'insérer après, la décision pure le juge.
  const d = depotJouet();
  const decision = (lus) =>
    JSON.parse(
      spawnSync("bash", ["-c", `source ${GITHUB}; jq -cs --arg moi capitaine-banc --argjson mien 7002 --arg cree 2026-11-17T12:00:01Z "$FILTRE_PASSAGE"`], {
        cwd: d.travail,
        env: d.env,
        encoding: "utf8",
        input: JSON.stringify(lus),
      }).stdout,
    );
  const c = (id, body, created_at = "2026-11-17T12:00:05Z") => ({ id, body, author_association: "OWNER", updated_at: created_at, created_at });
  assert.deepEqual(decision([c(7002, marque("capitaine-banc"), "2026-11-17T12:00:01Z"), c(7003, marque("autre"))]), { tenu: null, anciens: [] }, "posée après");
  assert.equal(decision([c(7001, marque("autre")), c(7002, marque("capitaine-banc"))]).tenu, "autre 2026-11-17T12:00:05Z", "posée avant");
});

test("prendre_passage : un epoch en retard ne date jamais une marque avant sa pose, le plus tard de l'epoch et du created_at (décision A-54)", () => {
  // Le sien est créé à 12:00:01 ; une marque créée il y a 1 minute vit, quel que soit le retard de son epoch.
  const retard = passage([{ body: marque("autre", false, le17(10, 28, 0)), created_at: "2026-11-17T11:59:01Z" }]);
  assert.equal(retard.rc, 1, `epoch en retard de 91 minutes, marque créée il y a 1 minute : tenue\n${retard.r.stdout}${retard.r.stderr}`);
  assert.match(retard.motif, /depuis 2026-11-17T11:59:01Z/, "datée par son created_at");
  const zero = passage([{ body: marque("autre", false, 0), created_at: "2026-11-17T11:59:01Z" }]);
  assert.equal(zero.rc, 1, "epoch 0 (lisible) : tenue");
  assert.match(zero.motif, /depuis 2026-11-17T11:59:01Z/, "epoch 0 : datée par son created_at");
  // Créée il y a 2 heures, rafraîchie il y a 10 minutes : tenue, datée par son epoch.
  const rafraichie = passage([{ body: marque("autre", false, le17(11, 50, 1)), created_at: "2026-11-17T10:00:01Z" }]);
  assert.equal(rafraichie.rc, 1, "créée il y a 2 heures, epoch rafraîchi il y a 10 minutes : tenue");
  assert.match(rafraichie.motif, /depuis 2026-11-17T11:50:01Z/);
});

// Décision pure du verrou, lue par `lecteur` (son id et son `created_at`) sur `lus` (une page de commentaires).
const decisionPassage = (lus, cree, mien = 7002) => {
  const d = depotJouet();
  const r = spawnSync("bash", ["-c", `source ${GITHUB}; jq -cs --arg moi capitaine-banc --argjson mien ${mien} --arg cree ${cree} "$FILTRE_PASSAGE"`], {
    cwd: d.travail,
    env: d.env,
    encoding: "utf8",
    input: JSON.stringify(lus),
  });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
};
const autre = (body, created_at = "2026-11-17T10:00:00Z") => ({ id: 7001, body, author_association: "OWNER", created_at, updated_at: created_at });
const iso = (epoch) => new Date(epoch * 1000).toISOString().replace(/\.000Z$/, "Z");

test("FILTRE_PASSAGE : un epoch en avance est ignoré tant qu'il le reste pour le lecteur, puis compte ; une marque figée posée par une horloge en avance revit jusqu'à E + 90 min (décision A-55)", () => {
  // Créée à C = 10:00, epoch E = C + 2 h (horloge en avance de 2 heures), jamais rafraîchie ensuite.
  const C = le17(10, 0, 0);
  const E = C + 7200;
  const lus = [autre(marque("autre", false, E), iso(C))];
  const tenu = (lecteur) => decisionPassage(lus, iso(lecteur)).tenu;
  assert.equal(tenu(C + 30 * 60), `autre ${iso(C)}`, "lue à C + 30 min : E ignoré (en avance de plus de 5 min), datée par sa création, tenue");
  assert.equal(tenu(C + 91 * 60), null, "lue à C + 91 min : E encore ignoré, la création a plus de 90 min, libre");
  assert.equal(tenu(C + 116 * 60), `autre ${iso(E)}`, "lue à C + 116 min : E à moins de 5 min du lecteur, compte, la marque revit, tenue");
  assert.equal(tenu(E + 91 * 60), null, "lue à E + 91 min : libre, jamais de gel");
});

test("FILTRE_PASSAGE : un epoch de plus de 40 caractères ou vide ne fait jamais ignorer la marque, datée par son created_at", () => {
  const cree = "2026-11-17T12:00:01Z";
  const long = "1".repeat(41);
  assert.equal(decisionPassage([autre(marque("autre", false, long), "2026-11-17T11:59:00Z")], cree).tenu, "autre 2026-11-17T11:59:00Z", "epoch de 41 caractères, marque récente : tenue");
  assert.equal(decisionPassage([autre(marque("autre", false, "x".repeat(500)), "2026-11-17T11:59:00Z")], cree).tenu, "autre 2026-11-17T11:59:00Z", "epoch de 500 caractères : tenue");
  // Epoch vide : la marque porte deux espaces avant `-->`.
  assert.equal(decisionPassage([autre("x\n<!-- capitaine:passage autre  -->", "2026-11-17T11:59:00Z")], cree).tenu, "autre 2026-11-17T11:59:00Z", "epoch vide, marque récente : tenue");
  assert.equal(decisionPassage([autre("x\n<!-- capitaine:passage autre  -->", "2026-11-17T10:30:01Z")], cree).tenu, null, "epoch vide, créée il y a 90 minutes : libre");
  assert.equal(decisionPassage([autre(marque("autre", false, long), "2026-11-17T10:30:01Z")], cree).tenu, null, "epoch de 41 caractères, créée il y a 90 minutes : libre");
  // Les siennes aussi : une ancienne marque au long epoch reste à terminer.
  assert.deepEqual(decisionPassage([autre(marque("capitaine-banc", false, long))], cree).anciens, [7001], "sienne au long epoch : à terminer");
});

test("epoch_passage : PASSAGE_HORLOGE_BANC n'est honorée que sous le faux GitHub des bancs (FAUX_GH posé et non vide) ; sans lui, l'horloge réelle et un seul avertissement, au chargement de github.sh, avant toute sortie", () => {
  const d = depotJouet();
  // Sortie d'erreur et sortie standard dans un même flux, comme la boucle (`2>&1 | tee`) : l'avertissement vient en tête.
  const jouer = (env) => spawnSync("bash", ["-c", `set -euo pipefail; source ${GITHUB} 2>&1; echo "apres-chargement \${PASSAGE_HORLOGE_BANC-retiree}"; epoch_passage; epoch_passage 2>&1; echo verdict`], { cwd: d.travail, env, encoding: "utf8" });
  const banc = jouer(d.env);
  assert.equal(banc.status, 0, banc.stderr);
  assert.deepEqual(banc.stdout.split("\n").filter(Boolean), [`apres-chargement ${d.env.PASSAGE_HORLOGE_BANC}`, d.env.PASSAGE_HORLOGE_BANC, d.env.PASSAGE_HORLOGE_BANC, "verdict"], "sous le faux : l'horloge des bancs");
  assert.equal(banc.stderr, "");
  for (const faux of [undefined, ""]) {
    const env = { ...d.env, PASSAGE_HORLOGE_BANC: "1000" };
    if (faux === undefined) delete env.FAUX_GH;
    else env.FAUX_GH = faux;
    const avant = Math.floor(Date.now() / 1000);
    const r = jouer(env);
    const apres = Math.floor(Date.now() / 1000);
    assert.equal(r.status, 0, r.stderr);
    const [avertissement, chargement, ...reste] = r.stdout.split("\n").filter(Boolean);
    assert.equal(avertissement, "verrou du passage : PASSAGE_HORLOGE_BANC ignorée hors des bancs (FAUX_GH absent ou vide), horloge de la machine", "l'avertissement, au chargement, en tête");
    assert.equal(chargement, "apres-chargement retiree", "PASSAGE_HORLOGE_BANC retirée de l'environnement au chargement");
    assert.equal(reste.at(-1), "verdict", "rien après le verdict");
    const lus = reste.slice(0, -1).map(Number);
    assert.equal(lus.length, 2, r.stdout);
    for (const e of lus) assert.ok(e >= avant && e <= apres, `FAUX_GH ${JSON.stringify(faux)} : horloge réelle, lu ${e}`);
    assert.equal(r.stderr, "", "epoch_passage n'avertit jamais");
  }
});

test("prendre_passage : commentaire non posé (écriture refusée) : 2 ; commentaires illisibles après la pose (panne de lecture) : 3, son commentaire retiré ; jamais un passage sans verrou", () => {
  const d = depotJouet();
  d.github({ pulls: [{ number: 7, title: "t", base: "develop", head: "x", labels: [] }], commentairesRefuses: true });
  const jouer = () =>
    spawnSync("bash", ["-c", `source ${GITHUB}; prendre_passage 7 && rc=0 || rc=$?; echo "rc=$rc commentaire=$PASSAGE_COMMENTAIRE"`], { cwd: d.travail, env: d.env, encoding: "utf8" });
  let r = jouer();
  assert.match(r.stdout, /rc=2 commentaire=$/m, r.stdout + r.stderr);
  assert.match(r.stderr, /verrou du passage : commentaire non posé sur #7/);
  d.github({ commentairesRefuses: false, pannes: [{ route: "^issues/7/comments" }] });
  r = jouer();
  assert.match(r.stdout, /rc=3 commentaire=$/m, r.stdout + r.stderr);
  assert.match(r.stderr, /verrou du passage : commentaires de #7 illisibles/);
  assert.deepEqual(d.journal().map((e) => `${e.methode} ${e.route}`).slice(-2), ["POST issues/7/comments", "DELETE issues/comments/7001"]);
});

// ── Le témoin d'un passage (A-245, ticket 107) : `<git-common-dir>/capitaine-passages/<n>`, « id capitaine epoch »,
// posé par `prendre_passage`, retiré par `finir_passage` sauf PATCH en échec, par `retirer_passage` toujours. ────────
const temoin = (d, n = 7) => join(d.travail, ".git", "capitaine-passages", String(n));
const temoinLu = (d, n = 7) => (existsSync(temoin(d, n)) ? readFileSync(temoin(d, n), "utf8").trim() : null);
const jouerTemoin = (d, corps, env = d.env) =>
  spawnSync("bash", ["-c", `source ${GITHUB}; ${corps}`], { cwd: d.travail, env, encoding: "utf8" });

test("prendre_passage pris : le témoin porte l'id du commentaire, le CAPITAINE_ID et l'epoch ; finir_passage le retire ; PR tenue par un autre ou relecture illisible : aucun témoin ne reste", () => {
  const d = depotJouet();
  d.github({ pulls: [{ number: 7, title: "t", base: "develop", head: "x", labels: [] }] });
  const r = jouerTemoin(d, `prendre_passage 7 && echo "rc=0" || echo "rc=$?"; cat "$(git rev-parse --git-common-dir)/capitaine-passages/7"`);
  assert.match(r.stdout, /rc=0/, r.stdout + r.stderr);
  assert.equal(temoinLu(d), `7001 capitaine-banc ${d.env.PASSAGE_HORLOGE_BANC}`);
  assert.deepEqual(readdirSync(join(d.travail, ".git", "capitaine-passages")), ["7"], "aucun fichier temporaire ne reste");
  const f = jouerTemoin(d, `PASSAGE_PR=7 PASSAGE_COMMENTAIRE=7001 finir_passage`);
  assert.equal(f.status, 0, f.stderr);
  assert.equal(temoinLu(d), null, "terminé : plus de témoin");
  // Tenue par un autre capitaine (sortie 1) : son commentaire retiré, aucun témoin.
  const e = passage([{ body: marque("autre", false, le17(11, 59, 0)), auteur: "autre" }]);
  assert.equal(e.rc, 1, e.r.stdout + e.r.stderr);
  assert.equal(temoinLu(e.d), null, "PR tenue par un autre : aucun témoin");
  // Relecture illisible (3) : son commentaire retiré, aucun témoin.
  const i = depotJouet();
  i.github({ pulls: [{ number: 7, title: "t", base: "develop", head: "x", labels: [] }], pannes: [{ route: "^issues/7/comments" }] });
  const ri = jouerTemoin(i, `prendre_passage 7 && echo rc=0 || echo "rc=$?"`);
  assert.match(ri.stdout, /rc=3/, ri.stdout + ri.stderr);
  assert.equal(temoinLu(i), null, "relecture illisible : aucun témoin");
});

test("finir_passage dont le PATCH échoue : le témoin reste, le démarrage suivant de la boucle réessaie", () => {
  const d = depotJouet();
  d.github({ pulls: [{ number: 7, title: "t", base: "develop", head: "x", labels: [] }] });
  assert.match(jouerTemoin(d, `prendre_passage 7 && echo rc=0`).stdout, /rc=0/);
  // `gh` de remplacement : le PATCH d'un commentaire échoue, le reste passe au faux GitHub.
  const bin = join(d.racine, "bin-panne");
  mkdirSync(bin);
  writeFileSync(join(bin, "gh"), `#!/bin/sh\ncase "$*" in *"-X PATCH"*issues/comments/*) echo "gh: Bad Gateway (HTTP 502)" >&2; exit 1;; esac\nexec "${join(d.racine, "bin", "gh")}" "$@"\n`);
  chmodSync(join(bin, "gh"), 0o755);
  const f = jouerTemoin(d, `PASSAGE_PR=7 PASSAGE_COMMENTAIRE=7001 finir_passage`, { ...d.env, PATH: `${bin}:${d.env.PATH}` });
  assert.equal(f.status, 0, f.stderr);
  assert.match(f.stderr, /commentaire 7001 de #7 non terminé/);
  assert.equal(temoinLu(d), `7001 capitaine-banc ${d.env.PASSAGE_HORLOGE_BANC}`, "PATCH en échec : le témoin reste");
});

// ── `mentions_de_fusion <réf>` (ticket 3 de capitaine-a-jour-et-teste, A-8) : la mention qu'un commit de fusion du
// capitaine porte quand la fusion n'apporte à un fichier gardé par un hook du projet que des lignes sans effet. Le
// contrat se lit sur origin/develop, jamais dans l'arbre de travail ; la fonction sort toujours en 0. ───────────────
const SCHEMA = "prisma/schema.prisma";
const MENTION = "[sans-migration: commentaire seul, apporté par une mise à jour]";
const ENTREE = { fichier: SCHEMA, lignesSansEffet: "^[[:space:]]*(//.*)?$", mention: MENTION };
const BASE_SCHEMA = "model A {\n  id Int\n}\n-- sql\n";
// Sous `set -euo pipefail`, comme passer.sh et sujet.sh qui l'appellent.
const mentions = (d, ref = "origin/develop") =>
  spawnSync("bash", ["-c", `set -euo pipefail; source ${GITHUB}; mentions_de_fusion "$1"`, "_", ref], {
    cwd: d.travail,
    env: d.env,
    encoding: "utf8",
  });
// develop porte le schéma et, sauf `contrat: null`, le contrat ; `feat/pr` en part (HEAD), puis develop reçoit `develop`.
function mentionsJouet(develop, contrat = { fusionsSansEffet: [ENTREE] }, base = BASE_SCHEMA) {
  const d = depotJouet();
  d.ecrire(SCHEMA, base);
  if (contrat !== null) d.ecrire(".claude/chaine.json", JSON.stringify(contrat));
  d.commit("chore: schéma et contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  d.branche("feat/pr", "origin/develop", { "docs/pr.md": "pr\n" });
  d.branche("develop", "origin/develop", develop);
  d.git("switch", "-q", "feat/pr");
  return d;
}
const verdict = (r, stdout, stderr) => {
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout, stdout, r.stderr);
  if (stderr instanceof RegExp) assert.match(r.stderr, stderr);
  else assert.equal(r.stderr, stderr);
};
const REEL = /fusion sans mention : prisma\/schema\.prisma porte un changement réel \(lignes hors de lignesSansEffet\) ; les hooks du projet jugent le commit/;

test("mentions_de_fusion : develop n'apporte qu'un commentaire et une ligne vide au fichier, la mention, sortie 0", () => {
  const d = mentionsJouet({ [SCHEMA]: `// note\n\n${BASE_SCHEMA}` });
  verdict(mentions(d), `${MENTION}\n`, "");
});

test("mentions_de_fusion : develop y apporte un modèle, rien sur la sortie standard, la sortie d'erreur nomme le fichier", () => {
  const d = mentionsJouet({ [SCHEMA]: `${BASE_SCHEMA}// B\nmodel B {\n  id Int\n}\n` });
  verdict(mentions(d), "", REEL);
});

test("mentions_de_fusion : un changement réel suivi de plus de lignes qu'un tube n'en tient reste un changement réel (pipefail)", () => {
  const d = mentionsJouet({ [SCHEMA]: `model X {\n${"// commentaire sans effet\n".repeat(30000)}${BASE_SCHEMA}` });
  verdict(mentions(d), "", REEL);
});

test("mentions_de_fusion : la fusion en conflit sur un autre fichier donne la mention, sortie 0 sous set -euo pipefail", () => {
  const d = depotJouet();
  d.ecrire(SCHEMA, BASE_SCHEMA);
  d.ecrire("docs/f.md", "0\n");
  d.ecrire(".claude/chaine.json", JSON.stringify({ fusionsSansEffet: [ENTREE] }));
  d.commit("chore: schéma, contrat et f");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  d.branche("feat/pr", "origin/develop", { "docs/f.md": "pr\n" });
  d.branche("develop", "origin/develop", { "docs/f.md": "develop\n", [SCHEMA]: `// note\n${BASE_SCHEMA}` });
  d.git("switch", "-q", "feat/pr");
  verdict(mentions(d), `${MENTION}\n`, "");
});

test("mentions_de_fusion : develop ne touche pas le fichier, rien, en silence", () => {
  const d = mentionsJouet({ "docs/x.md": "x\n" });
  verdict(mentions(d), "", "");
});

test("mentions_de_fusion : contrat sans la clé, ou absent, rien, en silence", () => {
  for (const contrat of [{ migrations: "prisma/migrations/" }, null]) {
    const d = mentionsJouet({ [SCHEMA]: `// note\n${BASE_SCHEMA}` }, contrat);
    verdict(mentions(d), "", "");
  }
});

test("mentions_de_fusion : une ligne retirée qui commence par « -- » ou ajoutée qui commence par « ++ » est un changement réel (l'en-tête du diff se coupe par sa position)", () => {
  for (const schema of [`// note\nmodel A {\n  id Int\n}\n`, `// note\n${BASE_SCHEMA}++ x\n`]) {
    const d = mentionsJouet({ [SCHEMA]: schema });
    verdict(mentions(d), "", REEL);
  }
});

test("mentions_de_fusion : une ligne qui ne correspond à l'expression qu'en partie est un changement réel (ligne entière, grep -xE)", () => {
  // Expression sans ancre : « model B { // x » y correspond en partie, jamais en entier.
  const d = mentionsJouet(
    { [SCHEMA]: `// note\n${BASE_SCHEMA}model B { // x\n}\n` },
    { fusionsSansEffet: [{ ...ENTREE, lignesSansEffet: "[[:space:]]*//.*|}" }] },
  );
  verdict(mentions(d), "", REEL);
  // La même expression, sur un commentaire seul : la mention.
  const c = mentionsJouet({ [SCHEMA]: `// note\n${BASE_SCHEMA}` }, { fusionsSansEffet: [{ ...ENTREE, lignesSansEffet: "[[:space:]]*//.*|}" }] });
  verdict(mentions(c), `${MENTION}\n`, "");
});

test("mentions_de_fusion : fin de ligne CRLF et dernière ligne sans fin de ligne, lues comme les autres lignes", () => {
  // Fichier en CRLF : un commentaire et une ligne vide en \r\n sont sans effet ; un modèle en \r\n reste un changement réel.
  const crlf = (t) => t.replace(/\n/g, "\r\n");
  verdict(mentions(mentionsJouet({ [SCHEMA]: crlf(`// note\n\n${BASE_SCHEMA}`) }, undefined, crlf(BASE_SCHEMA))), `${MENTION}\n`, "");
  verdict(mentions(mentionsJouet({ [SCHEMA]: crlf(`${BASE_SCHEMA}model B {\n}\n`) }, undefined, crlf(BASE_SCHEMA))), "", REEL);
  // Dernière ligne sans fin de ligne : la ligne « \\ No newline at end of file » du diff n'est pas un changement.
  const sansFin = "model A {\n  id Int\n}";
  verdict(mentions(mentionsJouet({ [SCHEMA]: `// note\n${sansFin}` }, undefined, sansFin)), `${MENTION}\n`, "");
  // La dernière ligne qui reçoit sa fin de ligne change (« } » retirée puis ajoutée) : changement réel, jamais une mention.
  verdict(mentions(mentionsJouet({ [SCHEMA]: `${sansFin}\n// note\n` }, undefined, sansFin)), "", REEL);
});

test("mentions_de_fusion : une entrée mal formée ne donne aucune mention, son motif sur la sortie d'erreur", () => {
  const casDe = [
    [{ ...ENTREE, lignesSansEffet: "(" }, /expression refusée par grep -E/],
    [{ ...ENTREE, lignesSansEffet: "a\nb" }, /lignesSansEffet sur plusieurs lignes/],
    [{ ...ENTREE, mention: "[sans-migration: a]\n[b]" }, /mention sur plusieurs lignes/],
    [{ ...ENTREE, mention: "Sujet: sujet/x" }, /mention qui commence par « Sujet: »/],
    [{ ...ENTREE, mention: "Merge pull request #1" }, /mention qui commence par « Merge pull request »/],
    [{ ...ENTREE, mention: "# x" }, /mention qui commence par « # »/],
    [{ ...ENTREE, mention: "" }, /mention manquante, vide ou non textuelle/],
    [{ fichier: SCHEMA, mention: MENTION }, /lignesSansEffet manquante, vide ou non textuelle/],
    [{ ...ENTREE, fichier: 3 }, /fichier manquant, vide ou non textuel/],
    ["prisma/schema.prisma", /entrée qui n'est pas un objet/],
  ];
  for (const [entree, motif] of casDe) {
    const d = mentionsJouet({ [SCHEMA]: `// note\n${BASE_SCHEMA}` }, { fusionsSansEffet: [entree] });
    const r = mentions(d);
    verdict(r, "", motif);
    assert.match(r.stderr, /^fusionsSansEffet\[0\] ignorée : /, JSON.stringify(entree));
  }
  const d = mentionsJouet({ [SCHEMA]: `// note\n${BASE_SCHEMA}` }, { fusionsSansEffet: ENTREE });
  verdict(mentions(d), "", /fusionsSansEffet n'est pas une liste/);
});

test("mentions_de_fusion : un fichier à caractère de motif est lu comme un chemin littéral, rien", () => {
  const d = mentionsJouet({ [SCHEMA]: `// note\n${BASE_SCHEMA}` }, { fusionsSansEffet: [{ ...ENTREE, fichier: "prisma/*.prisma" }] });
  verdict(mentions(d), "", "");
});

test("mentions_de_fusion : le contrat de l'arbre de travail ne compte pas, seul celui d'origin/develop", () => {
  const d = mentionsJouet({ [SCHEMA]: `// note\n${BASE_SCHEMA}` }, null);
  // La PR s'accorde la mention : son contrat porte l'entrée, origin/develop n'en a aucun.
  d.ecrire(".claude/chaine.json", JSON.stringify({ fusionsSansEffet: [ENTREE] }));
  d.commit("chore: contrat de la PR");
  verdict(mentions(d), "", "");
});

// `arbre_documentaire <testé> <squash>` (ascendance documentaire, skill `fusionner`) : le contrôle 12 vérifie, fichier par
// fichier, l'arbre testé plus le seul delta documentaire du premier parent du squash. Les squash forgés ici sont ceux
// qu'un GitHub fautif ou une fusion concurrente rendraient.
test("arbre_documentaire : l'arbre testé plus la carte du sujet passe ; un écart hors du delta, une carte qui n'est pas celle du sujet ou absente, sort en 1", () => {
  const d = depotJouet();
  d.ecrire(".claude/chaine.json", JSON.stringify({ ascendanceDocumentaire: { chemins: ["docs/**/*.map.md"] } }));
  d.ecrire("docs/c.map.md", "carte\n");
  d.commit("chore: contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  const teste = d.branche("feat/pr", "origin/develop", { "docs/x.md": "x\n" });
  const sujet = d.branche("sujet/lot", "origin/develop", { "docs/c.map.md": "carte 2\n" });
  const forger = (fichiers) => {
    d.git("switch", "-q", "--detach", teste);
    for (const [f, c] of Object.entries(fichiers)) d.ecrire(f, c);
    d.git("add", "-A");
    const arbre = d.git("write-tree");
    d.git("reset", "-q", "--hard", teste);
    return d.git("commit-tree", arbre, "-p", sujet, "-m", "squash");
  };
  const jouer = (squash) => fonction(d, 'arbre_documentaire "$1" "$2"', teste, squash);
  let r = jouer(forger({ "docs/c.map.md": "carte 2\n" }));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stdout, "docs/c.map.md\n");
  r = jouer(forger({ "docs/c.map.md": "carte 2\n", "apps/a.ts": "1\n" }));
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /^arbre du squash ≠ combinaison du testé et du sujet \([0-9a-f]+\)\n$/);
  r = jouer(forger({ "docs/c.map.md": "carte forgée\n" }));
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /^arbre du squash ≠ combinaison du testé et du sujet/);
  r = jouer(forger({}));
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /^arbre du squash ≠ combinaison du testé et du sujet/);
});

test("delta_documentaire : désactivée sans contrat ni clé ; illisible sur une réf absente ; le delta en sortie, sur deux lignes", () => {
  const d = depotJouet();
  d.git("fetch", "-q", "origin");
  const jouer = (a, b) => fonction(d, 'delta_documentaire "$1" "$2"', a, b);
  assert.equal(jouer("origin/develop", "origin/develop").stdout, "désactivée\n");
  d.ecrire(".claude/chaine.json", JSON.stringify({ ascendanceDocumentaire: { chemins: ["docs/"] } }));
  d.commit("chore: contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  const teste = d.branche("feat/pr", "origin/develop", { "apps/a.ts": "1\n" });
  const cible = d.branche("sujet/lot", "origin/develop", { "docs/a b.md": "1\n", "docs/z.md": "2\n" });
  const r = jouer(teste, cible);
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "documentaire\ndocs/a b.md\ndocs/z.md\n");
  assert.match(jouer(teste, "origin/absente").stdout, /^illisible : « .* » ou « origin\/absente » introuvable\n$/);
});

// Les cas de bord du classement, sur un jouet : `teste` part de develop, `cible` y apporte `fichiers` (null : supprimé ;
// { lien } : lien symbolique ; { exec } : exécutable).
function deltaJouet(reglage, fichiers, avant) {
  const d = depotJouet();
  d.ecrire(".claude/chaine.json", typeof reglage === "string" ? reglage : JSON.stringify({ ascendanceDocumentaire: reglage }));
  d.ecrire("docs/vieux.md", "vieux\n");
  avant?.(d);
  d.commit("chore: contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  const teste = d.branche("feat/pr", "origin/develop", { "apps/a.ts": "1\n" });
  d.git("switch", "-q", "-C", "sujet/lot", "origin/develop");
  for (const [f, c] of Object.entries(fichiers)) {
    if (c === null) d.git("rm", "-q", f);
    else if (c.exec) { d.ecrire(f, c.exec); chmodSync(join(d.travail, f), 0o755); }
    else d.ecrire(f, c);
  }
  d.commit("docs: delta");
  d.git("push", "-q", "origin", "HEAD:refs/heads/sujet/lot");
  d.git("fetch", "-q", "origin");
  return { d, jouer: () => fonction(d, 'delta_documentaire "$1" origin/sujet/lot', teste).stdout };
}

test("jouer_dans_worktree : le node_modules du dossier que nomme `paquet.dossier` est lié dans le worktree ; un nom refusé ne lie rien", () => {
  for (const [contrat, lie] of [[{ paquet: { dossier: "outils" } }, "oui"], [{ paquet: { dossier: "../outils" } }, "non"], [{ paquet: "outils" }, "non"], [{}, "non"]]) {
    const d = depotJouet();
    d.ecrire(".claude/chaine.json", JSON.stringify(contrat));
    d.ecrire("outils/package.json", "{}\n");
    d.commit("chore: outils");
    d.ecrire("outils/node_modules/temoin", "");
    const r = fonction(d, 'jouer_dans_worktree "$1" "$2"', "HEAD", "[ -e outils/node_modules/temoin ] && echo oui || echo non");
    assert.equal(r.stdout.trim(), lie, JSON.stringify(contrat) + r.stderr);
    assert.ok(existsSync(join(d.travail, "outils/node_modules/temoin")), "le dossier du dépôt reste entier");
  }
});

test("delta_documentaire : une suppression est documentaire ; un exécutable, un chemin à guillemet, un exclus (même sans chemins) ne le sont pas", () => {
  assert.equal(deltaJouet({ chemins: ["docs/"] }, { "docs/vieux.md": null }).jouer(), "documentaire\ndocs/vieux.md\n");
  assert.match(deltaJouet({ chemins: ["docs/"] }, { "docs/x.sh": { exec: "echo\n" } }).jouer(), /^non : docs\/x\.sh n'est pas un fichier ordinaire\n$/);
  assert.match(deltaJouet({ chemins: ["docs/"] }, { 'docs/a"b.md': "1\n" }).jouer(), /^non : "docs\/a\\"b\.md" : chemin à caractère de contrôle, guillemet ou barre oblique inverse\n$/);
  assert.match(deltaJouet({ commande: "cat >/dev/null", exclus: ["docs/prive/"] }, { "docs/prive/x.md": "1\n" }).jouer(), /^non : docs\/prive\/x\.md n'est pas un chemin documentaire\n$/);
  assert.equal(deltaJouet("{ pas du json", { "docs/x.md": "1\n" }).jouer(), "illisible : .claude/chaine.json d'origin/develop n'est pas du JSON\n");
});

test("delta_documentaire : la commande se joue sur origin/develop, jamais sur l'arbre du capitaine (qui peut porter la branche d'une PR)", () => {
  const { d, jouer } = deltaJouet({ chemins: ["docs/"], commande: "node scripts/doc.mjs" }, { "docs/x.md": "1\n" }, (d) =>
    d.ecrire("scripts/doc.mjs", "process.exit(1);\n"),
  );
  // L'arbre de travail porte une version qui accepterait tout : elle n'est pas lue.
  d.ecrire("scripts/doc.mjs", "process.exit(0);\n");
  assert.equal(jouer(), "non : la commande du projet refuse le delta\n");
  assert.equal(d.git("worktree", "list").split("\n").length, 1, "le worktree de la commande est retiré");
});

// ── Pages (ticket 4 de « définitions d'agents ») : `--paginate` lit `page=1, 2, …` avec le `per_page` de la route, jamais
// `gh api --paginate`, dont le proxy des sessions cloud refuse les liens ; le faux le refuse comme lui. ─────────────────
test("lire_github --paginate lit page par page jusqu'à une page plus courte, check-runs compris ; une page illisible fait tout échouer ; plafond de 50 pages", () => {
  const d = depotJouet();
  const pulls = [1, 2, 3, 4, 5].map((n) => ({ number: n, title: `t${n}`, head: `x${n}`, base: "develop", labels: [], commentaires: n === 1 ? ["a", "b", "c", "d"] : [] }));
  const sha = "b".repeat(40);
  d.github({ pulls, checks: { [sha]: { un: "SUCCESS", deux: "FAILURE", trois: "SUCCESS" } } });
  const pages = (r) => r.stdout.trim().split("\n").map((l) => JSON.parse(l));
  const lu = fonction(d, 'lire_github "$1" --paginate', "repos/{owner}/{repo}/pulls?state=open&per_page=2");
  assert.equal(lu.status, 0, lu.stderr);
  assert.deepEqual(pages(lu).map((p) => p.map((x) => x.number)), [[5, 4], [3, 2], [1]], "trois pages, l'une après l'autre");
  // Une page vide finale (après une page pleine) ne s'écrit pas.
  const com = fonction(d, 'lire_github "$1" --paginate', "repos/{owner}/{repo}/issues/1/comments?per_page=2");
  assert.equal(com.status, 0, com.stderr);
  assert.deepEqual(pages(com).map((p) => p.map((c) => c.body)), [["a", "b"], ["c", "d"]]);
  // La page 1 vide s'écrit : une liste vide reste une réponse.
  const vide = fonction(d, 'lire_github "$1" --paginate', "repos/{owner}/{repo}/issues/2/comments?per_page=100");
  assert.equal(vide.status, 0, vide.stderr);
  assert.equal(vide.stdout, "[]\n");
  // Sans per_page dans la route : 100.
  const defaut = fonction(d, 'lire_github "$1" --paginate', "repos/{owner}/{repo}/issues/1/comments");
  assert.equal(defaut.status, 0, defaut.stderr);
  assert.equal(pages(defaut)[0].length, 4);
  // Check-runs : la page est un objet, sa longueur celle de `.check_runs`.
  const runs = fonction(d, 'lire_github "$1" --paginate', `repos/{owner}/{repo}/commits/${sha}/check-runs?per_page=2`);
  assert.equal(runs.status, 0, runs.stderr);
  assert.deepEqual(pages(runs).map((p) => p.check_runs.map((r) => r.name)), [["un", "deux"], ["trois"]]);
  // Une page en panne, une page d'erreur ou une page illisible après une page lue : toute la lecture échoue.
  for (const panne of [
    { erreur: "gh: Bad Gateway (HTTP 502)", code: 1 },
    { sortie: '{"message":"Server Error"}', code: 0, erreur: "" },
    { sortie: "<html>", code: 0, erreur: "" },
    { sortie: '{"x":1}', code: 0, erreur: "" },
  ]) {
    d.github({ pannes: [{ route: "^pulls\\?.*[?&]page=2$", ...panne }] });
    const r = fonction(d, 'lire_github "$1" --paginate', "repos/{owner}/{repo}/pulls?state=open&per_page=2");
    assert.equal(r.status, 5, `${JSON.stringify(panne)} : ${r.stdout}${r.stderr}`);
    assert.equal(r.stdout, "", JSON.stringify(panne));
    assert.match(r.stderr, /GitHub illisible \(repos\/\{owner\}\/\{repo\}\/pulls\?state=open&per_page=2\) : /);
  }
  // Plafond : une 50e page pleine est un refus, jamais une lecture tronquée.
  const sans_fin = spawnSync("bash", ["-c", `source ${GITHUB}; gh() { echo '[1]'; }; lire_github "$1" --paginate`, "_", "repos/{owner}/{repo}/pulls?per_page=1"], { cwd: d.travail, env: d.env, encoding: "utf8" });
  assert.equal(sans_fin.status, 5, sans_fin.stderr);
  assert.equal(sans_fin.stdout, "");
  assert.match(sans_fin.stderr, /plus de 50 pages/);
  const cinquante = spawnSync("bash", ["-c", `source ${GITHUB}; gh() { case "$2" in *page=50) echo '[]' ;; *) echo '[1]' ;; esac; }; lire_github "$1" --paginate`, "_", "repos/{owner}/{repo}/pulls?per_page=1"], { cwd: d.travail, env: d.env, encoding: "utf8" });
  assert.equal(cinquante.status, 0, cinquante.stderr);
  assert.equal(cinquante.stdout.trim().split("\n").length, 49, "49 pages pleines, la 50e vide : lue, non écrite");
});

// `regime_de_la_pr` importe `revue-exigee.mjs` sans le lancer en commande : il ne lit pas l'entrée standard.
const contratDeRegime = (relecture) => {
  const d = depotJouet();
  d.ecrire(".claude/chaine.json", JSON.stringify({ relecture }));
  d.commit("chore: contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  return d;
};
const DELAI_MS = 30_000;
// L'entrée standard est un tube ouvert que le test n'écrit ni ne ferme : un lecteur y attend jusqu'au délai.
const entreeMuette = (d, commande) =>
  new Promise((resoudre) => {
    const enfant = spawn("bash", ["-c", commande], { cwd: d.travail, env: d.env, detached: true });
    let stdout = "";
    let stderr = "";
    enfant.stdout.on("data", (x) => (stdout += x));
    enfant.stderr.on("data", (x) => (stderr += x));
    const minuterie = setTimeout(() => process.kill(-enfant.pid, "SIGKILL"), DELAI_MS);
    enfant.on("close", (status, signal) => {
      clearTimeout(minuterie);
      resoudre({ status, signal, stdout, stderr });
    });
  });
const DEPUIS = { depuis: "2026-11-17T09:00:00Z" };

test("regime_de_la_pr finit avec une entrée standard ouverte et muette, en régime 7 puis en régime 8", async () => {
  const d = contratDeRegime(DEPUIS);
  for (const [ouverte, regime] of [["2026-11-16T09:00:00Z", "7"], ["2026-11-18T09:00:00Z", "8"]]) {
    const r = await entreeMuette(d, `source ${GITHUB}; regime_de_la_pr develop ${ouverte}`);
    assert.equal(r.signal, null, `attente sans fin sur l'entrée standard (régime ${regime})`);
    assert.equal(r.status, 0, r.stderr);
    assert.equal(r.stdout, `${regime}\n`);
  }
});

test("regime_de_la_pr ne consomme aucune ligne de la boucle `while read` qui l'appelle", () => {
  const d = contratDeRegime(DEPUIS);
  const boucle = `source ${GITHUB}; printf 'a\\nb\\nc\\n' | while read -r l; do regime_de_la_pr develop 2026-11-18T09:00:00Z >/dev/null; echo "$l"; done`;
  const r = spawnSync("bash", ["-c", boucle], { cwd: d.travail, env: d.env, encoding: "utf8" });
  assert.equal(r.stdout, "a\nb\nc\n", r.stderr);
});

test("regime_de_la_pr rend `illisible` sur une clé `relecture` mal formée", () => {
  const d = contratDeRegime("oui");
  const r = spawnSync("bash", ["-c", `source ${GITHUB}; regime_de_la_pr develop 2026-11-18T09:00:00Z`], { cwd: d.travail, env: d.env, encoding: "utf8", input: "" });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.stdout, "illisible\n");
});

// ——— Ticket 4 de defauts-capitaine-precontrole : `discussions_ouvertes` ————————————————————————————————————————
const OUVERTE = [{ path: "docs/a.md", line: 12 }];
const discussions = (etat, liste = OUVERTE) => {
  const d = avecPr();
  d.github({ pulls: [{ ...d.etat().pulls[0], discussions: liste }], ...etat });
  const r = fonction(d, 'discussions_ouvertes "$1" "$2"', "1", "develop");
  const lues = d.lectures().filter((l) => l.chemin.includes("review_threads") || l.chemin === "graphql");
  return { ...r, lues, routes: lues.map((l) => l.chemin) };
};
const ROUTE_CCR = "pulls/1/ccr/review_threads";
const REGLES = "^rules/branches/develop";
const PROTECTION = "^branches/develop/protection$";
const par = (enabled) => ({ required_conversation_resolution: { enabled } });
const EXIGEE = { resolutionExigee: ["develop"], protections: { develop: null } };
for (const [cas, etat, attendu] of [
  ["exigée par un ruleset", EXIGEE, "oui"],
  ["exigée par l'ancienne protection", { protections: { develop: par(true) } }, "oui"],
  ["aucune des deux sources ne l'exige", { protections: { develop: par(false) } }, "non"],
  ["une protection qui n'en parle pas", { protections: { develop: { url: "x" } } }, "non"],
  ["« Branch not protected »", { protections: { develop: null } }, "non"],
  ["un autre 404 de la protection", { pannes: [{ route: PROTECTION, erreur: "gh: Not Found (HTTP 404)" }] }, "illisible"],
  ["le ruleset n'exige pas, la protection illisible (403)", {}, "illisible"],
  ["la protection n'exige pas, le ruleset illisible", { protections: { develop: null }, pannes: [{ route: REGLES }] }, "illisible"],
  ["le ruleset d'une forme inattendue", { protections: { develop: null }, pannes: [{ route: REGLES, sortie: '[{"type":"pull_request","parameters":{}}]', erreur: "", code: 0 }] }, "illisible"],
  ["le ruleset exige, la protection illisible", { resolutionExigee: ["develop"] }, "oui"],
  ["la protection exige, le ruleset illisible", { protections: { develop: par(true) }, pannes: [{ route: REGLES }] }, "oui"],
])
  test(`discussions_ouvertes, la règle : ${cas} → ${attendu}`, () => {
    const r = discussions(etat);
    if (attendu === "non") return assert.deepEqual([r.status, r.stdout, r.routes], [0, "", []], r.stderr);
    assert.equal(r.status, 4, r.stderr);
    assert.match(r.stdout, attendu === "oui" ? /\(docs\/a\.md:12\) ; develop les exige résolues avant la fusion : / : /\(docs\/a\.md:12\) ; la règle de develop sur les discussions n'a pas pu être lue, et compte comme exigée : /);
    assert.equal(r.stdout.trim().split("\n").length, 1, "une seule ligne de motif");
  });

test("discussions_ouvertes : la route de la session cloud se lit en un seul appel, sans page", () => {
  const r = discussions(EXIGEE, Array.from({ length: 150 }, () => ({ path: "docs/a.md", resolved: true })));
  assert.equal(r.status, 4, r.stderr);
  assert.deepEqual(r.routes, [ROUTE_CCR]);
});

test("discussions_ouvertes : la route de la session cloud absente (404), GraphQL prend le relais, sur deux pages ; il ne tronque rien", () => {
  const resolues = Array.from({ length: 100 }, () => ({ path: "docs/a.md", line: 1, resolved: true }));
  const r = discussions({ ...EXIGEE, sansRouteCcr: true }, [...resolues, { path: "docs/b.md", line: 8 }]);
  assert.equal(r.status, 4, r.stderr);
  assert.match(r.stdout, /^1 discussion\(s\) de revue non résolue\(s\) \(docs\/b\.md:8\) /);
  assert.deepEqual(r.routes, [ROUTE_CCR, "graphql", "graphql"]);
  assert.deepEqual(r.lues.slice(1).map((l) => l.champs.curseur), ["null", "100"]);
  const vert = discussions({ ...EXIGEE, sansRouteCcr: true }, [...resolues, { path: "docs/b.md", resolved: true }]);
  assert.deepEqual([vert.status, vert.stdout], [0, ""], vert.stderr);
});

test("discussions_ouvertes : cette route en erreur autre que 404, ou d'une forme inattendue : sortie 5, GraphQL n'est pas appelé", () => {
  for (const reponse of [
    { erreur: "gh: Resource not accessible by integration (HTTP 403)" },
    { erreur: "gh: Bad Gateway (HTTP 502)" },
    { sortie: '{"threads":[]}', erreur: "", code: 0 },
    { sortie: '[{"path":"docs/a.md"}]', erreur: "", code: 0 },
  ]) {
    const r = discussions({ ...EXIGEE, pannes: [{ route: "review_threads$", ...reponse }] });
    assert.deepEqual([r.status, r.stdout], [5, ""], JSON.stringify(reponse));
    assert.match(r.stderr, /GitHub illisible \(/);
    assert.deepEqual(r.routes, [ROUTE_CCR]);
  }
});

test("discussions_ouvertes : route absente, puis GraphQL en panne, en erreur dans son corps, ou au curseur qui n'avance pas : sortie 5, aucun motif", () => {
  const fils = (pageInfo) => JSON.stringify({ data: { repository: { pullRequest: { reviewThreads: { nodes: [], pageInfo } } } } });
  for (const reponse of [
    {},
    { erreur: "gh: GitHub GraphQL is not available (HTTP 403)" },
    { sortie: '{"data":{"repository":{"pullRequest":null}},"errors":[{"message":"x"}]}', erreur: "", code: 0 },
    { sortie: fils({ hasNextPage: true, endCursor: null }), erreur: "", code: 0 },
    { sortie: fils({ hasNextPage: true, endCursor: "A" }), erreur: "", code: 0, fois: 9 },
  ]) {
    const r = discussions({ ...EXIGEE, sansRouteCcr: true, pannes: [{ route: "^graphql$", ...reponse }] });
    assert.deepEqual([r.status, r.stdout], [5, ""], JSON.stringify(reponse));
    assert.match(r.stderr, /GitHub illisible \(graphql\)/);
  }
});

test("lire_github : un champ de requête n'est permis que sur la route graphql ; ailleurs il ferait une écriture", () => {
  const d = avecPr();
  const r = fonction(d, 'lire_github "$1" -f state=closed', PR1);
  assert.deepEqual([r.status, r.stdout], [64, ""]);
  assert.deepEqual(d.lectures(), [], "aucun appel");
});
