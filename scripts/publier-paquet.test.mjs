// Banc du workflow de publication du paquet des skills (ticket 1 de paquet-des-skills, décisions 5 à 14).
// Il lit `.github/workflows/publier-paquet.yml` sans lecteur YAML, comme les lecteurs de `depot.test.mjs` : il extrait
// d'une étape, par son nom, son script et son `env:`, et joue le script sous bash, avec de faux `npm`, `pnpm` et
// `sleep` en tête du PATH, qui écrivent leurs arguments et leur dossier courant dans un journal. Il ne touche jamais le
// réseau. Il ne pose à la main aucune variable que le workflow branche : il lit l'expression de chaque variable dans
// l'`env:` du job et de l'étape, et lui donne la valeur du cas joué (la valeur factice du secret nommé, ou la sortie
// que l'étape nommée a écrite dans son GITHUB_OUTPUT au cas joué juste avant). Une expression inconnue fait échouer
// le banc. Chaque cas joué vérifie qu'aucune valeur factice de secret ne paraît dans la sortie, la sortie d'erreur,
// GITHUB_OUTPUT, GITHUB_STEP_SUMMARY, ni dans un fichier sous RUNNER_TEMP ou le dossier jouet.
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { chmodSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const FICHIER = ".github/workflows/publier-paquet.yml";
const W = readFileSync(join(RACINE, FICHIER), "utf8");
const lignes = (w) => w.split(/\r?\n/);
const indentation = (l) => l.match(/^\s*/)[0].length;
const PACKAGE = "@maj-agency/skills";
const SECRETS = { NPM_TOKEN: "cle-lecture-FACTICE-7f3a", NPM_TOKEN_PREMIERE: "cle-premiere-FACTICE-91bc" };

// ——— Lecteurs du workflow ———

// Les clés directement sous une clé de premier niveau (`on:`, `permissions:`, `concurrency:`, `jobs:`).
const sousCle = (w, cle) => {
  const l = lignes(w);
  const debut = l.findIndex((x) => x.trimEnd() === `${cle}:`);
  if (debut < 0) return null;
  const enfants = [];
  let ind = -1;
  for (let i = debut + 1; i < l.length; i++) {
    if (l[i].trim() === "" || /^\s*#/.test(l[i])) continue;
    if (indentation(l[i]) === 0) break;
    if (ind < 0) ind = indentation(l[i]);
    if (indentation(l[i]) === ind) enfants.push(l[i].trim());
  }
  return enfants;
};
// Les lignes plus indentées que la ligne `debut`, jusqu'au retour à son indentation (commentaires compris).
const corps = (l, debut) => {
  const ind = indentation(l[debut]);
  const r = [];
  for (let i = debut + 1; i < l.length; i++) {
    if (l[i].trim() !== "" && indentation(l[i]) <= ind) break;
    r.push(l[i]);
  }
  return r;
};
const blocJob = (w, nom) => {
  const l = lignes(w);
  const debut = l.findIndex((x) => x.trimEnd() === `  ${nom}:`);
  return debut < 0 ? [] : corps(l, debut);
};
// Les paires clé-valeur directement sous la ligne `cle:` d'un bloc, à l'indentation donnée.
const paires = (bloc, cle, ind) => {
  const i = bloc.findIndex((x) => x === `${" ".repeat(ind)}${cle}:`);
  if (i < 0) return [];
  return corps(bloc, i)
    .filter((x) => x.trim() !== "" && !/^\s*#/.test(x) && indentation(x) === ind + 2)
    .map((x) => {
      const m = x.trim().match(/^([^:]+):\s?(.*)$/);
      return [m[1], m[2]];
    });
};
const etapesDuJob = (w, job) => {
  const b = blocJob(w, job);
  return b.map((x, i) => [x, i]).filter(([x]) => /^ {6}- /.test(x)).map(([, i]) => [b[i], ...corps(b, i)]);
};
const nomDEtape = (bloc) => bloc[0].match(/^ {6}- name: (.+)$/)?.[1];
// Une étape par son nom : son job, son id, son dossier de travail, son `env:` et son script (`run: |`).
const etape = (nom) => {
  for (const job of sousCle(W, "jobs").map((x) => x.replace(/:$/, ""))) {
    const bloc = etapesDuJob(W, job).find((b) => nomDEtape(b) === nom);
    if (!bloc) continue;
    const norm = [bloc[0].replace("- ", "  "), ...bloc.slice(1)];
    const cle = (k) => norm.find((x) => x.startsWith(`        ${k}: `))?.slice(`        ${k}: `.length);
    const i = norm.findIndex((x) => x === "        run: |");
    assert.ok(i >= 0, `${FICHIER} : l'étape « ${nom} » n'a pas de run: |`);
    const script = corps(norm, i).map((x) => x.slice(10)).join("\n");
    return { job, lignes: norm, id: cle("id"), dossier: cle("working-directory"), env: paires(norm, "env", 8), script };
  }
  assert.fail(`${FICHIER} : étape « ${nom} » introuvable`);
};
const envDuJob = (job) => paires(blocJob(W, job), "env", 4);
const envDeLEtape = (nom) => Object.fromEntries(etape(nom).env);

// ——— Jouer une étape ———

const TEMPS = mkdtempSync(join(tmpdir(), "publier-paquet-"));
after(() => rmSync(TEMPS, { recursive: true, force: true }));
let compteur = 0;

const FAUX = {
  npm: `#!/usr/bin/env bash
printf 'npm|%s|%s|NODE_AUTH_TOKEN=%s\\n' "$*" "$PWD" "\${NODE_AUTH_TOKEN-}" >> "$JOURNAL"
case "$1" in
  --version)
    if [[ -f "$JOURNAL.installe" ]]; then echo "$FAUX_NPM_APRES"; else echo "$FAUX_NPM_AVANT"; fi ;;
  install) touch "$JOURNAL.installe" ;;
  view)
    if [[ -n "\${FAUX_VUES_VIDES-}" ]]; then
      n="$(cat "$JOURNAL.vues" 2>/dev/null || echo 0)"
      echo "$((n + 1))" > "$JOURNAL.vues"
      if (( n >= FAUX_VUES_VIDES )); then echo "$FAUX_VUE"; fi
      exit 0
    fi
    printf '%s' "\${FAUX_SORTIE-}"
    printf '%s' "\${FAUX_ERREUR-}" >&2
    exit "\${FAUX_CODE:-0}" ;;
esac
exit 0
`,
  pnpm: `#!/usr/bin/env bash
printf 'pnpm|%s|%s\\n' "$*" "$PWD" >> "$JOURNAL"
d=node_modules/@maj-agency/skills
mkdir -p "$d"
printf '{"name":"@maj-agency/skills","version":"%s","type":"module","exports":{".":"./index.mjs"}}' "$FAUX_INSTALLEE" > "$d/package.json"
printf 'export const version = "%s";\\n' "$FAUX_INSTALLEE" > "$d/index.mjs"
`,
  sleep: `#!/usr/bin/env bash
printf 'sleep|%s|%s\\n' "$*" "$PWD" >> "$JOURNAL"
`,
};

// Un cas : un dossier jouet (le dépôt), un RUNNER_TEMP et un dossier d'outils (faux, journal, fichiers de GitHub).
const nouveauCas = (ctx) => {
  const base = join(TEMPS, String(++compteur));
  const c = { depot: join(base, "depot"), temp: join(base, "temp"), outils: join(base, "outils"), sorties: {}, ...ctx };
  for (const d of [c.depot, c.temp, c.outils]) mkdirSync(d, { recursive: true });
  for (const [nom, script] of Object.entries(FAUX)) {
    writeFileSync(join(c.outils, nom), script);
    chmodSync(join(c.outils, nom), 0o755);
  }
  c.journal = join(c.outils, "journal");
  return c;
};
const journal = (c) => (existsSync(c.journal) ? readFileSync(c.journal, "utf8").split("\n").filter(Boolean) : []);
const paquetJouet = (c, version) => {
  mkdirSync(join(c.depot, "paquet"), { recursive: true });
  writeFileSync(join(c.depot, "paquet/package.json"), JSON.stringify({ name: PACKAGE, version, files: ["index.mjs"] }));
};

// La valeur d'une expression de l'`env:`, au cas joué. Une expression que le banc ne connaît pas le fait échouer.
const valeur = (expr, c) => {
  const m = expr.match(/^\$\{\{ (.+) \}\}$/);
  if (!m) return expr.replace(/^"(.*)"$/, "$1");
  const e = m[1];
  if (e === "inputs.version") return c.version;
  if (e === "!inputs.publier") return String(!c.publier);
  if (e === "github.ref_name") return c.branche;
  if (e === "github.ref_type") return c.typeRef ?? "branch";
  let s = e.match(/^secrets\.(\w+)$/);
  if (s) return c.secrets?.[s[1]] ?? "";
  s = e.match(/^steps\.([\w-]+)\.outputs\.(\w+)$/);
  if (s) {
    assert.ok(c.sorties[s[1]] && s[2] in c.sorties[s[1]], `${expr} : l'étape ${s[1]} n'a pas été jouée juste avant, ou n'a pas écrit ${s[2]}`);
    return c.sorties[s[1]][s[2]];
  }
  assert.fail(`expression inconnue du banc : ${expr}`);
};
const lireSorties = (f) =>
  Object.fromEntries(
    (existsSync(f) ? readFileSync(f, "utf8") : "")
      .split("\n")
      .filter(Boolean)
      .map((x) => [x.slice(0, x.indexOf("=")), x.slice(x.indexOf("=") + 1)]),
  );
const fichiersSous = (d) =>
  readdirSync(d, { recursive: true })
    .map((f) => join(d, f))
    .filter((f) => statSync(f).isFile());

// Joue le script de l'étape comme le runner (`bash --noprofile --norc -eo pipefail`), avec l'`env:` du job puis
// celui de l'étape, résolus au cas joué. `faux: false` : le vrai npm, sans faux en tête du PATH.
const jouer = (nom, c, { faux = true, controle = {} } = {}) => {
  const e = etape(nom);
  const env = Object.fromEntries([...envDuJob(e.job), ...e.env].map(([k, v]) => [k, valeur(v, c)]));
  const sortie = join(c.outils, `sortie-${nom}`);
  const resume = join(c.outils, `resume-${nom}`);
  const script = join(c.outils, `script-${nom}.sh`);
  writeFileSync(script, e.script);
  const r = spawnSync("bash", ["--noprofile", "--norc", "-eo", "pipefail", script], {
    cwd: e.dossier ? join(c.depot, e.dossier) : c.depot,
    encoding: "utf8",
    env: {
      PATH: faux ? `${c.outils}:${process.env.PATH}` : process.env.PATH,
      HOME: process.env.HOME,
      RUNNER_TEMP: c.temp,
      GITHUB_OUTPUT: sortie,
      GITHUB_STEP_SUMMARY: resume,
      JOURNAL: c.journal,
      ...controle,
      ...env,
    },
  });
  const res = {
    code: r.status,
    stdout: r.stdout,
    stderr: r.stderr,
    sorties: lireSorties(sortie),
    resume: existsSync(resume) ? readFileSync(resume, "utf8") : "",
  };
  if (e.id) c.sorties[e.id] = res.sorties;
  // Aucune clé écrite : ni dans les flux, ni dans les fichiers de GitHub, ni sous RUNNER_TEMP ou le dossier jouet.
  const lieux = [
    ["la sortie", res.stdout],
    ["la sortie d'erreur", res.stderr],
    ["GITHUB_OUTPUT", existsSync(sortie) ? readFileSync(sortie, "utf8") : ""],
    ["GITHUB_STEP_SUMMARY", res.resume],
    ...[...fichiersSous(c.temp), ...fichiersSous(c.depot)].map((f) => [f, readFileSync(f, "latin1")]),
  ];
  for (const cle of Object.values(SECRETS))
    for (const [lieu, texte] of lieux) assert.ok(!texte.includes(cle), `« ${nom} » : une clé paraît dans ${lieu}`);
  return res;
};
const erreurs = (texte) => texte.split("\n").filter((x) => x.startsWith("::error::"));

// ——— Le README (décision 5) ———

test("README : l'arbre de « Structure » nomme paquet/ et pnpm-workspace.yaml", () => {
  const readme = readFileSync(join(RACINE, "README.md"), "utf8");
  const structure = readme.slice(readme.indexOf("## Structure"));
  const arbre = structure.slice(structure.indexOf("```") + 3, structure.indexOf("```", structure.indexOf("```") + 3));
  const l = lignes(arbre);
  assert.ok(l.some((x) => x.startsWith("paquet/") && x.includes("publié par .github/workflows/publier-paquet.yml")), "ligne paquet/ attendue");
  assert.ok(l.some((x) => x.startsWith("pnpm-workspace.yaml")), "ligne pnpm-workspace.yaml attendue");
});

// ——— Les lecteurs, sur des entrées piégées ———

test("lecteurs du banc : entrées piégées", () => {
  const w = ["jobs:", "  a:", "    env:", "      X: 1", "    steps:", "      - name: E", "        id: e", "        env:", "          A: ${{ inputs.version }}", "        run: |", "          echo a", "", "          echo b", "      # suite", "      - name: F", "        run: |", "          echo f"].join("\n");
  assert.deepEqual(paires(blocJob(w, "a"), "env", 4), [["X", "1"]]);
  const etapes = etapesDuJob(w, "a");
  assert.deepEqual(etapes.map(nomDEtape), ["E", "F"]);
  assert.ok(!etapes[0].includes("      - name: F"), "une étape s'arrête à la suivante");
  assert.equal(valeur("${{ !inputs.publier }}", { publier: false }), "true");
  assert.equal(valeur('"@maj-agency/skills"', {}), PACKAGE);
  assert.throws(() => valeur("${{ github.sha }}", {}), /expression inconnue/);
  assert.throws(() => valeur("${{ steps.x.outputs.y }}", { sorties: {} }), /n'a pas été jouée/);
  // CRLF et dernière ligne sans fin de ligne : mêmes lectures.
  const crlf = w.replace(/\n/g, "\r\n");
  assert.deepEqual(paires(blocJob(crlf, "a"), "env", 4), [["X", "1"]], "CRLF");
  assert.deepEqual(etapesDuJob(crlf, "a").map(nomDEtape), ["E", "F"], "CRLF");
  assert.deepEqual(sousCle(crlf, "jobs"), ["a:"], "CRLF");
  assert.deepEqual(etapesDuJob(w.trimEnd(), "a").at(-1).at(-1), "          echo f", "dernière ligne sans fin de ligne");
  // La variante la plus proche ne correspond pas : une clé voisine, un job au nom voisin, une étape plus indentée.
  assert.deepEqual(paires(blocJob(w.replace("    env:", "    envs:"), "a"), "env", 4), []);
  assert.deepEqual(blocJob(w, "ab"), []);
  assert.equal(nomDEtape(["        - name: E"]), undefined);
});

// ——— Déclencheur, droits, concurrence (décisions 6 et 7) ———

test("déclencheur, name et run-name (décision 6)", () => {
  assert.deepEqual(sousCle(W, "on"), ["workflow_dispatch:"]);
  const l = lignes(W);
  const entrees = paires(l, "inputs", 4).map(([k]) => k);
  assert.deepEqual(entrees, ["version", "publier"], "deux entrées, aucune autre");
  const entree = (nom) => {
    const i = l.findIndex((x) => x === `      ${nom}:`);
    return corps(l, i).map((x) => x.trim());
  };
  assert.ok(entree("version").includes("required: true") && entree("version").includes("type: string"));
  assert.ok(entree("publier").includes("type: boolean") && entree("publier").includes("default: false"));
  assert.ok(l.includes("name: Publier le paquet des skills"));
  assert.ok(l.includes("run-name: Publier le paquet des skills — ${{ inputs.version }} — ${{ inputs.publier && 'PUBLICATION' || 'ESSAI À BLANC' }}"));
});

test("droits et concurrency (décision 7)", () => {
  assert.ok(lignes(W).includes("permissions: {}"));
  assert.deepEqual(sousCle(W, "jobs"), ["publier:", "installer:"], "aucun autre job");
  assert.deepEqual(paires(blocJob(W, "publier"), "permissions", 4).map((p) => p.join(": ")), ["contents: read", "id-token: write"]);
  assert.deepEqual(paires(blocJob(W, "installer"), "permissions", 4).map((p) => p.join(": ")), ["contents: read"]);
  assert.deepEqual(sousCle(W, "concurrency"), ["group: publier-paquet", "cancel-in-progress: false"]);
});

// ——— Contrôler la version et la branche (décision 8) ———

test("contrôle de la version et de la branche : refus, passages et ordre (décision 8)", () => {
  assert.deepEqual(envDeLEtape("Contrôler la version et la branche"), {
    VERSION: "${{ inputs.version }}",
    BRANCH: "${{ github.ref_name }}",
    REF_TYPE: "${{ github.ref_type }}",
  });
  const cas = (version, branche, typeRef = "branch") => {
    const c = nouveauCas({ version, branche, typeRef });
    paquetJouet(c, "0.0.2");
    return jouer("Contrôler la version et la branche", c);
  };
  const refus = (r, motif) => {
    assert.equal(r.code, 1);
    const e = erreurs(r.stdout);
    assert.equal(e.length, 1, `une seule ligne ::error:: : ${r.stdout}`);
    assert.match(e[0], motif);
  };
  refus(cas("1.2", "main"), /n'est pas au format X\.Y\.Z/);
  refus(cas("0.0.2", "main", "tag"), /depuis une branche, pas depuis une étiquette/);
  refus(cas("0.0.3", "main"), /diffère de celle de paquet\/package\.json/);
  refus(cas("0.1.0", "feat/x"), /diffère de celle de paquet\/package\.json/);
  assert.equal(cas("0.0.2", "main").code, 0);
  assert.equal(cas("0.0.2", "feat/x").code, 0);
  // L'ordre : le premier contrôle qui échoue parle seul.
  refus(cas("1.2", "main", "tag"), /n'est pas au format/);
  refus(cas("0.0.3", "feat/x"), /diffère de celle de paquet\/package\.json/);
  // Une version hors 0.0.x, égale à celle de paquet/package.json, hors de main : refus de la branche.
  const c = nouveauCas({ version: "0.1.0", branche: "feat/x" });
  paquetJouet(c, "0.1.0");
  refus(jouer("Contrôler la version et la branche", c), /ne se publie que depuis main/);
  const m = nouveauCas({ version: "0.1.0", branche: "main" });
  paquetJouet(m, "0.1.0");
  assert.equal(jouer("Contrôler la version et la branche", m).code, 0);
});

// ——— Node et npm (décision 9) ———

test("Node 22, registre npmjs.com, pas de pnpm dans le job publier (décision 9)", () => {
  const b = blocJob(W, "publier").map((x) => x.trim());
  assert.ok(b.includes("node-version: 22"));
  assert.ok(b.includes("registry-url: https://registry.npmjs.org"));
  assert.ok(!b.some((x) => x.includes("pnpm/action-setup")));
});

test("la version d'npm : 11.5.1 passe, plus ancienne s'installe, sinon refus (décision 9)", () => {
  const cas = (avant, apres) => {
    const c = nouveauCas({ version: "0.0.1", branche: "main", publier: false });
    return { c, r: jouer("Vérifier la version d'npm (11.5.1 au moins)", c, { controle: { FAUX_NPM_AVANT: avant, FAUX_NPM_APRES: apres } }) };
  };
  let { c, r } = cas("11.5.1", "11.5.1");
  assert.equal(r.code, 0);
  assert.ok(!journal(c).some((x) => x.startsWith("npm|install")), "aucune installation");
  ({ c, r } = cas("10.9.0", "11.21.0"));
  assert.equal(r.code, 0);
  assert.ok(journal(c).some((x) => x.startsWith("npm|install --global npm@11.21.0|")));
  ({ c, r } = cas("10.9.0", "10.9.0"));
  assert.equal(r.code, 1);
  assert.match(erreurs(r.stdout)[0], /plus ancien que 11\.5\.1/);
});

// ——— Lire le registre (décision 10) ———

const REGISTRE = "Refuser une version déjà publiée";
const E404 = JSON.stringify({ error: { code: "E404", summary: "Not Found" } });
const registre = (c, sortie, code = 0, erreur = "") =>
  jouer(REGISTRE, c, { controle: { FAUX_SORTIE: sortie, FAUX_CODE: String(code), FAUX_ERREUR: erreur } });

test("lecture du registre : clé, versions, E404 et registre illisible (décision 10)", () => {
  assert.equal(etape(REGISTRE).id, "registre");
  assert.deepEqual(envDeLEtape(REGISTRE), { NODE_AUTH_TOKEN: "${{ secrets.NPM_TOKEN }}" });
  const avec = (version) => nouveauCas({ version, branche: "main", secrets: SECRETS });

  const sansCle = nouveauCas({ version: "0.0.1", branche: "main", secrets: {} });
  let r = registre(sansCle, E404, 1);
  assert.equal(r.code, 1);
  assert.match(erreurs(r.stdout)[0], /secret NPM_TOKEN absent : un paquet restreint ne se lit pas sans clé de lecture/);
  assert.deepEqual(journal(sansCle), [], "npm n'est pas appelé");

  let c = avec("0.0.2");
  r = registre(c, '["0.0.1","0.0.2"]');
  assert.equal(r.code, 1);
  assert.match(erreurs(r.stdout)[0], /la version 0\.0\.2 de @maj-agency\/skills est déjà publiée/);
  assert.match(journal(c)[0], /^npm\|view @maj-agency\/skills versions --json\|.*\|NODE_AUTH_TOKEN=cle-lecture-FACTICE-7f3a$/);

  for (const forme of ['["0.0.1"]', '"0.0.1"']) {
    r = registre(avec("0.0.1"), forme);
    assert.equal(r.code, 1, forme);
    assert.match(erreurs(r.stdout)[0], /déjà publiée/);
    c = avec("0.0.2");
    r = registre(c, forme);
    assert.equal(r.code, 0, forme);
    assert.deepEqual(c.sorties.registre, { premiere: "false" });
  }

  c = avec("0.0.1");
  r = registre(c, E404, 1, "npm error code E404\n");
  assert.equal(r.code, 0);
  assert.deepEqual(c.sorties.registre, { premiere: "true" });

  // Amendement de l'architecte à la décision 10 : un E404 pour une version autre que la première est refusé, car une clé
  // valide sans droit de lecture reçoit aussi un E404 sur un paquet restreint qui existe.
  c = avec("0.0.2");
  r = registre(c, E404, 1, "npm error code E404\n");
  assert.equal(r.code, 1);
  assert.equal(erreurs(r.stdout).length, 1);
  assert.match(erreurs(r.stdout)[0], /introuvable \(E404\) pour la version 0\.0\.2, qui n'est pas la première : la clé de lecture NPM_TOKEN ne voit peut-être pas le paquet/);
  assert.deepEqual(c.sorties.registre, {}, "aucune sortie premiere");

  for (const sortie of [JSON.stringify({ error: { code: "E401" } }), JSON.stringify({ error: { summary: "x" } }), "pas du JSON"]) {
    r = registre(avec("0.0.1"), sortie, 1, "TEXTE-DE-L-ERREUR\n");
    assert.equal(r.code, 1, sortie);
    const iSortie = r.stdout.indexOf(sortie);
    const iErreur = r.stdout.indexOf("TEXTE-DE-L-ERREUR");
    const iRefus = r.stdout.indexOf("registre illisible");
    assert.ok(iSortie >= 0 && iSortie < iErreur && iErreur < iRefus, `sortie, erreur puis refus : ${r.stdout}`);
    assert.equal(erreurs(r.stdout).length, 1);
  }
});

// ——— L'archive (décision 11) ———

const ARCHIVE = "Préparer l'archive";
const VERIFIER = "Vérifier l'archive";
const VERSION_DU_PAQUET = JSON.parse(readFileSync(join(RACINE, "paquet/package.json"), "utf8")).version;
// Le vrai npm pack, dans une copie de paquet/ : l'archive et la sortie `archive` de l'étape.
const preparer = (c) => {
  cpSync(join(RACINE, "paquet"), join(c.depot, "paquet"), { recursive: true });
  return jouer(ARCHIVE, c, { faux: false });
};
const archiveJouet = (c, fichiers) => {
  const d = join(c.outils, `jouet-${Object.keys(fichiers).length}-${Math.random().toString(36).slice(2)}`);
  for (const [f, contenu] of Object.entries(fichiers)) {
    mkdirSync(join(d, "package", f, ".."), { recursive: true });
    writeFileSync(join(d, "package", f), contenu);
  }
  const tgz = join(c.temp, `${d.split("/").pop()}.tgz`);
  assert.equal(spawnSync("tar", ["-czf", tgz, "package"], { cwd: d }).status, 0);
  return tgz;
};

test("l'archive : npm pack, sa sortie, et sa vérification (décision 11)", () => {
  const e = etape(ARCHIVE);
  assert.equal(e.id, "archive");
  assert.equal(e.dossier, "paquet");
  for (const nom of [VERIFIER, "Publier"]) assert.equal(envDeLEtape(nom).ARCHIVE, "${{ steps.archive.outputs.archive }}", nom);

  const c = nouveauCas({ version: VERSION_DU_PAQUET, branche: "main" });
  const r = preparer(c);
  assert.equal(r.code, 0, r.stderr);
  const attendue = join(c.temp, `maj-agency-skills-${VERSION_DU_PAQUET}.tgz`);
  assert.deepEqual(c.sorties.archive, { archive: attendue });
  assert.ok(existsSync(attendue));
  const v = jouer(VERIFIER, c);
  assert.equal(v.code, 0, v.stdout);

  const manifeste = (o) => JSON.stringify({ name: PACKAGE, version: VERSION_DU_PAQUET, ...o });
  const refus = (fichiers, motif) => {
    c.sorties.archive = { archive: archiveJouet(c, fichiers) };
    const x = jouer(VERIFIER, c);
    assert.equal(x.code, 1, x.stdout);
    assert.match(x.stdout, motif);
  };
  refus({ "package.json": manifeste(), "index.mjs": "", "secret.txt": "" }, /fichier hors de files : package\/secret\.txt/);
  refus({ "package.json": manifeste({ name: "@maj-agency/autre" }), "index.mjs": "" }, /nom @maj-agency\/autre/);
  refus({ "package.json": manifeste({ version: "9.9.9" }), "index.mjs": "" }, /version 9\.9\.9/);
});

// ——— Publier et le résumé (décisions 12 et 13) ———

const PUBLIER = "Publier";
const VOIES = {
  cle: "clé de première publication",
  confiance: "publication de confiance",
  existe: "publication de confiance (le paquet existe : la clé de première publication n'est pas lue)",
};

test("publier : la clé de première publication n'est lue que pour la première version (décisions 12 et 13)", () => {
  const e = etape(PUBLIER);
  assert.equal(e.id, "publier");
  const env = envDeLEtape(PUBLIER);
  assert.equal(env.PREMIERE, "${{ steps.registre.outputs.premiere }}");
  assert.equal(env.NPM_TOKEN_PREMIERE, "${{ secrets.NPM_TOKEN_PREMIERE }}");
  assert.equal(W.split("secrets.NPM_TOKEN_PREMIERE").length - 1, 1, "le secret n'est branché qu'une fois");
  assert.equal(envDeLEtape("Résumé").VOIE, "${{ steps.publier.outputs.voie }}");
  const etapes = etapesDuJob(W, "publier");
  const resume = etapes.at(-1);
  assert.equal(nomDEtape(resume), "Résumé", "le résumé est la dernière étape du job publier");
  assert.ok(!resume.some((x) => /^\s+if:/.test(x)), "le résumé n'a pas de ligne if:");

  // Une chaîne : registre (E404 ou une liste), archive (vrai npm pack), Publier (faux npm), Résumé.
  const chaine = ({ publier, secrets, registreSortie, version = VERSION_DU_PAQUET }) => {
    const c = nouveauCas({ version, branche: "main", publier, secrets });
    registre(c, registreSortie, registreSortie === E404 ? 1 : 0);
    assert.equal(preparer(c).code, 0);
    writeFileSync(c.journal, "");
    const p = jouer(PUBLIER, c);
    return { c, p, publications: journal(c).filter((x) => x.startsWith("npm|publish")) };
  };
  const archive = (c) => c.sorties.archive.archive;

  // Première version, avec la clé : la clé passe dans NODE_AUTH_TOKEN.
  for (const publier of [false, true]) {
    const { c, p, publications } = chaine({ publier, secrets: SECRETS, registreSortie: E404 });
    assert.equal(p.code, 0, p.stderr);
    assert.ok(p.stdout.split("\n").includes(VOIES.cle));
    assert.deepEqual(c.sorties.publier, { voie: VOIES.cle });
    const sec = publier ? "" : " --dry-run";
    assert.deepEqual(publications, [`npm|publish ${archive(c)} --access restricted${sec}|${c.depot}|NODE_AUTH_TOKEN=${SECRETS.NPM_TOKEN_PREMIERE}`]);
    const r = jouer("Résumé", c);
    assert.equal(r.code, 0);
    assert.match(r.resume, publier ? /Version publiée/ : /Essai à blanc réussi/);
    assert.ok(r.resume.includes(`\`${PACKAGE}@${VERSION_DU_PAQUET}\`, branche \`main\``));
    assert.ok(r.resume.includes(`voie : ${VOIES.cle}`));
  }

  // Première version, sans la clé : publication de confiance.
  let { c, p, publications } = chaine({ publier: true, secrets: { NPM_TOKEN: SECRETS.NPM_TOKEN }, registreSortie: E404 });
  assert.equal(p.code, 0);
  assert.ok(p.stdout.split("\n").includes(VOIES.confiance));
  assert.deepEqual(c.sorties.publier, { voie: VOIES.confiance });
  assert.deepEqual(publications, [`npm|publish ${archive(c)} --access restricted|${c.depot}|NODE_AUTH_TOKEN=`]);
  assert.match(jouer("Résumé", c).resume, /voie : publication de confiance$/m);

  // Le paquet existe, la clé présente : elle n'est pas lue.
  // Le paquet existe en 0.0.1 (forme relevée), la version lancée est 0.0.2 : la chaîne va jusqu'à Publier.
  ({ c, p, publications } = chaine({ publier: true, secrets: SECRETS, registreSortie: '["0.0.1"]', version: "0.0.2" }));
  assert.equal(p.code, 0);
  assert.ok(p.stdout.split("\n").includes(VOIES.existe));
  assert.deepEqual(c.sorties.publier, { voie: VOIES.existe });
  assert.deepEqual(publications, [`npm|publish ${archive(c)} --access restricted|${c.depot}|NODE_AUTH_TOKEN=`]);
  const r = jouer("Résumé", c);
  assert.ok(r.resume.includes("`@maj-agency/skills@0.0.2`, branche `main`"));
  assert.ok(r.resume.includes(`voie : ${VOIES.existe}`));
});

// ——— Le job installer (décision 14) ———

test("le job installer : forme (décision 14)", () => {
  const b = blocJob(W, "installer");
  const cles = b.filter((x) => /^ {4}\S/.test(x)).map((x) => x.trim());
  for (const l of ["needs: publier", "if: inputs.publier", "timeout-minutes: 15"]) assert.ok(cles.includes(l), l);
  const actions = b.filter((x) => /^\s+(- )?uses:/.test(x)).map((x) => x.trim().replace(/^- /, "").match(/^uses: ([^@]+)@/)[1]);
  assert.deepEqual(actions, ["pnpm/action-setup", "actions/setup-node"]);
  const t = b.map((x) => x.trim());
  assert.ok(t.includes("with: { version: 10.28.0 }"));
  assert.ok(t.includes("with: { node-version: 22 }"));
});

const INSTALLER = "Installer la version publiée";
test("le job installer : le script (décision 14)", () => {
  assert.deepEqual(envDeLEtape(INSTALLER), { NPM_TOKEN: "${{ secrets.NPM_TOKEN }}" });
  const cas = (secrets, installee) => {
    const c = nouveauCas({ version: "0.0.2", branche: "main", publier: true, secrets });
    const r = jouer(INSTALLER, c, { controle: { FAUX_VUES_VIDES: "2", FAUX_VUE: "0.0.2", FAUX_INSTALLEE: installee } });
    return { c, r };
  };

  let { c, r } = cas({}, "0.0.2");
  assert.equal(r.code, 1);
  assert.match(erreurs(r.stdout)[0], /secret NPM_TOKEN absent : un paquet restreint ne se lit pas sans clé de lecture/);
  assert.deepEqual(journal(c), [], "ni npm ni pnpm appelés");

  ({ c, r } = cas(SECRETS, "0.0.2"));
  assert.equal(r.code, 0, r.stdout + r.stderr);
  assert.ok(r.stdout.split("\n").includes("installé : @maj-agency/skills@0.0.2"));
  const j = journal(c);
  assert.equal(j.filter((x) => x.startsWith("npm|view @maj-agency/skills@0.0.2 version|")).length, 3);
  assert.equal(j.filter((x) => x.startsWith("sleep|10|")).length, 2);
  const add = j.filter((x) => x.startsWith("pnpm|"));
  assert.equal(add.length, 1);
  const [, args, dossier] = add[0].split("|");
  assert.equal(args, "add @maj-agency/skills@0.0.2");
  assert.ok(dossier.startsWith(`${c.temp}/installer.`), `dossier sous RUNNER_TEMP : ${dossier}`);
  assert.deepEqual(JSON.parse(readFileSync(join(dossier, "package.json"), "utf8")), { name: "sonde-installer", private: true });
  assert.equal(readFileSync(join(dossier, ".npmrc"), "utf8"), "//registry.npmjs.org/:_authToken=${NPM_TOKEN}\n");

  ({ r } = cas(SECRETS, "0.0.1"));
  assert.equal(r.code, 1);
  assert.match(erreurs(r.stdout)[0], /version installée 0\.0\.1, attendue 0\.0\.2/);
});

// ——— Aucune clé écrite par le workflow (statique ; le dynamique est dans chaque cas joué) ———

test("aucune clé écrite : les secrets ne sont branchés qu'où il faut, et jamais écrits par un script", () => {
  const ou = (secret) =>
    sousCle(W, "jobs")
      .map((x) => x.replace(/:$/, ""))
      .flatMap((job) => etapesDuJob(W, job))
      .filter((b) => b.some((x) => x.trim().endsWith(`\${{ secrets.${secret} }}`)))
      .map(nomDEtape);
  assert.equal(W.split("${{ secrets.NPM_TOKEN }}").length - 1, 2);
  assert.deepEqual(ou("NPM_TOKEN"), [REGISTRE, INSTALLER]);
  assert.deepEqual(ou("NPM_TOKEN_PREMIERE"), [PUBLIER]);
  for (const [nom, env] of [[REGISTRE, "NODE_AUTH_TOKEN"], [INSTALLER, "NPM_TOKEN"], [PUBLIER, "NPM_TOKEN_PREMIERE"]])
    assert.ok(etape(nom).env.some(([k, v]) => k === env && v.startsWith("${{ secrets.")), `${nom} : le secret dans son env:`);
  const nomme = /\$\{?(NPM_TOKEN_PREMIERE|NPM_TOKEN|NODE_AUTH_TOKEN)\b/;
  for (const job of ["publier", "installer"])
    for (const b of etapesDuJob(W, job).filter(nomDEtape)) {
      const { script } = etape(nomDEtape(b));
      for (const l of script.split("\n").filter((x) => nomme.test(x)))
        assert.ok(!/\b(echo|printf|tee)\b/.test(l) && !/>/.test(l), `${nomDEtape(b)} : une clé écrite par « ${l.trim()} »`);
    }
});
