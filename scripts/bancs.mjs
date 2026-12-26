// Les bancs du dépôt en groupes, pour que la CI les joue en jobs parallèles (`.github/workflows/ci.yml`).
// `pnpm test` reste la référence : il joue tous les bancs d'un coup, et les groupes en sont une partition
// exacte (chaque fichier dans un seul groupe, aucun oublié), lue dans les mêmes motifs.
//
//   node scripts/bancs.mjs jouer <groupe> [--tranche i/n]   joue un groupe (rapides, poses, references)
//   node scripts/bancs.mjs jouer rapides --base <ref>       sur un diff de documentation seule, les seuls bancs qui en lisent un fichier
//   node scripts/bancs.mjs jouer poses --part <i>/2         joue une des deux parts de poses (spec strategie-de-ci, A-8)
//   node scripts/bancs.mjs lourds [--base <ref>]            écrit lourds=true|false (et dans GITHUB_OUTPUT)
//
// Les bancs de pose (`poses`, `references`) posent un vrai projet et y lancent les vrais outils : ce sont eux
// qui font la durée de la CI. Ils sautent sur une PR de documentation seule, et sur elle seulement : tout
// fichier hors de la liste DOCUMENTATION_SEULE, un diff vide ou illisible les font jouer.
//
// Les bancs de `rapides` se choisissent un par un sur ce même diff (spec strategie-de-ci, A-7) : `scripts/bancs-lisent.json`
// déclare la documentation que chacun lit, comme le dit `.claude/rules/documentation-seule.md`.
import { spawnSync } from "node:child_process";
import { appendFileSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  correspond,
  valider,
} from "../skills/monorepo/documentation-seule/references/scripts/verify/documentation-seule.mjs";

const RACINE = fileURLToPath(new URL("..", import.meta.url));

export const LOURDS = {
  poses: ["scripts/poses.test.mjs"],
  references: [
    "scripts/references-posees.test.mjs",
    "scripts/socle-pose-passe-son-gate.test.mjs",
    "scripts/check-doc-seule.test.mjs",
  ],
};
export const GROUPES = ["rapides", ...Object.keys(LOURDS)];

// Les fichiers qu'aucun banc de pose ne lit : les SKILL.md (la pose les rejoue à la main, `pose-du-socle.mjs`),
// les notes et la documentation du dépôt. Tout ce qui est sous `references/` est posé, donc lu : jamais ici.
export const DOCUMENTATION_SEULE = [
  /^skills\/[^/]+\/[^/]+\/SKILL\.md$/,
  /^(README|NOTES-DE-VERSION|CLAUDE|CONTEXT|GLOSSARY)\.md$/,
  /^docs\//,
];

// Les motifs de `pnpm test`, lus dans package.json : une seule source.
export const motifs = (scriptTest) =>
  [...scriptTest.matchAll(/'([^']+)'/g)].map((m) => m[1]);

export const tousLesBancs = (racine = RACINE) => {
  const { scripts } = JSON.parse(
    readFileSync(join(racine, "package.json"), "utf8"),
  );
  return [
    ...new Set(
      motifs(scripts.test).flatMap((m) => globSync(m, { cwd: racine })),
    ),
  ].sort();
};

export const fichiersDuGroupe = (groupe, tous) => {
  if (groupe === "rapides") {
    const lourds = new Set(Object.values(LOURDS).flat());
    return tous.filter((f) => !lourds.has(f));
  }
  if (!LOURDS[groupe])
    throw new Error(
      `groupe inconnu : ${groupe} (attendu : ${GROUPES.join(", ")})`,
    );
  return LOURDS[groupe];
};

// La part de `poses` à jouer, passée à `scripts/poses.test.mjs` par cette variable : ce banc choisit ses travaux lui-même.
export const VARIABLE_PART = "POSES_PART";
/** `"1/2"` ou `"2/2"` : `{ i, n }`. Absente : `null`, tout joue. Toute autre écriture est refusée. */
export const lirePart = (texte) => {
  if (texte === undefined) return null;
  const m = /^([12])\/2$/.exec(texte);
  if (!m) throw new Error(`part mal écrite : « ${texte} » (attendu : 1/2 ou 2/2)`);
  return { i: Number(m[1]), n: 2 };
};

// Vrai sauf quand chaque fichier du diff est de la documentation seule. Un diff vide joue tout.
export const bancsLourds = (fichiers) =>
  fichiers.length === 0 ||
  fichiers.some((f) => !DOCUMENTATION_SEULE.some((re) => re.test(f)));

export const DECLARATIONS = "scripts/bancs-lisent.json";
const FICHE = ".claude/rules/documentation-seule.md";

/** Les déclarations validées, `{ controles: [{ nom, lit }], inconnus: [nom] }` ; null si le fichier est absent, illisible ou mal formé. */
export const lireDeclarations = (racine = RACINE) => {
  try {
    const d = valider(JSON.parse(readFileSync(join(racine, DECLARATIONS), "utf8")));
    const { controles, inconnus } = d ?? {};
    return Array.isArray(controles) &&
      Array.isArray(inconnus) &&
      inconnus.every((n) => typeof n === "string")
      ? { controles, inconnus }
      : null;
  } catch {
    return null;
  }
};

/**
 * Les bancs de `bancs` à jouer sur le diff `fichiers` (null : illisible), `{ choisis, raison }`. Tout joue, sauf sur un
 * diff de documentation seule : là, un banc déclaré ne joue que s'il lit un fichier du diff.
 */
