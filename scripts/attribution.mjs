// Le contrôle de la ligne d'attribution (ticket 128 de gouverner-nos-boucles, P-69) : aucun commit d'une PR et aucun
// corps de PR du dépôt ne porte une ligne `Claude-Session:`, qui publierait un identifiant de session dans l'historique
// de `main` (le squash recopie les messages des commits). Joué par `.github/workflows/attribution.yml` sur chaque PR
// vers `main`, et à la main avant de pousser (`node scripts/attribution.mjs` : `origin/main..HEAD`, sans corps).
// Un refus nomme le commit et le numéro de ligne, jamais la valeur.
import { execFileSync } from "node:child_process";
import { readFileSync, realpathSync } from "node:fs";
import { fileURLToPath } from "node:url";

/** Les numéros (dès 1) des lignes d'un texte qui commencent par `Claude-Session:`, casse et blancs de tête ignorés. Les
 *  caractères de format invisibles (U+200B, U+200C, U+200D, U+2060, U+FEFF) comptent comme des blancs en tête de ligne
 *  (ticket 132) : ils ne cachent pas la ligne au contrôle. */
export function lignesDAttribution(texte) {
  return String(texte ?? "")
    .split(/\r?\n/)
    .flatMap((ligne, i) => (/^[\s​-‍⁠﻿]*claude-session\s*:/i.test(ligne) ? [i + 1] : []));
}

/** Les commits de `plage` dont le message porte la ligne : `[{ sha, lignes }]`. */
export function commitsFautifs(racine, plage, env) {
  const sortie = execFileSync("git", ["log", "--format=%H%x00%B%x1e", plage], {
    cwd: racine,
    env,
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
    maxBuffer: 64 * 1024 * 1024,
  });
  return sortie
    .split("\x1e")
    .map((bloc) => bloc.replace(/^\n/, ""))
    .filter(Boolean)
    .flatMap((bloc) => {
      const [sha, message] = bloc.split("\0");
      const lignes = lignesDAttribution(message);
      return lignes.length ? [{ sha, lignes }] : [];
    });
}

/**
 * Sur une PR (`GITHUB_EVENT_PATH`) : les commits de `HEAD^1..HEAD^2` (l'extraction de `refs/pull/<n>/merge`, à
 * profondeur 0) et le corps lu dans l'événement. Hors CI : `origin/main..HEAD`. Sortie 0, 1 (trouvaille), 2 (illisible).
 */
export function principal(env = process.env, racine = process.cwd()) {
  let plage = "origin/main..HEAD";
  let corps = null;
  if (env.GITHUB_EVENT_PATH) {
    const evenement = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH, "utf8"));
    if (!evenement.pull_request) {
      console.error("attribution : l'événement n'est pas une PR");
      return 2;
    }
    plage = "HEAD^1..HEAD^2";
    corps = evenement.pull_request.body ?? "";
  }
  let commits;
  try {
    commits = commitsFautifs(racine, plage, env);
  } catch {
    console.error(`attribution : git log ${plage} illisible : l'extraction de la PR doit être à fetch-depth 0`);
    return 2;
  }
  const fautes = commits.map(({ sha, lignes }) => `commit ${sha.slice(0, 12)}, ligne ${lignes.join(", ")} : ligne Claude-Session:`);
  if (corps !== null) fautes.push(...lignesDAttribution(corps).map((n) => `corps de la PR, ligne ${n} : ligne Claude-Session:`));
  for (const f of fautes) console.error(f);
  console.log(`attribution : ${fautes.length} trouvaille(s), ${plage}${corps === null ? "" : " et le corps de la PR"}`);
  return fautes.length ? 1 : 0;
}

/** Vrai quand ce module est lancé en ligne de commande, par quelque chemin que ce soit (`A-50`). */
function estPointEntree() {
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (estPointEntree()) process.exitCode = principal();
