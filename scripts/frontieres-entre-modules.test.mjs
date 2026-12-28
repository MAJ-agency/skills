// Le lint du socle backend refuse un import interdit entre deux modules, et dans la couche infrastructure (spec
// `docs/issues/frontieres-par-le-lint/`, tickets 1 et 2). Le banc pose la racine et le squelette de l'API dans un dépôt jouet, y écrit des modules fictifs `a` et
// `b`, puis `c`, et compare les imports refusés à ceux qu'il attend. Chaque lint est joué deux fois, à la racine
// (`eslint .`) et depuis `apps/api` (`eslint src`, le script `lint` du service) : le résultat est le même.
// Aucune installation, aucun réseau : les dépendances se lisent par un lien vers le `node_modules` du dépôt.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { after, before, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const GABARITS_RACINE = join(RACINE, 'skills/monorepo/socle-monorepo/references/racine');
const SQUELETTE_API = join(RACINE, 'skills/backend/socle-nest-hexagonal/references/squelette/apps/api');
const REGLES = ['boundaries/dependencies', 'no-restricted-imports'];
// La section d'apps/api/CLAUDE.md que cite chaque message de refus.
const ENTRE_MODULES = 'apps/api/CLAUDE.md, Golden rule, « MUST — between modules »';
const ADAPTATEUR = 'apps/api/CLAUDE.md, Golden rule, « concrete adapter classes »';
const ACCES_A_LA_BASE = 'apps/api/CLAUDE.md, Infrastructure';
const SECTIONS = [ENTRE_MODULES, ADAPTATEUR, ACCES_A_LA_BASE];
const DEUX_SECTIONS = `${ENTRE_MODULES} ; ${ACCES_A_LA_BASE}`;

let projet;
const src = (chemin) => join(projet, 'apps/api/src', chemin);
const ecrire = (chemin, contenu) => {
  mkdirSync(dirname(src(chemin)), { recursive: true });
  writeFileSync(src(chemin), `${contenu}\n`);
};

const executer = (dossier, cible) => {
  const r = spawnSync(process.execPath, [join(projet, 'node_modules/eslint/bin/eslint.js'), cible, '--format', 'json'], {
    cwd: join(projet, dossier),
    encoding: 'utf8',
    maxBuffer: 1 << 26,
    env: { ...process.env, NODE_DISABLE_COMPILE_CACHE: '1' },
  });
  assert.ok(r.status === 0 || r.status === 1, `eslint ${cible} depuis ${dossier} : sortie ${r.status}\n${r.stderr}`);
  return JSON.parse(r.stdout).map((f) => ({ fichier: relative(src(''), f.filePath), messages: f.messages }));
};
// Les fichiers refusés et la section que cite leur message, les mêmes depuis la racine et depuis le service.
const refuses = () => {
  const [racine, service] = [executer('.', '.'), executer('apps/api', 'src')].map((fichiers) =>
    Object.fromEntries(
      fichiers.flatMap((f) => {
        const vus = f.messages.filter((m) => REGLES.includes(m.ruleId));
        if (!vus.length) return [];
        return [[f.fichier, vus.map((m) => SECTIONS.find((section) => m.message.includes(section)) ?? m.message).sort((a, b) => SECTIONS.indexOf(a) - SECTIONS.indexOf(b)).join(' ; ')]];
      }),
    ),
  );
  assert.deepEqual(service, racine, 'le lint du service ne rend pas le résultat du lint de la racine');
  return racine;
};
// Les refus attendus : chaque fichier de la liste, avec la section que son message cite.
const attendus = (section, fichiers) => Object.fromEntries(fichiers.map((f) => [f, section]));