export const choisirBancs = (bancs, fichiers, declarations) => {
  const tout = (raison) => ({ choisis: bancs, raison: `${raison} : tout joue` });
  if (fichiers === null) return tout("diff illisible");
  if (fichiers.length === 0) return tout("diff vide");
  if (bancsLourds(fichiers)) return tout("le diff ne touche pas que de la documentation");
  if (!declarations) return tout(`${DECLARATIONS} illisible`);
  const lit = new Map(declarations.controles.map((c) => [c.nom, c.lit]));
  return {
    choisis: bancs.filter(
      (b) =>
        declarations.inconnus.includes(b) ||
        !lit.has(b) ||
        fichiers.some((f) => lit.get(b).some((d) => correspond(d, f))),
    ),
    raison: `documentation seule (${fichiers.length} fichier(s))`,
  };
};

/** Une phrase par écart entre les bancs `tous` et les déclarations, qui nomme le banc ; aucune : conforme. */
export const ecartsDesDeclarations = (tous, declarations) => {
  if (!declarations) return [`${DECLARATIONS} : absent, illisible ou mal formé. Voir ${FICHE}.`];
  const { controles, inconnus } = declarations;
  const declares = controles.map((c) => c.nom);
  const lourds = Object.values(LOURDS).flat();
  return [
    ...tous
      .filter((b) => !declares.includes(b) && !inconnus.includes(b))
      .map((b) => `${b} : banc sans déclaration dans ${DECLARATIONS}. Voir ${FICHE}.`),
    ...[...new Set([...declares, ...inconnus])]
      .filter((n) => !tous.includes(n))
      .map((n) => `${n} : déclaration sans banc dans ${DECLARATIONS}. Voir ${FICHE}.`),
    ...declares
      .filter((n) => inconnus.includes(n))
      .map((n) => `${n} : à la fois dans « controles » et dans « inconnus » de ${DECLARATIONS}. Voir ${FICHE}.`),
    ...lourds
      .filter((b) => inconnus.includes(b) || controles.some((c) => c.nom === b && c.lit.length > 0))
      .map((b) => `${b} : un banc de poses ou de references saute sur un diff de documentation seule, il ne peut donc ni en lire ni être dans « inconnus ». Le passer dans rapides (LOURDS de scripts/bancs.mjs). Voir ${FICHE}.`),
  ];
};

// Un renommage compte pour ses deux chemins (`--no-renames`) : un script déplacé sous docs/ reste un diff de code.
const diff = (base) => {
  const r = spawnSync(
    "git",
    ["diff", "--name-only", "--no-renames", "-z", `${base}...HEAD`],
    { cwd: RACINE, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 },
  );
  return r.status === 0 ? r.stdout.split("\0").filter(Boolean) : null;
};

const option = (args, nom) => {
  const i = args.indexOf(nom);
  return i < 0 ? undefined : args[i + 1];
};

const principal = (args) => {
  const [commande, groupe] = args;
  if (commande === "lourds") {
    const fichiers = diff(option(args, "--base") ?? "origin/main");
    const lourds = fichiers === null ? true : bancsLourds(fichiers);
    const ligne = `lourds=${lourds}`;
    console.log(
      fichiers === null
        ? `${ligne} (diff illisible : tout joue)`
        : `${ligne} (${fichiers.length} fichier(s) dans le diff)`,
    );
    if (process.env.GITHUB_OUTPUT)
      appendFileSync(process.env.GITHUB_OUTPUT, `${ligne}\n`);
    return 0;
  }
  if (commande === "jouer") {
    const tous = tousLesBancs();
    let fichiers = fichiersDuGroupe(groupe, tous);
    const manquants = fichiers.filter((f) => !tous.includes(f));
    if (manquants.length) {
      console.error(
        `bancs absents des motifs de pnpm test : ${manquants.join(", ")}`,
      );
      return 2;
    }
    const tranche = option(args, "--tranche");
    const env = { ...process.env };
    delete env[VARIABLE_PART]; // une part héritée du terminal ne réduit pas un groupe joué sans --part
    if (args.includes("--part")) {
      const part = option(args, "--part") ?? "";
      try {
        lirePart(part);
        if (groupe !== "poses") throw new Error(`--part ne vaut que pour poses, pas pour ${groupe}`);
      } catch (e) {
        console.error(e.message);
        return 2;
      }
      env[VARIABLE_PART] = part;
    }
    if (args.includes("--base")) {
      const base = option(args, "--base") ?? "";
      if (groupe !== "rapides" || !base || base.startsWith("-")) {
        console.error(
          groupe === "rapides"
            ? "--base demande une référence git"
            : `--base ne vaut que pour rapides, pas pour ${groupe}`,
        );
        return 2;
      }
      // Avant les tranches : chacune écrit la même ligne, pour le groupe entier.
      const { choisis, raison } = choisirBancs(fichiers, diff(base), lireDeclarations());
      console.log(
        `${groupe}, ${raison} — ${choisis.length} banc(s) choisi(s), ${fichiers.length - choisis.length} sauté(s) : ${choisis.join(", ") || "aucun"}`,
      );
      if (choisis.length === 0) {
        console.log("aucun banc à jouer : aucun ne lit un fichier du diff");
        return 0;
      }
      fichiers = choisis;
    }
    const r = spawnSync(
      process.execPath,
      ["--test", ...(tranche ? [`--test-shard=${tranche}`] : []), ...fichiers],
      { cwd: RACINE, stdio: "inherit", env },
    );
    return r.status ?? 1;
  }
  console.error(
    "usage : node scripts/bancs.mjs jouer <rapides|poses|references> [--tranche i/n] [--part i/2] [--base <ref>] | lourds [--base <ref>]",
  );
  return 2;
};

if (process.argv[1] === fileURLToPath(import.meta.url))
  process.exit(principal(process.argv.slice(2)));
