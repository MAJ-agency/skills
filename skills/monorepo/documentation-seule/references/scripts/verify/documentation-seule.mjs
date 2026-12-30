#!/usr/bin/env node
/**
 * Diff de documentation seule : quels contrôles un diff peut faire échouer.
 *
 * Un seul fichier porte le classement et les déclarations : `scripts/chemins-documentation.json`. Ce module le lit
 * pour `scripts/check.mjs` (CHECK_DOC_SEULE=1), pour le hook `.husky/pre-push` et pour la CI. La fiche du dépôt,
 * `.claude/rules/documentation-seule.md`, dit comment déclarer un contrôle.
 *
 *   1. Classement : un diff est de documentation seule si chacun de ses fichiers est sous un préfixe de `prefixes` ou
 *      finit par une extension de `extensions`, sans être sous un préfixe de `exclus`. Un diff vide ou illisible ne
 *      l'est jamais.
 *   2. Déclaration : la clé `controles` liste chaque étape de `check.mjs` et chaque contrôle du pre-push hors
 *      `check.mjs`, sous la forme `{ "nom": …, "lit": […] }`. `"lit": []` : l'étape ne lit aucune documentation et ne
 *      joue jamais sur un diff de documentation seule. Une liste : l'étape joue si le diff touche l'un de ses chemins
 *      (un dossier terminé par `/`, un motif avec `*` ou `**\/`, ou un fichier exact).
 *   3. Repli sûr : une étape absente de `controles` joue ; un fichier illisible fait tout jouer ; sur une branche
 *      `develop`, `main`, `sujet/…` ou `livraison/…`, tout joue.
 *   4. Base du diff : `--base <ref>` (la CI : la base de la PR ; `check.mjs` : `$CHECK_BASE`), ou `--base-auto` (le
 *      pre-push : le sujet visé par le push, sinon la plus proche de `origin/develop` et des `origin/sujet/*`, sinon
 *      `origin/main`). Le diff compte les commits de la branche, l'arbre de travail et les fichiers non suivis.
 *
 *   5. Les tests des scripts installés (`check:bancs`) : ils ne jouent que si le diff touche ce qu'ils lisent, sur un diff
 *      de code aussi. L'entrée `check:bancs`, et elle seule, porte `horsDocumentation` : les chemins, hors documentation,
 *      que ces tests lisent, sous la forme de `lit`. `deciderLesBancs` décide ; `scripts/verify/jouer-les-bancs.mjs`
 *      l'applique à `$CHECK_BASE`, et `scripts/ci/perimetre.mjs` après une fusion. Dans le doute, ils jouent : base
 *      absente ou inconnue du clone (aucune autre ne la remplace), diff vide ou illisible, `origin/main` ou
 *      `origin/staging` hors documentation seule, branche de la règle 3 ou `staging`, `scripts/ci/perimetre.mjs` d'avant
 *      cette règle, liste illisible, clé absente ou mal formée (vide compris).
 *
 * Usage :
 *   node scripts/verify/documentation-seule.mjs --base <ref>     les étapes qui jouent, une par ligne, ou `*`
 *   node scripts/verify/documentation-seule.mjs --base-auto      idem, base choisie comme au pre-push
 *   node scripts/verify/documentation-seule.mjs --choisir-base   la base de `--base-auto`, seule
 *   node scripts/verify/documentation-seule.mjs --verifier       chaque contrôle a sa déclaration, et l'inverse
 *
 * Sorties : 0 · 1 écart (`--verifier`) · 2 usage faux. Racine : le dépôt qui contient scripts/ ; `PROJET_RACINE` la
 * remplace (bancs).
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

export const FICHIER = "scripts/chemins-documentation.json";
export const FICHE = ".claude/rules/documentation-seule.md";
/** Les branches où tout joue (règle 3) : elles intègrent ou livrent. */
export const BRANCHES_TOUT = /^(develop|main|sujet\/.+|livraison\/.+)$/;

