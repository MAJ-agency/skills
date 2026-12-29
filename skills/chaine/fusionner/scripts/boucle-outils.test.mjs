// `boucle.sh` joue les scripts de la chaîne tels qu'ils sont sur origin/develop, à chaque tour :
// un correctif fusionné pendant la boucle est vu au tour suivant, jamais la copie faite au
// lancement ni celle du worktree. Dépôt jouet : le develop du jouet porte des scripts
// de remplacement (`scripts/chaine/`), la vraie `boucle.sh` joue dessus.
import { test } from "node:test";
import { spawn, spawnSync } from "node:child_process";
import assert from "node:assert/strict";
import { chmodSync, existsSync, mkdirSync, readFileSync, symlinkSync, writeFileSync } from "node:fs";
import { join } from "node:path";
const { depotJouet, outilsDeMacos, script: scriptDe, GRAMMAIRE } = await import(
  existsSync(new URL("./depot-jouet.mjs", import.meta.url))
    ? "./depot-jouet.mjs"
    : "../../sujet/scripts/depot-jouet.mjs"
);

const BOUCLE = scriptDe("fusionner", "boucle.sh");
const CHAINE = "scripts/chaine";

// Scripts de remplacement : `file.sh` annonce une PR prête tant que `passer.sh` n'a pas tourné
// autant de fois que sa version l'exige ; `passer.sh` se note dans la trace.
const fileSh = (version, fois) => `#!/usr/bin/env bash
[ "$1" = --rouges ] && exit 0
n=$(grep -c '^passer' "$TRACE" 2>/dev/null)
[ "\${n:-0}" -lt ${fois} ] && printf '4${version}\\tprête\\n'
exit 0
`;
const passerSh = (version, suite = "") => `#!/usr/bin/env bash
echo "passer v${version}" >> "$TRACE"
${suite}
exit 0
`;

function jouet(extraEnv = {}) {
  const d = depotJouet();
  const trace = join(d.racine, "trace.log");
  d.env.TRACE = trace;
  Object.assign(d.env, extraEnv);
  const publier = (fichiers, message = "chore(chaine): scripts") => {
    for (const [nom, corps] of Object.entries(fichiers)) d.ecrire(`${CHAINE}/${nom}`, corps);
    d.commit(message);
    d.git("push", "-q", "origin", "HEAD:develop");
    d.git("fetch", "-q", "origin");
  };
  // La boucle copie aussi la grammaire des identifiants d'origin/develop, à côté de scripts/chaine/.
  d.ecrire("scripts/docs/identifiants.mjs", readFileSync(GRAMMAIRE, "utf8"));
  publier({
    "github.sh": readFileSync(scriptDe("fusionner", "github.sh"), "utf8"),
    "identifiant.mjs": readFileSync(scriptDe("fusionner", "identifiant.mjs"), "utf8"),
    "boucle.sh": readFileSync(BOUCLE, "utf8"),
    "sujet.sh": "#!/usr/bin/env bash\nexit 0\n",
    "renvoyer.sh": "#!/usr/bin/env bash\nexit 0\n",
    "refus.sh": "#!/usr/bin/env bash\nexit 0\n",
  });
  const lu = () => (existsSync(trace) ? readFileSync(trace, "utf8").trim().split("\n") : []);
  return { d, publier, lu };
}

test("un script de la chaîne modifié sur develop pendant la boucle est celui que joue le tour suivant", () => {
  const { d, publier, lu } = jouet();
  // passer v1 publie, pendant sa propre exécution, la v2 de `file.sh` et de `passer.sh` sur develop.
  const v2 = join(d.racine, "v2");
  const autre = join(d.racine, "autre");
  const publicationV2 = `
git clone -q "${d.origine}" "${autre}"
cd "${autre}"
printf '%s' '${fileSh(2, 2).replace(/'/g, "'\\''")}' > ${CHAINE}/file.sh
printf '%s' '${passerSh(2).replace(/'/g, "'\\''")}' > ${CHAINE}/passer.sh
git add -A && git commit -q -m "fix(chaine): v2" && git push -q origin HEAD:develop`;
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1, publicationV2) });
  // Le worktree du capitaine n'a jamais vu la v2 : seul un fetch la lui apporte.
  assert.equal(d.git("show", `origin/develop:${CHAINE}/passer.sh`).includes("passer v1"), true);
  void v2;

  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(lu(), ["passer v1", "passer v2"], r.stdout + r.stderr);
});

test("boucle.sh modifié sur develop : la boucle se relance sur la nouvelle version", () => {
  const { d, publier } = jouet();
  const reelle = readFileSync(BOUCLE, "utf8");
  publier({
    // Une ligne insérée juste après le shebang : la boucle publiée diffère de celle qui tourne.
    "boucle.sh": reelle.replace(/^([^\n]*\n)/, '$1echo "BOUCLE-NOUVELLE" >&2\n'),
    "file.sh": fileSh(1, 0),
    "passer.sh": passerSh(1),
  });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.equal(r.stderr.match(/BOUCLE-NOUVELLE/g)?.length, 1, "relancée une seule fois");
});

test("scripts joués depuis la copie, pas depuis le worktree", () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1) });
  // Le worktree porte un `passer.sh` différent, non publié : il ne doit jamais tourner.
  d.ecrire(`${CHAINE}/passer.sh`, passerSh("WORKTREE"));
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(lu(), ["passer v1"]);
});

