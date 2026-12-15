// Banc des textes du second avis (spec `second-avis`, ticket 2, A-18 et A-19) : chaque phrase neuve que les autres bancs
// ne lisent pas est dans son fichier, mot pour mot, et la phrase qu'elle remplace n'y est plus. La conduite est jugée par
// les bancs des scripts (`decision-relecteur.test.mjs`, `relecteur.test.mjs`, `verdict-du-capitaine.test.mjs`).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const lire = (chemin) => readFileSync(join(RACINE, chemin), "utf8");
// Un script se lit par ses commentaires mis bout à bout : `//` et `*` de tête retirés, les blancs réduits à une espace.
const texteDe = (chemin) =>
  chemin.endsWith(".mjs")
    ? lire(chemin)
        .split("\n")
        .map((l) => l.replace(/^\s*(?:\/\/|\*)\s?/, ""))
        .join(" ")
        .replace(/\s+/g, " ")
    : lire(chemin);
// `[neuve, ancienne]` : la neuve exigée, l'ancienne absente ; `ancienne` à `null` quand la neuve s'ajoute sans remplacer.
const exiger = (chemin, paires) => {
  const texte = texteDe(chemin);
  for (const [neuve, ancienne] of paires) {
    assert.ok(texte.includes(neuve), `${chemin} : « ${neuve} » attendu`);
    if (ancienne !== null) assert.ok(!texte.includes(ancienne), `${chemin} : « ${ancienne} » ne doit plus y être`);
  }
};

const CHAINE = "skills/chaine";
const SOCLE = `${CHAINE}/socle-chaine-de-production/references`;

test("second avis — `relecteur/SKILL.md` dit une session par tour, la seconde par `completer`, le remplacement une fois par avis", () => {
  exiger(`${CHAINE}/relecteur/SKILL.md`, [
    [
      "puis le message de relance aux sessions réemployées, puis la ligne « à archiver » de chaque session de `archiver` (« Les lignes »), en règle 6 comme en règle 4 ; en règle 4,",
      "puis le message de relance aux sessions réemployées ; en règle 4,",
    ],
    [
      "| `completer` | une PR qui exige deux relectures, quand la première session a validé au sommet du tour : créer `manque` sessions neuves,",
      "| `completer` | créer `manque` sessions neuves,",
    ],
    [
      "; cause `double` : rien de plus, la neuve est au couple de `faits`, avec la ligne « Seconde relecture » (un verdict d'une session qui ne savait pas la PR double ne compte pas) |",
      null,
    ],
    [
      "que le geste nomme dans `archiver` (`distribuer` sort en 2 s'il en reçoit une) ; la reprise de la règle 4 d'une PR qui exige deux relectures nomme de même dans `archiver` la session qui a validé au tour refusé (A-13) ; une fois la distribution écrite, chaque session de `archiver` est nommée « à archiver » à l'architecte (« Les lignes »).",
      "une fois sa distribution écrite, chacune est nommée « à archiver » à l'architecte",
    ],
    ["une session de `preferees` (ou du tour), la première dans leur ordre qui le permet, seulement si", "une session de `preferees` (ou du tour) seulement si"],
    ["sauf la descente d'une règle haute, qui exige deux relectures, chacune au couple `sensible`", "sauf la descente d'une règle haute, deux sessions au couple `sensible`"],
    [
      "- **Deux sessions** quand `nombre` vaut 2, avec un `decision-relecteur.mjs` posé d'avant le second avis : chacune a pour consigne de ne pas lire le verdict de l'autre (le prompt le dit). Avec le script d'aujourd'hui, une PR qui exige deux relectures reçoit une session par distribution ; la seconde vient par `completer`, quand la première a validé, avec la même consigne.",
      "- **Deux sessions** quand `nombre` vaut 2 : chacune",
    ],
    ["et `jouer <n> --sessions <fichier>` la remplace, une fois par avis ;", "et `jouer <n> --sessions <fichier>` la remplace, une fois par tour ;"],
  ]);
});