/** Le contrôle qui joue les tests des scripts installés, le seul qui porte `horsDocumentation` (règle 5). */
export const BANCS = "check:bancs";
/** Les branches où les tests des scripts installés jouent toujours : `staging` ne compte que pour eux. */
export const BRANCHES_BANCS = /^(develop|main|staging|sujet\/.+|livraison\/.+)$/;
/** Les bases de promotion : tout y joue, hors documentation seule. */
const BASES_DE_PROMOTION = /^(refs\/remotes\/)?origin\/(main|staging)$/;
/** La ligne par laquelle le périmètre de la CI annonce qu'il compte les tests sautés après une fusion. */
const LIGNE_DU_PERIMETRE = /^export const BANCS_SI_TOUCHES = true;\r?$/m;

const estListe = (v) => Array.isArray(v) && v.every((x) => typeof x === "string" && x.length > 0);

/**
 * Le contenu de `chemins-documentation.json` s'il a la forme attendue, sinon null. Une clé `controles` absente rend
 * l'objet tel quel (l'ancienne forme, `etapes`, que `check.mjs` lit encore) ; présente, chaque entrée a un `nom` et une
 * liste `lit`, et un nom ne paraît qu'une fois.
 */
export function valider(chemins) {
  if (!chemins || typeof chemins !== "object") return null;
  for (const cle of ["prefixes", "extensions", "exclus"]) if (chemins[cle] !== undefined && !Array.isArray(chemins[cle])) return null;
  if (![chemins.prefixes ?? [], chemins.extensions ?? [], chemins.exclus ?? []].every((l) => l.length === 0 || estListe(l))) return null;
  if (chemins.controles === undefined) return chemins;
  if (!Array.isArray(chemins.controles)) return null;
  const noms = new Set();
  for (const c of chemins.controles) {
    if (!c || typeof c.nom !== "string" || !c.nom || !Array.isArray(c.lit) || !(c.lit.length === 0 || estListe(c.lit))) return null;
    if (noms.has(c.nom)) return null;
    noms.add(c.nom);
  }
  return chemins;
}

/** `horsDocumentation` a-t-elle la forme attendue : une liste de chemins, jamais vide ? */
const horsValide = (v) => estListe(v) && v.length > 0;

/** Les chemins hors documentation que lisent les tests des scripts installés ; null sans clé valide. */
export function horsDocumentationDesBancs(chemins) {
  const hors = chemins?.controles?.find((c) => c.nom === BANCS)?.horsDocumentation;
  return horsValide(hors) ? hors : null;
}

/** `scripts/chemins-documentation.json` du dépôt `racine`, validé ; null s'il est absent ou illisible. */
export function lireChemins(racine) {
  try {
    return valider(JSON.parse(readFileSync(join(racine, FICHIER), "utf8")));
  } catch {
    return null;
  }
}

/** Règle 1 : `documentation` si chaque fichier est de la documentation, sinon `code`. Un diff vide est du code. */
export function classer(fichiers, chemins) {
  if (!Array.isArray(fichiers) || fichiers.length === 0 || !chemins) return "code";
  const prefixes = chemins.prefixes ?? [];
  const extensions = chemins.extensions ?? [];
  const exclus = chemins.exclus ?? [];
  const doc = (f) =>
    !exclus.some((p) => f.startsWith(p)) && (prefixes.some((p) => f.startsWith(p)) || extensions.some((e) => f.endsWith(e)));
  return fichiers.every(doc) ? "documentation" : "code";
}