test("origin/develop introuvable : arrêt avec un message clair, aucun script joué", () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1) });
  d.git("--git-dir", d.origine, "update-ref", "-d", "refs/heads/develop");
  d.git("update-ref", "-d", "refs/remotes/origin/develop");
  const r = d.lancer(BOUCLE);
  assert.notEqual(r.status, 0);
  assert.match(r.stderr, /origin\/develop/);
  assert.deepEqual(lu(), []);
});

test("scripts/docs/identifiants.mjs absent de develop : arrêt (6), aucun script joué ; présent, il est copié à côté des outils", () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1) });
  const copie = join(d.racine, "copie");
  d.env.BOUCLE_COPIE = copie;
  const ok = d.lancer(BOUCLE);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(existsSync(join(copie, "scripts/docs/identifiants.mjs")), true);
  // identifiant.mjs de la copie trouve la grammaire copiée (../docs/), hors de tout dépôt.
  const lu1 = spawnSync("node", [join(copie, "scripts/chaine/identifiant.mjs"), "slug", "SPEC_ALL_SOC-1.03"], { cwd: d.racine, encoding: "utf8" });
  assert.equal(lu1.stdout.trim(), "spec-all-soc-1-03", lu1.stderr);
  d.git("rm", "-q", "scripts/docs/identifiants.mjs");
  publier({}, "chore: sans la grammaire");
  writeFileSync(d.env.TRACE, "");
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 6, r.stdout + r.stderr);
  assert.match(r.stderr, /ARRÊT : scripts\/docs\/identifiants\.mjs absent d'origin\/develop/);
  assert.deepEqual(lu(), [""]);
});

test("scripts/docs/identifiants.mjs absent de develop, avec un tar qui accepte une archive vide (macOS) : arrêt (6) quand même", () => {
  const { d, publier, lu } = jouet();
  outilsDeMacos(d);
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1) });
  d.git("rm", "-q", "scripts/docs/identifiants.mjs");
  publier({}, "chore: sans la grammaire");
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 6, r.stdout + r.stderr);
  assert.match(r.stderr, /ARRÊT : scripts\/docs\/identifiants\.mjs absent d'origin\/develop/);
  assert.deepEqual(lu(), []);
});

// --- Instance unique et arrêt d'un geste -----------------------------------------------------------
// Boucle lancée en tâche de fond (nouveau groupe de processus) dont `passer.sh` bloque : le temps
// de lancer une seconde boucle, ou `--arreter`. `/bin/sleep` : le `sleep` du jouet est factice.
const BLOQUE = 'echo "passer bloqué" >> "$TRACE"\n/bin/sleep 30';
function enTacheDeFond(d, ...args) {
  const enfant = spawn("bash", [BOUCLE, ...args], { cwd: d.travail, env: d.env, detached: true });
  let sortie = "";
  enfant.stdout.on("data", (b) => (sortie += b));
  enfant.stderr.on("data", (b) => (sortie += b));
  const fini = new Promise((ok) => enfant.on("close", (code, signal) => ok({ code, signal })));
  const nettoyer = () => {
    try {
      process.kill(-enfant.pid, "SIGKILL");
    } catch {
      /* déjà arrêtée */
    }
  };
  return { enfant, fini, nettoyer, sortie: () => sortie };
}
async function attendre(condition, delaiMs = 15000) {
  const fin = Date.now() + delaiMs;
  while (!condition()) {
    if (Date.now() > fin) throw new Error("délai dépassé");
    await new Promise((r) => setTimeout(r, 50));
  }
}
const fichierArret = (d) => join(d.travail, ".git", "boucle-arret");

test("une seconde boucle lancée pendant qu'une tourne s'arrête aussitôt, sortie 9", async () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1, BLOQUE) });
  const premiere = enTacheDeFond(d);
  try {
    await attendre(() => lu().includes("passer bloqué"));
    const seconde = d.lancer(BOUCLE);
    assert.equal(seconde.status, 9, seconde.stdout + seconde.stderr);
    assert.match(seconde.stderr, /une boucle tourne déjà/);
    assert.deepEqual(lu(), ["passer v1", "passer bloqué"], "la seconde n'a rien joué");
  } finally {
    premiere.nettoyer();
  }
});

test("le verrou survit à l'exec de relance : un fils tient déjà le descripteur 9, la nouvelle version ne le reprend pas", async () => {
  const { d, publier, lu } = jouet();
  // Un `git fetch` du premier tour lance un fils qui hérite du descripteur 9 : sans la garde
  // `BOUCLE_VERROU_PID`, l'instance relancée rouvrirait le verrou et se verrait refuser (sortie 9).
  const bin = join(d.racine, "bin-git");
  mkdirSync(bin);
  const git = spawnSync("sh", ["-c", "command -v git"], { encoding: "utf8" }).stdout.trim();
  writeFileSync(
    join(bin, "git"),
    `#!/bin/sh\ncase "$1" in fetch) (/bin/sleep 30 </dev/null >/dev/null 2>&1 &) ;; esac\nexec ${git} "$@"\n`,
  );
  chmodSync(join(bin, "git"), 0o755);
  d.env.PATH = `${bin}:${d.env.PATH}`;
  publier({
    "boucle.sh": readFileSync(BOUCLE, "utf8").replace(/^([^\n]*\n)/, '$1echo "BOUCLE-NOUVELLE" >&2\n'),
    "file.sh": fileSh(1, 1),
    "passer.sh": passerSh(1, BLOQUE),
  });
  const premiere = enTacheDeFond(d);
  try {
    await attendre(() => lu().includes("passer bloqué"));
    assert.match(premiere.sortie(), /BOUCLE-NOUVELLE/, "la première a bien été relancée (exec)");
    const seconde = d.lancer(BOUCLE);
    assert.equal(seconde.status, 9, seconde.stdout + seconde.stderr);
  } finally {
    premiere.nettoyer();
  }
});

