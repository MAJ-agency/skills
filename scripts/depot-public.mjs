// Les lecteurs purs du banc du dépôt public (ticket 125 de gouverner-nos-boucles, A-273 (2)), portés pour
// `depot-public.test.mjs`, un banc ordinaire de `pnpm test` qui refuse des formes génériques (identifiants de
// plateforme, ligne `Responsable:` nominative, branche à initiales, contexte réel, adresse réelle) sur toute PR,
// fourches comprises, sans secret.
// Ce module ne porte que les règles : aucun mot privé, aucune exception (elles vivent dans le banc), aucune lecture
// de l'environnement. Aucune RegExp n'est construite à partir de données : les expressions sont des littéraux.
// Limites : un contexte en chemin en majuscules (`docs/demandes/<CTX>/`) et un contexte admis suivi d'un tiret et
// d'un sigle (`docs/demandes/nord-<sigle>/`) ne sont pas pris ; la règle d'écriture les interdit quand même.
import { execFileSync } from "node:child_process";
import { closeSync, lstatSync, openSync, readFileSync, readlinkSync, readSync } from "node:fs";
import { join } from "node:path";

// --- L'arbre lu -------------------------------------------------------------------------------------------------

/**
 * Les chemins que `git ls-files` liste depuis `racine`, dans son ordre (le rang d'un chemin est son index + 1).
 * `env` est l'environnement de l'appelant (un banc passe `environnementDeBanc()`) ; l'erreur standard de
 * `git` n'est pas recopiée.
 */
