#!/usr/bin/env node
/**
 * Le cahier de recette jouable d'une campagne : un fichier `cahier.json`, versionné dans le dépôt du projet
 * (`docs/recette/campagnes/<slug>/cahier.json`), et une page Claude Artifact où la recetteuse coche chaque cas.
 * Ce script ne parle à aucun service : il lit et écrit des fichiers, et c'est la session qui publie la page
 * et lit la base de l'artifact (outils Artifact et ArtifactData).
 *
 *   valider     <cahier.json> [--precedent <ancien cahier.json>] [--registre <dossier> | --sans-registre]
 *               Refuse un cahier mal formé : identifiants de cas explicites et uniques, un cas « téléphone » par
 *               parcours, comptes cités déclarés, règles citées présentes au registre, préalables et cas cités
 *               existants, raccourcis connus, fichiers présents. Avec `--precedent`, refuse un identifiant
 *               disparu (un cas ne se retire pas, il se marque `retire`), une version qui n'avance pas, un cas
 *               changé sans `revise` à la version courante.
 *   page        <cahier.json> --sortie <page.html> [mêmes options que valider]
 *               Valide, développe les raccourcis, embarque les fichiers fictifs, et écrit la page à publier :
 *               le gabarit `../references/page/gabarit.html` et le cahier en données.
 *   resultats   <cahier.json> <export> [--le <date ISO>]
 *               Lit les résultats sortis de la base de l'artifact (`<export>` : le dossier que remplit
 *               `ArtifactData` `list` avec `out_dir`, ou un fichier `{ resultats: {…}, prealables: {…} }`) et
 *               écrit en Markdown l'avancement, les préalables non cochés, les anomalies triées par gravité puis
 *               par parcours, les bloqués, les « à confirmer », les cas révisés à rejouer et les saisies hors cahier.
 *   branchement [--racine <dossier>]
 *               Lit la section `recette` de `.claude/chaine.json` et dit ce qui manque ; dit si le rejeu agent
 *               est possible (commandes de photo et de remise en état toutes deux déclarées).
 *
 * Racine du projet : le dossier courant (ou `--racine`), sans variable d'environnement.
 * Sorties : 0 · 1 cahier, résultats ou branchement refusés · 2 usage ou fichier illisible.
 */