const MODULE = (m) => ({
  [`domain/${m}/api/lire/lire-${m}.use-case.ts`]: 'export interface ILire { execute(): void }',
  [`domain/${m}/spi/${m}.repository.ts`]: 'export interface IRepository { lire(): void }',
  [`domain/${m}/spi/${m}-directory.ts`]: 'export interface IDirectory { lire(): void }',
  [`domain/${m}/models/modele.ts`]: 'export class Modele {}',
  [`domain/${m}/errors/erreur.ts`]: 'export class Erreur {}',
  [`domain/${m}/events/evenement.ts`]: 'export class Evenement {}',
  [`domain/${m}/services/calcul.service.ts`]: 'export class Calcul {}',
  [`application/${m}/ports/envoi.ts`]: 'export interface IEnvoi { envoyer(): void }',
  [`application/${m}/services/envoi.service.ts`]: 'export class Envoi {}',
  [`application/${m}/lire/une/ports/une.mapper.ts`]: 'export interface IMapper { rendre(): void }',
  [`infrastructure/${m}/${m}.module.ts`]: `export class Module${m.toUpperCase()} {}`,
  [`infrastructure/${m}/lire/controller/lire.controller.ts`]: 'export class Lire {}',
});
const ecrireModule = (m) => Object.entries(MODULE(m)).forEach(([chemin, contenu]) => ecrire(chemin, contenu));
const valeur = (nom, chemin) => `import { ${nom} } from "${chemin}";\nexport const vu = ${nom};`;
const type = (nom, chemin) => `import type { ${nom} } from "${chemin}";\nexport type Vu = ${nom};`;

const PORT_DE_REPOSITORY = 'application/a/ko-repository.ts';
const SERVICE_DE_DOMAINE = 'application/a/ko-service-de-domaine.ts';
const INTERDITS = {
  'application/a/ko-alias.ts': valeur('Envoi', '@application/b/services/envoi.service'),
  'application/a/ko-relatif.ts': valeur('Envoi', '../b/services/envoi.service'),
  [PORT_DE_REPOSITORY]: type('IRepository', '@domain/b/spi/b.repository'),
  'application/a/ko-mapper.ts': type('IMapper', '@application/b/lire/une/ports/une.mapper'),
  [SERVICE_DE_DOMAINE]: valeur('Calcul', '@domain/b/services/calcul.service'),
  'application/a/ko.spec.ts': valeur('Envoi', '@application/b/services/envoi.service'),
  'domain/a/ko-service.ts': valeur('Calcul', '@domain/b/services/calcul.service'),
  'domain/a/ko-reexport.ts': 'export { Calcul } from "@domain/b/services/calcul.service";',
  'infrastructure/a/ko-controleur.ts': valeur('Lire', '@infrastructure/b/lire/controller/lire.controller'),
};
const PERMIS = {
  'application/a/ok-port.ts': type('IEnvoi', '@application/b/ports/envoi'),
  'application/a/ok-api.ts': type('ILire', '@domain/b/api/lire/lire-b.use-case'),
  'application/a/ok-spi.ts': type('IDirectory', '@domain/b/spi/b-directory'),
  'application/a/ok-modele.ts': valeur('Modele', '@domain/b/models/modele'),
  'application/a/ok-erreur.ts': valeur('Erreur', '@domain/b/errors/erreur'),
  'application/a/ok-evenement.ts': valeur('Evenement', '@domain/b/events/evenement'),
  'application/a/ok-son-repository.ts': type('IRepository', '@domain/a/spi/a.repository'),
  'application/a/ok-son-service.ts': valeur('Envoi', './services/envoi.service'),
  'application/a/ok-introuvable.ts': valeur('Rien', '@application/b/services/absent.service'),
  'infrastructure/a/cable.module.ts': valeur('ModuleB', '@infrastructure/b/b.module'),
  // Hors module, comme cible : un fichier de chacun des quatre dossiers.
  'application/a/ok-partage.ts': valeur('DomainError', '@shared/errors/domain.error'),
  'infrastructure/a/ok-app.ts': valeur('Outil', '@infrastructure/app/outil'),
  'infrastructure/a/adaptateur.module.ts': valeur('Outil', '@infrastructure/providers/outil'),
  'infrastructure/a/ok-technique.ts': valeur('SystemClock', '@infrastructure/shared/date-time/system-clock'),
  // Hors module, comme fichier qui importe : des imports que la règle refuserait à un module.
  'domain/shared/ok-depuis.ts': valeur('Calcul', '@domain/b/services/calcul.service'),
  'infrastructure/app/ok-depuis.ts': valeur('Lire', '@infrastructure/b/lire/controller/lire.controller'),
  'infrastructure/providers/ok-depuis.ts': type('IRepository', '@domain/b/spi/b.repository'),
  'infrastructure/shared/ok-depuis.ts': valeur('Lire', '@infrastructure/b/lire/controller/lire.controller'),
  // Hors des trois couches.
  'ok-hors-couche.ts': valeur('Lire', '@infrastructure/b/lire/controller/lire.controller'),
};

