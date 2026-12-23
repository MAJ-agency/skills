// Le lint du socle backend refuse un import interdit entre deux modules (spec `docs/issues/frontieres-par-le-lint/`,
// ticket 1). Le banc pose la racine et le squelette de l'API dans un dépôt jouet, y écrit des modules fictifs `a` et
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
const REGLE = 'boundaries/dependencies';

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
// Les fichiers que la règle refuse, les mêmes depuis la racine et depuis le service.
const refuses = () => {
  const [racine, service] = [executer('.', '.'), executer('apps/api', 'src')].map((fichiers) =>
    fichiers.flatMap((f) => {
      const vus = f.messages.filter((m) => m.ruleId === REGLE);
      for (const m of vus) assert.match(m.message, /apps\/api\/CLAUDE\.md, Golden rule, « MUST — between modules »/);
      return vus.length ? [f.fichier] : [];
    }).sort(),
  );
  assert.deepEqual(service, racine, 'le lint du service ne rend pas le résultat du lint de la racine');
  return racine;
};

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
  assert.deepEqual(refuses(), Object.keys(INTERDITS).sort());
});

test('un module créé ensuite est contrôlé dans les deux sens, sans toucher à la configuration', () => {
  const avant = readFileSync(join(projet, 'apps/api/eslint.rules.mjs'), 'utf8');
  const nouveaux = {
    'application/c/ko-vers-b.ts': valeur('Envoi', '@application/b/services/envoi.service'),
    'application/a/ko-vers-c.ts': valeur('Envoi', '@application/c/services/envoi.service'),
  };
  ecrireModule('c');
  for (const [chemin, contenu] of Object.entries(nouveaux)) ecrire(chemin, contenu);
  assert.deepEqual(refuses(), [...Object.keys(INTERDITS), ...Object.keys(nouveaux)].sort());
  assert.equal(readFileSync(join(projet, 'apps/api/eslint.rules.mjs'), 'utf8'), avant);
  for (const chemin of Object.keys(nouveaux)) rmSync(src(chemin));
});

test('un projet assouplit la règle en changeant les listes en tête du fichier', () => {
  const regles = join(projet, 'apps/api/eslint.rules.mjs');
  const remplacer = (avant, apres) => {
    const texte = readFileSync(regles, 'utf8');
    assert.equal(texte.split(avant).length, 2, `${avant} : attendu une fois`);
    writeFileSync(regles, texte.replace(avant, apres));
  };
  const sauf = (...permis) => Object.keys(INTERDITS).filter((f) => !permis.includes(f)).sort();

  remplacer('const EXCEPTIONS_REFUSEES = ["domain/*/spi/**/*.repository.ts"];', 'const EXCEPTIONS_REFUSEES = [];');
  assert.deepEqual(refuses(), sauf(PORT_DE_REPOSITORY), "l'exception retirée");

  remplacer('  "application/*/ports/**",\n', '  "application/*/ports/**",\n  "domain/*/services/**",\n');
  assert.deepEqual(refuses(), sauf(PORT_DE_REPOSITORY, SERVICE_DE_DOMAINE, 'domain/a/ko-service.ts', 'domain/a/ko-reexport.ts'), 'la cible ajoutée');
});