import { existsSync, lstatSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

export const FORMAT = 1;
export const TYPES = Object.freeze({
  nominal: "Nominal",
  erreur: "Cas d'erreur",
  variante: "Variante",
  contre: "Contre-essai",
  mobile: "Téléphone / tablette",
  confirmer: "À confirmer",
});
export const STATUTS = Object.freeze({ a_jouer: "À jouer", ok: "Conforme", ko: "Anomalie", bloque: "Bloqué", na: "Non joué" });
export const GRAVITES = Object.freeze(["bloquante", "majeure", "mineure"]);
/** Au-delà, la page publiée est refusée par l'outil Artifact (16 Mo) : le script le dit avant. */
export const TAILLE_MAX = 16 * 1024 * 1024;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const ID_COMPTE = /^[A-Z0-9]+(?:-[A-Z0-9]+)*$/;
const ID_PREALABLE = /^M[1-9]\d*$/;
const CODE_PARCOURS = /^[A-Z]+[1-9]\d*$/;
const NOM_FICHIER = /^[A-Za-z0-9][A-Za-z0-9._-]*\.[A-Za-z0-9]+$/;
const RACCOURCI = /\{\{([A-Z][A-Z0-9_]*)(?:\|([^{}]*))?\}\}/g;
const CHAMPS_DU_CAS = ["type", "compte", "titre", "etapes", "attendu"];

const estTexte = (v) => typeof v === "string" && v.trim() !== "";
const estListeDeTextes = (v) => Array.isArray(v) && v.length > 0 && v.every(estTexte);
const echappe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Le numéro d'un cas : `R1.12` → 12. */
const numero = (id) => Number(id.slice(id.indexOf(".") + 1));

/**
 * Les raccourcis développés dans une chaîne : `{{NOM}}`, ou `{{NOM|a|b}}` dont les arguments remplacent `{1}`,
 * `{2}`… du texte du raccourci. Un raccourci peut en citer un autre (cinq niveaux au plus). Un raccourci
 * inconnu, un argument manquant ou une boucle est une erreur.
 */
export function developper(texte, raccourcis, ou, erreurs, profondeur = 0) {
  return texte.replace(RACCOURCI, (tout, nom, args) => {
    const modele = raccourcis[nom];
    if (typeof modele !== "string") {
      erreurs.push(`${ou} : raccourci inconnu {{${nom}}}`);
      return tout;
    }
    if (profondeur >= 5) {
      erreurs.push(`${ou} : {{${nom}}} se cite en boucle`);
      return tout;
    }
    const valeurs = args === undefined ? [] : args.split("|");
    const rempli = modele.replace(/\{(\d+)\}/g, (marque, k) => {
      const v = valeurs[Number(k) - 1];
      if (v === undefined) {
        erreurs.push(`${ou} : {{${nom}}} attend un argument {${k}}`);
        return marque;
      }
      return v;
    });
    return developper(rempli, raccourcis, ou, erreurs, profondeur + 1);
  });
}

/** Le chemin réel, même pour un fichier encore à écrire (celui de son dossier, puis son nom). */
function reel(chemin) {
  const absolu = resolve(chemin);
  if (existsSync(absolu)) return realpathSync(absolu);
  return existsSync(dirname(absolu)) ? join(realpathSync(dirname(absolu)), basename(absolu)) : absolu;
}

/**
 * Le chemin réel d'un fichier que le script lit ou écrit, s'il est sous la racine du projet (le dossier courant),
 * sous l'une des `racines` données, ou sous le dossier temporaire (le scratchpad d'une session, un export) ; une
 * erreur sinon. Le script ne lit ni n'écrit rien d'autre, même si on le lui demande.
 */
export function permis(chemin, racines = []) {
  const vrai = reel(chemin);
  const permises = [process.cwd(), ...racines, tmpdir(), "/tmp"].filter((r) => existsSync(r)).map((r) => realpathSync(r));
  if (!permises.some((r) => vrai === r || vrai.startsWith(r.endsWith(sep) ? r : r + sep)))
    throw new Error(`${chemin} : hors de la racine du projet et du dossier temporaire, refusé`);
  return vrai;
}

/**
 * Le chemin d'un fichier fictif, ou la raison de le refuser : un fichier ordinaire sous le dossier du cahier, ni lien
 * symbolique ni chemin qui en sort. Un fichier fictif part dans une page publiée : un lien vers une clé, une
 * configuration ou un document réel le publierait.
 */
export function fichierFictif(dossier, chemin) {
  if (typeof chemin !== "string" || !chemin.trim() || isAbsolute(chemin) || chemin.split(/[\\/]/).includes("..")) return { refus: "chemin relatif au cahier attendu, sans .." };
  const complet = join(dossier, chemin);
  let morceau = resolve(dossier);
  for (const segment of relative(resolve(dossier), resolve(complet)).split(/[\\/]/)) {
    morceau = join(morceau, segment);
    if (!existsSync(morceau)) return { refus: `${chemin} introuvable` };
    if (lstatSync(morceau).isSymbolicLink()) return { refus: `${chemin} passe par un lien symbolique : refusé` };
  }
  if (!lstatSync(complet).isFile()) return { refus: `${chemin} n'est pas un fichier` };
  return { complet };
}

/** Le cahier aux raccourcis développés (parcours seulement : titres, buts, prérequis, étapes, attendus). */
export function developpe(cahier) {
  const erreurs = [];
  const raccourcis = cahier.raccourcis && typeof cahier.raccourcis === "object" ? cahier.raccourcis : {};
  for (const [nom, v] of Object.entries(raccourcis))
    if (!/^[A-Z][A-Z0-9_]*$/.test(nom) || typeof v !== "string") erreurs.push(`raccourci ${nom} : nom en capitales et texte attendus`);
  const dev = (t, ou) => (typeof t === "string" ? developper(t, raccourcis, ou, erreurs) : t);
  const parcours = (Array.isArray(cahier.parcours) ? cahier.parcours : []).map((p) => {
    if (!p || typeof p !== "object") return p;
    const ou = `parcours ${p.code ?? "?"}`;
    return {
      ...p,
      titre: dev(p.titre, ou),
      but: dev(p.but, ou),
      prerequis: Array.isArray(p.prerequis) ? p.prerequis.map((t) => dev(t, ou)) : p.prerequis,
      cas: Array.isArray(p.cas)
        ? p.cas.map((c) => {
            if (!c || typeof c !== "object") return c;
            const ouCas = `cas ${c.id ?? "?"}`;
            return { ...c, titre: dev(c.titre, ouCas), etapes: Array.isArray(c.etapes) ? c.etapes.map((t) => dev(t, ouCas)) : c.etapes, attendu: dev(c.attendu, ouCas) };
          })
        : p.cas,
    };
  });
  return { cahier: { ...cahier, parcours }, erreurs };
}

/** Vrai quand le registre porte la règle : un fichier dont le nom commence par l'identifiant, ou dont l'en-tête dit `id: <ID>`. */
export function regleAuRegistre(registre, id) {
  const nom = new RegExp(`^${echappe(id)}(?:[-._].*)?\\.md$`);
  const entete = new RegExp(`^id:[ \\t]*["']?${echappe(id)}["']?[ \\t]*$`, "m");
  const pile = [registre];
  while (pile.length) {
    const dossier = pile.pop();
    for (const e of readdirSync(dossier, { withFileTypes: true })) {
      const chemin = join(dossier, e.name);
      if (e.isDirectory()) pile.push(chemin);
      else if (e.isFile() && e.name.endsWith(".md") && (nom.test(e.name) || entete.test(readFileSync(permis(chemin, [registre]), "utf8")))) return true;
    }
  }
  return false;
}

/** Les cas d'un cahier, à plat, avec leur parcours : `[{ parcours, cas }]`. */
export const tousLesCas = (cahier) =>
  (Array.isArray(cahier.parcours) ? cahier.parcours : []).flatMap((p) => (Array.isArray(p?.cas) ? p.cas.map((c) => ({ parcours: p, cas: c })) : []));

/**
 * Valide un cahier (raccourcis déjà développés ou non : ils le sont ici). Rend `{ erreurs, avertissements }`.
 * `dossier` : celui du cahier (fichiers fictifs, slug) ; `registre` : le dossier des règles, `null` pour ne pas
 * le lire ; `precedent` : le cahier de la version d'avant, ou `null`.
 */
export function valider(brut, { dossier = null, registre = null, precedent = null } = {}) {
  const avertissements = [];
  const { cahier, erreurs } = developpe(brut ?? {});
  const err = (t) => erreurs.push(t);

  if (cahier.format !== FORMAT) err(`format : ${FORMAT} attendu`);
  if (!estTexte(cahier.slug) || !SLUG.test(cahier.slug)) err("slug : minuscules, chiffres et tirets");
  else if (dossier && basename(resolve(dossier)) !== cahier.slug && /(^|[\\/])campagnes[\\/][^\\/]+$/.test(resolve(dossier)))
    err(`slug : « ${cahier.slug} » ne nomme pas le dossier de la campagne (${basename(resolve(dossier))})`);
  if (!Number.isInteger(cahier.version) || cahier.version < 1) err("version : un entier, 1 ou plus");
  for (const champ of ["titre", "chapeau", "preparation"]) if (!estTexte(cahier[champ])) err(`${champ} : texte attendu`);
  if (!cahier.guide || !estTexte(cahier.guide.introduction)) err("guide.introduction : texte attendu");
  if (!cahier.connexion || !estListeDeTextes(cahier.connexion.etapes)) err("connexion.etapes : une liste de textes attendue");

  // Comptes.
  const comptes = new Map();
  if (!Array.isArray(cahier.comptes) || cahier.comptes.length === 0) err("comptes : au moins un compte");
  for (const [k, c] of (Array.isArray(cahier.comptes) ? cahier.comptes : []).entries()) {
    const ou = `compte ${c?.id ?? `n° ${k + 1}`}`;
    if (!c || !estTexte(c.id) || !ID_COMPTE.test(c.id)) {
      err(`${ou} : identifiant en capitales, chiffres et tirets (ADM-DEMO)`);
      continue;
    }
    if (comptes.has(c.id)) err(`${ou} : identifiant déjà pris`);
    comptes.set(c.id, c);
    for (const champ of ["adresse", "role", "acces"]) if (!estTexte(c[champ])) err(`${ou} : ${champ} attendu`);
    if (!estTexte(c.motDePasse) && !estTexte(cahier.connexion?.motDePasse)) err(`${ou} : aucun mot de passe (ni le sien, ni connexion.motDePasse)`);
  }

  // Préalables.
  const prealables = new Map();
  for (const [k, m] of (Array.isArray(cahier.prealables) ? cahier.prealables : []).entries()) {
    const ou = `préalable ${m?.id ?? `n° ${k + 1}`}`;
    if (!m || !estTexte(m.id) || !ID_PREALABLE.test(m.id)) {
      err(`${ou} : identifiant M<n> attendu`);
      continue;
    }
    if (prealables.has(m.id)) err(`${ou} : identifiant déjà pris`);
    prealables.set(m.id, m);
    if (!estTexte(m.texte)) err(`${ou} : texte attendu`);
  }
  if (!Array.isArray(cahier.prealables)) err("prealables : une liste attendue (vide s'il n'y en a pas)");

  // Fichiers fictifs.
  const fichiers = cahier.fichiers?.liste ?? [];
  if (cahier.fichiers !== undefined) {
    if (!Array.isArray(fichiers)) err("fichiers.liste : une liste attendue");
    else if (fichiers.length && !estTexte(cahier.fichiers.introduction)) err("fichiers.introduction : texte attendu");
  }
  const noms = new Set();
  for (const f of Array.isArray(fichiers) ? fichiers : []) {
    if (!f || !estTexte(f.nom) || !NOM_FICHIER.test(f.nom)) {
      err(`fichier ${f?.nom ?? "?"} : nom de fichier simple attendu (lettres, chiffres, . _ -)`);
      continue;
    }
    if (noms.has(f.nom)) err(`fichier ${f.nom} : nom déjà pris`);
    noms.add(f.nom);
    if (!estTexte(f.chemin) || isAbsolute(f.chemin) || f.chemin.split(/[\\/]/).includes("..")) err(`fichier ${f.nom} : chemin relatif au cahier attendu, sans ..`);
    else if (dossier) {
      const { refus } = fichierFictif(dossier, f.chemin);
      if (refus) err(`fichier ${f.nom} : ${refus}`);
    }
  }

  // Parcours et cas.
  const codes = new Map();
  const cas = new Map();
  const regles = new Set();
  if (!Array.isArray(cahier.parcours) || cahier.parcours.length === 0) err("parcours : au moins un parcours");
  for (const [k, p] of (Array.isArray(cahier.parcours) ? cahier.parcours : []).entries()) {
    const ou = `parcours ${p?.code ?? `n° ${k + 1}`}`;
    if (!p || !estTexte(p.code) || !CODE_PARCOURS.test(p.code)) {
      err(`${ou} : code en capitales suivi d'un numéro (R1)`);
      continue;
    }
    if (codes.has(p.code)) err(`${ou} : code déjà pris`);
    codes.set(p.code, p);
    for (const champ of ["titre", "but"]) if (!estTexte(p[champ])) err(`${ou} : ${champ} attendu`);
    if (p.retire !== undefined && !estTexte(p.retire)) err(`${ou} : retire, la raison du retrait`);
    if (!Array.isArray(p.prerequis) || !p.prerequis.every(estTexte)) err(`${ou} : prerequis, une liste de textes (vide s'il n'y en a pas)`);
    if (p.origine !== undefined && !estTexte(p.origine)) err(`${ou} : origine, un texte`);
    if (!Array.isArray(p.regles) || !p.regles.every(estTexte)) err(`${ou} : regles, une liste d'identifiants (vide s'il n'y en a pas)`);
    else for (const r of p.regles) regles.add(r);
    for (const m of Array.isArray(p.prealables) ? p.prealables : []) if (!prealables.has(m)) err(`${ou} : préalable ${m} inconnu`);
    if (p.prealables !== undefined && !Array.isArray(p.prealables)) err(`${ou} : prealables, une liste d'identifiants M<n>`);
    if (!Array.isArray(p.cas) || p.cas.length === 0) {
      err(`${ou} : au moins un cas`);
      continue;
    }
    for (const [j, c] of p.cas.entries()) {
      const ouCas = `cas ${c?.id ?? `${p.code} n° ${j + 1}`}`;
      if (!c || !estTexte(c.id) || !new RegExp(`^${p.code}\\.[1-9]\\d*$`).test(c.id)) {
        err(`${ouCas} : identifiant explicite ${p.code}.<n> attendu (jamais déduit de la position)`);
        continue;
      }
      if (cas.has(c.id)) err(`${ouCas} : identifiant déjà pris`);
      cas.set(c.id, { parcours: p, cas: c });
      if (!(c.type in TYPES)) err(`${ouCas} : type parmi ${Object.keys(TYPES).join(", ")}`);
      if (c.compte !== undefined && c.compte !== null && !comptes.has(c.compte)) err(`${ouCas} : compte ${c.compte} non déclaré dans comptes`);
      if (!estTexte(c.titre)) err(`${ouCas} : titre attendu`);
      if (!estListeDeTextes(c.etapes)) err(`${ouCas} : etapes, une liste de textes`);
      if (!estTexte(c.attendu)) err(`${ouCas} : attendu, ce que la recetteuse doit voir`);
      if (c.retire !== undefined && !estTexte(c.retire)) err(`${ouCas} : retire, la raison du retrait`);
      if (c.revise !== undefined && (!Number.isInteger(c.revise) || c.revise < 1 || c.revise > cahier.version))
        err(`${ouCas} : revise, la version du cahier où le cas a changé (1 à ${cahier.version})`);
    }
    const actifs = p.retire ? [] : p.cas.filter((c) => c && !c.retire);
    if (!p.retire && actifs.length === 0) err(`${ou} : tous ses cas sont retirés ; retirer le parcours (retire)`);
    if (!p.retire && actifs.length && !actifs.some((c) => c.type === "mobile")) err(`${ou} : aucun cas « mobile » (téléphone / tablette)`);
  }

  // Les cas cités dans les textes existent et ne sont pas retirés.
  if (codes.size) {
    const cite = new RegExp(`\\b(?:${[...codes.keys()].map(echappe).join("|")})\\.\\d+\\b`, "g");
    const lire = (texte, ou, citeurRetire) => {
      for (const m of String(texte ?? "").matchAll(cite)) {
        const vise = cas.get(m[0]);
        if (!vise) err(`${ou} : cite ${m[0]}, cas inconnu`);
        else if (!citeurRetire && (vise.cas.retire || vise.parcours.retire)) err(`${ou} : cite ${m[0]}, cas retiré`);
      }
    };
    for (const p of codes.values()) {
      for (const t of Array.isArray(p.prerequis) ? p.prerequis : []) lire(t, `parcours ${p.code}`, !!p.retire);
      for (const c of Array.isArray(p.cas) ? p.cas : [])
        if (c && estTexte(c.id)) for (const t of [...(Array.isArray(c.etapes) ? c.etapes : []), c.attendu]) lire(t, `cas ${c.id}`, !!(p.retire || c.retire));
    }
  }

  // Les règles citées sont au registre.
  if (registre !== null && regles.size) {
    if (!existsSync(registre) || !statSync(registre).isDirectory()) err(`registre introuvable : ${registre} (--registre <dossier>, ou --sans-registre en le disant)`);
    else for (const r of [...regles].sort()) if (!regleAuRegistre(registre, r)) err(`règle ${r} absente du registre (${registre})`);
  }

  // Ce qui n'est cité nulle part.
  const utilises = new Set([...cas.values()].filter(({ cas: c, parcours: p }) => !c.retire && !p.retire).map(({ cas: c }) => c.compte));
  for (const id of comptes.keys()) if (!utilises.has(id)) avertissements.push(`compte ${id} : aucun cas ne l'utilise`);
  const cites = new Set([...codes.values()].flatMap((p) => (Array.isArray(p.prealables) ? p.prealables : [])));
  for (const id of prealables.keys()) if (!cites.has(id)) avertissements.push(`préalable ${id} : aucun parcours ne le cite dans prealables`);

  if (precedent) comparer(precedent, cahier, err);
  return { erreurs, avertissements, cahier };
}

/** Ce qu'impose la version d'avant : rien ne disparaît, la version avance, un cas changé porte `revise`. */
function comparer(brutAvant, apres, err) {
  const avant = developpe(brutAvant).cahier;
  const ids = (liste) => new Set((Array.isArray(liste) ? liste : []).map((x) => x?.id).filter(Boolean));
  for (const [quoi, a, b] of [
    ["compte", ids(avant.comptes), ids(apres.comptes)],
    ["préalable", ids(avant.prealables), ids(apres.prealables)],
    ["parcours", new Set((avant.parcours ?? []).map((p) => p?.code)), new Set((apres.parcours ?? []).map((p) => p?.code))],
  ])
    for (const id of a) if (!b.has(id)) err(`${quoi} ${id} : présent à la version ${avant.version}, disparu (marquer retire, ne jamais supprimer)`);
  const casAvant = new Map(tousLesCas(avant).map(({ cas: c, parcours: p }) => [c.id, { c, p }]));
  const casApres = new Map(tousLesCas(apres).map(({ cas: c, parcours: p }) => [c.id, { c, p }]));
  for (const id of casAvant.keys()) if (!casApres.has(id)) err(`cas ${id} : présent à la version ${avant.version}, disparu (marquer retire, ne jamais supprimer ni renuméroter)`);
  for (const [id, { c, p }] of casApres) {
    const ancien = casAvant.get(id);
    if (!ancien) {
      const max = Math.max(0, ...[...casAvant.keys()].filter((x) => x.startsWith(`${p.code}.`)).map(numero));
      if (numero(id) <= max) err(`cas ${id} : nouveau, mais un numéro au plus ${max} était déjà distribué dans ${p.code} : prendre ${p.code}.${max + 1} ou plus`);
      continue;
    }
    if (ancien.p.code !== p.code) err(`cas ${id} : changé de parcours`);
    const change = CHAMPS_DU_CAS.some((k) => JSON.stringify(ancien.c[k]) !== JSON.stringify(c[k]));
    if (change && c.revise !== apres.version) err(`cas ${id} : son texte a changé depuis la version ${avant.version} : revise: ${apres.version} attendu`);
  }
  const identique = JSON.stringify({ ...avant, version: 0 }) === JSON.stringify({ ...apres, version: 0 });
  if (Number.isInteger(avant.version) && Number.isInteger(apres.version)) {
    if (apres.version < avant.version) err(`version : ${apres.version}, en recul sur ${avant.version}`);
    else if (!identique && apres.version === avant.version) err(`version : le cahier a changé, la version doit passer à ${avant.version + 1}`);
  }
}

/** Le JSON d'un cahier, prêt à vivre dans une balise `<script type="application/json">`. */
export const jsonPourPage = (objet) => JSON.stringify(objet).replace(/</g, "\\u003c").replace(/\u2028/g, "\\u2028").replace(/\u2029/g, "\\u2029");
const echappeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** La page d'un cahier valide : le gabarit, le titre de la campagne, et le cahier (fichiers fictifs en base 64). */
export function pagePour(cahier, gabarit, dossier) {
  const marque = '<script type="application/json" id="cahier">null</script>';
  if (!gabarit.includes(marque) || !/<title>[^<]*<\/title>/.test(gabarit)) throw new Error("gabarit sans titre ou sans la marque du cahier");
  const liste = (cahier.fichiers?.liste ?? []).map((f) => {
    const { complet, refus } = fichierFictif(dossier, f.chemin);
    if (refus) throw new Error(`fichier ${f.nom} : ${refus}`);
    return { nom: f.nom, donnees: readFileSync(permis(complet, [dossier])).toString("base64") };
  });
  const donnees = { ...cahier, raccourcis: undefined, fichiers: cahier.fichiers ? { introduction: cahier.fichiers.introduction, liste } : undefined };
  return gabarit
    .replace(/<title>[^<]*<\/title>/, () => `<title>${echappeHtml(cahier.titre)}</title>`)
    .replace(marque, () => `<script type="application/json" id="cahier">${jsonPourPage(donnees)}</script>`);
}

/** Un document lu dans l'export : le contenu seul, qu'il vienne nu ou enveloppé (`{ id, version, data }`). */
const contenu = (doc) => (doc && typeof doc === "object" && doc.data && typeof doc.data === "object" && !Array.isArray(doc.data) ? doc.data : doc);

/**
 * Les résultats d'un export : `{ resultats: Map<id, doc>, prealables: Map<id, doc> }`. `export` est un dossier
 * (`<export>/resultats/<id>.json`, `<export>/prealables/<id>.json`, ce qu'écrit ArtifactData `list` avec
 * `out_dir`) ou un fichier JSON `{ resultats: { <id>: doc } | [doc avec id], prealables: … }`.
 */
export function lireExport(demande) {
  const chemin = permis(demande);
  const sortie = { resultats: new Map(), prealables: new Map() };
  if (statSync(chemin).isDirectory()) {
    for (const collection of ["resultats", "prealables"]) {
      const dossier = join(chemin, collection);
      if (!existsSync(dossier)) continue;
      // Les documents seuls : un lien symbolique ou un dossier glissé dans l'export n'est pas lu.
      for (const f of readdirSync(dossier, { withFileTypes: true }).filter((x) => x.isFile() && x.name.endsWith(".json")).map((x) => x.name).sort())
        sortie[collection].set(f.slice(0, -5), contenu(JSON.parse(readFileSync(permis(join(dossier, f), [chemin]), "utf8"))));
    }
    return sortie;
  }
  const j = JSON.parse(readFileSync(permis(chemin), "utf8"));
  for (const collection of ["resultats", "prealables"]) {
    const v = j[collection];
    if (Array.isArray(v)) for (const d of v) sortie[collection].set(String(d.id ?? d.doc_id), contenu(d));
    else if (v && typeof v === "object") for (const [id, d] of Object.entries(v)) sortie[collection].set(id, contenu(d));
  }
  return sortie;
}

const statutDe = (r) => (r && typeof r.statut === "string" && r.statut in STATUTS ? r.statut : "a_jouer");
const rangGravite = (g) => (GRAVITES.includes(g) ? GRAVITES.indexOf(g) : GRAVITES.length);
const cite = (texte) =>
  String(texte)
    .split(/\r?\n/)
    .map((l) => `> ${l}`.trimEnd())
    .join("\n");
const ligneTableau = (cellules) => `| ${cellules.join(" | ")} |`;

/** Le Markdown des résultats d'une campagne : avancement, puis ce que la phase de tri lit. */
export function rapport(brut, { resultats, prealables }, { le = new Date().toISOString() } = {}) {
  const { cahier } = developpe(brut);
  const lignes = [];
  const out = (...t) => lignes.push(...t);
  const parcours = cahier.parcours.filter((p) => !p.retire);
  const actifs = parcours.flatMap((p) => p.cas.filter((c) => !c.retire).map((c) => ({ p, c, r: resultats.get(c.id) })));
  const ordre = new Map(actifs.map((x, i) => [x.c.id, i]));

  out(`# Résultats de la recette — ${cahier.titre}`, "", `Cahier \`${cahier.slug}\`, version ${cahier.version}. Base de l'artifact lue le ${le}.`, "", "## Avancement", "");
  out(ligneTableau(["Parcours", "Cas", "Joués", "Conformes", "Anomalies", "Bloqués", "Non joués", "À jouer"]), ligneTableau(Array(8).fill("---")));
  const total = { cas: 0, ok: 0, ko: 0, bloque: 0, na: 0, a_jouer: 0 };
  for (const p of parcours) {
    const n = { ok: 0, ko: 0, bloque: 0, na: 0, a_jouer: 0 };
    const sien = actifs.filter((x) => x.p === p);
    for (const x of sien) n[statutDe(x.r)]++;
    total.cas += sien.length;
    for (const k of Object.keys(n)) total[k] += n[k];
    out(ligneTableau([`${p.code} ${p.titre}`, sien.length, sien.length - n.a_jouer, n.ok, n.ko, n.bloque, n.na, n.a_jouer]));
  }
  out(ligneTableau(["**Total**", total.cas, total.cas - total.a_jouer, total.ok, total.ko, total.bloque, total.na, total.a_jouer]), "");
  const nonCoches = cahier.prealables.filter((m) => prealables.get(m.id)?.fait !== true).map((m) => m.id);
  out(`Préalables cochés : ${cahier.prealables.length - nonCoches.length} sur ${cahier.prealables.length}${nonCoches.length ? ` ; non cochés : ${nonCoches.join(", ")}` : ""}.`, "");

  const fiche = ({ p, c, r }, titre) => {
    out(`### ${c.id} — ${c.titre}${titre ? ` · ${titre}` : ""}`, "");
    out(`- Parcours : ${p.code} ${p.titre}`, `- Type : ${TYPES[c.type] ?? c.type}`, `- Compte : ${c.compte ?? "aucun"}`);
    if (p.regles.length) out(`- Règles du parcours : ${p.regles.join(", ")}`);
    out(`- Saisi le : ${r?.le ?? "?"}${r?.v !== undefined ? `, sur la version ${r.v} du cahier` : ""}`);
    const caps = Array.isArray(r?.captures) ? r.captures.filter((x) => x && typeof x.id === "string") : [];
    if (caps.length) out(`- Captures : ${caps.length} (${caps.map((x) => `\`${x.id}\`${x.nom ? ` ${x.nom}` : ""}`).join(", ")})`);
    out("", "Attendu :", "", cite(c.attendu), "", "Constaté (note de la recetteuse, telle quelle) :", "", estTexte(r?.note) ? cite(r.note) : "> (pas de note)", "");
  };

  const anomalies = actifs
    .filter((x) => statutDe(x.r) === "ko")
    .sort((a, b) => rangGravite(a.r.gravite) - rangGravite(b.r.gravite) || ordre.get(a.c.id) - ordre.get(b.c.id));
  out(`## Anomalies (${anomalies.length})`, "");
  if (!anomalies.length) out("Aucune.", "");
  else {
    out("Triées par gravité (bloquante, majeure, mineure, gravité à préciser), puis dans l'ordre du cahier. Chacune se trie ensuite en défaut (ticket de défaut), décision du produit (question) ou écart du cahier (nouvelle version) : la ligne « Tri » reste à remplir.", "");
    for (const x of anomalies) {
      fiche(x, GRAVITES.includes(x.r.gravite) ? x.r.gravite : "gravité à préciser");
      out("Tri : à faire — défaut / décision du produit / écart du cahier", "");
    }
  }
  const bloques = actifs.filter((x) => statutDe(x.r) === "bloque");
  out(`## Bloqués (${bloques.length})`, "");
  if (!bloques.length) out("Aucun.", "");
  for (const x of bloques) fiche(x);
  const aConfirmer = actifs.filter((x) => x.c.type === "confirmer" && !["a_jouer", "ko", "bloque"].includes(statutDe(x.r)));
  out(`## À confirmer par le produit (${aConfirmer.length})`, "");
  if (!aConfirmer.length) out("Aucun cas « à confirmer » joué hors anomalie.", "");
  for (const x of aConfirmer) fiche(x, STATUTS[statutDe(x.r)]);

  const arejouer = actifs.filter((x) => statutDe(x.r) !== "a_jouer" && Number.isInteger(x.c.revise) && Number.isInteger(x.r?.v) && x.r.v < x.c.revise);
  out(`## Révisés depuis la saisie, à rejouer (${arejouer.length})`, "");
  out(arejouer.length ? arejouer.map((x) => `- ${x.c.id} : saisi sur la version ${x.r.v}, texte révisé en version ${x.c.revise}`).join("\n") : "Aucun.", "");

  const connus = new Map(tousLesCas(cahier).map(({ cas: c, parcours: p }) => [c.id, c.retire || p.retire]));
  const hors = [...resultats.entries()].filter(([id, r]) => statutDe(r) !== "a_jouer" && (!connus.has(id) || connus.get(id)));
  out(`## Saisies hors cahier (${hors.length})`, "");
  out(hors.length ? hors.map(([id, r]) => `- ${id} : ${connus.has(id) ? "cas retiré" : "identifiant inconnu du cahier"}, statut ${STATUTS[statutDe(r)]}`).join("\n") : "Aucune.", "");
  return `${lignes.join("\n").trimEnd()}\n`;
}