test("--arreter pendant un tour termine la boucle et ses processus, et pose le fichier d'arrêt", async () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 2), "passer.sh": passerSh(1, BLOQUE) });
  const boucle = enTacheDeFond(d);
  try {
    await attendre(() => lu().includes("passer bloqué"));
    const r = d.lancer(BOUCLE, "--arreter");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    // `close` n'arrive qu'une fois les tubes fermés : le `sleep` 30 du passage est donc mort aussi.
    const { code, signal } = await Promise.race([
      boucle.fini,
      new Promise((_, ko) => setTimeout(() => ko(new Error("boucle encore vivante")), 10000)),
    ]);
    assert.equal(code, 143, `sortie ${code}/${signal}`);
    assert.match(boucle.sortie(), /signal reçu/);
    assert.ok(existsSync(fichierArret(d)), "fichier d'arrêt posé");
    assert.deepEqual(lu(), ["passer v1", "passer bloqué"], "aucun second passage");
  } finally {
    boucle.nettoyer();
  }
});

// Sans /proc (macOS), le verrou se lit par `lsof -t`. `BOUCLE_PROC` nomme un dossier absent ; le faux `lsof` du jouet
// répond depuis /proc, pour un poste sans lsof, et passe la main au vrai sur un poste sans /proc.
const FAUX_LSOF = `#!/usr/bin/env bash
[ -d /proc/self/fd ] || exec /usr/sbin/lsof "$@"
for f in /proc/[0-9]*/fd/*; do [ "$f" -ef "\${!#}" ] || continue; p=\${f#/proc/}; echo "\${p%%/*}"; done 2>/dev/null | sort -un
`;
test("--arreter sans /proc (macOS) : la boucle est trouvée par lsof et arrêtée ; sans lsof non plus, c'est dit, jamais « aucune boucle en cours »", async () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 2), "passer.sh": passerSh(1, BLOQUE) });
  d.env.BOUCLE_PROC = join(d.racine, "sans-proc");
  const boucle = enTacheDeFond(d);
  try {
    await attendre(() => lu().includes("passer bloqué"));
    // Un PATH aux seuls outils qu'il faut à `--arreter`, sans lsof.
    const reduit = join(d.racine, "sans-lsof");
    mkdirSync(reduit);
    for (const o of ["bash", "git", "flock", "date", "sort", "awk", "ps", "pgrep", "tr", "seq", "cat", "env"])
      symlinkSync(spawnSync("which", [o], { encoding: "utf8" }).stdout.trim(), join(reduit, o));
    const sans = spawnSync("bash", [BOUCLE, "--arreter"], { cwd: d.travail, env: { ...d.env, PATH: reduit }, encoding: "utf8" });
    assert.notEqual(sans.status, 0, sans.stdout + sans.stderr);
    assert.match(sans.stderr, /lsof/);
    assert.doesNotMatch(sans.stdout, /aucune boucle en cours/);
    writeFileSync(join(d.racine, "bin/lsof"), FAUX_LSOF, { mode: 0o755 });
    const r = d.lancer(BOUCLE, "--arreter");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.match(r.stdout, /boucle arrêtée/);
    const { code } = await Promise.race([
      boucle.fini,
      new Promise((_, ko) => setTimeout(() => ko(new Error("boucle encore vivante")), 10000)),
    ]);
    assert.equal(code, 143);
  } finally {
    boucle.nettoyer();
  }
});

test("le fichier d'arrêt est lu au début de chaque tour : sortie propre 10, pas de passage suivant", () => {
  const { d, publier, lu } = jouet();
  // Le premier passage pose le fichier d'arrêt lui-même ; la file en aurait encore un second.
  publier({
    "file.sh": fileSh(1, 2),
    "passer.sh": passerSh(1, 'touch "$(git rev-parse --git-common-dir)/boucle-arret"'),
  });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 10, r.stdout + r.stderr);
  assert.match(r.stderr, /ARRÊT demandé/);
  assert.deepEqual(lu(), ["passer v1"]);
});

test("une boucle relancée tant que le fichier d'arrêt existe refuse de démarrer", () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1) });
  const arret = d.lancer(BOUCLE, "--arreter");
  assert.equal(arret.status, 0, arret.stdout + arret.stderr);
  assert.match(arret.stdout, /aucune boucle en cours/);
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 10, r.stdout + r.stderr);
  assert.match(r.stderr, /ARRÊT demandé/);
  assert.match(r.stderr, /--reprendre/);
  assert.deepEqual(lu(), []);
});