// ---- La couche infrastructure (règles 4 et 5). Le repository de `a` est un adaptateur de `providers/`.
const DEPOT_A = '@infrastructure/providers/postgres/repositories/a.repository';
const BASE = 'import type { Kysely } from "kysely";\nimport type { DB } from "@db/types";';
const CONTROLEURS = 'infrastructure/a/lire/controller';
const SOCLE_INFRASTRUCTURE = {
  'db/types.ts': 'export interface DB { a: string }',
  'infrastructure/providers/postgres/repositories/fragment.ts': 'export const fragment = 1;',
  'infrastructure/providers/postgres/repositories/a.repository.ts': `${BASE}\nimport type { IRepository } from "@domain/a/spi/a.repository";\nimport { fragment } from "./fragment";\nexport class DepotA implements IRepository {\n  constructor(readonly base: Kysely<DB>) {}\n  lire(): void {\n    void fragment;\n  }\n}`,
};
const REFUS_ACCES_A_LA_BASE = {
  [`${CONTROLEURS}/ko-kysely.controller.ts`]: type('Kysely', 'kysely'),
  [`${CONTROLEURS}/ko-kysely-sous-chemin.controller.ts`]: valeur('jsonArrayFrom', 'kysely/helpers/postgres'),
  [`${CONTROLEURS}/ko-base.controller.ts`]: type('DB', '@db/types'),
  [`${CONTROLEURS}/ko-base-relatif.controller.ts`]: type('DB', '../../../../db/types'),
  [`${CONTROLEURS}/ko-port-de-repository.controller.ts`]: type('IRepository', '@domain/a/spi/a.repository'),
};
const REFUS_ADAPTATEUR = {
  [`${CONTROLEURS}/ko-adaptateur.controller.ts`]: valeur('DepotA', DEPOT_A),
  'infrastructure/a/lire/scheduler/ko-adaptateur-relatif.scheduler.ts': valeur('DepotA', '../../../providers/postgres/repositories/a.repository'),
  'infrastructure/app/ko-adaptateur.ts': valeur('DepotA', DEPOT_A),
  'infrastructure/shared/ko-adaptateur.ts': valeur('DepotA', DEPOT_A),
  'infrastructure/a/lire/ko-adaptateur.spec.ts': valeur('DepotA', DEPOT_A),
};
// Refusé deux fois : par la règle entre modules, et parce qu'un contrôleur n'accède pas à la base.
const REFUS_DOUBLE = {
  [`${CONTROLEURS}/ko-port-de-repository-de-b.controller.ts`]: type('IRepository', '@domain/b/spi/b.repository'),
};
const HORS_REGLE_4 = `${BASE}\nimport type { IRepository } from "@domain/a/spi/a.repository";\nexport type Vu = [Kysely<DB>, IRepository];`;
const PERMIS_INFRASTRUCTURE = {
  [`${CONTROLEURS}/ok-api.controller.ts`]: type('ILire', '@domain/a/api/lire/lire-a.use-case'),
  [`${CONTROLEURS}/ok-spi.controller.ts`]: type('IDirectory', '@domain/a/spi/a-directory'),
  'infrastructure/a/cablage.module.ts': `import type { Kysely } from "kysely";\nimport type { IRepository } from "@domain/a/spi/a.repository";\nimport { DepotA } from "${DEPOT_A}";\nexport const vu = DepotA;\nexport type Vu = [Kysely<string>, IRepository];`,
  'infrastructure/providers/postgres/repositories/a.repository.spec.ts': valeur('DepotA', './a.repository'),
  'infrastructure/app/ok-base.ts': HORS_REGLE_4,
  'infrastructure/shared/ok-base.ts': HORS_REGLE_4,
  'health/ok-base.ts': `import type { Kysely } from "kysely";\nimport { DepotA } from "${DEPOT_A}";\nexport const vu = DepotA;\nexport type Vu = Kysely<string>;`,
};
const INFRASTRUCTURE = { ...SOCLE_INFRASTRUCTURE, ...REFUS_ACCES_A_LA_BASE, ...REFUS_ADAPTATEUR, ...REFUS_DOUBLE, ...PERMIS_INFRASTRUCTURE };
const REFUS_INFRASTRUCTURE = {
  ...attendus(ACCES_A_LA_BASE, Object.keys(REFUS_ACCES_A_LA_BASE)),
  ...attendus(ADAPTATEUR, Object.keys(REFUS_ADAPTATEUR)),
  ...attendus(DEUX_SECTIONS, Object.keys(REFUS_DOUBLE)),
};