/** Le premier chemin de script d'une commande (`node outils/recette/x.mjs a` → `outils/recette/x.mjs`), ou `null`. */
export function scriptDeLaCommande(commande) {
  const mots = commande.trim().split(/\s+/);
  const lanceurs = new Set(["node", "bash", "sh", "zsh", "pnpm", "npx", "tsx", "python", "python3", "deno", "bun"]);
  const k = lanceurs.has(mots[0]) ? mots.findIndex((m, i) => i > 0 && !m.startsWith("-")) : 0;
  const m = mots[k];
  return m && /[\\/.]/.test(m) && !/^(exec|run|dlx)$/.test(m) ? m : null;
}

/** La section `recette` de `.claude/chaine.json` : `{ erreurs, lignes, rejeu }`. */
export function verifierBranchement(racine) {
  const erreurs = [];
  const lignes = [];
  const chemin = join(racine, ".claude/chaine.json");
  if (!existsSync(chemin)) return { erreurs: [".claude/chaine.json absent : le socle de la chaîne n'est pas posé"], lignes, rejeu: false };
  let r;
  try {
    r = JSON.parse(readFileSync(permis(chemin, [racine]), "utf8")).recette;
  } catch (e) {
    return { erreurs: [`.claude/chaine.json illisible : ${e.message}`], lignes, rejeu: false };
  }
  if (!r || typeof r !== "object") return { erreurs: ["section recette absente de .claude/chaine.json (étape poser du skill)"], lignes, rejeu: false };
  const campagnes = r.campagnes ?? "docs/recette/campagnes";
  lignes.push(`campagnes : ${campagnes}${existsSync(join(racine, campagnes)) ? "" : " (pas encore créé)"}`);
  const registre = r.registre ?? "docs/metier/regles";
  lignes.push(`registre : ${registre}${existsSync(join(racine, registre)) ? "" : " (absent : valider demandera --sans-registre)"}`);
  if (!estTexte(r.environnement) || !/^https:\/\/[^\s/]+/.test(r.environnement)) erreurs.push("recette.environnement : l'adresse https de l'environnement d'essai");
  else lignes.push(`environnement : ${r.environnement}`);
  const commande = (cle, exigee) => {
    const v = r[cle];
    if (v === undefined || v === null) {
      if (exigee) erreurs.push(`recette.${cle} : commande attendue`);
      return false;
    }
    if (!estTexte(v)) {
      erreurs.push(`recette.${cle} : une commande (texte)`);
      return false;
    }
    const script = scriptDeLaCommande(v);
    if (script && !existsSync(join(racine, script))) {
      erreurs.push(`recette.${cle} : ${script} introuvable`);
      return false;
    }
    lignes.push(`${cle} : ${v}`);
    return true;
  };
  commande("mettreEnPlace", true);
  commande("verifierPrealables", true);
  commande("courriels", false);
  const photo = commande("photo", false);
  const remise = commande("remiseEnEtat", false);
  if ((r.photo === undefined) !== (r.remiseEnEtat === undefined)) erreurs.push("recette.photo et recette.remiseEnEtat : les deux, ou aucune");
  const rejeu = photo && remise;
  lignes.push(`rejeu agent : ${rejeu ? "possible (photo et remise en état déclarées)" : "impossible : ni photo ni remise en état déclarées, l'agent ne rejoue rien dans le navigateur"}`);
  return { erreurs, lignes, rejeu };
}

