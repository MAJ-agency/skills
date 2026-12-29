// Contrôle les données d'un planning (planning.js) avant de les afficher : ce que la page dessinerait faux
// sans le dire. Les règles sont dans references/methode.md.
// usage : node planning.mjs controler <planning.js>
// Sorties : 0 ; 1 données refusées (une raison par ligne sur la sortie d'erreur) ; 2 usage ou fichier illisible.
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";

const STATUTS = ["faire", "spec", "dev", "pret", "attente", "recette", "recette_ok", "livre", "bloque"];
const FINIS = ["pret", "attente", "recette", "recette_ok", "livre"]; // le développement est terminé
const EN_RECETTE = ["attente", "recette", "recette_ok"];

const estDate = (d) => typeof d === "string" && /^\d{4}-\d{2}-\d{2}$/.test(d) && !Number.isNaN(Date.parse(d)) && new Date(d).toISOString().startsWith(d);

export function lire(texte) {
  const code = `${texte}\n;({ RELEVE, DEBUT, FIN, PLANNING, JOURS_SANS_TRAVAIL: typeof JOURS_SANS_TRAVAIL === "undefined" ? [] : JOURS_SANS_TRAVAIL })`;
  return JSON.parse(JSON.stringify(runInNewContext(code, {}, { timeout: 1000 })));
}

export function controler({ RELEVE, DEBUT, FIN, PLANNING, JOURS_SANS_TRAVAIL }) {
  const fautes = [];
  for (const [nom, d] of Object.entries({ RELEVE, DEBUT, FIN })) if (!estDate(d)) fautes.push(`${nom} : « ${d} » n'est pas une date AAAA-MM-JJ`);
  if (!Array.isArray(PLANNING) || !PLANNING.length) return [...fautes, "PLANNING : aucun module"];
  if (fautes.length) return fautes;
  if (!(DEBUT <= RELEVE && RELEVE <= FIN)) fautes.push(`RELEVE (${RELEVE}) est hors de l'axe, de ${DEBUT} à ${FIN}`);
  for (const d of JOURS_SANS_TRAVAIL) if (!estDate(d)) fautes.push(`JOURS_SANS_TRAVAIL : « ${d} » n'est pas une date`);
  const cles = PLANNING.map((m) => m.cle);
  for (const c of new Set(cles.filter((c, i) => cles.indexOf(c) !== i))) fautes.push(`clé de module en double : ${c}`);
  for (const m of PLANNING) {
    if (!m.nom || !m.jalons?.length) fautes.push(`${m.cle} : un nom et au moins un jalon`);
    for (const [i, j] of (m.jalons ?? []).entries()) {
      const dire = (raison) => fautes.push(`${m.nom} ${i + 1}, « ${j.titre} » : ${raison}`);
      if (!j.titre || !j.texte) dire("un titre et un texte");
      if (!STATUTS.includes(j.statut)) { dire(`statut inconnu « ${j.statut} »`); continue; }
      const [fait, enCours] = Array.isArray(j.jauge) ? j.jauge : [];
      if (![fait, enCours].every((n) => Number.isInteger(n) && n >= 0 && n % 5 === 0) || fait + enCours > 100) dire("jauge [fait, en cours] attendue, par pas de 5, 100 au plus en tout");
      const fini = FINIS.includes(j.statut);
      if (fini && fait !== 100) dire("développement terminé, la jauge vaut [100, 0]");
      if (!fini && fait === 100) dire("jauge à 100 % : le statut n'est plus à jour");
      if (["faire", "spec"].includes(j.statut) && (fait || enCours)) dire("rien n'est développé, la jauge vaut [0, 0]");
      if (EN_RECETTE.includes(j.statut) && !j.test) dire("en recette, donc visible sur l'environnement de recette (test: true)");
      if (j.statut === "bloque" && j.fin !== null) dire("en attente, donc sans date (fin: null)");
      if (fini && !j.fin) dire("développement terminé, sa date réelle est attendue");
      if (j.fin !== null && !estDate(j.fin)) { dire("fin : une date AAAA-MM-JJ, ou null pour « Date à fixer »"); continue; }
      if (j.de !== undefined && !estDate(j.de)) { dire("de : une date AAAA-MM-JJ"); continue; }
      if (j.fin === null) continue;
      if (j.fin < DEBUT || j.fin > FIN || (j.de && j.de < DEBUT)) dire("dates hors de l'axe");
      if (j.de && j.de > j.fin) dire("commence après sa fin");
      if (fini && j.fin > RELEVE) dire(`terminé à une date future (${j.fin})`);
      if (!fini && j.fin < RELEVE) dire(`date prévue dépassée (${j.fin}) : la replanifier et dire pourquoi dans le texte`);
      if (JOURS_SANS_TRAVAIL.includes(j.fin)) dire("finit un jour sans travail");
    }
  }
  return fautes;
}

/** Vrai quand ce fichier est lancé en ligne de commande : lien symbolique, chemin à espace ou à accent compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) {
  const [commande, fichier] = process.argv.slice(2);
  if (commande !== "controler" || !fichier) {
    console.error("usage : node planning.mjs controler <planning.js>");
    process.exit(2);
  }
  let donnees;
  try {
    donnees = lire(readFileSync(fichier, "utf8"));
  } catch (e) {
    console.error(`planning : ${fichier} illisible : ${e.message}`);
    process.exit(2);
  }
  const fautes = controler(donnees);
  for (const f of fautes) console.error(`planning : ${f}`);
  if (fautes.length) process.exit(1);
  console.log(`planning : ${donnees.PLANNING.length} modules, ${donnees.PLANNING.flatMap((m) => m.jalons).length} jalons, relevé du ${donnees.RELEVE}, rien à corriger`);
}
