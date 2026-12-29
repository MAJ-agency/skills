// Banc de planning.mjs : l'exemple livré passe, et chaque donnée fausse est refusée avec sa raison.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { controler, lire } from "./planning.mjs";

const PAGE = join(dirname(fileURLToPath(import.meta.url)), "../references/page");
const exemple = () => lire(readFileSync(join(PAGE, "planning.js"), "utf8"));

test("l'exemple livré avec le skill ne porte aucune faute", () => {
  assert.deepEqual(controler(exemple()), []);
});

test("chaque donnée fausse est refusée avec sa raison", () => {
  const cas = [
    [(d) => (d.PLANNING[0].jalons[2].fin = "2030-01-23"), /date prévue dépassée/],
    [(d) => (d.PLANNING[0].jalons[2].jauge = [63, 0]), /par pas de 5/],
    [(d) => (d.PLANNING[0].jalons[2].jauge = [90, 15]), /100 au plus/],
    [(d) => (d.PLANNING[0].jalons[2].jauge = [100, 0]), /statut n'est plus à jour/],
    [(d) => (d.PLANNING[0].jalons[0].jauge = [95, 0]), /la jauge vaut \[100, 0\]/],
    [(d) => (d.PLANNING[0].jalons[0].fin = "2030-01-30"), /date future/],
    [(d) => (d.PLANNING[0].jalons[0].fin = null), /date réelle est attendue/],
    [(d) => (d.PLANNING[0].jalons[3].fin = "2030-02-01"), /en attente, donc sans date/],
    [(d) => (d.PLANNING[1].jalons[0].test = false), /visible sur l'environnement de recette/],
    [(d) => (d.PLANNING[1].jalons[1].jauge = [10, 0]), /rien n'est développé/],
    [(d) => (d.PLANNING[1].jalons[1].statut = "prevu"), /statut inconnu/],
    [(d) => (d.PLANNING[1].jalons[1].fin = "2030-02-30"), /une date AAAA-MM-JJ/],
    [(d) => (d.PLANNING[1].jalons[1].de = "2030-02-10"), /commence après sa fin/],
    [(d) => (d.PLANNING[1].cle = "cmd"), /clé de module en double/],
    [(d) => (d.JOURS_SANS_TRAVAIL = ["2030-02-08"]), /finit un jour sans travail/],
    [(d) => (d.RELEVE = "2030-03-01"), /hors de l'axe/],
  ];
  for (const [fausser, raison] of cas) {
    const d = exemple();
    fausser(d);
    assert.match(controler(d).join("\n"), raison);
  }
});

test("la page connaît les mêmes statuts que le contrôle", () => {
  const page = readFileSync(join(PAGE, "index.html"), "utf8");
  const statuts = /const STATUT = \{([^}]*)\}/.exec(page)[1].match(/(\w+): "/g).map((s) => s.slice(0, -3));
  for (const statut of statuts) {
    const d = exemple();
    d.PLANNING[0].jalons[2].statut = statut;
    assert.doesNotMatch(controler(d).join("\n"), /statut inconnu/);
    assert.ok(page.includes(`.b-${statut} {`), `${statut} : un bord dans la page`);
  }
  assert.equal(statuts.length, 9);
});
