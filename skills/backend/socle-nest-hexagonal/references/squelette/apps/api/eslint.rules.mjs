// Règles ESLint propres au service API — chargées par eslint.config.mjs à la racine.
// Frontières hexagonales verrouillées par le lint — voir apps/api/CLAUDE.md.
//
// ⚠️ Un seul bloc `no-restricted-imports` par couche : en flat config, deux blocs
// qui matchent le même fichier ne fusionnent PAS leurs options — le dernier
// écrase le premier. Tout ce qui concerne une couche vit donc dans son bloc.
import { fileURLToPath } from "node:url";
import boundaries from "eslint-plugin-boundaries";

// ---- Imports entre modules (apps/api/CLAUDE.md, Golden rule, « MUST — between modules »).
//
// Un module est un dossier de premier niveau d'une couche : le plugin déduit son nom du chemin. Aucun module
// n'est nommé ici, et un module nouveau est contrôlé dès son premier fichier. Les quatre listes ci-dessous,
// relatives à `src/`, sont tout ce qu'un projet adapte. Un projet qui permet davantage entre ses modules
// ajoute une cible ou retire une exception, avec l'identifiant de son ADR en commentaire, et met à jour la
// liste d'apps/api/CLAUDE.md dans le même commit.

// Les dossiers qui ne sont pas des modules : la règle ne les juge ni comme fichier qui importe, ni comme cible.
const HORS_MODULE = [
  "domain/shared",
  "infrastructure/app",
  "infrastructure/providers",
  "infrastructure/shared",
];
// Ce qu'un module peut importer d'un autre.
const CIBLES_PERMISES = [
  "domain/*/api/**",
  "domain/*/spi/**",
  "domain/*/models/**",
  "domain/*/errors/**",
  "domain/*/events/**",
  "application/*/ports/**",
  "infrastructure/*/*.module.ts",
];
// Ce qui reste refusé parmi ces cibles : le port de repository d'un autre module. Une liste à part, parce
// qu'un motif de négation dans la liste ci-dessus refuserait aussi les autres ports de `spi/`.
const EXCEPTIONS_REFUSEES = ["domain/*/spi/**/*.repository.ts"];
// Les adaptateurs concrets de `infrastructure/` : seul un `*.module.ts`, ou un autre adaptateur, les importe. La
// liste décrit l'arbre du projet, la changer ne demande pas d'ADR. Un projet qui range ses repositories dans le
// dossier de leur module y ajoute, tests compris : "infrastructure/*/**/*.repository{,.spec}.ts".
const ADAPTATEURS_CONCRETS = ["infrastructure/providers/**"];

const SRC = "apps/api/src/";
const MODULE = { element: { type: "module" } };
const HORS = { element: { type: "hors-module" } };
const MEME_MODULE = {
  element: { type: "module", captured: { module: "{{from.element.captured.module}}" } },
};
const ADAPTATEUR = { file: { categories: "adaptateur" } };
const MESSAGE =
  "Import interdit entre modules ({{from.element.captured.module}} → {{to.element.captured.module}}) : passe par un port que l'autre module exporte (apps/api/CLAUDE.md, Golden rule, « MUST — between modules »).";
const MESSAGE_ADAPTATEUR =
  "Seul un *.module.ts importe un adaptateur concret : injecte son port par token (apps/api/CLAUDE.md, Golden rule, « concrete adapter classes »).";
const MESSAGE_BASE =
  "Un adaptateur d'entrée n'accède pas à la base : appelle un cas d'usage par son port (apps/api/CLAUDE.md, Infrastructure).";

