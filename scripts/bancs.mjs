// Les bancs du dépôt en groupes, pour que la CI les joue en jobs parallèles (`.github/workflows/ci.yml`).
// `pnpm test` reste la référence : il joue tous les bancs d'un coup, et les groupes en sont une partition
// exacte (chaque fichier dans un seul groupe, aucun oublié), lue dans les mêmes motifs.
//
//   node scripts/bancs.mjs jouer <groupe> [--tranche i/n]   joue un groupe (rapides, poses, references)
//   node scripts/bancs.mjs lourds [--base <ref>]            écrit lourds=true|false (et dans GITHUB_OUTPUT)
//
// Les bancs de pose (`poses`, `references`) posent un vrai projet et y lancent les vrais outils : ce sont eux
// qui font la durée de la CI. Ils sautent sur une PR de documentation seule, et sur elle seulement : tout
// fichier hors de la liste DOCUMENTATION_SEULE, un diff vide ou illisible les font jouer.
import { spawnSync } from "node:child_process";
import { appendFileSync, globSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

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

// Vrai sauf quand chaque fichier du diff est de la documentation seule. Un diff vide joue tout.
export const bancsLourds = (fichiers) =>
  fichiers.length === 0 ||
  fichiers.some((f) => !DOCUMENTATION_SEULE.some((re) => re.test(f)));

const diff = (base) => {
  const r = spawnSync("git", ["diff", "--name-only", `${base}...HEAD`], {
    cwd: RACINE,
    encoding: "utf8",
  });
  return r.status === 0 ? r.stdout.split("\n").filter(Boolean) : null;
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
    const fichiers = fichiersDuGroupe(groupe, tous);
    const manquants = fichiers.filter((f) => !tous.includes(f));
    if (manquants.length) {
      console.error(
        `bancs absents des motifs de pnpm test : ${manquants.join(", ")}`,
      );
      return 2;
    }
    const tranche = option(args, "--tranche");
    const r = spawnSync(
      process.execPath,
      ["--test", ...(tranche ? [`--test-shard=${tranche}`] : []), ...fichiers],
      { cwd: RACINE, stdio: "inherit" },
    );
    return r.status ?? 1;
  }
  console.error(
    "usage : node scripts/bancs.mjs jouer <rapides|poses|references> [--tranche i/n] | lourds [--base <ref>]",
  );
  return 2;
};

if (process.argv[1] === fileURLToPath(import.meta.url))
  process.exit(principal(process.argv.slice(2)));
