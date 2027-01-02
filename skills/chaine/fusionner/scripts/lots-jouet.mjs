// Le jouet que partagent les bancs des lots (`lots.test.mjs`, `lots-reprise.test.mjs`, `lots-contenu.test.mjs`) : le dépôt
// jouet en régime 8 avec la clé `lots` (`monter`), l'horloge simulée que chaque faux `sleep` avance (`poserHorloge`), le
// lancement de `lot.sh` et la lecture de ce que le faux GitHub a reçu.
import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { chmodSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
const { depotJouet, script: scriptDe } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url)) ? "./depot-jouet.mjs" : "../../sujet/scripts/depot-jouet.mjs"
);
const { ecrireDistribution } = await import(pathToFileURL(scriptDe("fusionner", "decision-relecteur.mjs")).href);
const { ecrireVerdict } = await import(pathToFileURL(scriptDe("fusionner", "verdict.mjs")).href);

export const LOT = scriptDe("fusionner", "lot.sh");
const CALCULS = [
  ["fusionner", "decision-relecteur.mjs"],
  ["fusionner", "verdict.mjs"],
  ["fusionner", "double-relecture.mjs"],
  ["fusionner", "meme-contenu.sh"],
  ["revue-adversariale", "chemins-sensibles.mjs"],
];
export const CONTRAT = { cheminsSensibles: ["scripts/agent/**"], migrations: "db/migrations/", relecture: { depuis: "2026-11-17T09:00:00Z" }, lots: { taille: 3 } };
export const valide = (sha) => [
  ecrireDistribution({ tour: 1, sommet: sha, sessions: ["session_rel1"] }),
  `${ecrireVerdict({ sommet: sha, tour: 1, verdict: "validé", bloquants: 0, session: "session_rel1", securite: null })}\n\n- constats`,
];
export const refuse = (sha) => `${ecrireVerdict({ sommet: sha, tour: 1, verdict: "refusé", bloquants: 1, session: "session_rel1", securite: null })}\n\n- constats`;
export const dernier = (r) => r.stdout.trim().split("\n").at(-1);
export const fusions = (d) => d.journal().filter((e) => e.methode === "PUT" && /\/merge$/.test(e.route));
export const sortie = (r) => r.stdout + r.stderr;

// L'horloge simulée : `date` rend l'heure du poste plus un décalage, que chaque faux `sleep` avance de sa durée et de
// `d.lenteur(s)`, le temps que prend tout le reste entre deux pauses. `d.pauses()` : les durées reçues ;
// `d.aLaPause(k, corps)` : ce que joue la k-ième pause (sh).
export function poserHorloge(d) {
  const f = (nom) => join(d.racine, nom);
  const outil = (nom, corps) => {
    writeFileSync(join(d.racine, "bin", nom), `#!/bin/sh\n${corps}\n`);
    chmodSync(join(d.racine, "bin", nom), 0o755);
  };
  for (const [nom, v] of [["decalage", "0"], ["lenteur", "0"], ["pauses", ""], ["crochet", ""]]) writeFileSync(f(nom), v);
  outil("date", `s=$(( $(/bin/date +%s) + $(cat "${f("decalage")}") ))\nif /bin/date -d @0 >/dev/null 2>&1; then exec /bin/date -d "@$s" "$@"; else exec /bin/date -r "$s" "$@"; fi`);
  outil("sleep", `echo "$1" >> "${f("pauses")}"\necho $(( $(cat "${f("decalage")}") + $1 + $(cat "${f("lenteur")}") )) > "${f("decalage")}.n"\nmv "${f("decalage")}.n" "${f("decalage")}"\nk=$(grep -c . "${f("pauses")}")\n. "${f("crochet")}"`);
  Object.assign(d, {
    outil,
    lenteur: (s) => writeFileSync(f("lenteur"), String(s)),
    avancer: (s) => writeFileSync(f("decalage"), String(Number(readFileSync(f("decalage"), "utf8")) + s)),
    heure: () => Math.floor(Date.now() / 1000) + Number(readFileSync(f("decalage"), "utf8")),
    pauses: () => readFileSync(f("pauses"), "utf8").split("\n").filter(Boolean).map(Number),
    oublierLesPauses: () => writeFileSync(f("pauses"), ""),
    aLaPause: (k, corps) => writeFileSync(f("crochet"), k ? `if [ "$k" = ${k} ]; then ${corps}\nfi\n` : ""),
  });
}
// Du code node joué par un crochet sur l'état du faux GitHub, `e`.
export const surLEtat = (d, code) => {
  const f = join(d.racine, "faux-gh", "etat.json");
  return `node -e ${JSON.stringify(`const fs=require('fs');const e=JSON.parse(fs.readFileSync('${f}','utf8'));${code};fs.writeFileSync('${f}',JSON.stringify(e))`)}`;
};