/** Un motif à `*` et `**\/` en expression régulière : `*` ne traverse pas `/`, `**\/` vaut tout sous-dossier. */
function motif(declare) {
  let re = "";
  for (let i = 0; i < declare.length; i += 1) {
    if (declare.startsWith("**/", i)) {
      re += "(?:.*/)?";
      i += 2;
    } else if (declare[i] === "*") re += "[^/]*";
    else re += declare[i].replace(/[.+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${re}$`);
}

/** Règle 2 : le chemin déclaré `declare` couvre-t-il `fichier` ? Dossier (`/` final), motif (`*`), ou fichier exact. */
export function correspond(declare, fichier) {
  if (declare.endsWith("/")) return fichier.startsWith(declare);
  if (declare.includes("*")) return motif(declare).test(fichier);
  return fichier === declare;
}

/**
 * Règles 1 à 3 : pour chaque étape de `etapes` (par défaut, les noms déclarés), joue-t-elle ? Rend
 * `{ tout, raison, etapes: [{ nom, joue, raison }] }` ; `tout` vrai, chaque étape joue, pour la raison dite.
 * `branche` est un nom ou une liste de noms : une seule branche de `BRANCHES_TOUT` fait tout jouer.
 */
export function decider({ branche, fichiers, chemins, etapes }) {
  const noms = etapes ?? (chemins?.controles ?? []).map((c) => c.nom);
  const tout = (raison) => ({ tout: true, raison, etapes: noms.map((nom) => ({ nom, joue: true, raison })) });
  if (!chemins || !Array.isArray(chemins.controles)) return tout(`${FICHIER} illisible ou sans clé « controles » : tout joue`);
  const protegee = [branche].flat().find((b) => typeof b === "string" && BRANCHES_TOUT.test(b));
  if (protegee) return tout(`branche ${protegee} : tout joue`);
  if (!Array.isArray(fichiers) || fichiers.length === 0) return tout("diff vide ou illisible : tout joue");
  if (classer(fichiers, chemins) === "code") {
    const code = fichiers.find((f) => classer([f], chemins) === "code");
    return tout(`le diff touche ${code}, qui n'est pas de la documentation : tout joue`);
  }
  const declarations = new Map(chemins.controles.map((c) => [c.nom, c.lit]));
  const bancs = chemins.controles.find((c) => c.nom === BANCS);
  const bancsMalFormes = bancs !== undefined && Object.hasOwn(bancs, "horsDocumentation") && !horsValide(bancs.horsDocumentation);
  return {
    tout: false,
    raison: `documentation seule (${fichiers.length} fichier(s))`,
    etapes: noms.map((nom) => {
      const lit = declarations.get(nom);
      if (!lit) return { nom, joue: true, raison: "non déclarée : elle joue" };
      if (nom === BANCS && bancsMalFormes) return { nom, joue: true, raison: "« horsDocumentation » vide ou mal formée : elle joue" };
      if (lit.length === 0) return { nom, joue: false, raison: "ne lit aucun fichier de documentation" };
      const touche = fichiers.find((f) => lit.some((d) => correspond(d, f)));
      return touche
        ? { nom, joue: true, raison: `le diff touche ${touche}, qu'elle lit` }
        : { nom, joue: false, raison: "le diff ne touche aucun des chemins qu'elle lit" };
    }),
  };
}

function git(racine, ...args) {
  const r = spawnSync("git", args, { cwd: racine, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  return r.status === 0 ? r.stdout : null;
}
const refExiste = (racine, ref) => git(racine, "rev-parse", "--verify", "--quiet", `${ref}^{commit}`) !== null;

/** Les branches distantes visées par un push (`<ref locale> <sha> <ref distante> <sha>` par ligne), sans suppression. */
export function branchesPoussees(prePushRefs) {
  return (prePushRefs ?? "")
    .split("\n")
    .map((l) => l.trim().split(/\s+/))
    .filter((c) => c.length >= 4 && !/^0+$/.test(c[1]))
    .map((c) => /^refs\/heads\/(.+)$/.exec(c[2])?.[1])
    .filter(Boolean);
}

/** Les branches à juger (règle 3) : celles qu'un push vise, la branche courante, et celle que nomme la CI. */
export function branches(racine, env = process.env) {
  const courante = (git(racine, "rev-parse", "--abbrev-ref", "HEAD") ?? "").trim();
  return [...branchesPoussees(env.PRE_PUSH_REFS), courante, env.CIRCLE_BRANCH, env.GITHUB_HEAD_REF].filter(Boolean);
}

/**
 * Règle 4, au pre-push : le sujet visé par le push ; sinon, de `origin/develop` et des `origin/sujet/*`, celle dont il
 * manque le moins de commits à HEAD (develop à égalité) ; sinon `origin/main`. Null si aucune n'existe.
 */
export function choisirBase(racine, env = process.env) {
  const sujet = branchesPoussees(env.PRE_PUSH_REFS).find((b) => b.startsWith("sujet/"));
  if (sujet && refExiste(racine, `origin/${sujet}`)) return `origin/${sujet}`;
  const sujets = (git(racine, "for-each-ref", "--format=%(refname:short)", "refs/remotes/origin/sujet") ?? "").split("\n").filter(Boolean);
  const candidats = ["origin/develop", ...sujets]
    .filter((ref) => refExiste(racine, ref))
    .map((ref) => ({ ref, distance: Number(git(racine, "rev-list", "--count", `${ref}..HEAD`)) }))
    .filter((c) => Number.isFinite(c.distance))
    .sort((a, b) => a.distance - b.distance || (b.ref === "origin/develop") - (a.ref === "origin/develop") || a.ref.localeCompare(b.ref));
  if (candidats.length) return candidats[0].ref;
  return refExiste(racine, "origin/main") ? "origin/main" : null;
}

/** Règle 4 : les fichiers du diff depuis la base de fusion avec `base`, arbre de travail et non suivis compris ; null si illisible. */
export function lireDiff(racine, base) {
  if (!base) return null;
  const fusion = (git(racine, "merge-base", base, "HEAD") ?? "").trim();
  if (!fusion) return null;
  const suivis = git(racine, "diff", "--name-only", "--no-renames", "-z", fusion);
  const nonSuivis = git(racine, "ls-files", "--others", "--exclude-standard", "-z");
  if (suivis === null || nonSuivis === null) return null;
  return [...new Set([...suivis.split("\0"), ...nonSuivis.split("\0")].filter(Boolean))].sort();
}

/**
 * Règle 5, sur un diff déjà lu : les tests des scripts installés jouent-ils ? Rend `{ joue, raison, fichier }`, `fichier`
 * étant celui du diff qui les fait jouer, sinon null. Aucune branche nommée : la règle des branches ne s'applique pas.
 */
export function deciderLesBancs({ base, branche, fichiers, chemins }) {
  const jouent = (raison, fichier = null) => ({ joue: true, raison, fichier });
  if (!base) return jouent("CHECK_BASE absente ou vide");
  const lus = valider(chemins);
  if (!lus || !Array.isArray(lus.controles)) return jouent(`${FICHIER} absent, illisible ou sans clé « controles »`);
  const hors = horsDocumentationDesBancs(lus);
  if (!hors) return jouent(`« horsDocumentation » de ${BANCS} absente, vide ou mal formée dans ${FICHIER}`);
  const protegee = [branche].flat().find((b) => typeof b === "string" && BRANCHES_BANCS.test(b));
  if (protegee) return jouent(`branche ${protegee}`);
  if (!Array.isArray(fichiers) || fichiers.length === 0) return jouent("diff vide ou illisible");
  if (BASES_DE_PROMOTION.test(base) && classer(fichiers, lus) !== "documentation") return jouent("base de promotion, et le diff n'est pas de documentation seule");
  const declares = [...hors, ...lus.controles.find((c) => c.nom === BANCS).lit];
  const touche = fichiers.find((f) => declares.some((d) => correspond(d, f)));
  if (touche !== undefined) return jouent(`le diff touche ${touche}, que ces tests lisent`, touche);
  return { joue: false, raison: `aucun des ${fichiers.length} fichier(s) du diff n'est lu par ces tests`, fichier: null };
}

/** La même décision dans le dépôt `racine`, contre `$CHECK_BASE` et elle seule ; rend aussi `base`. */
export function deciderLesBancsDuDepot(racine, env = process.env) {
  const base = env.CHECK_BASE ?? "";
  const jouent = (raison) => ({ joue: true, raison, fichier: null, base });
  if (base && !refExiste(racine, base)) return jouent("CHECK_BASE ne désigne aucun commit du clone");
  const perimetre = join(racine, "scripts/ci/perimetre.mjs");
  if (existsSync(perimetre) && !LIGNE_DU_PERIMETRE.test(readFileSync(perimetre, "utf8")))
    return jouent("scripts/ci/perimetre.mjs est d'avant cette règle (ligne BANCS_SI_TOUCHES absente)");
  return { ...deciderLesBancs({ base, branche: branches(racine, env), fichiers: base ? lireDiff(racine, base) : null, chemins: lireChemins(racine) }), base };
}

/**
 * Les noms des étapes de `scripts/check.mjs` : le premier texte de chaque entrée `[ "nom", "commande", "conseil" ]`,
 * un tableau de trois textes exactement. Un autre tableau de textes du fichier (les arguments d'un `git`) n'en est pas un.
 */
export function etapesDeCheck(texte) {
  const s = String.raw`"((?:[^"\\\n]|\\.)*)"`;
  const entree = new RegExp(String.raw`\[\s*${s},\s*${s},\s*${s},?\s*\]`, "g");
  return [...texte.matchAll(entree)].map((m) => m[1]);
}

/** Les contrôles que lance `.husky/pre-push` hors `check.mjs` : chaque `pnpm [run] check:<nom>` hors commentaire. */
export function controlesDuPrePush(texte) {
  const lignes = texte.split("\n").filter((l) => !/^\s*#/.test(l));
  return [...new Set(lignes.flatMap((l) => [...l.matchAll(/\bpnpm\s+(?:run\s+)?(check:[\w:.-]+)/g)].map((m) => m[1])))];
}

/** Toutes les étapes du dépôt : celles de `check.mjs`, puis celles du pre-push qui n'y sont pas. */
export function etapesDuDepot(racine) {
  const lire = (f) => (existsSync(join(racine, f)) ? readFileSync(join(racine, f), "utf8") : "");
  const check = etapesDeCheck(lire("scripts/check.mjs"));
  return [...check, ...controlesDuPrePush(lire(".husky/pre-push")).filter((n) => !check.includes(n))];
}

/** Règle 10 : une phrase par contrôle sans déclaration et par déclaration orpheline ; aucune : conforme. */
export function verifier({ etapes, chemins }) {
  if (!chemins) return [`${FICHIER} : absent ou illisible. Voir ${FICHE}.`];
  if (!Array.isArray(chemins.controles))
    return [`${FICHIER} : pas de clé « controles » ; chaque contrôle y déclare ce qu'il lit. Voir ${FICHE}.`];
  const declares = chemins.controles.map((c) => c.nom);
  const avecHors = chemins.controles.filter((c) => Object.hasOwn(c, "horsDocumentation"));
  return [
    ...avecHors
      .filter((c) => c.nom !== BANCS)
      .map((c) => `${c.nom} : « horsDocumentation » refusée dans ${FICHIER}, seul ${BANCS} peut la porter. Voir ${FICHE}.`),
    ...avecHors
      .filter((c) => c.nom === BANCS && !horsValide(c.horsDocumentation))
      .map((c) => `${c.nom} : « horsDocumentation » vide ou mal formée dans ${FICHIER} : une liste d'au moins un chemin, sous la forme de « lit ». Voir ${FICHE}.`),
    ...etapes
      .filter((n) => !declares.includes(n))
      .map((n) => `${n} : contrôle sans déclaration dans ${FICHIER}. Relever dans son code les chemins qu'il ouvre et les déclarer comme le dit ${FICHE}.`),
    ...declares
      .filter((n) => !etapes.includes(n))
      .map((n) => `${n} : déclaration orpheline dans ${FICHIER}, aucun contrôle de scripts/check.mjs ni de .husky/pre-push ne porte ce nom. Voir ${FICHE}.`),
  ];
}

function principal(args) {
  const racine = process.env.PROJET_RACINE ?? fileURLToPath(new URL("../..", import.meta.url));
  const usage = () => {
    console.error("usage : node scripts/verify/documentation-seule.mjs --base <ref> | --base-auto | --choisir-base | --verifier");
    return 2;
  };
  if (args.length === 1 && args[0] === "--verifier") {
    const fautes = verifier({ etapes: etapesDuDepot(racine), chemins: lireChemins(racine) });
    if (fautes.length) {
      for (const f of fautes) console.error(`✗ documentation-seule — ${f}`);
      return 1;
    }
    console.log("documentation-seule : OK — chaque contrôle a sa déclaration.");
    return 0;
  }
  if (args.length === 1 && args[0] === "--choisir-base") {
    console.log(choisirBase(racine) ?? "");
    return 0;
  }
  let base;
  if (args.length === 1 && args[0] === "--base-auto") base = choisirBase(racine);
  else if (args.length === 2 && args[0] === "--base" && args[1] && !args[1].startsWith("--")) base = args[1];
  else return usage();
  const d = decider({ branche: branches(racine), fichiers: lireDiff(racine, base), chemins: lireChemins(racine), etapes: etapesDuDepot(racine) });
  console.log(d.tout ? "*" : d.etapes.filter((e) => e.joue).map((e) => e.nom).join("\n"));
  return 0;
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) process.exit(principal(process.argv.slice(2)));