test("--reprendre retire le fichier d'arrêt et lance la boucle", () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1) });
  d.lancer(BOUCLE, "--arreter");
  assert.ok(existsSync(fichierArret(d)));
  const r = d.lancer(BOUCLE, "--reprendre");
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.ok(!existsSync(fichierArret(d)), "fichier d'arrêt retiré");
  assert.deepEqual(lu(), ["passer v1"]);
  // Le verrou est rendu avec la boucle : une relance ordinaire repart.
  const encore = d.lancer(BOUCLE);
  assert.equal(encore.status, 0, encore.stdout + encore.stderr);
});

test("--arreter en pleine fusion : la trappe remet le worktree propre, --reprendre repart", async () => {
  const { d, publier, lu } = jouet();
  d.branche("autre", "origin/develop", { "autre.txt": "x\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  publier({
    "file.sh": fileSh(1, 1),
    "passer.sh": passerSh(1, `git merge -q --no-commit --no-ff origin/autre\n${BLOQUE}`),
  });
  const boucle = enTacheDeFond(d);
  try {
    await attendre(() => lu().includes("passer bloqué"));
    assert.ok(d.git("rev-parse", "-q", "--verify", "MERGE_HEAD"), "fusion en cours avant l'arrêt");
    const r = d.lancer(BOUCLE, "--arreter");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    await boucle.fini;
    assert.throws(() => d.git("rev-parse", "-q", "--verify", "MERGE_HEAD"), "MERGE_HEAD annulé");
    assert.equal(d.git("status", "--porcelain"), "", "worktree propre");
    assert.equal(d.git("rev-parse", "HEAD"), d.git("rev-parse", "origin/develop"));
  } finally {
    boucle.nettoyer();
  }
  // Fusion déjà commitée (passer.sh a validé la fusion et régénère des index) : reset --hard.
  const autre = jouet();
  autre.d.branche("autre", "origin/develop", { "autre.txt": "x\n" });
  autre.d.git("switch", "-q", "--detach", "origin/develop");
  autre.publier({
    "file.sh": fileSh(1, 1),
    "passer.sh": passerSh(
      1,
      `git merge -q --no-edit origin/autre\necho sale > README.md\n${BLOQUE}`,
    ),
  });
  const b2 = enTacheDeFond(autre.d);
  try {
    await attendre(() => autre.lu().includes("passer bloqué"));
    assert.equal(autre.d.lancer(BOUCLE, "--arreter").status, 0);
    await b2.fini;
    assert.equal(autre.d.git("status", "--porcelain"), "");
    assert.equal(autre.d.git("rev-parse", "HEAD"), autre.d.git("rev-parse", "origin/develop"));
    const reprise = autre.d.lancer(BOUCLE, "--reprendre");
    assert.notEqual(reprise.status, 6, reprise.stdout + reprise.stderr);
  } finally {
    b2.nettoyer();
  }
});

test("boucle morte (kill -9) : les orphelins gardent le verrou, --arreter les tue par le groupe noté", async () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1, BLOQUE) });
  const boucle = enTacheDeFond(d);
  try {
    await attendre(() => lu().includes("passer bloqué"));
    process.kill(boucle.enfant.pid, "SIGKILL");
    await new Promise((r) => setTimeout(r, 200));
    const verrou = join(d.travail, ".git", "boucle.verrou");
    assert.equal(
      spawnSync("flock", ["-n", verrou, "true"]).status,
      1,
      "verrou encore tenu par les orphelins",
    );
    assert.equal(d.lancer(BOUCLE).status, 9, "une nouvelle boucle est refusée");
    const r = d.lancer(BOUCLE, "--arreter");
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.equal(spawnSync("flock", ["-n", verrou, "true"]).status, 0, "verrou libéré");
  } finally {
    boucle.nettoyer();
  }
});

// --- Passages interrompus (A-245, ticket 107) : un témoin `<git-common-dir>/capitaine-passages/<n>` est lu au démarrage,
// verrou pris, et dit au journal ce que le passage mort a fait. PR 41, commentaire de passage d'id 41001. ----------------
const marquePassage = (capitaine) => `Passage du capitaine \`${capitaine}\`.\n<!-- capitaine:passage ${capitaine} 1795000000 -->`;
const SHA = "abcdef0123456789abcdef0123456789abcdef01";
const finParPatch = (d) => d.journal().filter((e) => e.methode === "PATCH" && /<!-- capitaine:fin -->/.test(e.champs?.body ?? ""));
const temoinBoucle = (d, capitaine = "capitaine-banc", n = 41) => {
  mkdirSync(join(d.travail, ".git", "capitaine-passages"), { recursive: true });
  writeFileSync(join(d.travail, ".git", "capitaine-passages", String(n)), `${n}001 ${capitaine} 1795000000\n`);
};
const temoinPresent = (d, n = 41) => existsSync(join(d.travail, ".git", "capitaine-passages", String(n)));
// file.sh : la PR 41 prête tant que passer.sh n'a pas tourné.
const filePrete41 = `#!/usr/bin/env bash
[ "$1" = --rouges ] && exit 0
grep -q '^passer' "$TRACE" 2>/dev/null || printf '41\\tprête\\n'
exit 0
`;
function interrompu(pr, capitaine = "capitaine-banc", fichiers = {}) {
  const j = jouet();
  j.publier({ "file.sh": filePrete41, "passer.sh": passerSh(1), ...fichiers });
  j.d.github({ pulls: [{ number: 41, title: "t", base: "develop", head: "x", labels: [], commentaires: [marquePassage(capitaine)], ...pr }] });
  temoinBoucle(j.d, capitaine);
  return j;
}