const remplacerDansLesRegles = (avant, apres) => {
  const regles = join(projet, 'apps/api/eslint.rules.mjs');
  const texte = readFileSync(regles, 'utf8');
  assert.equal(texte.split(avant).length, 2, `${avant} : attendu une fois`);
  writeFileSync(regles, texte.replace(avant, apres));
};

before(() => {
  projet = mkdtempSync(join(tmpdir(), 'frontieres-entre-modules-'));
  for (const f of ['eslint.config.mjs', 'tsconfig.base.json', '.prettierignore']) copyFileSync(join(GABARITS_RACINE, f), join(projet, f));
  cpSync(SQUELETTE_API, join(projet, 'apps/api'), { recursive: true });
  symlinkSync(join(RACINE, 'node_modules'), join(projet, 'node_modules'), 'dir');
});
after(() => rmSync(projet, { recursive: true, force: true }));

test('le squelette posé passe le lint, sans une erreur ni un avertissement', () => {
  for (const [dossier, cible] of [['.', '.'], ['apps/api', 'src']]) {
    const ecarts = executer(dossier, cible).filter((f) => f.messages.length);
    assert.deepEqual(ecarts, [], `eslint ${cible} depuis ${dossier}`);
  }
});

test('le package.json posé déclare les deux paquets que charge eslint.rules.mjs', () => {
  const { devDependencies } = JSON.parse(readFileSync(join(projet, 'apps/api/package.json'), 'utf8'));
  for (const paquet of ['eslint-plugin-boundaries', 'eslint-import-resolver-typescript']) assert.ok(devDependencies[paquet], `${paquet} absent`);
});

test('entre deux modules, chaque import interdit est refusé et chaque import permis passe', () => {
  ecrireModule('a');
  ecrireModule('b');
  ecrire('infrastructure/app/outil.ts', 'export class Outil {}');
  ecrire('infrastructure/providers/outil.ts', 'export class Outil {}');
  for (const [chemin, contenu] of Object.entries({ ...INTERDITS, ...PERMIS })) ecrire(chemin, contenu);
  assert.deepEqual(refuses(), attendus(ENTRE_MODULES, Object.keys(INTERDITS)));
});

test('un module créé ensuite est contrôlé dans les deux sens, sans toucher à la configuration', () => {
  const avant = readFileSync(join(projet, 'apps/api/eslint.rules.mjs'), 'utf8');
  const nouveaux = {
    'application/c/ko-vers-b.ts': valeur('Envoi', '@application/b/services/envoi.service'),
    'application/a/ko-vers-c.ts': valeur('Envoi', '@application/c/services/envoi.service'),
  };
  ecrireModule('c');
  for (const [chemin, contenu] of Object.entries(nouveaux)) ecrire(chemin, contenu);
  assert.deepEqual(refuses(), attendus(ENTRE_MODULES, [...Object.keys(INTERDITS), ...Object.keys(nouveaux)]));
  assert.equal(readFileSync(join(projet, 'apps/api/eslint.rules.mjs'), 'utf8'), avant);
  for (const chemin of Object.keys(nouveaux)) rmSync(src(chemin));
});