export default ({ globals }) => [
  // Node / TypeScript
  {
    files: ["apps/api/**/*.ts"],
    languageOptions: { globals: { ...globals.node } },
  },
  // Un script de gate PARLE : console autorisée.
  {
    files: ["apps/api/src/openapi/emit.ts"],
    rules: { "no-console": "off" },
  },
  // ---- Couche domaine : pure. Aucun framework, aucune I/O, aucune couche externe.
  {
    files: ["apps/api/src/domain/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@nestjs/*"],
              message:
                "Le domaine doit rester pur : aucun import @nestjs/* (apps/api/CLAUDE.md, Domain layer).",
            },
            {
              group: ["kysely", "kysely/*", "nestjs-zod", "nestjs-cls"],
              message:
                "Le domaine doit rester pur : ni Kysely, ni nestjs-zod, ni CLS (apps/api/CLAUDE.md, Domain layer).",
            },
            {
              group: ["@infrastructure/*", "@application/*", "**/infrastructure/**"],
              message:
                "Dépendance inversée : domain/ n'importe ni application/ ni infrastructure/ (apps/api/CLAUDE.md, Golden rule).",
            },
          ],
        },
      ],
    },
  },
  // ---- Couche application : @nestjs/common pour les décorateurs DI UNIQUEMENT.
  // Jamais un service concret (Logger → IAppLoggerService, ConfigService → port).
  {
    files: ["apps/api/src/application/**/*.ts"],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          paths: [
            {
              name: "@nestjs/common",
              importNames: ["Logger"],
              message:
                "N'instancie pas Logger : injecte le port IAppLoggerService par token (apps/api/CLAUDE.md, Application layer).",
            },
          ],
          patterns: [
            {
              group: ["@nestjs/config", "@nestjs/axios"],
              message:
                "Couche application : dépends d'un port SPI typé, pas d'un module d'infra @nestjs (ConfigService, HttpService…).",
            },
            {
              group: ["kysely", "kysely/*", "nestjs-cls"],
              message:
                "La couche application ne touche jamais la base : passe par le port IUnitOfWork et un repository (apps/api/CLAUDE.md).",
            },
            {
              group: ["@infrastructure/*", "**/infrastructure/**"],
              message:
                "Dépendance inversée : application/ n'importe jamais infrastructure/ (apps/api/CLAUDE.md, Golden rule).",
            },
          ],
        },
      ],
    },
  },
  // ---- Couche infrastructure, adaptateurs d'entrée : ni Kysely, ni `src/db/`, ni un port de repository.
  // Tout fichier d'un module qui n'est ni un `*.module.ts` ni un adaptateur concret.
  {
    files: ["apps/api/src/infrastructure/*/**/*.ts"],
    ignores: [
      "apps/api/src/infrastructure/**/*.module.ts",
      ...HORS_MODULE.map((dossier) => `${SRC}${dossier}/**`),
      ...ADAPTATEURS_CONCRETS.map((motif) => SRC + motif),
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            { regex: "^kysely(/|$)", message: MESSAGE_BASE },
            { regex: "^(@db|(\\.\\./)+db)(/|$)", message: MESSAGE_BASE },
            { regex: "^(@domain|(\\.\\./)+domain)/.+\\.repository$", message: MESSAGE_BASE },
          ],
        },
      ],
    },
  },
  // ---- Entre deux modules, et vers un adaptateur concret : les listes en tête de ce fichier.
  {
    files: ["apps/api/src/**/*.ts"],
    plugins: { boundaries },
    settings: {
      // Sans racine absolue, le plugin lit ses motifs depuis le dossier courant : `pnpm lint` lancé dans
      // apps/api ne refuserait plus rien, sans un message.
      "boundaries/root-path": fileURLToPath(new URL("../..", import.meta.url)),
      "import/resolver": {
        typescript: { project: fileURLToPath(new URL("./tsconfig.json", import.meta.url)) },
      },
      "boundaries/elements": [
        ...HORS_MODULE.map((dossier) => ({ type: "hors-module", pattern: SRC + dossier })),
        {
          type: "module",
          pattern: `${SRC}{domain,application,infrastructure}/*`,
          capture: ["couche", "module"],
        },
      ],
      "boundaries/files": [
        ...CIBLES_PERMISES.map((motif) => ({ pattern: SRC + motif, category: "cible-permise" })),
        ...EXCEPTIONS_REFUSEES.map((motif) => ({
          pattern: SRC + motif,
          category: "exception-refusee",
        })),
        { pattern: `${SRC}infrastructure/**`, category: "infrastructure" },
        { pattern: `${SRC}infrastructure/**/*.module.ts`, category: "module-nest" },
        ...ADAPTATEURS_CONCRETS.map((motif) => ({ pattern: SRC + motif, category: "adaptateur" })),
      ],
    },
    rules: {
      // La dernière politique qui s'applique l'emporte.
      "boundaries/dependencies": [
        "error",
        {
          default: "allow",
          // Sans cette option, un import interne à un module n'est pas jugé : un contrôleur importerait le
          // repository rangé dans son propre dossier.
          checkInternals: true,
          policies: [
            { from: MODULE, disallow: { to: MODULE }, message: MESSAGE },
            { from: MODULE, allow: { to: { file: { categories: "cible-permise" } } } },
            {
              from: MODULE,
              disallow: { to: { file: { categories: "exception-refusee" } } },
              message: MESSAGE,
            },
            { from: MODULE, allow: { to: MEME_MODULE } },
            // Un adaptateur concret. Depuis un module, seules les cibles du même module et des dossiers hors
            // module sont visées : un import entre deux modules reste jugé par les politiques ci-dessus.
            ...[
              { depuis: MODULE, vers: MEME_MODULE },
              { depuis: MODULE, vers: HORS },
              { depuis: HORS, vers: MODULE },
              { depuis: HORS, vers: HORS },
            ].flatMap(({ depuis, vers }) => [
              {
                from: { ...depuis, file: { categories: "infrastructure" } },
                disallow: { to: { ...vers, ...ADAPTATEUR } },
                message: MESSAGE_ADAPTATEUR,
              },
              {
                from: { ...depuis, file: { categories: ["module-nest", "adaptateur"] } },
                allow: { to: { ...vers, ...ADAPTATEUR } },
              },
            ]),
          ],
        },
      ],
    },
  },
];
