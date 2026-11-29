/**
 * Périmètre de la mutation « règles qui ont des preuves » (skill socle-tests, ADR « score de mutation »).
 *
 * Un projet suivi par Anchorpost commit un index, `anchorpost/anchorpost.json` (schéma "2" ou "3"). Chaque
 * règle y porte sa réalisation (`realisation.status`), sa criticité (`criticality.level`, absente pour une
 * règle « à classer ») et les fichiers de code qui la réalisent (`code`, champ du standard). Le périmètre est
 * l'union des `code` des règles qui ont des preuves : `proven` au schéma 2 ; `proven` et `partial` au schéma 3,
 * où « prouvée » demande chaque cas attendu prouvé et où une règle qui a des preuves sans être prouvée est
 * « partielle » (spec de la preuve suffisante, § 2) : ses tests existent, leur force se mesure (§ 7, règle de la mesure par règle).
 *
 * Ce module lit le JSON lui-même : il n'importe pas le paquet `@maj-agency/anchorpost`. Aucun
 * identifiant n'y est analysé : une clé de règle est portée telle que l'index l'écrit, zéros de tête
 * compris (`RULE_NORD_LIC-05`), et l'ordre est celui de l'index, qui est trié et stable.
 *
 * Sans index, ou d'un autre schéma : périmètre vide, la raison est dite, sortie 0. Le standard vaut
 * pour tous les projets, Anchorpost est une option par-dessus.
 *
 *   node scripts/verify/mutation-regles.mjs --list      le périmètre du dépôt, un fichier par ligne
 *   node scripts/verify/mutation-regles.mjs --lancer    (depuis un paquet) Stryker sur les fichiers
 *                                                       du paquet ; périmètre vide : rien n'est lancé
 *
 * Le rapport des survivants par règle est écrit par `mutation-regles-synthese.mjs`. Ce n'est pas un
 * plancher : `mutation:regles` ne refuse rien en V1 ; le plancher reste celui du noyau (`mutation`).
 *
 * Variables lues (ici et par la configuration Stryker qui importe ce module) : `PROJET_RACINE` (racine du dépôt ; par défaut, deux dossiers au-dessus du script) ;
 * `STRYKER_MUTATE` (essai local : des fichiers séparés par des virgules, relatifs au paquet, qui
 * remplacent le périmètre de l'index — la configuration les lit, `--lancer` ne court-circuite pas).
 * Sorties : 0 (y compris périmètre vide) · le code de Stryker s'il échoue · 2 usage.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, realpathSync, statSync } from "node:fs";
import { isAbsolute, join, posix, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const INDEX = "anchorpost/anchorpost.json";
export const SCHEMAS = ["2", "3"];
/** Les réalisations retenues, par schéma : celles d'une règle qui a des preuves. */
export const RETENUES = { 2: ["proven"], 3: ["proven", "partial"] };
const NIVEAUX = ["low", "medium", "high"];

const CODE_MUTABLE = /\.[cm]?[jt]sx?$/;
const PAS_DU_CODE = /\.(?:spec|test|e2e-spec|property\.spec|d)\.[cm]?[jt]sx?$/;
// Du câblage, des formes ou du code généré, pas de la logique : un mutant y survit toujours. Une partie
// de ces exclusions est celle de `coverage-diff-regles.mjs` (modules, migrations, types générés, `main.ts`).
const CABLAGE = [
  /\.(?:controller|module)\.[cm]?[jt]sx?$/,
  /(^|\/)(?:dto|templates|migrations)\//,
  /(^|\/)db\/types\.ts$/,
  /(^|\/)main\.ts$/,
];

/** Chemin du dépôt, en slashs et sans `./` ; `null` s'il sort du dépôt (absolu, `..`, vide). */
export function normaliser(chemin) {
  if (typeof chemin !== "string" || chemin.includes("\0")) return null;
  const c = posix.normalize(chemin.trim().replaceAll("\\", "/"));
  if (c === "." || c === ".." || c.startsWith("../") || c.startsWith("/") || c[1] === ":") return null;
  return c;
}

