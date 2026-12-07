// Banc des gabarits « configuration contre déploiement » du socle API : chaque variable que la
// configuration exige en production est fournie à chaque conteneur ou job qui lance l'API.
//
// Cas vécu sur un projet : une PR a rendu deux variables obligatoires en production dans le schéma de
// configuration ; un job de migrations qui lance la même image ne les recevait pas dans les fichiers de
// déploiement, absents du diff. Aucun relecteur ne pouvait le voir ; le job aurait échoué au premier
// déploiement. Ce banc prouve que le gabarit échoue quand une variable manque à un conteneur, et passe
// quand toutes sont fournies.
//
// Les modules sont des fichiers TypeScript du squelette, chargés tels quels par Node (types effacés) :
// ils n'importent que `node:` à l'exécution.
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { after, test } from "node:test";

const API = new URL("../references/squelette/apps/api/src/", import.meta.url);
const { requiredWhenAbsent } = await import(new URL("config/required-variables.ts", API));
const { findShortfalls } = await import(new URL("utils/tests/deployment/production-variables.ts", API));
const { parseYaml, readComposeDeployment } = await import(new URL("utils/tests/deployment/compose-reader.ts", API));

const tmp = mkdtempSync(join(tmpdir(), "deploiement-"));
after(() => rmSync(tmp, { recursive: true, force: true }));
let n = 0;
/** Un dépôt jouet : chaque fichier, chemin depuis la racine. Rend la racine. */
function depot(fichiers) {
  const racine = join(tmp, `depot-${n++}`);
  for (const [chemin, texte] of Object.entries(fichiers)) {
    mkdirSync(dirname(join(racine, chemin)), { recursive: true });
    writeFileSync(join(racine, chemin), texte);
  }
  return racine;
}

// Un schéma factice au contrat de Zod (`safeParse`) : le banc n'a pas Zod, le projet si.
const requis = { safeParse: (v) => ({ success: v !== undefined }) };
const parDefaut = { safeParse: () => ({ success: true }) };

const EXIGEES = ["DATABASE_URL", "JWT_ACCESS_SECRET", "PAYMENT_API_KEY"];

const COMPOSE = `# Déploiement de production
x-api-env: &api-env
  DATABASE_URL: \${DATABASE_URL}
  JWT_ACCESS_SECRET: "\${JWT_ACCESS_SECRET}"

services:
  api:
    image: registry.example.com/org/projet-api:\${TAG:-latest}
    environment:
      <<: *api-env
      PAYMENT_API_KEY: \${PAYMENT_API_KEY}
    ports: ["3000:3000"]
  migrations:
    image: registry.example.com/org/projet-api@sha256:0123
    command: >
      node dist/db/migrate.js
      --to latest
    environment:
      - DATABASE_URL=\${DATABASE_URL}
      - JWT_ACCESS_SECRET
      - PAYMENT_API_KEY=\${PAYMENT_API_KEY}
  web:
    image: registry.example.com/org/projet-web:1.0
    environment: { NEXT_PUBLIC_API_URL: "https://api.example.com" }
`;

test("une variable est exigée en production quand son schéma refuse l'absence", () => {
  const exigees = requiredWhenAbsent({ PORT: parDefaut, DATABASE_URL: requis, LOG_LEVEL: parDefaut, CSRF_HMAC_SECRET: requis });
  assert.deepEqual(exigees, ["CSRF_HMAC_SECRET", "DATABASE_URL"]);
});

test("toutes les variables exigées fournies à chaque conteneur de l'API : aucun manque", () => {
  const racine = depot({ "deploy/compose.prod.yaml": COMPOSE });
  const conteneurs = readComposeDeployment(racine, { files: ["deploy/compose.prod.yaml"], apiImage: "projet-api" });
  assert.deepEqual(conteneurs.map((c) => c.name).sort(), ["deploy/compose.prod.yaml#api", "deploy/compose.prod.yaml#migrations"]);
  assert.deepEqual(findShortfalls(EXIGEES, conteneurs), []);
});

test("le défaut vécu : une variable retirée du job de migrations le fait échouer, en le nommant", () => {
  const racine = depot({ "deploy/compose.prod.yaml": COMPOSE.replace("      - PAYMENT_API_KEY=${PAYMENT_API_KEY}\n", "") });
  const conteneurs = readComposeDeployment(racine, { files: ["deploy/compose.prod.yaml"], apiImage: "projet-api" });
  assert.deepEqual(findShortfalls(EXIGEES, conteneurs), [{ container: "deploy/compose.prod.yaml#migrations", missing: ["PAYMENT_API_KEY"] }]);
});

test("une variable retirée d'un bloc partagé par ancre manque à chaque conteneur qui l'hérite", () => {
  const racine = depot({ "compose.yaml": COMPOSE.replace('  JWT_ACCESS_SECRET: "${JWT_ACCESS_SECRET}"\n', "") });
  const conteneurs = readComposeDeployment(racine, { files: ["compose.yaml"], apiImage: "projet-api" });
  assert.deepEqual(findShortfalls(EXIGEES, conteneurs), [{ container: "compose.yaml#api", missing: ["JWT_ACCESS_SECRET"] }]);
});

