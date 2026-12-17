// =============================================================================
// PR d'intégration (skill /fusionner, « Intégration ») : les règles pures, jouées par integration.sh.
//
// Quand plus de `seuil` PR vers develop sont prêtes, le capitaine les réunit dans UNE PR d'intégration (une CI pour
// toutes) au lieu de les faire passer une par une. Ce module décide, sans rien écrire :
//   choisir    quelles candidates entrent, et pourquoi les autres sont écartées (rouge, marque de passage, migration
//              au numéro en collision, sous-PR, livraison) ;
//   resoudre   un fichier en conflit (style diff3) : chaque morceau additif (les deux côtés ne font qu'ajouter des
//              lignes à la base) garde les deux côtés, la base puis « nous » puis « eux » ; un seul morceau non additif
//              et rien n'est résolu ;
//   section    la section « Revue adversariale » de la PR d'intégration, qui renvoie à celle de chaque PR réunie ;
//   fautive    la PR à sortir d'une intégration rouge, d'après les fichiers que la CI désigne.
//
// CLI (depuis integration.sh) : node integration.mjs <commande>, l'entrée en JSON sur stdin sauf `resoudre <fichier>`.
//   choisir  : { seuil, candidates: [{numero, base, tete, ci, passage, sousPr, livraison, migrations: [noms]}],
//                migrationsDevelop: [noms] }  →  { reunies: [n], ecartees: [{numero, motif}], assez: bool }
//   resoudre <fichier> : réécrit le fichier résolu, sortie 0 ; 1 un morceau non additif (fichier inchangé)
//   section  : { prs: [{numero, titre, sommet, corps}], depot }  →  le Markdown ; la ligne « /security-review : lancée »
//              y est reprise dès qu'une PR réunie la porte dans sa propre section de revue
//   fautive  : { chemins: [..], prs: [{numero, fichiers: [..]}] }  →  { fautive: n|null, scores: [{numero, score}] }
// =============================================================================
import { lstatSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { relative, resolve, isAbsolute } from "node:path";
import { fileURLToPath } from "node:url";
import { aLigneSecurite } from "./revue-exigee.mjs";

/** Le numéro d'une migration : les chiffres en tête du nom de fichier (0244-…, 202612121030-…), ou null. */
export function numeroMigration(nom) {
  const m = /^(\d+)[-_]/.exec(nom.split("/").pop());
  return m ? m[1] : null;
}

/**
 * Choisit les PR réunies. Une candidate est écartée si elle est rouge (ou sans CI verte), en passage chez un capitaine
 * (marque de passage : retirer `à-fusionner` ne l'arrête plus), sous-PR de sujet, livraison de sujet, pas vers develop,
 * ou si l'une de ses migrations porte un numéro déjà pris par develop ou par une PR retenue avant elle (ordre de la file).
 * `assez` : plus de `seuil` PR retenues (strictement).
 */
export function choisir({ seuil = 3, candidates = [], migrationsDevelop = [] }) {
  const pris = new Map(); // numéro de migration → qui le tient
  for (const nom of migrationsDevelop) {
    const n = numeroMigration(nom);
    if (n) pris.set(n, "develop");
  }
  const reunies = [];
  const ecartees = [];
  for (const c of candidates) {
    const ecarter = (motif) => ecartees.push({ numero: c.numero, motif });
    if (c.base !== "develop") { ecarter(`vise ${c.base}, pas develop`); continue; }
    if (c.sousPr) { ecarter("sous-PR de sujet : elle entre dans son sujet"); continue; }
    if ((c.tete || "").startsWith("integration/")) { ecarter("PR d'intégration : elle passe seule"); continue; }
    if (c.livraison) { ecarter("livraison de sujet : elle passe seule"); continue; }
    if (c.passage) { ecarter(`passage déjà commencé (${c.passage}) : retirer à-fusionner ne l'arrête plus, elle n'est pas réunie`); continue; }
    if (c.ci !== "prête") { ecarter(`CI ${c.ci || "absente"} : seule une PR verte est réunie`); continue; }
    const siennes = (c.migrations || []).map(numeroMigration).filter(Boolean);
    const doublon = siennes.find((n, i) => siennes.indexOf(n) !== i);
    const collision = siennes.find((n) => pris.has(n));
    if (doublon) { ecarter(`deux migrations au numéro ${doublon}`); continue; }
    if (collision) {
      const qui = pris.get(collision);
      ecarter(`migration au numéro ${collision} déjà pris par ${qui === "develop" ? "develop" : `#${qui}`} : renuméroter`);
      continue;
    }
    for (const n of siennes) pris.set(n, c.numero);
    reunies.push(c.numero);
  }
  return { reunies, ecartees, assez: reunies.length > seuil };
}

// Une fin de ligne CRLF ne cache pas un marqueur ; huit signes ou plus ne sont pas un marqueur.
const OUVRE = /^<{7}( .*)?\r?$/;
const BASE = /^\|{7}( .*)?\r?$/;
const SEPARE = /^={7}\r?$/;
const FERME = /^>{7}( .*)?\r?$/;

/**
 * Résout un texte en conflit (marqueurs diff3, `merge.conflictStyle=diff3`). Additif : la base est un préfixe des deux
 * côtés (chacun ajoute à la fin) — sans base, deux ajouts au même endroit. Résolu : base, ajouts de « nous », ajouts de
 * « eux » (un ajout identique des deux côtés n'est gardé qu'une fois ; jamais une ligne retirée d'un ajout). Retour : le texte, ou null si un morceau ne
 * l'est pas (ou si les marqueurs ne sont pas diff3 : sans base, on ne sait pas juger).
 */
export function resoudre(texte) {
  const lignes = texte.split("\n");
  const sortie = [];
  let i = 0;
  while (i < lignes.length) {
    if (!OUVRE.test(lignes[i])) { sortie.push(lignes[i++]); continue; }
    const nous = [], base = [], eux = [];
    let zone = nous, vuBase = false;
    i++;
    for (; i < lignes.length && !FERME.test(lignes[i]); i++) {
      if (BASE.test(lignes[i])) { zone = base; vuBase = true; continue; }
      if (SEPARE.test(lignes[i])) { zone = eux; continue; }
      zone.push(lignes[i]);
    }
    if (i >= lignes.length || !vuBase) return null;
    i++; // marqueur de fin
    const prefixe = (l) => base.every((b, k) => l[k] === b);
    const suffixe = (l) => base.every((b, k) => l[l.length - base.length + k] === b);
    if (prefixe(nous) && prefixe(eux)) {
      const ajoutsNous = nous.slice(base.length);
      sortie.push(...base, ...deuxCotes(ajoutsNous, eux.slice(base.length)));
    } else if (suffixe(nous) && suffixe(eux)) {
      const ajoutsNous = nous.slice(0, nous.length - base.length);
      sortie.push(...deuxCotes(ajoutsNous, eux.slice(0, eux.length - base.length)), ...base);
    } else return null;
  }
  return sortie.join("\n");
}

/** Les deux ajouts gardés en entier ; un ajout identique des deux côtés, une seule fois. */
function deuxCotes(nous, eux) {
  const identiques = nous.length === eux.length && nous.every((l, k) => l === eux[k]);
  return identiques ? nous : [...nous, ...eux];
}

/** La section de revue de la PR d'intégration : un renvoi par PR réunie, à la section de revue de sa propre PR. */
export function section({ prs = [], depot = "" }) {
  const lien = (n) => (depot ? `https://github.com/${depot}/pull/${n}` : `#${n}`);
  return [
    "## Revue adversariale",
    "",
    "PR d'intégration : chaque PR réunie y entre par un commit de merge, sans retouche de son contenu ; sa revue est celle de sa propre PR :",
    "",
    ...prs.map((p) => `- #${p.numero} ${p.titre ?? ""} — sommet \`${(p.sommet ?? "").slice(0, 12)}\` — revue : ${lien(p.numero)} (section « Revue adversariale » ou « Revue de ticket »)`.replace(/ {2,}/g, " ")),
    ...securite(prs),
    "",
    "Seules retouches du capitaine : les conflits additifs résolus en gardant les deux côtés, et les index générés régénérés.",
  ].join("\n");
}

/**
 * La ligne « /security-review : lancée » de la PR d'intégration : le capitaine exige la ligne sur la PR qu'il fusionne
 * dès qu'elle touche un chemin sensible ; ici elle reprend celles des PR réunies (contenu inchangé), lues par la même
 * fonction que le capitaine (`aLigneSecurite`). Aucune PR ne l'a lancée : aucune ligne.
 */
function securite(prs) {
  const lancees = prs.filter((p) => aLigneSecurite(p.corps ?? "")).map((p) => `#${p.numero}`);
  if (lancees.length === 0) return [];
  return ["", `- \`/security-review\` : lancée par ${lancees.join(", ")} sur sa propre PR, contenu inchangé dans l'intégration.`];
}

/**
 * La fautive d'une intégration rouge : la PR qui touche le plus des chemins que la CI désigne (annotations, fichiers des
 * tests rouges). Égalité ou aucun chemin reconnu : null, le capitaine juge sur les journaux.
 */
export function fautive({ chemins = [], prs = [] }) {
  const scores = prs
    .map((p) => ({ numero: p.numero, score: chemins.filter((c) => (p.fichiers || []).includes(c)).length }))
    .sort((a, b) => b.score - a.score);
  const [premier, second] = scores;
  const seule = premier && premier.score > 0 && (!second || second.score < premier.score);
  return { fautive: seule ? premier.numero : null, scores };
}

/** Le chemin absolu d'un fichier ordinaire (pas un lien) sous `racine`, ou null. */
export function cheminSur(fichier, racine = process.cwd()) {
  if (typeof fichier !== "string" || fichier === "") return null;
  const absolu = resolve(racine, fichier);
  let reel;
  try {
    if (!lstatSync(absolu).isFile()) return null;
    reel = realpathSync(absolu);
  } catch {
    return null;
  }
  const rel = relative(realpathSync(racine), reel);
  return rel && !rel.startsWith("..") && !isAbsolute(rel) ? reel : null;
}

function main([commande, fichier]) {
  const lireEntree = () => JSON.parse(readFileSync(0, "utf8"));
  switch (commande) {
    case "choisir": return void process.stdout.write(JSON.stringify(choisir(lireEntree())) + "\n");
    case "section": return void process.stdout.write(section(lireEntree()) + "\n");
    case "fautive": return void process.stdout.write(JSON.stringify(fautive(lireEntree())) + "\n");
    case "resoudre": {
      // Le chemin vient d'une PR (un fichier en conflit) : seul un fichier ordinaire sous le dossier courant se lit et
      // se réécrit, jamais un lien symbolique ni un chemin qui sort du dépôt.
      const sur = cheminSur(fichier);
      if (!sur) { process.stderr.write(`resoudre : « ${fichier} » n'est pas un fichier ordinaire du dépôt\n`); process.exit(1); }
      const resolu = resoudre(readFileSync(sur, "utf8"));
      if (resolu === null) process.exit(1);
      writeFileSync(sur, resolu);
      return;
    }
    default:
      process.stderr.write("usage : integration.mjs choisir|section|fautive (JSON sur stdin) | resoudre <fichier>\n");
      process.exit(64);
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main(process.argv.slice(2));