test("dans l'infrastructure, un adaptateur d'entrée n'accède pas à la base et seul un module importe un adaptateur", () => {
  for (const [chemin, contenu] of Object.entries(INFRASTRUCTURE)) ecrire(chemin, contenu);
  assert.deepEqual(refuses(), { ...attendus(ENTRE_MODULES, Object.keys(INTERDITS)), ...REFUS_INFRASTRUCTURE });
});

test('un projet range ses repositories dans leur module : la liste des adaptateurs suit, la règle entre modules aussi', () => {
  const gabarit = readFileSync(join(projet, 'apps/api/eslint.rules.mjs'), 'utf8');
  const local = '@infrastructure/a/a.repository';
  const refusAdaptateur = {
    'infrastructure/app/ko-local.ts': valeur('DepotLocal', local),
    'infrastructure/shared/ko-local.ts': valeur('DepotLocal', local),
    [`${CONTROLEURS}/ko-local.controller.ts`]: valeur('DepotLocal', '../../a.repository'),
  };
  const refusEntreModules = {
    'infrastructure/b/ko-local.module.ts': valeur('DepotLocal', local),
    'infrastructure/b/ko-local.repository.ts': valeur('DepotLocal', local),
  };
  const permis = {
    'infrastructure/a/a.repository.ts': 'import type { Kysely } from "kysely";\nimport type { IRepository } from "@domain/a/spi/a.repository";\nexport class DepotLocal implements IRepository {\n  constructor(readonly base: Kysely<string>) {}\n  lire(): void {}\n}',
    'infrastructure/a/a.repository.spec.ts': 'import type { Kysely } from "kysely";\nimport { DepotLocal } from "./a.repository";\nexport const vu = DepotLocal;\nexport type Vu = Kysely<string>;',
    'infrastructure/a/local.module.ts': valeur('DepotLocal', './a.repository'),
    'infrastructure/app/local.module.ts': valeur('DepotLocal', local),
  };
  const fichiers = { ...refusAdaptateur, ...refusEntreModules, ...permis };
  for (const [chemin, contenu] of Object.entries(fichiers)) ecrire(chemin, contenu);
  remplacerDansLesRegles('const ADAPTATEURS_CONCRETS = ["infrastructure/providers/**"];', 'const ADAPTATEURS_CONCRETS = ["infrastructure/providers/**", "infrastructure/*/**/*.repository{,.spec}.ts"];');
  assert.deepEqual(refuses(), {
    ...attendus(ENTRE_MODULES, [...Object.keys(INTERDITS), ...Object.keys(refusEntreModules)]),
    ...REFUS_INFRASTRUCTURE,
    ...attendus(ADAPTATEUR, Object.keys(refusAdaptateur)),
  });
  for (const chemin of Object.keys(fichiers)) rmSync(src(chemin));
  writeFileSync(join(projet, 'apps/api/eslint.rules.mjs'), gabarit);
});

test('un projet assouplit la règle en changeant les listes en tête du fichier', () => {
  const sauf = (...permis) => ({
    ...attendus(ENTRE_MODULES, Object.keys(INTERDITS).filter((f) => !permis.includes(f))),
    ...attendus(ACCES_A_LA_BASE, [...Object.keys(REFUS_ACCES_A_LA_BASE), ...Object.keys(REFUS_DOUBLE)]),
    ...attendus(ADAPTATEUR, Object.keys(REFUS_ADAPTATEUR)),
  });

  // Un contrôleur reste refusé : la liste entre modules ne lui ouvre pas la base.
  remplacerDansLesRegles('const EXCEPTIONS_REFUSEES = ["domain/*/spi/**/*.repository.ts"];', 'const EXCEPTIONS_REFUSEES = [];');
  assert.deepEqual(refuses(), sauf(PORT_DE_REPOSITORY), "l'exception retirée");

  remplacerDansLesRegles('  "application/*/ports/**",\n', '  "application/*/ports/**",\n  "domain/*/services/**",\n');
  assert.deepEqual(refuses(), sauf(PORT_DE_REPOSITORY, SERVICE_DE_DOMAINE, 'domain/a/ko-service.ts', 'domain/a/ko-reexport.ts'), 'la cible ajoutée');
});