test("une valeur vide ne fournit rien : la configuration la refuserait au démarrage", () => {
  const racine = depot({
    "compose.yaml": [
      "services:",
      "  api:",
      "    image: projet-api",
      '    environment: { DATABASE_URL: "", JWT_ACCESS_SECRET: y, PAYMENT_API_KEY: z }',
      "  migrations:",
      "    image: projet-api",
      "    environment: [DATABASE_URL=x, JWT_ACCESS_SECRET=, PAYMENT_API_KEY]",
      "",
    ].join("\n"),
  });
  const conteneurs = readComposeDeployment(racine, { files: ["compose.yaml"], apiImage: "projet-api" });
  assert.deepEqual(findShortfalls(EXIGEES, conteneurs), [
    { container: "compose.yaml#api", missing: ["DATABASE_URL"] },
    { container: "compose.yaml#migrations", missing: ["JWT_ACCESS_SECRET"] },
  ]);
});

test("aucun conteneur ne lance l'API : refus, jamais un vert vide", () => {
  const racine = depot({ "compose.yaml": COMPOSE });
  const conteneurs = readComposeDeployment(racine, { files: ["compose.yaml"], apiImage: "autre-api" });
  assert.throws(() => findShortfalls(EXIGEES, conteneurs), /aucun conteneur ne lance l'API/);
});

test("env_file : les clés du fichier comptent, relatives au fichier Compose ; un env_file absent est refusé", () => {
  const compose = [
    "services:",
    "  worker:",
    "    image: projet-api",
    "    env_file:",
    "      - api.env",
    "      - path: secrets.env",
    "        required: true",
    "    environment:",
    "      DATABASE_URL: postgres://db",
    "",
  ].join("\n");
  const racine = depot({
    "deploy/compose.yaml": compose,
    "deploy/api.env": "# commentaire\nexport JWT_ACCESS_SECRET=x\n\n",
    "deploy/secrets.env": "PAYMENT_API_KEY=y\n",
  });
  const conteneurs = readComposeDeployment(racine, { files: ["deploy/compose.yaml"], apiImage: "projet-api" });
  assert.deepEqual(findShortfalls(EXIGEES, conteneurs), []);
  const sansFichier = depot({ "compose.yaml": compose.replace("      - api.env\n", "      - absent.env\n") });
  assert.throws(() => readComposeDeployment(sansFichier, { files: ["compose.yaml"], apiImage: "projet-api" }), /absent\.env/);
});

test("fichiers fusionnés dans l'ordre (docker compose -f a -f b) : la surcharge complète l'environnement", () => {
  const racine = depot({
    "compose.yaml": "services:\n  api:\n    image: projet-api\n    environment:\n      DATABASE_URL: x\n",
    "compose.prod.yaml": "services:\n  api:\n    environment:\n      - JWT_ACCESS_SECRET=y\n      - PAYMENT_API_KEY=z\n",
  });
  const fusion = readComposeDeployment(racine, { files: [["compose.yaml", "compose.prod.yaml"]], apiImage: "projet-api" });
  assert.deepEqual(findShortfalls(EXIGEES, fusion), []);
  const seuls = readComposeDeployment(racine, { files: ["compose.yaml"], apiImage: "projet-api" });
  assert.deepEqual(findShortfalls(EXIGEES, seuls), [{ container: "compose.yaml#api", missing: ["JWT_ACCESS_SECRET", "PAYMENT_API_KEY"] }]);
});

test("extends dans le même fichier : le service hérite de l'image et de l'environnement", () => {
  const racine = depot({
    "compose.yaml": [
      "services:",
      "  base:",
      "    image: projet-api:2",
      "    environment: [DATABASE_URL=x, JWT_ACCESS_SECRET=y, PAYMENT_API_KEY=z]",
      "  cron:",
      "    extends: base",
      "    command: node dist/cron.js",
      "  migrations:",
      "    extends:",
      "      service: base",
      "    environment:",
      "      PAYMENT_API_KEY:",
      "",
    ].join("\n"),
  });
  const conteneurs = readComposeDeployment(racine, { files: ["compose.yaml"], apiImage: "projet-api" });
  assert.deepEqual(conteneurs.map((c) => c.name).sort(), ["compose.yaml#base", "compose.yaml#cron", "compose.yaml#migrations"]);
  assert.deepEqual(findShortfalls(EXIGEES, conteneurs), []);
});

test("lecteur YAML : les formes de Compose courantes", () => {
  assert.deepEqual(
    parseYaml(
      [
        "a: 1 # commentaire",
        "b: 'l''un # pas un commentaire'",
        'c: "x: y"',
        "d:",
        "- un",
        "- deux",
        "e: [1, 'deux', \"trois, quatre\"]",
        "f: {g: h, i: 'j'}",
        "k: |",
        "  ligne 1",
        "  ligne 2",
        "l: ~",
        "m:",
        "  - n: 1",
        "    o: 2",
        "  - p",
        "",
      ].join("\n"),
    ),
    {
      a: "1",
      b: "l'un # pas un commentaire",
      c: "x: y",
      d: ["un", "deux"],
      e: ["1", "deux", "trois, quatre"],
      f: { g: "h", i: "j" },
      k: "ligne 1\nligne 2\n",
      l: null,
      m: [{ n: "1", o: "2" }, "p"],
    },
  );
});

test("lecteur YAML : une forme hors du sous-ensemble est refusée avec sa ligne, jamais lue de travers", () => {
  assert.throws(() => parseYaml("a:\n\tb: 1\n"), /ligne 2/);
  assert.throws(() => parseYaml("a: [1,\n  2]\n"), /ligne 1/);
  assert.throws(() => parseYaml("a: 1\n---\nb: 2\n"), /ligne 2/);
  assert.throws(() => parseYaml("a: *inconnue\n"), /inconnue/);
});