test("passage interrompu, PR fusionnée : la ligne FUSIONNÉE (passage interrompu) avec le sha de fusion, le commentaire terminé, le témoin retiré", () => {
  const { d } = interrompu({ state: "closed", merged_at: "2026-11-17T11:00:00Z", merge_commit_sha: SHA });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^\[#41\] FUSIONNÉE \(passage interrompu, relue sur GitHub au démarrage de la boucle\) : abcdef0 dans develop$/m);
  assert.equal(finParPatch(d).length, 1, "commentaire terminé");
  assert.ok(finParPatch(d)[0].route.endsWith("issues/comments/41001"));
  assert.equal(temoinPresent(d), false, "témoin retiré");
});

test("passage interrompu, PR ouverte : la ligne « rien n'est entré », commentaire terminé, témoin retiré, la PR passe ensuite dans le même lancement", () => {
  const { d, lu } = interrompu({});
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^\[#41\] passage interrompu \(machine redémarrée ou boucle tuée\) : rien n'est entré, la file la reprend$/m);
  assert.doesNotMatch(r.stdout, /FUSIONNÉE \(passage interrompu/);
  assert.equal(finParPatch(d).length, 1);
  assert.equal(temoinPresent(d), false);
  assert.deepEqual(lu(), ["passer v1"], "la PR passe ensuite");
});

test("passage interrompu d'un autre CAPITAINE_ID : la ligne, commentaire intact, témoin retiré", () => {
  const { d } = interrompu({ state: "closed", merged_at: "2026-11-17T11:00:00Z", merge_commit_sha: SHA }, "autre-capitaine");
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^\[#41\] FUSIONNÉE \(passage interrompu/m);
  assert.equal(finParPatch(d).length, 0, "le commentaire d'un autre capitaine n'est pas terminé");
  assert.equal(temoinPresent(d), false);
});

test("passage interrompu, PR illisible au démarrage : la ligne « illisible », le témoin reste, rien n'est terminé", () => {
  const { d } = interrompu({});
  d.github({ pannes: [{ route: "^pulls/41$", fois: 20 }] });
  const r = d.lancer(BOUCLE);
  assert.match(r.stdout, /^\[#41\] passage interrompu : PR illisible \(cause ci-dessus\), relue au prochain démarrage$/m, r.stdout + r.stderr);
  assert.equal(finParPatch(d).length, 0);
  assert.equal(temoinPresent(d), true, "le témoin reste");
});

test("passage tué par SIGKILL après la fusion : la boucle relancée une fois le verrou libre dit FUSIONNÉE au journal et termine le commentaire", async () => {
  const j = jouet();
  const { d, publier } = j;
  d.branche("feat/x", "origin/develop", { "x.txt": "x\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({ pulls: [{ number: 41, title: "t", base: "develop", head: "feat/x", labels: [] }] });
  publier({
    "file.sh": `#!/usr/bin/env bash
[ "$1" = --rouges ] && exit 0
grep -q '^fusionné' "$TRACE" 2>/dev/null || printf '41\\tprête\\n'
exit 0
`,
    // Doublure de passer.sh : prend le passage comme le vrai, fusionne au faux GitHub, puis bloque (la machine meurt là).
    "passer.sh": `#!/usr/bin/env bash
. "$(dirname "$0")/github.sh"
prendre_passage 41 || exit 1
sha=$(git ls-remote origin refs/heads/feat/x | cut -f1)
printf '{"merge_method":"squash","sha":"%s","commit_title":"t (#41)","commit_message":""}' "$sha" | gh api -X PUT 'repos/{owner}/{repo}/pulls/41/merge' --input - >/dev/null
echo "fusionné" >> "$TRACE"
/bin/sleep 30
`,
  });
  const boucle = enTacheDeFond(d);
  try {
    await attendre(() => j.lu().includes("fusionné"));
    assert.equal(temoinPresent(d), true, "le témoin existe pendant le passage");
    process.kill(-boucle.enfant.pid, "SIGKILL");
    await boucle.fini;
    await attendre(() => spawnSync("flock", ["-n", join(d.travail, ".git", "boucle.verrou"), "true"]).status === 0);
    assert.equal(temoinPresent(d), true, "le témoin survit à la mort");
    assert.equal(finParPatch(d).length, 0, "commentaire non terminé");
    const r = d.lancer(BOUCLE);
    assert.equal(r.status, 0, r.stdout + r.stderr);
    const sha = d.etat().pulls[0].merge_commit_sha;
    assert.match(sha, /^[0-9a-f]{40}$/);
    assert.match(r.stdout, new RegExp(`^\\[#41\\] FUSIONNÉE \\(passage interrompu, relue sur GitHub au démarrage de la boucle\\) : ${sha.slice(0, 7)} dans develop$`, "m"));
    assert.equal(finParPatch(d).length, 1, "commentaire terminé");
    assert.equal(temoinPresent(d), false);
  } finally {
    boucle.nettoyer();
  }
});

test("--reprendre pendant qu'une boucle tient le verrou : refusé (9), fichier d'arrêt gardé", async () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1, BLOQUE) });
  const boucle = enTacheDeFond(d);
  try {
    await attendre(() => lu().includes("passer bloqué"));
    writeFileSync(fichierArret(d), "posé\n");
    const r = d.lancer(BOUCLE, "--reprendre");
    assert.equal(r.status, 9, r.stdout + r.stderr);
    assert.ok(existsSync(fichierArret(d)), "le fichier d'arrêt n'est pas retiré");
  } finally {
    boucle.nettoyer();
  }
});

test("une option inconnue ne lance pas la boucle : sortie 64", () => {
  const { d, publier, lu } = jouet();
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1) });
  const r = d.lancer(BOUCLE, "--arrete");
  assert.equal(r.status, 64, r.stdout + r.stderr);
  assert.match(r.stderr, /usage/);
  assert.deepEqual(lu(), []);
});

test("le fichier d'arrêt est relu avant livrer-prets : arrêt sans livraison", () => {
  const { d, publier, lu } = jouet();
  // `sujet.sh regrouper-series` (premier appel du tour) pose le fichier ; `livrer-prets` ne doit pas tourner.
  publier({
    "file.sh": fileSh(1, 0),
    "passer.sh": passerSh(1),
    "sujet.sh": `#!/usr/bin/env bash
case "$1" in
  regrouper-series) touch "$(git rev-parse --git-common-dir)/boucle-arret" ;;
  livrer-prets) echo "livrer-prets" >> "$TRACE" ;;
esac
exit 0
`,
  });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 10, r.stdout + r.stderr);
  assert.deepEqual(lu(), [], "livrer-prets n'a pas tourné");
});

