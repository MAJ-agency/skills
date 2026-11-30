// La couche 2 du banc du dépôt public (ticket 125 de gouverner-nos-boucles) : la liste privée du secret
// `DEPOT_PUBLIC_MOTS` cherchée dans le texte et le chemin de chaque fichier suivi, ou d'un seul fichier hors de
// l'arbre (`--fichier <chemin>` : le corps d'une PR, des messages de commit). Hors de `pnpm test` : seul
// `.github/workflows/depot-public.yml` la joue, au push sur `main` et à la main.
//
// Le secret : UTF-8, une entrée par ligne, `<catégorie> <forme>` (catégories `personne`, `depot`, `sigle`,
// `secteur`) ; lignes vides et `#` ignorées ; chaque forme fléchie sur sa ligne, jamais un préfixe ; chaque morceau
// de la forme séparé par une espace a au moins trois lettres ou chiffres (`carnet-du-pilote` est un morceau), sinon
// la ligne est refusée. Texte et formes sont normalisés de même (NFD, sans marques, minuscules), puis coupés en
// mots : une forme correspond quand ses mots sont une suite de mots consécutifs d'une ligne. Un texte que l'UTF-8 ne
// décode pas est aussi lu en `latin1`. Un lien symbolique n'est jamais suivi : sa cible se lit comme son texte.
// Limites : un nom collé à d'autres lettres (`<depot>Config`) n'est pas un mot entier, donc pas une trouvaille (les
// noms de projets collés restent gardés par la couche 1, `noms-de-projets.mjs`) ; une forme de plusieurs mots coupée
// par un retour à la ligne n'est pas trouvée ; les ligatures, la pleine chasse, `œ` et `æ` ne sont pas décomposés.
//
// Ce qu'il écrit : des nombres, des catégories et des chemins, rien d'autre. Jamais une forme, jamais le texte
// d'une ligne, jamais le message d'une exception levée par la lecture ni l'erreur standard de `git`. Un chemin qui
// contient une forme, même collée, ne s'écrit jamais : `fichier n° <i> de git ls-files` le remplace
// (`git ls-files | sed -n '<i>p'` le retrouve). `git` reçoit l'environnement sans `DEPOT_PUBLIC_MOTS`.
// Sorties : 0 sans trouvaille, 1 avec, 2 si le secret manque, est vide ou mal formé, ou si la lecture échoue.
import { readFileSync, realpathSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { cheminPorteForme, entreesTrouvees, fichiersSuivis, lignesDe, lireListe, lireSuivi, sansLaListe } from "./depot-public.mjs";

const ABSENT = "le secret DEPOT_PUBLIC_MOTS manque ou est vide : un administrateur le crée, voir le ticket 125";
const USAGE = "usage : node depot-public-mots.mjs [--fichier <chemin>]";

/**
 * Les trouvailles d'un ou plusieurs textes du même fichier (sa lecture UTF-8, et `latin1` au besoin) :
 * `[{ ligne, rang, categorie }]`, une par entrée trouvée sur une ligne, sans doublon d'une lecture à l'autre.
 */
function chercher(textes, entrees) {
  const vues = new Set();
  const trouvees = [];
  for (const texte of textes)
    lignesDe(texte).forEach((l, i) => {
      for (const e of entreesTrouvees(l, entrees)) {
        const cle = `${i + 1}:${e.rang}`;
        if (vues.has(cle)) continue;
        vues.add(cle);
        trouvees.push({ ligne: i + 1, rang: e.rang, categorie: e.categorie });
      }
    });
  return trouvees.sort((a, b) => a.ligne - b.ligne || a.rang - b.rang);
}
const textesDe = (contenu) => [contenu.texte, ...(contenu.latin1 === undefined ? [] : [contenu.latin1])];

const ligneDeSortie = (nom, t) => `${nom}:${t.ligne} : entrée n° ${t.rang} (${t.categorie})`;

/**
 * Joue la couche 2 : `liste` est la valeur du secret, `args` la ligne de commande, `racine` le dossier d'où lire
 * l'arbre. Rend `{ statut, sortie, erreur }`, des lignes déjà sûres à écrire.
 */
export function jouer({ liste, args = [], racine = process.cwd(), env = process.env }) {
  const sortie = [];
  const erreur = [];
  const fin = (statut) => ({ statut, sortie, erreur });

  let fichierDonne = null;
  if (args.length === 2 && args[0] === "--fichier" && args[1]) fichierDonne = args[1];
  else if (args.length !== 0) {
    erreur.push(USAGE);
    return fin(2);
  }

  const lue = lireListe(liste);
  if (lue.erreur === "vide") {
    erreur.push(ABSENT);
    return fin(2);
  }
  if (lue.erreur) {
    erreur.push(`depot-public-mots : ligne ${lue.ligne} du secret DEPOT_PUBLIC_MOTS : ${lue.erreur} ; voir le ticket 125`);
    return fin(2);
  }
  const { entrees } = lue;
  let trouvailles = 0;

  if (fichierDonne !== null) {
    let textes;
    try {
      const texte = readFileSync(fichierDonne, "utf8");
      textes = texte.includes("\uFFFD") ? [texte, readFileSync(fichierDonne, "latin1")] : [texte];
    } catch {
      erreur.push("depot-public-mots : le fichier donné est illisible");
      return fin(2);
    }
    for (const t of chercher(textes, entrees)) sortie.push(ligneDeSortie("le fichier donné", t));
    trouvailles = sortie.length;
    sortie.push(`${entrees.length} entrées, 1 fichier lu, ${trouvailles} trouvailles`);
    return fin(trouvailles ? 1 : 0);
  }

  let chemins;
  let base;
  try {
    base = execFileSync("git", ["rev-parse", "--show-toplevel"], {
      cwd: racine,
      env: sansLaListe(env),
      stdio: ["ignore", "pipe", "ignore"],
      encoding: "utf8",
    }).trim();
    chemins = fichiersSuivis(base, env);
  } catch {
    erreur.push("depot-public-mots : git ls-files a échoué");
    return fin(2);
  }
  let lus = 0;
  let illisibles = 0;
  chemins.forEach((chemin, index) => {
    // Le chemin est cherché avant que rien ne s'écrive sur ce fichier : en mots entiers pour les trouvailles, collé
    // compris pour le masquage.
    const dansLeChemin = entreesTrouvees(chemin, entrees);
    const masque = dansLeChemin.length > 0 || cheminPorteForme(chemin, entrees);
    const nom = masque ? `fichier n° ${index + 1} de git ls-files` : chemin;
    for (const e of dansLeChemin) sortie.push(`${nom} (chemin) : entrée n° ${e.rang} (${e.categorie})`);
    let contenu;
    try {
      contenu = lireSuivi(base, chemin);
    } catch {
      erreur.push(`depot-public-mots : ${nom} : illisible`);
      illisibles += 1;
      return;
    }
    if (contenu === null) return;
    lus += 1;
    if (contenu.texte !== null) for (const t of chercher(textesDe(contenu), entrees)) sortie.push(ligneDeSortie(nom, t));
  });
  trouvailles = sortie.length;
  sortie.push(`${entrees.length} entrées, ${lus} fichiers lus, ${trouvailles} trouvailles`);
  if (illisibles) return fin(2);
  return fin(trouvailles ? 1 : 0);
}

/** Vrai quand ce fichier est lancé en ligne de commande : lien symbolique, chemin à espace ou à accent, `--preserve-symlinks-main` compris. */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) {
  const r = jouer({ liste: process.env.DEPOT_PUBLIC_MOTS, args: process.argv.slice(2), env: process.env });
  if (r.sortie.length) process.stdout.write(r.sortie.join("\n") + "\n");
  if (r.erreur.length) process.stderr.write(r.erreur.join("\n") + "\n");
  process.exitCode = r.statut;
}