test("second avis — les ADR, la méthode, le chantier, le glossaire et le contrat disent la seconde relecture au même sommet ; décision du 2026-12-07 : pour le code sensible, plus pour la seule règle haute", () => {
  exiger(`${SOCLE}/adr/ADR_ALL_ARC-N-relecture-independante.md`, [
    [
      "il lance une session de relecture par PR et par tour, et pour le code sensible une seconde au même sommet, quand la première valide (décisions du produit du 2026-12-06 et du 2026-12-07, point 13) ; il pose",
      "il lance une session de relecture par PR, deux pour une règle de criticité haute, et pose",
    ],
    ["seule la descente d'une règle haute exige encore deux relectures, chacune au couple `sensible`.", "seule la descente d'une règle haute garde deux sessions, au couple `sensible`."],
    ["reçoit une session neuve", "reçoit une ou des sessions neuves"],
    [
      "une session de relecture par PR et par tour, documentation comprise, et pour le code sensible une seconde au même sommet quand la première valide ;",
      "une session de relecture par PR, documentation comprise, deux pour une règle haute ;",
    ],
  ]);
  exiger(`${SOCLE}/adr/ADR_ALL_ARC-N-chaine-de-production.md`, [
    ["(une par PR et par tour ; pour une règle de criticité haute, une seconde au même sommet, quand la première valide)", "(une par PR, deux pour une règle de criticité haute)"],
  ]);
  exiger(`${SOCLE}/docs-agents/chaine-de-production.md`, [
    ["une session de relecture par PR et par tour (pour un chemin sensible, une migration ou un ticket `Relecture: double`, une seconde au même sommet, quand la première valide : `relecture.double`)", "une session de relecture par PR (deux pour une règle haute)"],
    [
      "Une règle de criticité haute veut deux verdicts validés de deux sessions au même sommet, la seconde lancée quand la première valide, et le produit en est informé.",
      "Une règle de criticité haute veut deux verdicts validés de deux sessions, et le produit en est informé.",
    ],
    ["seule la descente d'une règle haute ou un en-tête illisible exige encore deux relectures.", "seule la descente d'une règle haute ou un en-tête illisible en garde deux."],
    ["deux relectures, la seconde au même sommet quand la première valide", "deux sessions de relecture"],
    [
      "Un chemin sensible, une migration, une ligne `Relecture: double` ou la descente d'une règle haute demandent deux relectures (et, au réglage `relecture.double: criticite`, une règle haute touchée, citée ou montée) : le Relecteur lance la seconde session au même sommet quand la première valide, et la PR garde `à-relire` entre les deux.",
      "demande deux sessions : le Relecteur les lance.",
    ],
  ]);
  exiger(`${CHAINE}/chantier/SKILL.md`, [["deux relectures (la seconde au même sommet quand la première valide)", ": deux sessions de relecture."]]);
  exiger("CONTEXT.md", [
    [
      "Une distribution d'une PR à une session de relecture, complétée au même sommet d'une seconde quand la PR exige deux relectures et que la première valide, numérotée, et les verdicts qui y répondent ; il finit validé, abandonné, ou sur un verdict qui rend la PR à son auteur.",
      "Une distribution d'une PR à une ou deux sessions de relecture",
    ],
  ]);
  exiger(`${SOCLE}/chaine.json`, [
    [
      "sauf la descente d'une règle haute (deux relectures, chacune au couple `sensible`, la seconde au même sommet quand la première valide) ;",
      "sauf la descente d'une règle haute (deux sessions, couple `sensible`) ;",
    ],
  ]);
});

test("second avis — les CONTENU.md et les commentaires de `decision-relecteur.mjs` disent l'avis double et le remplacement une fois par avis", () => {
  exiger(`${CHAINE}/relecteur/references/CONTENU.md`, [
    [
      "Une session de relecture que le modèle lit à un autre couple que la PR (`couple`) est remplacée comme une morte, une fois par avis (`A-182`, spec `second-avis`).",
      "est remplacée comme une morte, une fois par tour (`A-182`).",
    ],
  ]);
  exiger(`${CHAINE}/fusionner/references/CONTENU.md`, [
    [
      "`tourValide` est la règle 2, pour le capitaine, par les mêmes définitions. Une PR qui exige deux relectures reçoit une session par distribution ; la seconde, au même sommet, par `completer`, quand la première a validé ; un `validé` dont l'avis n'est pas double (la distribution qui a nommé la session ne porte pas ` (double)` et ne nomme qu'elle, dans un tour dont aucune distribution sans ` (double)` ne porte ` (complète)` ni ne nomme deux sessions) ne compte pas, et la session est remplacée, cause `double` ; le remplacement se compte une fois par avis (spec `second-avis`).",
      null,
    ],
  ]);
  exiger(`${CHAINE}/fusionner/scripts/decision-relecteur.mjs`, [
    [
      "Une PR qui exige deux relectures reçoit une session par distribution ; la seconde, au même sommet, par `completer`, quand la première a validé. Seul compte l'avis d'une session dont la première distribution du tour porte ` (double)`, ou d'une session d'un tour d'avant, dont une distribution sans ` (double)` porte ` (complète)` ou nomme deux sessions ; un autre `validé` est remplacé, cause `double`. Le remplacement se compte une fois par avis.",
      null,
    ],
    [
      "` (remplace <id>)`, ` (complète)`, ` (après arbitrage, non compté)`, ` (relance <id>)`, puis, sur une PR qui exige deux relectures, de ` (double)` ;",
      "` (remplace <id>)`, ` (complète)`, ` (après arbitrage, non compté)`, ` (relance <id>)` ;",
    ],
    [
      "et garde les sessions du tour (`preferees`), comme la relance d'un verdict incomplet ; sur une PR qui exige deux relectures, une session, `preferees` celles dont le refus compte, dans l'ordre de leurs verdicts, et `archiver` celles qui ont validé.",
      "comme la relance d'un verdict incomplet.",
    ],
    ["elle est remplacée, une fois par avis, cause `couple`", "elle est remplacée, une fois par tour, cause `couple`"],
    [
      "Règle 5 — le dernier tour porte sur le contenu de la tête et il est en cours. Sur une PR qui exige deux relectures : l'avis qui n'est pas double remplacé, puis le second avis (`completer`) quand chaque session a validé, puis la relance et le remplacement, une fois par avis.",
      null,
    ],
  ]);
});