// Le jouet, son contrat sur develop, et une PR par entrée { n, tete, fichiers, fil? } partie de develop, verdict validé.
// `prealable(d)` : ce que develop porte de plus, écrit avant le départ des PR. Un fichier à `null` est supprimé par la PR.
export function monter(prs, contrat = CONTRAT, autres = {}, prealable = () => {}) {
  const d = depotJouet();
  poserHorloge(d);
  d.publierChaine();
  // Les calculs du régime 8, que la boucle copie d'origin/develop avec le reste de la chaîne.
  for (const [skill, nom] of CALCULS) d.ecrire(`scripts/chaine/${nom}`, readFileSync(scriptDe(skill, nom), "utf8"));
  d.ecrire(".claude/chaine.json", `${JSON.stringify(contrat, null, 2)}\n`);
  prealable(d);
  d.commit("chore: contrat");
  d.git("push", "-q", "origin", "HEAD:develop");
  d.git("fetch", "-q", "origin");
  const pulls = [];
  const shas = {};
  for (const { n, tete, fichiers, fil = valide, titre = `docs(${tete}): ${tete}`, plus = {} } of prs) {
    let sha = d.branche(tete, "origin/develop", Object.fromEntries(Object.entries(fichiers).filter(([, v]) => v !== null)));
    const retires = Object.keys(fichiers).filter((f) => fichiers[f] === null);
    if (retires.length) {
      d.git("rm", "-q", ...retires);
      d.git("commit", "-q", "-m", `feat: ${tete}, retrait`);
      d.git("push", "-q", "origin", `HEAD:refs/heads/${tete}`);
      d.git("fetch", "-q", "origin");
      sha = d.git("rev-parse", "HEAD");
    }
    shas[n] = sha;
    pulls.push({ number: n, title: titre, head: tete, base: "develop", labels: ["à-fusionner"], commentaires: fil(sha), ...plus });
  }
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ exiges: ["qualite"], checks: { "*": { qualite: "SUCCESS" } }, pulls, ...autres });
  return { d, shas };
}
export const trois = [
  { n: 30, tete: "feat/a", fichiers: { "docs/a.md": "a\n" } },
  { n: 31, tete: "feat/b", fichiers: { "docs/b.md": "b\n" } },
  { n: 32, tete: "feat/c", fichiers: { "docs/c.md": "c\n" } },
];
export const lot = (d, ...n) => d.lancer(LOT, ...n.map(String));
export const pull = (d, n) => d.etat().pulls.find((p) => p.number === n);
export const suspectes = (d) => {
  const f = join(d.travail, ".git", "lot-suspects");
  return existsSync(f) ? readFileSync(f, "utf8") : null;
};

// Lance un script dans son propre groupe de processus : un crochet qui joue `kill -TERM 0` signale tout le passage,
// comme `boucle.sh --arreter`.
export const lancerEnGroupe = (d, args, { cwd = d.travail, env = {} } = {}) =>
  new Promise((finir) => {
    const p = spawn("bash", args.map(String), { cwd, env: { ...d.env, ...env }, detached: true, stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    p.stdout.on("data", (x) => (stdout += x));
    p.stderr.on("data", (x) => (stderr += x));
    p.on("close", (status, signal) => finir({ status, signal, stdout, stderr }));
  });
export const reprendre = (d, options) => lancerEnGroupe(d, [LOT, "--reprendre"], options);
export const verrousVivants = (d, n) =>
  (pull(d, n).commentaires ?? []).filter((c, i) => !(pull(d, n).supprimes ?? []).includes(i))
    .map((c) => c.body ?? c).filter((c) => c.includes("<!-- capitaine:passage") && !c.includes("<!-- capitaine:fin -->"));
export const distante = (d, branche) => execFileSync("git", ["--git-dir", d.origine, "for-each-ref", "--format=%(objectname)", `refs/heads/${branche}`], { encoding: "utf8" }).trim();
export const lots = (d) => d.etat().pulls.filter((p) => p.head.startsWith("lot/"));
export const ouvert = (d, n = 32) => {
  assert.notEqual(pull(d, n).state, "closed", `lot #${n} ouvert`);
  assert.ok(distante(d, pull(d, n).head), "sa branche est là");
};
export const propre = (d) => {
  assert.equal(d.git("status", "--porcelain"), "");
  assert.equal(d.git("rev-parse", "HEAD"), d.git("rev-parse", "origin/develop"));
  assert.equal(d.git("for-each-ref", "refs/heads/capitaine/"), "", "aucune branche locale de lot");
};
export const verte = { "*": { qualite: "SUCCESS" } };
export const enCours = { "*": { qualite: "IN_PROGRESS" } };
export function pousserEtat(d, n, plus) {
  d.github({ pulls: d.etat().pulls.map((p) => (p.number === n ? { ...p, ...plus } : p)) });
}