/**
 * Le périmètre d'un index.
 *
 * @param index  l'index parsé ; `undefined` : aucun index ; autre valeur non objet (`null` d'un JSON
 *               illisible comprise) : index illisible.
 * @param existe `(cheminDuDepot) => boolean`, vrai si le chemin est un fichier du dépôt.
 * @returns `fichiers` triés et sans doublon ; `regles` : pour chaque règle retenue qui a des fichiers
 *          retenus, `{ regle, criticite, fichiers }` (`criticite` : `low`, `medium`, `high`, ou `null` pour
 *          « à classer »), dans l'ordre de l'index ; `ecartes` : `{ regle, chemin,
 *          motif }` pour un chemin laissé de côté ; `raison` quand `fichiers` est vide.
 */
export function perimetre(index, existe) {
  const vide = (raison) => ({ fichiers: [], regles: [], ecartes: [], raison });
  if (index === undefined) return vide(`pas d'index ${INDEX} : le projet ne suit pas Anchorpost, rien à muter`);
  if (index === null || typeof index !== "object" || Array.isArray(index)) {
    return vide(`index ${INDEX} illisible : rien à muter`);
  }
  if (!SCHEMAS.includes(index.schema)) {
    return vide(`index ${INDEX} de schéma ${JSON.stringify(index.schema)}, la mutation lit les schémas "2" et "3" : rien à muter`);
  }
  if (!Array.isArray(index.rules)) return vide(`index ${INDEX} sans liste de règles : rien à muter`);

  const prouvees = index.rules.filter((r) => RETENUES[index.schema].includes(r?.realisation?.status));
  const quoi = index.schema === "3" ? "prouvée(s) ou partielle(s)" : "prouvée(s)";
  const ecartes = [];
  const regles = [];
  for (const r of prouvees) {
    const regle = String(r.key ?? r.id ?? "?");
    const criticite = NIVEAUX.includes(r?.criticality?.level) ? r.criticality.level : null;
    const retenus = [];
    for (const brut of Array.isArray(r.code) ? r.code : []) {
      const chemin = normaliser(brut);
      if (chemin === null) ecartes.push({ regle, chemin: String(brut), motif: "hors du dépôt" });
      else if (!existe(chemin)) ecartes.push({ regle, chemin, motif: "absent du dépôt" });
      else if (!CODE_MUTABLE.test(chemin) || PAS_DU_CODE.test(chemin) || CABLAGE.some((r) => r.test(chemin))) {
        ecartes.push({ regle, chemin, motif: "hors périmètre de la mutation (test, déclaration, contrôleur, module, dto, gabarit ou autre langage)" });
      } else if (!retenus.includes(chemin)) retenus.push(chemin);
    }
    if (retenus.length) regles.push({ regle, criticite, fichiers: retenus });
  }
  const fichiers = [...new Set(regles.flatMap((r) => r.fichiers))].sort();
  if (fichiers.length) return { fichiers, regles, ecartes };
  return {
    fichiers,
    regles,
    ecartes,
    raison: prouvees.length
      ? `${prouvees.length} règle(s) ${quoi}, aucune ne déclare de fichier de code utilisable (champ \`code\`) : rien à muter`
      : `aucune règle ${quoi.replaceAll("(s)", "")} dans l'index : rien à muter`,
  };
}

/** Racine du dépôt : `PROJET_RACINE`, sinon deux dossiers au-dessus de `scripts/verify/`. */
export const racineDuDepot = () => process.env.PROJET_RACINE ?? fileURLToPath(new URL("../..", import.meta.url));

/** Un fichier du dépôt : ni absent, ni un dossier, ni un lien qui sort du dépôt. */
const estUnFichier = (racine) => (chemin) => {
  try {
    const complet = join(racine, chemin);
    if (statSync(complet, { throwIfNoEntry: false })?.isFile() !== true) return false;
    const dedans = relative(realpathSync(racine), realpathSync(complet));
    return dedans !== "" && dedans !== ".." && !dedans.startsWith(`..${sep}`) && !isAbsolute(dedans);
  } catch {
    return false; // chemin que le système refuse (trop long, octet nul…) : pas un fichier du dépôt
  }
};