// --- Échéance transmise par la veille (`BOUCLE_ECHEANCE`) : aucun passage ne commence après elle ---

const maintenant = () => Math.floor(Date.now() / 1000);
// `sujet.sh` de remplacement : note `fusionner` et `livrer-prets` ; `regrouper-series` (premier appel
// du tour) dort `dort` secondes la première fois, pour que l'échéance tombe pendant le tour.
const sujetSh = (dort = 0) => `#!/usr/bin/env bash
case "$1" in
  regrouper-series) [ ${dort} = 0 ] || [ -e "$TRACE.dormi" ] || { touch "$TRACE.dormi"; /bin/sleep ${dort}; } ;;
  fusionner) echo "fusionner $2" >> "$TRACE" ;;
  livrer-prets) echo "livrer-prets" >> "$TRACE" ;;
esac
exit 0
`;

test("échéance passée : ÉCHÉANCE, sortie 0, aucun passage", () => {
  const { d, publier, lu } = jouet({ BOUCLE_ECHEANCE: String(maintenant() - 1) });
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1) });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^ÉCHÉANCE \d\d:\d\d : plus de passage avant la fin de la veille, file laissée$/m);
  assert.doesNotMatch(r.stdout, /FILE VIDE/, "pas de fin de boucle ordinaire (rafraîchissement sauté)");
  assert.deepEqual(lu(), []);
});

test("échéance atteinte entre deux passages : le premier passe, pas le second", () => {
  // L'échéance tombe pendant le premier passage, qui dort au-delà (10 s de marge pour le démarrage de la
  // boucle) ; ce banc et les deux suivants dépendent de l'horloge, de quelques secondes.
  const { d, publier, lu } = jouet({ BOUCLE_ECHEANCE: String(maintenant() + 10) });
  publier({
    "file.sh": fileSh(1, 2),
    "passer.sh": passerSh(1, `[ "$(grep -c '^passer' "$TRACE")" -gt 1 ] || /bin/sleep 11`),
  });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(lu(), ["passer v1"], r.stdout + r.stderr);
  assert.match(r.stdout, /^ÉCHÉANCE \d\d:\d\d/m);
});

test("échéance atteinte pendant le tour, après sa tête : aucun passer lancé", () => {
  // La tête du tour est passée avant l'échéance ; elle tombe pendant `regrouper-series` : seul le contrôle
  // qui précède `passer` l'arrête.
  const { d, publier, lu } = jouet({ BOUCLE_ECHEANCE: String(maintenant() + 10) });
  publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1), "sujet.sh": sujetSh(11) });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^ÉCHÉANCE \d\d:\d\d/m);
  assert.deepEqual(lu().filter((l) => l.startsWith("passer")), [], r.stdout + r.stderr);
});

test("BOUCLE_ECHEANCE illisible : sortie 64, aucun passage", () => {
  for (const valeur of ["demain", "", "12.5", "0", "-3"]) {
    const { d, publier, lu } = jouet({ BOUCLE_ECHEANCE: valeur });
    publier({ "file.sh": fileSh(1, 1), "passer.sh": passerSh(1) });
    const r = d.lancer(BOUCLE);
    assert.equal(r.status, 64, `« ${valeur} » : ${r.stdout}${r.stderr}`);
    assert.match(r.stderr, /BOUCLE_ECHEANCE/);
    assert.deepEqual(lu(), []);
  }
});

