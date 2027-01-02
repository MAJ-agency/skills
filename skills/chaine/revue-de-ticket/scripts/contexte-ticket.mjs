#!/usr/bin/env node
/**
 * Contexte d'un ticket pour la revue de ticket (skill `revue-de-ticket`, axe Ticket) : le ticket
 * entier, la ligne de sa spec qui le concerne, ses règles, puis chaque identifiant qu'ils citent,
 * tels que le dépôt les écrit. Le sous-agent relit le diff contre ce contexte, et rien d'autre : il
 * n'explore pas le dépôt pour deviner ce que le ticket voulait.
 *
 * Ordre de la sortie :
 *   1. le ticket, tel quel ;
 *   2. sa ligne de spec (la ligne qui cite le ticket, ou la ligne de table `| <NN> |`) ;
 *   3. « Règles du ticket » : la ligne `Règles:` de l'en-tête, la liste fermée des règles dont l'axe
 *      Ticket (`T3`) relit les preuves, puis chaque fichier de règle rendu tel quel, en-tête YAML
 *      compris (c'est là que se lit si une règle déclare ses cas, clé `cases`) ; puis la ligne
 *      `Prouve:`, les règles que le ticket prouve sans les réaliser, rendues de même : `T3` relit
 *      leurs preuves aussi ;
 *   4. « Preuves des cas », seulement quand le projet est au pivot 3 : le compte du paquet
 *      `@maj-agency/skills` (la commande `maj-preuves`) pour les règles du ticket, en JSON (genre, niveaux
 *      acceptés, preuves et leur niveau, `prouve`, `manque`) ; avec un index au pivot 3, les écarts de la
 *      comparaison, pour information ; sans le paquet, une ligne « absent » ;
 *   5. « Identifiants cités » : le reste du corps et la ligne de spec (règles, ADR, specs, tickets,
 *      design, écrans, guides, demandes).
 * Chaque identifiant est marqué trouvé ou introuvable, avec le chemin cherché.
 *
 * Où chaque type se cherche (`docs/methode/nomenclature.md`) :
 *   RULE           docs/metier/regles/<ctx>/<ID>.md, le contexte en minuscules, sans slug
 *   SPEC           docs/**\/<ID>-<slug>.spec.md, où qu'elle soit rangée (le nom porte l'identité)
 *   ticket         docs/**\/issues/<SPEC>-<slug>.<NN>.issue.md, archive comprise
 *   ADR, DSG,      le fichier de docs/** dont le nom commence par `<ID>-` ; deux candidats ou plus
 *   SCR, DOC       sont tous listés, aucun n'est choisi
 *   REQ            docs/demandes/<ctx>/<ID>-<slug>.md
 * Une règle d'un autre contexte que celui du ticket et `ALL` est rendue, avec une ligne qui le
 * signale : c'est le gate des tickets qui la refuse, pas la revue.
 *
 * Tous les identifiants se lisent par `scripts/docs/identifiants.mjs`, la grammaire
 * `<TYPE>_<CTX>_<TRI>-<n>` ; ce script n'en écrit aucune de son côté. Les anciennes formes de
 * registre (tableau `<TRI>-regles.md`, `rules.json`) ne sont lues nulle part.
 *
 * Usage : node scripts/chaine/contexte-ticket.mjs <SPEC_ALL_SOC-1.03> [> <scratchpad>/revue/contexte.md]
 * Racine : le dépôt qui contient scripts/ ; `PROJET_RACINE` la remplace (tests).
 * Sorties : 0 · 2 usage, ticket introuvable, ou pièce des preuves mal formée (grille, contrat, en-tête de règle).
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { basename, dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import {
  dossierDuContexte,
  estArchive,
  fichierDuTicket,
  identifiantDeLaDemande,
  identifiantDeLaRegle,
  identifiantDeLaSpec,
  identifiantsCites,
  lireIdentifiant,
  lireTicket,
  litteral,
  texteCite,
} from "../docs/identifiants.mjs";

const ROOT =
  process.env.PROJET_RACINE ?? new URL("../..", import.meta.url).pathname;
const id = (process.argv[2] ?? "").toUpperCase();
if (!lireTicket(id)) {
  console.error(
    "Usage : node scripts/chaine/contexte-ticket.mjs <SPEC>.<NN>   (ex. SPEC_ALL_SOC-1.03)",
  );
  process.exit(2);
}

/** Tous les fichiers sous `dir` (récursif), hors node_modules et dossiers cachés. */
function walk(dir, out = []) {
  if (!existsSync(dir)) return out;
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else out.push(p);
  }
  return out;
}
const docs = walk(join(ROOT, "docs"));
const lire = (p) => readFileSync(p, "utf8");
const rel = (p) => relative(ROOT, p);
/** Le titre d'un document : son premier titre `# …`, sinon sa première ligne non vide. */
function titre(p) {
  const lignes = lire(p).split("\n");
  const l = lignes.find((x) => /^#\s/.test(x)) ?? lignes.find((x) => x.trim());
  return (l ?? "").replace(/^#\s*/, "").trim();
}

// ── Le ticket et sa spec ───────────────────────────────────────────────────────────────
const { spec, index: nn } = lireTicket(id);
const contexteDuTicket = lireIdentifiant(id).contexte;
const ticket = docs.find((p) => fichierDuTicket(id).test(p) && !estArchive(p));
if (!ticket) {
  console.error(`contexte-ticket : ticket ${id} introuvable sous docs/`);
  process.exit(2);
}
const texteTicket = lire(ticket);
const fichierSpec = docs.find((p) => identifiantDeLaSpec(basename(p)) === spec);
const ligneSpec = fichierSpec
  ? lire(fichierSpec)
      .split("\n")
      .filter(
        (l) =>
          texteCite(l, id) ||
          new RegExp(`^\\|\\s*${litteral(nn)}\\s*\\|`).test(l),
      )
  : [];

// ── La ligne `Règles:` de l'en-tête (avant le premier titre de section) ──────────────────
const entete = texteTicket.split(/\n## /)[0];
const ligneRegles = entete
  .split("\n")
  .find((l) => /^Règles\s*:/.test(l))
  ?.trim();
const valeurRegles = (ligneRegles ?? "")
  .replace(/^Règles\s*:/, "")
  .replace(/\s#.*$/, "");
const reglesRealisees = identifiantsCites(valeurRegles);
// ── La ligne `Prouve:` de l'en-tête : les règles que le ticket prouve sans les réaliser (K3) ───────
const ligneProuve = entete
  .split("\n")
  .find((l) => /^Prouve\s*:/.test(l))
  ?.trim();
const valeurProuve = (ligneProuve ?? "")
  .replace(/^Prouve\s*:/, "")
  .replace(/\s#.*$/, "");
const reglesProuvees = identifiantsCites(valeurProuve).filter(
  (c) => !reglesRealisees.includes(c),
);
const reglesDuTicket = [...reglesRealisees, ...reglesProuvees];
/** Un jeton de la ligne sans les `(` de tête ni les `.` et `)` de queue, en un seul passage. */
function rognerJeton(jeton) {
  let debut = 0;
  let fin = jeton.length;
  while (debut < fin && jeton[debut] === "(") debut++;
  while (fin > debut && (jeton[fin - 1] === "." || jeton[fin - 1] === ")")) fin--;
  return jeton.slice(debut, fin);
}
/** Ce que la ligne porte et que la grammaire ne lit pas comme identifiant (`LIC-3`, `ALL-LIC-3`). */
const illisibles = (valeur) =>
  valeur
    .split(/[\s,;`]+/)
    .map(rognerJeton)
    .filter((j) => j && !/^[—–-]$/.test(j) && !lireIdentifiant(j));
const jetonsIllisibles = illisibles(valeurRegles);

// ── Les identifiants cités ailleurs ──────────────────────────────────────────────────────
const corps = [ligneRegles, ligneProuve].reduce(
  (t, l) => (l ? t.replace(l, "") : t),
  texteTicket,
);
const cites = identifiantsCites(corps + "\n" + ligneSpec.join("\n"))
  .filter((c) => c !== spec && c !== id && !reglesDuTicket.includes(c))
  .sort();

// ── Où chaque type se cherche ────────────────────────────────────────────────────────────
function cheminDeLaRegle(code) {
  const { contexte } = lireIdentifiant(code);
  return join(ROOT, "docs/metier/regles", dossierDuContexte(contexte), `${code}.md`);
}

/** Une règle : son fichier rendu tel quel, ou le chemin cherché ; le contexte signalé. */
function rendreRegle(code, marque) {
  const lignes = [`### ${code} (${marque})`];
  const { contexte } = lireIdentifiant(code);
  if (contexte !== "ALL" && contexte !== contexteDuTicket)
    lignes.push(
      `- contexte différent du ticket : ${contexte}, le ticket est ${contexteDuTicket}`,
    );
  const chemin = cheminDeLaRegle(code);
  // Le nom exact, casse comprise : un système de fichiers insensible à la casse ne le rattrape pas.
  const present =
    existsSync(chemin) &&
    readdirSync(dirname(chemin)).some((n) => identifiantDeLaRegle(n) === code);
  if (!present) {
    lignes.push(`- introuvable : ${rel(chemin)}`, "");
    return lignes;
  }
  const texte = lire(chemin).trim();
  // La clôture est plus longue que toute suite d'accents graves du fichier : il est rendu entier.
  const cloture = "`".repeat(
    Math.max(3, ...(texte.match(/`+/g) ?? []).map((m) => m.length)) + 1,
  );
  lignes.push(
    `- trouvée : ${rel(chemin)}`,
    "",
    `${cloture}markdown`,
    texte,
    cloture,
    "",
  );
  return lignes;
}

/** Fichiers candidats d'un document cité, et le motif cherché, selon son type. */
function document(code, lu) {
  if (lireTicket(code))
    return {
      cherche: `docs/**/issues/${lireTicket(code).spec}-<slug>.${lu.index}.issue.md`,
      fichiers: docs.filter((p) => fichierDuTicket(code).test(p)),
    };
  if (lu.type === "SPEC")
    return {
      cherche: `docs/**/${code}-<slug>.spec.md`,
      fichiers: docs.filter((p) => identifiantDeLaSpec(basename(p)) === code),
    };
  if (lu.type === "REQ") {
    const dossier = `docs/demandes/${dossierDuContexte(lu.contexte)}/`;
    return {
      cherche: `${dossier}${code}-<slug>.md`,
      fichiers: docs.filter(
        (p) =>
          rel(p) === dossier + basename(p) &&
          identifiantDeLaDemande(basename(p)) === code,
      ),
    };
  }
  // ADR, DSG, SCR, DOC : le nom commence par l'identifiant suivi d'un tiret.
  return {
    cherche: `docs/**/${code}-*`,
    fichiers: docs.filter((p) => basename(p).startsWith(`${code}-`)),
  };
}

const NATURE = {
  ADR: "ADR",
  DSG: "design",
  SCR: "écran",
  DOC: "guide",
  REQ: "demande",
  SPEC: "spec",
};

function rendreCite(code) {
  const lu = lireIdentifiant(code);
  if (lu.type === "RULE") return rendreRegle(code, "règle citée");
  const nature = lu.index !== undefined ? "ticket" : NATURE[lu.type];
  const { cherche, fichiers } = document(code, lu);
  const lignes = [`### ${code} (${nature})`];
  if (fichiers.length === 0) lignes.push(`- introuvable : ${cherche}`);
  else if (fichiers.length === 1)
    lignes.push(
      `- trouvé${estArchive(fichiers[0]) ? " (archivé)" : ""} : ${rel(fichiers[0])} — ${titre(fichiers[0])}`,
    );
  else
    lignes.push(
      `- ${fichiers.length} candidats pour ${cherche}, aucun n'est choisi :`,
      ...fichiers.map((p) => `  - ${rel(p)} — ${titre(p)}`),
    );
  lignes.push("");
  return lignes;
}

// ── Sortie ─────────────────────────────────────────────────────────────────────────────
const out = [
  `# Contexte du ticket ${id}`,
  "",
  `## Ticket — ${rel(ticket)}`,
  "",
  texteTicket.trim(),
  "",
  `## Spec — ${fichierSpec ? rel(fichierSpec) : `introuvable : docs/**/${spec}-<slug>.spec.md`}`,
  "",
  ...(ligneSpec.length
    ? ligneSpec.map((l) => l.trim())
    : ["(aucune ligne de la spec ne cite ce ticket)"]),
  "",
  "## Règles du ticket",
  "",
  ligneRegles ?? "(le ticket n'a pas de ligne `Règles:`)",
  "",
];
for (const j of jetonsIllisibles)
  out.push(
    `### ${j}`,
    "- illisible : la ligne `Règles:` porte un jeton qui n'est pas un identifiant de la grammaire",
    "",
  );
const rendreLigne = (codes, nom, marque) => {
  for (const code of codes) {
    if (lireIdentifiant(code).type !== "RULE" || lireTicket(code)) {
      out.push(
        `### ${code}`,
        `- pas une règle : la ligne \`${nom}:\` ne porte que des identifiants \`RULE_…\``,
        "",
      );
      continue;
    }
    out.push(...rendreRegle(code, marque));
  }
};
rendreLigne(reglesRealisees, "Règles", "règle du ticket");
if (ligneProuve) {
  out.push(ligneProuve, "");
  for (const j of illisibles(valeurProuve))
    out.push(
      `### ${j}`,
      "- illisible : la ligne `Prouve:` porte un jeton qui n'est pas un identifiant de la grammaire",
      "",
    );
  rendreLigne(reglesProuvees, "Prouve", "règle prouvée par le ticket, sans la réaliser");
}
// « Preuves des cas » (T3, branche « cas déclarés », (d)) : au pivot 3, le compte du paquet `@maj-agency/skills` pour les
// règles du ticket : genre, niveaux acceptés, preuves et leur niveau, `prouve` et `manque` de chaque cas. Avec un index au
// pivot 3, les écarts de la comparaison sont donnés pour information : c'est l'index que (d) lit. Le paquet se résout
// depuis le dossier de ce script, et `cheminsDuProjet` se lit dans le projet qui le porte : en relecture, ceux de la base,
// jamais ceux de l'arbre relu. Sans le paquet (absent, ou antérieur à 0.1.0) : une ligne, sortie 0. Une pièce mal formée
// (grille, contrat, index, en-tête ou genre d'un cas d'une règle du ticket) : sortie 2, le fichier et la cause nommés.
/** Le calcul des preuves du paquet ; `null` s'il n'est pas installé, ou d'avant `./preuves`. Toute autre erreur remonte. */
async function calculDesPreuves() {
  // `scripts/docs/paquet-des-skills.mjs`, posé par `tickets` : l'emplacement du paquet (clé `paquet` du contrat).
  if (paquetDesSkills) return await paquetDesSkills.importerLePaquet();
  try {
    return await import("@maj-agency/skills/preuves");
  } catch (e) {
    if (e.code === "ERR_PACKAGE_PATH_NOT_EXPORTED") return null;
    if (e.code === "ERR_MODULE_NOT_FOUND" && e.message.includes("Cannot find package '@maj-agency/skills'")) return null;
    throw e;
  }
}
const EMPLACEMENT = new URL("../docs/paquet-des-skills.mjs", import.meta.url);
const paquetDesSkills = existsSync(EMPLACEMENT) ? await import(EMPLACEMENT.href) : null;
const reglesARendre = reglesDuTicket.filter((code) => lireIdentifiant(code).type === "RULE" && !lireTicket(code));
if (reglesARendre.length > 0) {
  let section = null;
  const auPivot3 = () => {
    const contrat = join(ROOT, ".claude/chaine.json");
    const index = join(ROOT, "anchorpost/anchorpost.json");
    // Un contrat ou un index mal formés sont des pièces mal formées : sortie 2, même sans le paquet.
    const lireJson = (chemin, nom) => {
      try {
        return JSON.parse(lire(chemin));
      } catch (e) {
        console.error(`contexte-ticket : ${nom} illisible : ${e.message.split("\n")[0]}`);
        process.exit(2);
      }
    };
    const cle = existsSync(contrat) ? lireJson(contrat, ".claude/chaine.json")?.regles?.schema : undefined;
    if (cle !== undefined) return String(cle) === "3";
    return existsSync(index) && String(lireJson(index, "anchorpost/anchorpost.json")?.schema) === "3";
  };
  let preuves;
  try {
    preuves = await calculDesPreuves();
  } catch (e) {
    if (!(paquetDesSkills && e instanceof paquetDesSkills.ReglageMalForme)) throw e;
    console.error(`contexte-ticket : ${e.message}`);
    process.exit(2);
  }
  if (!preuves) {
    if (auPivot3())
      section = [
        `- absent : \`@maj-agency/skills\` n'est pas installé, ou est antérieur à 0.1.0 (projet sans le paquet) ; l'axe prend la branche simplifiée de \`T3\`. Installer : ${paquetDesSkills?.commandeDInstallation() ?? "pnpm add -D -w @maj-agency/skills@^0.1.0"}`,
      ];
  } else {
    try {
      if (preuves.sourceDesCas(ROOT) !== "hors-pivot") {
        const grille = preuves.lireGrille(fileURLToPath(new URL("../..", import.meta.url)));
        const compte = await preuves.rapport(ROOT, null, { seules: new Set(reglesARendre), grille });
        const rendu = {
          source: compte.source,
          regles: compte.regles,
          etiquettesSansCas: compte.etiquettesSansCas,
          horsTable: compte.horsTable,
          // Des règles hors du ticket : une règle du ticket illisible sort en 2.
          ...(compte.illisibles ? { illisibles: compte.illisibles } : {}),
          ...(compte.comparaison ? { comparaison: compte.comparaison } : {}),
        };
        section = [
          compte.source === "index"
            ? "Compte de `maj-preuves` (paquet `@maj-agency/skills`) pour les règles du ticket, donné pour information : un index Anchorpost au pivot 3 existe, c'est lui que `T3` (d) lit ; `comparaison` liste les cas où le compte et l'index diffèrent, avec la cause probable."
            : "Compte de `maj-preuves` (paquet `@maj-agency/skills`) pour les règles du ticket (pivot 3, aucun index Anchorpost) : pour chaque cas déclaré, son genre, les niveaux acceptés (`niveaux`), les tests qui portent son étiquette `[RULE_…#<cas>]` avec le niveau de leur chemin, `prouve`, et `manque` (`no-proof` ou `level-too-low`) quand il ne l'est pas ; `etiquettesSansCas`, les étiquettes qui visent un cas non déclaré ; `horsTable`, les tests étiquetés qu'aucun motif de la grille ne range.",
          "",
          "```json",
          JSON.stringify(rendu, null, 2),
          "```",
        ];
      }
    } catch (e) {
      if (e instanceof preuves.Illisible) {
        console.error(`contexte-ticket : ${e.message}`);
        process.exit(2);
      }
      section = [`- illisible : ${e.message}`];
    }
  }
  if (section) out.push("## Preuves des cas", "", ...section, "");
}
out.push("## Identifiants cités", "");
if (cites.length === 0) out.push("(aucun)", "");
for (const code of cites) out.push(...rendreCite(code));
console.log(out.join("\n").trimEnd());