/**
 * Stryker lit `mutate` comme des globs : `[id].ts` (route Next) ou `(groupe)/x.ts` ne se mutent pas
 * eux-mêmes sans échappement. Le backslash n'y marche pas (mesuré) ; la classe à un caractère, si :
 * `[id].ts` → `[[]id].ts`. `]`, `!`, `+` et `@` restent littéraux dans un chemin relatif.
 */
export const echapperGlob = (chemin) => chemin.replace(/[[*?{}()]/g, (c) => `[${c}]`);

/** Lit l'index commis et en calcule le périmètre. */
export function perimetreDuDepot(racine = racineDuDepot()) {
  let index;
  if (existsSync(join(racine, INDEX))) {
    try {
      index = JSON.parse(readFileSync(join(racine, INDEX), "utf8"));
    } catch {
      index = null;
    }
  }
  return perimetre(index, estUnFichier(racine));
}

/** Le même périmètre, restreint aux fichiers sous `cwd` (le paquet), en chemins relatifs à `cwd`. */
export function perimetreDuPaquet(racine = racineDuDepot(), cwd = process.cwd()) {
  const p = perimetreDuDepot(racine);
  const dedans = (f) => {
    const rel = relative(resolve(cwd), resolve(racine, f));
    return rel !== "" && rel !== ".." && !rel.startsWith(`..${sep}`) ? rel.split(sep).join("/") : null;
  };
  const regles = p.regles
    .map((r) => ({ regle: r.regle, criticite: r.criticite, fichiers: r.fichiers.filter((f) => dedans(f) !== null) }))
    .filter((r) => r.fichiers.length);
  const fichiers = p.fichiers.filter((f) => dedans(f) !== null);
  const ailleurs = p.fichiers.filter((f) => dedans(f) === null);
  return {
    fichiers,
    mutate: fichiers.map(dedans).map(echapperGlob),
    regles,
    ecartes: p.ecartes,
    ailleurs,
    raison: fichiers.length
      ? undefined
      : p.raison ?? `aucun des ${p.fichiers.length} fichier(s) du périmètre n'est dans ce paquet : rien à muter ici`,
  };
}

function dire(p, sortie) {
  for (const e of p.ecartes) sortie(`mutation-regles : écarté ${e.regle} ${e.chemin} — ${e.motif} (c'est \`anchorpost check\` qui le refuse)`);
  if (p.raison) sortie(`mutation-regles : périmètre vide — ${p.raison}`);
}

function main(args) {
  const racine = racineDuDepot();
  if (args[0] === "--list") {
    const p = perimetreDuDepot(racine);
    dire(p, (m) => console.error(m));
    for (const f of p.fichiers) console.log(f);
    return 0;
  }
  if (args[0] === "--lancer") {
    const cwd = process.cwd();
    const p = perimetreDuPaquet(racine, cwd);
    dire(p, (m) => console.log(m));
    if (p.ailleurs.length) console.log(`mutation-regles : ${p.ailleurs.length} fichier(s) de règles qui ont des preuves sont dans un autre paquet, à muter par sa configuration : ${p.ailleurs.join(", ")}`);
    if (!p.fichiers.length && !process.env.STRYKER_MUTATE) return 0;
    console.log(`mutation-regles : ${process.env.STRYKER_MUTATE ? "essai local" : `${p.regles.length} règle(s), ${p.fichiers.length} fichier(s) à muter`}`);
    const r = spawnSync("pnpm", ["exec", "stryker", "run", "stryker.regles.config.mjs"], { stdio: "inherit", cwd });
    return r.status ?? 1;
  }
  console.error("usage : node scripts/verify/mutation-regles.mjs --list | --lancer");
  return 2;
}

/** Vrai quand ce fichier est lancé en ligne de commande : lien symbolique, chemin à espace ou à accent, `--preserve-symlinks-main` compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) process.exit(main(process.argv.slice(2)));