test("échéance avant une sous-PR : la boucle s'arrête sur ÉCHÉANCE, sans lancer sujet.sh fusionner", () => {
  const { d, publier, lu } = jouet({ BOUCLE_ECHEANCE: String(maintenant() + 10) });
  publier({
    "file.sh": `#!/usr/bin/env bash
[ "$1" = --rouges ] && exit 0
printf '41\\tsujet/x : prête\\n'
# La PR suivante vers develop, prête tant qu'aucun passer n'a tourné (une boucle sourde la passerait).
[ "$(grep -c '^passer' "$TRACE" 2>/dev/null)" -ge 1 ] || printf '42\\tprête\\n'
exit 0
`,
    "passer.sh": passerSh(1),
    "sujet.sh": sujetSh(11),
  });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /^ÉCHÉANCE \d\d:\d\d/m);
  // Ni la sous-PR, ni la suite du tour (livrer-prets) que jouerait une boucle restée sourde au sous-shell.
  assert.deepEqual(lu(), [], r.stdout + r.stderr);
});

// --- GitHub illisible (ticket 9) : une sortie 5 est une pause, jamais un arrêt ; une file illisible n'est pas vide ---
test("une sortie 5 de passer.sh met la boucle en pause, puis elle reprend : jamais d'ARRÊT", () => {
  const { d, publier, lu } = jouet();
  publier({
    "file.sh": `#!/usr/bin/env bash
[ "$1" = --rouges ] && exit 0
grep -q '^fini' "$TRACE" 2>/dev/null || printf '41\\tprête\\n'
exit 0
`,
    "passer.sh": `#!/usr/bin/env bash
n=$(grep -c '^passer' "$TRACE" 2>/dev/null)
echo "passer $((\${n:-0} + 1))" >> "$TRACE"
if [ "\${n:-0}" -lt 3 ]; then echo "GitHub illisible (repos/{owner}/{repo}/commits/abc/check-runs?per_page=100) : gh en échec (code 1) : gh: Bad credentials (HTTP 401)" >&2; echo "[#41] GitHub illisible pendant l'attente de la CI : pause, puis reprise"; exit 5; fi
echo fini >> "$TRACE"
exit 0
`,
  });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(lu(), ["passer 1", "passer 2", "passer 3", "passer 4", "fini"], r.stdout + r.stderr);
  // La ligne PAUSE nomme la route et le code HTTP de la cause (décision A-51).
  assert.match(r.stdout, /\[#41\] PAUSE \d\d:\d\d \(sortie 5\) : \[#41\] GitHub illisible pendant l'attente de la CI : pause, puis reprise ; cause : GitHub illisible \(repos\/\{owner\}\/\{repo\}\/commits\/abc\/check-runs\?per_page=100\) : gh en échec \(code 1\) : gh: Bad credentials \(HTTP 401\), reprise dans 120 s/);
  assert.doesNotMatch(r.stdout + r.stderr, /ARRÊT/);
  assert.match(r.stdout, /FILE VIDE/);
});

test("file.sh en 5 : PAUSE, puis la PR passe au tour suivant ; jamais FILE VIDE sur un échec", () => {
  const { d, publier, lu } = jouet({ BOUCLE_PAUSE: "7" });
  const appels = join(d.racine, "file-appels.log");
  d.env.APPELS = appels;
  // Appels du tour : `--rouges` (traiter_rouges), sans argument (traiter_sujets), sans argument (la lecture du tour) :
  // la panne porte sur la lecture sans argument qui suit celle de traiter_sujets, au premier tour.
  publier({
    "file.sh": `#!/usr/bin/env bash
echo "file $*" >> "$APPELS"
[ "$1" = --rouges ] && exit 0
if [ "$(grep -cx 'file ' "$APPELS")" = 2 ]; then echo "GitHub illisible (pulls) : gh en échec" >&2; exit 5; fi
grep -q '^passer' "$TRACE" 2>/dev/null || printf '41\\tprête\\n'
exit 0
`,
    "passer.sh": passerSh(1),
  });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.deepEqual(lu(), ["passer v1"], r.stdout + r.stderr);
  const pause = r.stdout.indexOf("PAUSE");
  assert.ok(pause >= 0, r.stdout);
  assert.match(r.stdout, /PAUSE \d\d:\d\d \(file\.sh, sortie 5\) : file illisible ; cause : GitHub illisible \(pulls\) : gh en échec, reprise dans 7 s/);
  assert.ok(pause < r.stdout.indexOf("[#41] DÉBUT"), "la pause, puis le passage");
  assert.equal(r.stdout.split("FILE VIDE").length, 2, "FILE VIDE une fois, à la fin");
  assert.ok(r.stdout.indexOf("FILE VIDE") > r.stdout.indexOf("[#41] DÉBUT"));
});

test("file.sh en échec hors 5 : ARRÊT, sortie 6, jamais FILE VIDE", () => {
  const { d, publier, lu } = jouet();
  publier({
    "file.sh": `#!/usr/bin/env bash
[ "$1" = --rouges ] && exit 0
exit 1
`,
    "passer.sh": passerSh(1),
  });
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 6, r.stdout + r.stderr);
  assert.match(r.stdout + r.stderr, /ARRÊT : file\.sh en échec \(sortie 1\)/);
  assert.doesNotMatch(r.stdout, /FILE VIDE/);
  assert.deepEqual(lu(), []);
});

// ——— Ticket 2 de defauts-capitaine-precontrole (décision A-2) : CI figée, dite une fois par sommet ——————————————————
const ilYa = (minutes, secondes = 0) => new Date(Date.now() - (minutes * 60 + secondes) * 1000).toISOString().replace(/\.\d+Z$/, "Z");
const COUVERTURE = "ci/circleci: couverture";
// Le jouet, la chaîne du plugin publiée sur develop, la PR #30 vers develop et ses statuts de commit.
function figee(statuts, { exiges = [COUVERTURE] } = {}) {
  const d = depotJouet();
  d.publierChaine();
  const sommet = d.branche("feat/figee", "origin/develop", { "docs/f.md": "f\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  d.github({
    exiges,
    statuts: { "#30": statuts },
    pulls: [{ number: 30, title: "docs(demo): figee", head: "feat/figee", base: "develop", labels: ["à-fusionner"] }],
  });
  return { d, sommet };
}
const ecrits = (d) => d.journal().filter((e) => e.methode !== "GET");
const commentairesFiges = (d) => ecrits(d).filter((e) => e.route === "issues/30/comments" && (e.champs?.body ?? "").includes("<!-- ci-figee-capitaine "));

test("boucle.sh : un statut exigé figé en attente est dit une fois par sommet, en minutes entières, sans fusion, ni renvoi, ni relance de jobs", () => {
  const { d, sommet } = figee([{ context: COUVERTURE, state: "pending", updated_at: ilYa(95, 40) }]);
  const r = d.lancer(BOUCLE);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const ligne = `[#30] CI FIGÉE : ${COUVERTURE} en attente depuis 95 min sur le sommet ${sommet.slice(0, 7)} : ni fusion ni renvoi ; relance : « Rerun workflow » dans la CI, ou un push de la session`;
  assert.equal(r.stdout.split("\n").filter((l) => l.includes("CI FIGÉE")).join("\n"), ligne);
  assert.equal(commentairesFiges(d).length, 1);
  assert.match(commentairesFiges(d)[0].champs.body, new RegExp(`en attente depuis 95 min sur le sommet ${sommet.slice(0, 7)}`));
  assert.deepEqual(ecrits(d).map((e) => `${e.methode} ${e.route}`), ["POST issues/30/comments"], "ni fusion, ni label, ni relance de jobs");
  assert.equal(d.etat().pulls[0].merged_at ?? null, null);
  // Le tour suivant, même sommet : rien de plus.
  const s = d.lancer(BOUCLE);
  assert.equal(s.status, 0, s.stdout + s.stderr);
  assert.doesNotMatch(s.stdout, /CI FIGÉE/);
  assert.equal(commentairesFiges(d).length, 1);
  // Mémoire locale perdue (machine recyclée, ou un second capitaine) : la marque du sommet sur la PR suffit.
  const autre = figee([{ context: COUVERTURE, state: "pending", updated_at: ilYa(95) }]);
  autre.d.github({ pulls: autre.d.etat().pulls.map((p) => ({ ...p, commentaires: [`<!-- ci-figee-capitaine ${autre.sommet} -->\nCI FIGÉE : …`] })) });
  const t = autre.d.lancer(BOUCLE);
  assert.equal(t.status, 0, t.stdout + t.stderr);
  assert.doesNotMatch(t.stdout, /CI FIGÉE/);
  assert.equal(commentairesFiges(autre.d).length, 0);
});

test("boucle.sh : plusieurs contrôles figés sont nommés tous, par ordre alphabétique, avec la durée du plus ancien", () => {
  const { d } = figee(
    [
      { context: "ci/b", state: "pending", updated_at: ilYa(90) },
      { context: "ci/a", state: "pending", updated_at: ilYa(70) },
    ],
    { exiges: ["ci/b", "ci/a"] },
  );
  const f = d.lancer(scriptDe("fusionner", "file.sh"));
  assert.equal(f.stdout.trim().split("\t")[1], "CI figée : ci/a, ci/b");
  const r = d.lancer(BOUCLE);
  assert.match(r.stdout, /^\[#30\] CI FIGÉE : ci\/a, ci\/b en attente depuis 90 min sur le sommet /m);
  assert.match(commentairesFiges(d)[0].champs.body, /CI FIGÉE : ci\/a, ci\/b en attente depuis 90 min/);
});

test("boucle.sh : FILE VIDE nomme les PR figées à part, (CI figée : #n)", () => {
  const { d } = figee([{ context: COUVERTURE, state: "pending", updated_at: ilYa(61) }]);
  const r = d.lancer(BOUCLE);
  assert.match(r.stdout, /^FILE VIDE \d\d:\d\d \(CI figée : #30\)$/m);
  assert.doesNotMatch(r.stdout, /CI en cours : #30/);
});

test("boucle.sh : CI figée, un nouveau sommet est dit à nouveau", () => {
  const { d } = figee([{ context: COUVERTURE, state: "pending", updated_at: ilYa(61) }]);
  d.lancer(BOUCLE);
  assert.equal(commentairesFiges(d).length, 1);
  const nouveau = d.branche("feat/figee", "origin/feat/figee", { "docs/g.md": "g\n" });
  d.git("switch", "-q", "--detach", "origin/develop");
  const r = d.lancer(BOUCLE);
  assert.match(r.stdout, new RegExp(`^\\[#30\\] CI FIGÉE : .* sur le sommet ${nouveau.slice(0, 7)} `, "m"));
  assert.equal(commentairesFiges(d).length, 2);
});