/** Le registre à lire : `--registre`, sinon `recette.registre` du contrat, sinon `docs/metier/regles`. */
function registreDuProjet(racine) {
  try {
    const r = JSON.parse(readFileSync(permis(join(racine, ".claude/chaine.json"), [racine]), "utf8")).recette;
    if (r && estTexte(r.registre)) return join(racine, r.registre);
  } catch {
    /* pas de contrat : le défaut */
  }
  return join(racine, "docs/metier/regles");
}

/** Vrai quand ce fichier est lancé en ligne de commande : lien symbolique, chemin à espace ou à accent compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

const USAGE = [
  "usage : node cahier.mjs valider <cahier.json> [--precedent <ancien cahier.json>] [--registre <dossier> | --sans-registre]",
  "        node cahier.mjs page <cahier.json> --sortie <page.html> [--precedent …] [--registre … | --sans-registre]",
  "        node cahier.mjs resultats <cahier.json> <export> [--le <date ISO>]",
  "        node cahier.mjs branchement [--racine <dossier>]",
].join("\n");

function principal(argv) {
  const sortir = (texte, code = 2) => {
    console.error(texte);
    process.exit(code);
  };
  const [commande, ...reste] = argv;
  const options = {};
  const positionnels = [];
  for (let i = 0; i < reste.length; i++) {
    const a = reste[i];
    if (a === "--sans-registre") options.sansRegistre = true;
    else if (["--precedent", "--registre", "--sortie", "--le", "--racine"].includes(a)) {
      if (reste[i + 1] === undefined) sortir(`cahier : ${a} attend une valeur\n${USAGE}`);
      options[a.slice(2)] = reste[++i];
    } else if (a.startsWith("--")) sortir(`cahier : option inconnue ${a}\n${USAGE}`);
    else positionnels.push(a);
  }
  const racine = resolve(options.racine ?? process.cwd());
  const lire = (chemin) => {
    try {
      return JSON.parse(readFileSync(permis(chemin, [racine]), "utf8"));
    } catch (e) {
      return sortir(`cahier : ${chemin} illisible : ${e.message}`);
    }
  };
  const validation = (chemin) => {
    const registre = options.sansRegistre ? null : options.registre ? resolve(options.registre) : registreDuProjet(racine);
    const r = valider(lire(chemin), { dossier: dirname(resolve(chemin)), registre, precedent: options.precedent ? lire(options.precedent) : null });
    for (const a of r.avertissements) console.error(`avertissement : ${a}`);
    if (options.sansRegistre) console.error("avertissement : règles citées non vérifiées (--sans-registre)");
    if (r.erreurs.length) sortir(`cahier refusé : ${chemin}\n${r.erreurs.map((e) => `- ${e}`).join("\n")}`, 1);
    return r.cahier;
  };

  if (commande === "valider" && positionnels.length === 1) {
    const c = validation(positionnels[0]);
    const n = tousLesCas(c).filter(({ cas: x, parcours: p }) => !x.retire && !p.retire).length;
    console.log(`cahier valide : ${c.slug}, version ${c.version}, ${c.parcours.filter((p) => !p.retire).length} parcours, ${n} cas`);
  } else if (commande === "page" && positionnels.length === 1 && options.sortie) {
    const c = validation(positionnels[0]);
    const gabarit = readFileSync(join(dirname(fileURLToPath(import.meta.url)), "../references/page/gabarit.html"), "utf8");
    const html = pagePour(c, gabarit, dirname(resolve(positionnels[0])));
    if (Buffer.byteLength(html) > TAILLE_MAX) sortir(`cahier : page de ${Buffer.byteLength(html)} octets, au-delà de 16 Mo : alléger les fichiers fictifs`, 1);
    let sortie;
    try {
      sortie = permis(options.sortie, [racine]);
    } catch (e) {
      sortir(`cahier : ${e.message}`);
    }
    writeFileSync(sortie, html);
    console.log(`page écrite : ${options.sortie} (${Buffer.byteLength(html)} octets)`);
  } else if (commande === "resultats" && positionnels.length === 2) {
    const c = validation(positionnels[0]);
    if (!existsSync(positionnels[1])) sortir(`cahier : export introuvable : ${positionnels[1]}`);
    let donnees;
    try {
      donnees = lireExport(positionnels[1]);
    } catch (e) {
      sortir(`cahier : export illisible : ${e.message}`);
    }
    process.stdout.write(rapport(c, donnees, { le: options.le }));
  } else if (commande === "branchement" && positionnels.length === 0) {
    const { erreurs, lignes } = verifierBranchement(racine);
    for (const l of lignes) console.log(l);
    if (erreurs.length) sortir(`branchement incomplet :\n${erreurs.map((e) => `- ${e}`).join("\n")}`, 1);
    console.log("branchement complet");
  } else sortir(USAGE);
}

if (estPointEntree()) principal(process.argv.slice(2));
