// Banc de la référence des parcours sur appareil en CI du socle mobile : la méthode tirée d'un premier projet
// y est, le ticket gabarit des parcours et l'inventaire y renvoient, et rien de ce projet n'y entre.
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { nomsDeProjets } from "./noms-de-projets.mjs";

const RACINE = new URL("..", import.meta.url).pathname;
const MOB = "skills/mobile/socle-mobile-expo/references";
const REFERENCE = `${MOB}/mobile/docs/MOBILE_CI.md`;
const plat = (t) => t.replace(/\s+/g, " ");
/** Le compte exige l'intertitre exact, en tête de ligne : un intertitre mal formé n'est pas compté, et `MAL_FORME` le refuse. */
const MAL_FORME = /\*\*Sous CircleCI\*\*|\*\*Sous CircleCI :\*\*/;
const sousCircleci = (t) => t.split(/\r?\n/).filter((l) => l.startsWith("**Sous CircleCI.**")).length;
const exiger = (chemin, phrases) => {
  const texte = plat(readFileSync(join(RACINE, chemin), "utf8"));
  const absentes = phrases.filter((p) => !texte.includes(plat(p)));
  assert.deepEqual(absentes, [], `${chemin} : passages absents : ${absentes.join(" | ")}`);
};

test("le compte des intertitres « Sous CircleCI. » : CRLF, dernière ligne sans fin de ligne, variantes proches écartées", () => {
  assert.equal(sousCircleci("**Sous CircleCI.** a\r\n\r\n**Sous CircleCI.** b"), 2);
  assert.equal(sousCircleci("**Sous CircleCI** a\n **Sous CircleCI.** b\nx **Sous CircleCI.** c"), 0);
  assert.match("x **Sous CircleCI** y", MAL_FORME);
  assert.match("**Sous CircleCI :**\r\n", MAL_FORME, "CRLF");
  assert.match("fin **Sous CircleCI**", MAL_FORME, "dernière ligne sans fin de ligne");
  assert.doesNotMatch("**Sous CircleCI.** a\r\n", MAL_FORME, "l'intertitre exact n'est pas mal formé");
});

test("mobile en CI : la référence porte les sept points, le ticket gabarit 15 y renvoie, et rien d'un projet n'y entre", () => {
  assert.ok(existsSync(join(RACINE, REFERENCE)), `${REFERENCE} : absent`);
  const texte = readFileSync(join(RACINE, REFERENCE), "utf8");
  // Sous CircleCI (ticket 2 de « socles CI CircleCI ») : `paths` et `timeout-minutes`, propres à Actions, sortent de la liste ;
  // `events` (le tampon logcat) et `optional: true` (le sous-flux Maestro) sont de la méthode ; `no_output_timeout`, l'extrait du § 5.
  for (const jeton of ["cores: 4", "ram-size: 4096M", "stopApp: false", "hide_error_dialogs", "am_anr", "am_crash", "events", "timeout: 30000", "optional: true", "no_output_timeout"]) {
    assert.ok(texte.includes(jeton), `${REFERENCE} : « ${jeton} » absent`);
  }
  exiger(REFERENCE, [
    "juge le diff de toute la PR",
    "un ANR ou un crash de l'app rend le run rouge",
    "L'émulateur Android sous CircleCI est **à éprouver sur un premier projet**",
    "l'artefact, `store_artifacts`",
    "Le tri passe par le job `perimetre` et la commande `sauter-si`",
    "Un job arrêté vert publie son statut",
  ]);
  assert.equal(sousCircleci(texte), 7, `${REFERENCE} : chaque point dit ce qui vaut sous CircleCI`);
  assert.doesNotMatch(texte, MAL_FORME, `${REFERENCE} : un intertitre « Sous CircleCI » mal formé échapperait au compte`);
  assert.doesNotMatch(texte, /reactivecircus|actions\/upload-artifact|timeout-minutes|if: failure\(\)/, `${REFERENCE} : plus d'extrait d'Actions`);
  exiger(`${MOB}/tickets/15-parcours-sur-appareil.issue.md`, ["MOBILE_CI.md"]);
  exiger(`${MOB}/CONTENU.md`, ["docs/MOBILE_CI.md"]);
  const interdits = [...nomsDeProjets(texte), ...(texte.match(/SOC-4\.|ARC-19|close-anr/gi) ?? [])];
  assert.deepEqual(interdits, [], `${REFERENCE} : rien d'un projet n'y entre`);
});
