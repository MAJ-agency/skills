// Banc d'égalité (tickets 1 et 2 de tickets-et-documentation-dans-le-paquet) : chaque script de `paquet/scripts/` est
// égal, octet à octet, à son original d'un skill, hors le seul fichier propre au paquet, et la liste des fichiers est
// fermée.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative, sep } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const RACINE = fileURLToPath(new URL("..", import.meta.url));
const SOCLE = "skills/monorepo/socle-monorepo/references/scripts";
const TICKETS = "skills/chaine/tickets/references/scripts";
const DOCUMENTER = "skills/chaine/documenter/references/scripts";

// Chaque copie, par dossier : son nom et le dossier de `scripts/` qui porte son original.
const COPIES = {
  docs: {
    [SOCLE]: ["identifiants", "next-id", "next-id-branches", "pr-ouvertes"],
    [TICKETS]: ["archiver-tickets", "avancement", "avancement-regles", "couts", "couts-regles", "ligne-sujet", "migrer-couts", "migrer-tickets", "renvois", "ticket-libre", "vagues"],
  },
  verify: {
    [SOCLE]: ["budget-contexte", "references-agent", "references-agent-regles"],
    [TICKETS]: ["cas-criticite", "coherence-doc", "tickets", "tickets-regles"],
    [DOCUMENTER]: ["documentation", "documentation-regles"],
  },
};
// Sans original : il diffère à dessein de celui du skill tickets (spec, A-32), et `paquet-et-plugin.test.mjs` le juge.
const PROPRE_AU_PAQUET = "docs/paquet-des-skills.mjs";

test("paquet/scripts/ porte exactement les vingt-quatre copies et le module propre au paquet", () => {
  const presents = readdirSync(join(RACINE, "paquet/scripts"), { recursive: true, withFileTypes: true })
    .filter((e) => !e.isDirectory())
    .map((e) => relative(join(RACINE, "paquet/scripts"), join(e.parentPath, e.name)).split(sep).join("/"));
  const originaux = new Map(
    Object.entries(COPIES).flatMap(([dossier, sources]) =>
      Object.entries(sources).flatMap(([origine, noms]) =>
        noms.map((nom) => [`${dossier}/${nom}.mjs`, `${origine}/${dossier}/${nom}.mjs`]),
      ),
    ),
  );
  assert.equal(originaux.size, 24);
  const attendus = [...originaux.keys(), PROPRE_AU_PAQUET];
  const ecarts = [
    ...[...originaux]
      .filter(([copie]) => !presents.includes(copie))
      .map(([copie, original]) => `paquet/scripts/${copie} manque : recopier ${original}`),
    ...presents
      .filter((f) => !attendus.includes(f))
      .map((f) => `paquet/scripts/${f} est en trop : le retirer, ou déclarer son original dans ce banc`),
  ];
  assert.deepEqual(presents.sort(), attendus.sort(), ecarts.join("\n"));
});

for (const [dossier, sources] of Object.entries(COPIES)) {
  test(`paquet/scripts/${dossier}/ : copies égales à leur original`, () => {
    for (const [origine, noms] of Object.entries(sources)) {
      for (const nom of noms) {
        const original = `${origine}/${dossier}/${nom}.mjs`;
        const copie = `paquet/scripts/${dossier}/${nom}.mjs`;
        assert.ok(
          readFileSync(join(RACINE, original)).equals(readFileSync(join(RACINE, copie))),
          `${copie} diffère de ${original} : recopier l'original`,
        );
      }
    }
  });
}