export function fichiersSuivis(racine, env) {
  const sortie = execFileSync("git", ["ls-files", "-z"], {
    cwd: racine,
    env,
    stdio: ["ignore", "pipe", "ignore"],
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  return sortie.split("\0").filter(Boolean);
}

/** Vrai quand un octet nul se trouve dans les 8 000 premiers octets du fichier, comme le juge `git`. */
function estBinaire(fichier) {
  const tampon = Buffer.alloc(8000);
  const fd = openSync(fichier, "r");
  try {
    const n = readSync(fd, tampon, 0, tampon.length, 0);
    return tampon.subarray(0, n).includes(0);
  } finally {
    closeSync(fd);
  }
}

/**
 * Le contenu d'un fichier suivi : `null` s'il manque sur le disque (supprimé sans `git rm`), `{ texte: null }` s'il
 * est binaire (seul son chemin se lit), `{ texte }` sinon. Un lien symbolique n'est jamais suivi : son texte est sa
 * cible, comme `git` la garde. Un texte que l'UTF-8 ne décode pas (U+FFFD) porte aussi sa lecture en `latin1`. Une
 * erreur de lecture se propage : l'appelant décide de ce qu'il en écrit.
 */
export function lireSuivi(racine, chemin) {
  const fichier = join(racine, chemin);
  let etat;
  try {
    etat = lstatSync(fichier);
  } catch (e) {
    if (e?.code === "ENOENT") return null;
    throw e;
  }
  if (etat.isSymbolicLink()) return { texte: readlinkSync(fichier, "utf8") };
  if (estBinaire(fichier)) return { texte: null };
  const texte = readFileSync(fichier, "utf8");
  if (texte.includes("\uFFFD")) return { texte, latin1: readFileSync(fichier, "latin1") };
  return { texte };
}

export const lignesDe = (texte) => String(texte).split(/\r?\n/);

// --- Couche 1 : les règles génériques ---------------------------------------------------------------------------

export const REGLES = Object.freeze({
  session: "identifiant de session",
  environnement: "identifiant d'environnement",
  tache: "identifiant de tâche planifiée",
  responsable: "ligne Responsable:",
  branche: "branche à initiales",
  contexte: "contexte d'identifiant",
  chemin: "contexte en chemin",
  adresse: "adresse électronique",
});

// Les contextes que le dépôt admet : celui de tout projet (`ALL`), ceux des jouets et des exemples.
export const CONTEXTES = Object.freeze(["ALL", "NORD", "SUD", "EST", "DEMO", "X"]);
export const RESPONSABLE = "le responsable du produit";

// Les domaines réservés (RFC 2606, RFC 6761) et les adresses de service admises.
const DOMAINES_RESERVES = Object.freeze(["example.org", "example.com", "example.net"]);
const SUFFIXES_RESERVES = Object.freeze([".example", ".invalid", ".test", ".localhost"]);
const ADRESSES_DE_SERVICE = Object.freeze(["noreply@github.com", "noreply@anthropic.com", "git@github.com"]);

const CAR_LOCAL = /[A-Za-z0-9._%+-]/;
const CAR_DOMAINE = /[A-Za-z0-9.-]/;
const DOMAINE = /^[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

/**
 * Les adresses électroniques d'une ligne, trouvées sans expression à retour arrière : chaque `@`, puis la lecture des
 * caractères permis de part et d'autre. Une partie locale vide, ou un domaine sans point suivi d'au moins deux
 * lettres, n'est pas une adresse.
 */
export function adresses(ligne) {
  const trouvees = [];
  for (let i = ligne.indexOf("@"); i >= 0; i = ligne.indexOf("@", i + 1)) {
    let debut = i;
    while (debut > 0 && CAR_LOCAL.test(ligne[debut - 1])) debut -= 1;
    let fin = i + 1;
    while (fin < ligne.length && CAR_DOMAINE.test(ligne[fin])) fin += 1;
    while (fin > i + 1 && (ligne[fin - 1] === "." || ligne[fin - 1] === "-")) fin -= 1;
    const local = ligne.slice(debut, i);
    const domaine = ligne.slice(i + 1, fin);
    if (local && DOMAINE.test(domaine)) trouvees.push(`${local}@${domaine}`);
  }
  return trouvees;
}

/** Vrai quand l'adresse est d'un domaine réservé ou une adresse de service. */
export function adresseAdmise(adresse) {
  const a = adresse.toLowerCase();
  if (ADRESSES_DE_SERVICE.includes(a)) return true;
  const domaine = a.slice(a.lastIndexOf("@") + 1);
  return DOMAINES_RESERVES.includes(domaine) || SUFFIXES_RESERVES.some((s) => domaine.endsWith(s));
}

/**
 * La valeur d'une ligne `Responsable:` (début de ligne, après espaces, `>`, `*`, `+` ou `-` ; un gras
 * `**Responsable** :` compris), `null` sinon.
 */
export function valeurResponsable(ligne) {
  const m = /^[\s>*+-]*Responsable[\s*]*:([^\n]*)$/.exec(ligne);
  return m ? m[1].trim() : null;
}

/** Ce qu'une ligne (ou un chemin) porte de refusé : `[{ regle, valeur }]`, la valeur pour les exceptions seules. */
export function reglesDeLigne(ligne) {
  const trouvees = [];
  const ajouter = (regle, valeur) => trouvees.push({ regle, valeur });
  for (const m of ligne.matchAll(/session_0[0-9A-Za-z]{20,}/g)) ajouter(REGLES.session, m[0]);
  for (const m of ligne.matchAll(/\benv_01[0-9A-Za-z]{16,}/g)) ajouter(REGLES.environnement, m[0]);
  for (const m of ligne.matchAll(/\btrig_01[0-9A-Za-z]{16,}/g)) ajouter(REGLES.tache, m[0]);
  const responsable = valeurResponsable(ligne);
  if (responsable !== null && responsable !== RESPONSABLE) ajouter(REGLES.responsable, responsable);
  for (const m of ligne.matchAll(/\bclaude-[a-z]+-[A-Za-z0-9-]+\//g)) ajouter(REGLES.branche, m[0]);
  for (const m of ligne.matchAll(/\b(?:RULE|SPEC|ADR|DSG|SCR|DOC|REQ)_([A-Z][A-Z0-9]*)_/g))
    if (!CONTEXTES.includes(m[1])) ajouter(REGLES.contexte, m[0]);
  // Le contexte en chemin : une lettre minuscule puis ce qui suit jusqu'à une limite de mot ; un gabarit `<ctx>`
  // n'est pas pris (`<` n'est pas une lettre).
  for (const m of ligne.matchAll(/docs\/(?:metier\/regles|demandes)\/([a-z][A-Za-z0-9_]*)/g))
    if (!CONTEXTES.includes(m[1].toUpperCase()) || m[1] !== m[1].toLowerCase()) ajouter(REGLES.chemin, m[0]);
  for (const a of adresses(ligne)) if (!adresseAdmise(a)) ajouter(REGLES.adresse, a);
  return trouvees;
}

/**
 * Les trouvailles de la couche 1 sur un fichier : son chemin (ligne 0), puis chaque ligne de son texte (`null` pour
 * un binaire). Rend `[{ chemin, ligne, regle, valeur }]`.
 */
export function trouvaillesCouche1(chemin, texte) {
  const trouvees = reglesDeLigne(chemin).map((t) => ({ chemin, ligne: 0, ...t }));
  if (texte !== null)
    lignesDe(texte).forEach((l, i) => {
      for (const t of reglesDeLigne(l)) trouvees.push({ chemin, ligne: i + 1, ...t });
    });
  return trouvees;
}

/**
 * Les auteurs et titulaires qui ne sont pas `organisation` : `author.name` de `plugin.json`, `owner.name` de
 * `marketplace.json`, la ligne `Copyright` de `LICENSE`. Rend la liste des fautes, vide quand tout est à elle.
 */
export function titulairesFautifs({ plugin, marketplace, licence }, organisation) {
  const fautes = [];
  if (plugin?.author?.name !== organisation) fautes.push(".claude-plugin/plugin.json : author.name");
  if (marketplace?.owner?.name !== organisation) fautes.push(".claude-plugin/marketplace.json : owner.name");
  const copyright = lignesDe(licence).filter((l) => /^Copyright\b/.test(l));
  const titulaire = copyright.length === 1 ? /^Copyright \(c\) \d{4} (\S+)\s*$/.exec(copyright[0])?.[1] : undefined;
  if (titulaire !== organisation) fautes.push("LICENSE : Copyright");
  return fautes;
}
