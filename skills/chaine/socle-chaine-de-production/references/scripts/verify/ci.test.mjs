// `node --test scripts/verify/ci.test.mjs` : le gate `ci` (`check:ci`). Chaque cas écrit un projet jouet (le contrat, un
// fichier de CI réduit à ce que le gate lit, le hook, une ADR) et joue `verifier` ; les deux CI du socle, telles que
// posées, se jugent dans le plugin (`references-posees.test.mjs`, `changer-de-ci.test.mjs`).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { ACTIONS, CIRCLECI, contexteCircleci, evaluer, jobsDuWorkflow, lanceActions, lancesCircleci, verifier } from './ci.mjs';

const ICI = dirname(fileURLToPath(import.meta.url));
const TEMP = mkdtempSync(join(tmpdir(), 'check-ci-'));
after(() => rmSync(TEMP, { recursive: true, force: true }));
let n = 0;

const HOOK = "PRE_PUSH=$(node -p \"require('./.claude/chaine.json').ci.prePush\")\nif [ \"$PRE_PUSH\" = 'qualite+test-db' ]; then pnpm run test:db; fi\n";
const JOB_ACTIONS = (nom, plus = '') => `  ${nom}:\n    runs-on: ubuntu-24.04\n${plus}    steps:\n      - name: Périmètre\n        run: node scripts/ci/perimetre.mjs\n      - run: |\n          matrix: ce texte n'est pas une clé\n`;
const actions = ({ push = '["develop", "main", "staging"]', qualite = '', testDb = '' } = {}) =>
  `name: CI\n"on":\n  pull_request:\n    branches: ["develop"]\n  push:\n    branches: ${push}\njobs:\n  # un commentaire\n${JOB_ACTIONS('qualite', qualite)}\n${JOB_ACTIONS('test-db', testDb)}`;
const JOB_CIRCLECI = (nom, plus = '') => `  ${nom}:\n    executor: node\n${plus}    steps:\n      - sauter-si:\n          drapeaux: pret\n      - checkout\n`;
const POUSSEES = 'pipeline.git.branch == "develop" or pipeline.git.branch == "main" or pipeline.git.branch == "staging"';
const circleci = ({ poussees = POUSSEES, qualite = '', matrice = '', saut = ".brouillon" } = {}) => `version: 2.1
commands:
  sauter-si:
    steps:
      - run:
          command: |
            jq '${saut}' f
jobs:
  perimetre:
    steps:
      - checkout
${JOB_CIRCLECI('qualite', qualite)}
${JOB_CIRCLECI('test-db')}
${JOB_CIRCLECI('mutation')}
workflows:
  pr:
    when: >-
      pipeline.parameters.planifie == "" and pipeline.git.branch != "develop" and pipeline.git.branch != "main" and pipeline.git.branch != "staging"
    jobs:
      - perimetre
      - qualite:
          requires: [perimetre]
${matrice}      - test-db:
          requires: [perimetre]
  push:
    when: >-
      pipeline.parameters.planifie == "" and
      (${poussees})
    jobs:
      - perimetre
      - qualite:
          requires: [perimetre]
${matrice}  mutation:
    when:
      or:
        - equal: [mutation, << pipeline.parameters.planifie >>]
        - equal: [mutation-noyau, << pipeline.parameters.planifie >>]
    jobs:
      - mutation
`;

/** Un projet jouet : `ci`, la clé (undefined : sans la clé) ; `fichiers` remplace ou ajoute (null : absent). */
function projet(ci, fichiers = {}) {
  const racine = join(TEMP, String(n++));
  const tous = {
    '.claude/chaine.json': JSON.stringify(ci === undefined ? {} : { ci }),
    '.husky/pre-push': HOOK,
    'docs/adr/ADR_ALL_ARC-12-machines.md': '# ADR\n',
    ...fichiers,
  };
  for (const [f, texte] of Object.entries(tous)) {
    if (texte === null) continue;
    mkdirSync(dirname(join(racine, f)), { recursive: true });
    writeFileSync(join(racine, f), texte);
  }
  return racine;
}
const DEFAUT = { prePush: 'qualite', brouillon: [], testDb: 'si-concerne', machines: { qualite: 1, parcours: 1 }, apresFusionDevelop: 'comparer', ecarts: {} };
const ADR = 'ADR_ALL_ARC-12';
const CIS = [
  ['CircleCI', CIRCLECI, circleci],
  ['GitHub Actions', ACTIONS, actions],
];
const refuse = (racine, ...motifs) => {
  const fautes = verifier(racine);
  assert.equal(fautes.length, motifs.length, fautes.join('\n'));
  motifs.forEach((m, i) => assert.match(fautes[i], m));
};

for (const [nom, fichier, texte] of CIS) {
  const avec = (ci, options, plus = {}) => projet(ci, { [fichier]: texte(options), ...plus });

  test(`${nom}, cas verts : la clé du gabarit, sans la clé, sans contrat, une clé partielle, parcours absent de la CI, une CI en CRLF`, () => {
    for (const ci of [DEFAUT, undefined, {}, { testDb: 'si-concerne' }, { machines: {} }]) assert.deepEqual(verifier(avec(ci)), [], JSON.stringify(ci));
    assert.deepEqual(verifier(avec(undefined, {}, { '.claude/chaine.json': null })), [], 'sans contrat');
    assert.deepEqual(verifier(avec({ machines: { parcours: 3 }, ecarts: { 'machines.parcours': ADR } })), [], 'parcours absent de la CI : sa valeur et son écart seuls');
    refuse(avec({ machines: { parcours: 3 } }), /^ci\.machines\.parcours : différent du défaut sans entrée/);
    assert.deepEqual(verifier(projet(DEFAUT, { [fichier]: texte().replace(/\n/g, '\r\n'), '.husky/pre-push': HOOK.replace(/\n/g, '\r\n') })), [], 'CRLF');
    const sansFin = (t) => t.replace(/\n+$/, '');
    for (const forme of [sansFin, (t) => sansFin(t).replace(/\n/g, '\r\n')]) assert.deepEqual(verifier(projet(DEFAUT, { [fichier]: forme(texte()), '.husky/pre-push': forme(HOOK) })), [], 'dernière ligne sans fin de ligne');
    refuse(projet(DEFAUT, { [fichier]: texte({ poussees: 'pipeline.git.branch == "develop" or pipeline.git.branch == "main"', push: '["develop", "main"]' }).replace(/\n/g, '\r\n') }), /^ci : un push sur staging ne lance pas/);
  });

  test(`${nom}, chaque réglage changé avec son ADR passe quand la CI le suit`, () => {
    const machines = { qualite: '    parallelism: 2\n', testDb: '' };
    const matrice = { qualite: '    strategy:\n      matrix:\n        part: [1, 2]\n' };
    const ecarts = { prePush: ADR, testDb: ADR, brouillon: ADR, 'machines.qualite': ADR, apresFusionDevelop: ADR };
    const ci = { prePush: 'qualite+test-db', testDb: 'toujours', brouillon: ['test-db'], machines: { qualite: 2 }, apresFusionDevelop: 'tout', ecarts };
    assert.deepEqual(verifier(avec(ci, nom === 'CircleCI' ? machines : matrice)), []);
  });

  test(`${nom}, refus des valeurs hors de leur liste, le réglage nommé`, () => {
    refuse(avec({ prePush: 'rien' }), /^ci\.prePush : "rien" refusé ; valeurs admises : "qualite", "qualite\+test-db"/);
    refuse(avec({ testDb: 'jamais' }), /^ci\.testDb : "jamais" refusé/);
    refuse(avec({ apresFusionDevelop: false }), /^ci\.apresFusionDevelop : false refusé/);
    refuse(avec({ apresFusionDevelop: 'rien' }), /^ci\.apresFusionDevelop : "rien" refusé ; valeurs admises : "comparer", "tout"/);
    refuse(avec({ testDb: null }), /^ci\.testDb : null refusé/);
    for (const v of [0, -1, 1.5, '2', null]) refuse(avec({ machines: { qualite: v } }), /^ci\.machines\.qualite : .* refusé ; un entier à partir de 1/);
    refuse(avec({ machines: [1] }), /^ci\.machines : \[1\] refusé/);
    refuse(avec({ brouillon: 'test-db' }), /^ci\.brouillon : "test-db" refusé/);
    for (const cle of ['brouillon', 'machines', 'ecarts']) refuse(avec({ [cle]: null }), new RegExp(`^ci\\.${cle} : null refusé`));
    refuse(avec({ prepush: 'qualite' }), /^ci\.prepush : réglage inconnu/);
    refuse(avec([]), /^ci : \[\] n'est pas un objet/);
    refuse(avec(undefined, {}, { '.claude/chaine.json': '{ "ci": ' }), /^ci : \.claude\/chaine\.json illisible/);
  });

  test(`${nom}, brouillon : un nom qui n'est pas un job joué sur une PR, et perimetre, sont refusés`, () => {
    const ecarts = { brouillon: ADR };
    refuse(avec({ brouillon: ['tests'], ecarts }), /^ci\.brouillon : "tests" n'est pas un job que .* joue sur une PR ; jobs : qualite, test-db\./);
    refuse(avec({ brouillon: ['perimetre'], ecarts }), /^ci\.brouillon : "perimetre" refusé, il joue déjà/);
    refuse(avec({ brouillon: ['mutation'], ecarts }), /^ci\.brouillon : "mutation" n'est pas un job/);
  });

  test(`${nom}, écarts : une valeur changée sans entrée, une entrée dont l'ADR n'existe pas`, () => {
    refuse(avec({ testDb: 'toujours' }), /^ci\.testDb : différent du défaut sans entrée dans `ci\.ecarts`/);
    refuse(avec({ prePush: 'qualite+test-db', ecarts: {} }), /^ci\.prePush : différent/);
    refuse(avec({ brouillon: ['test-db'] }), /^ci\.brouillon : différent/);
    // `ADR_ALL_ARC-1` ne se trouve pas dans `ADR_ALL_ARC-12-…`.
    for (const id of ['ADR_ALL_ARC-13', 'ADR_ALL_ARC-1', '', 12]) refuse(avec({ testDb: 'toujours', ecarts: { testDb: id } }), /^ci\.ecarts : "testDb" cite .*absente de docs\/adr\//);
    refuse(avec({ ecarts: { testDb: 'ADR_ALL_ARC-13' } }), /^ci\.ecarts : "testDb" cite "ADR_ALL_ARC-13"/);
    refuse(avec({ ecarts: [] }), /^ci\.ecarts : \[\] refusé/);
  });

  test(`${nom}, le hook : absent, ou qui ne lit pas prePush hors commentaire, est refusé`, () => {
    for (const hook of [null, 'pnpm run check\n', '# prePush : test:db\npnpm run check\n', `# prePush\npnpm run test:db\n`]) refuse(avec(DEFAUT, {}, { '.husky/pre-push': hook }), /^ci\.prePush : \.husky\/pre-push ne lit pas ce réglage/);
  });

  test(`${nom}, un push sur develop, main ou staging lance la CI, quel que soit le réglage ; sinon, refusé`, () => {
    const tout = { apresFusionDevelop: 'tout', ecarts: { apresFusionDevelop: ADR } };
    for (const ci of [DEFAUT, undefined, tout]) {
      assert.deepEqual(verifier(avec(ci)), []);
      for (const absente of ['develop', 'main', 'staging']) {
        const reste = ['develop', 'main', 'staging'].filter((b) => b !== absente);
        const options = { poussees: reste.map((b) => `pipeline.git.branch == "${b}"`).join(' or '), push: JSON.stringify(reste) };
        refuse(avec(ci, options), new RegExp(`^ci : un push sur ${absente} ne lance pas `));
      }
    }
  });
}

test('machines, CircleCI : `parallelism`, la matrice du workflow, et une valeur qui ne se lit pas', () => {
  const avec = (ci, options) => projet(ci, { [CIRCLECI]: circleci(options) });
  const deux = { machines: { qualite: 2 }, ecarts: { 'machines.qualite': ADR } };
  refuse(avec(deux), /^ci\.machines\.qualite : 2 dans la clé, 1 dans \.circleci\/config\.yml/);
  refuse(avec(DEFAUT, { qualite: '    parallelism: 3\n' }), /^ci\.machines\.qualite : 1 dans la clé, 3 dans/);
  refuse(avec(undefined, { qualite: '    parallelism: 3 # trois\n' }), /1 dans la clé, 3 dans/);
  refuse(avec(deux, { qualite: '    parallelism: << parameters.n >>\n' }), /^ci\.machines\.qualite : le nombre de machines .* ne se lit pas/);
  // La même matrice dans une liste `jobs:` écrite au retrait de sa clé.
  const auRetrait = (t) => t.replace(/ {4}jobs:\n(?: {6}.*\n)+/g, (b) => b.replace(/^ {6}/gm, '    '));
  const matrice = '          matrix:\n            parameters:\n              part: [1, 2]\n';
  assert.deepEqual(verifier(avec(deux, { matrice })), []);
  refuse(avec(DEFAUT, { matrice }), /1 dans la clé, 2 dans/);
  refuse(projet(DEFAUT, { [CIRCLECI]: auRetrait(circleci({ matrice })) }), /1 dans la clé, 2 dans/);
});

test('machines, GitHub Actions : la matrice en liste, en bloc, à deux axes, en ligne, `include` seul ; calculée ou mêlée, elle ne se lit pas', () => {
  const avec = (ci, qualite) => projet(ci, { [ACTIONS]: actions({ qualite }) });
  const cle = (k) => ({ machines: { qualite: k }, ecarts: { 'machines.qualite': ADR } });
  const M = (corps) => `    strategy:\n      fail-fast: false\n      matrix:\n${corps}`;
  const cas = [
    [2, M('        part: [1, 2]\n')],
    [3, M('        part:\n          - 1\n          - 2\n          - 3\n')],
    [4, M('        part: [1, 2]\n        os: ["a", "b"] # deux\n')],
    [2, M('        include:\n          - part: 1\n            nom: a\n          - part: 2\n            nom: b\n')],
    [2, '    strategy:\n      matrix: { part: [1, 2] }\n'],
    [2, '    strategy: { matrix: { part: [1, 2] } }\n'],
  ];
  for (const [k, qualite] of cas) {
    assert.deepEqual(verifier(avec(cle(k), qualite)), [], qualite);
    refuse(avec(cle(k + 1), qualite), new RegExp(`^ci\\.machines\\.qualite : ${k + 1} dans la clé, ${k} dans`));
  }
  assert.deepEqual(verifier(avec(DEFAUT, '    strategy:\n      fail-fast: false\n')), [], 'sans matrice : une machine');
  for (const illisible of ['    strategy:\n      matrix: ${{ fromJSON(needs.a.outputs.m) }}\n', M('        part: ${{ fromJSON(x) }}\n'), M('        part: [1, 2]\n        include:\n          - part: 3\n'), M('        part: [1, 2]\n        exclude:\n          - part: 2\n')])
    refuse(avec(cle(2), illisible), /^ci\.machines\.qualite : le nombre de machines .* ne se lit pas/);
});

test('un job de `brouillon` qui ne passe pas par le périmètre est refusé, commentaire compris', () => {
  const ci = { brouillon: ['test-db'], ecarts: { brouillon: ADR } };
  const sansPerimetre = actions().replace(/(test-db:[\s\S]*)run: node scripts\/ci\/perimetre\.mjs/, '$1run: "true" # node scripts/ci/perimetre.mjs'.replace('# ', '\n        # '));
  refuse(projet(ci, { [ACTIONS]: sansPerimetre }), /^ci\.brouillon : le job test-db de \.github\/workflows\/ci\.yml ne passe pas par/);
  refuse(projet(ci, { [CIRCLECI]: circleci({ saut: '.pret' }) }), /^ci\.brouillon : le job test-db de \.circleci\/config\.yml ne passe pas par/);
  const sansSaut = circleci().replace(/( {2}test-db:\n[\s\S]*?) {6}- sauter-si:\n {10}drapeaux: pret\n/, '$1');
  refuse(projet(ci, { [CIRCLECI]: sansSaut }), /^ci\.brouillon : le job test-db/);
  // Sans `brouillon`, un job hors du périmètre n'est pas l'affaire de ce gate.
  assert.deepEqual(verifier(projet(DEFAUT, { [ACTIONS]: sansPerimetre })), []);
});

test('le job du workflow pr-titre.yml est un job de la CI sous GitHub Actions', () => {
  const titre = `name: PR titre\non:\n  pull_request:\njobs:\n${JOB_ACTIONS('pr-titre')}`;
  assert.deepEqual(verifier(projet({ brouillon: ['pr-titre'], ecarts: { brouillon: ADR } }, { [ACTIONS]: actions(), '.github/workflows/pr-titre.yml': titre })), []);
});

test('sans CI, ou une CI dont le `when:` ne se lit pas : refusé, jamais supposé conforme', () => {
  refuse(projet(DEFAUT), /^ci : aucune CI posée/);
  refuse(projet(DEFAUT, { [ACTIONS]: 'name: CI\non: [pull_request, push]\n' }), /^ci : aucun job lu dans/);
  refuse(projet(DEFAUT, { [CIRCLECI]: circleci({ poussees: 'pipeline.git.branch ~ "develop"' }) }), /^ci : .*`when:` du workflow push ne se lit pas/);
  refuse(projet(DEFAUT, { [ACTIONS]: actions({ push: '*branches' }) }), /^ci : \.github\/workflows\/ci\.yml, la liste `branches` de `push` ne se lit pas/);
  refuse(projet(DEFAUT, { [CIRCLECI]: circleci().replace('    jobs:\n      - mutation\n', '    jobs: *jobs\n') }), /la liste `jobs:` du workflow mutation ne se lit pas/);
  const enListe = circleci().replace(/ {2}push:\n {4}when: >-\n.*\n.*\n/, '  push:\n    when:\n      equal: [develop, << pipeline.git.branch >>]\n');
  refuse(projet(DEFAUT, { [CIRCLECI]: enListe }), /`when:` du workflow push ne se lit pas/);
});

test('lanceActions : les formes de `on:` et de ses filtres de branches', () => {
  const sur = (on, evenement = 'push', branche = 'develop') => lanceActions(`${on}\njobs:\n  a:\n    steps: []\n`, evenement, branche);
  for (const on of ['on: push', 'on: [push, pull_request]', 'on:\n  - push', 'on:\n  push:', 'on:\n  push:\n    branches: ["**"]', 'on:\n  push:\n    branches:\n      - main\n      - "dev*"', 'on:\n  push:\n    branches-ignore: [main]', "'on':\n  push:\n    paths: [src/**]", 'on:\n  push:\n    branches:\n    - develop\n    - main', 'on:\n- push', 'on:\n  push:\n    branches: [\n      main, # un\n      develop,\n    ]', 'on: { push: { branches: [develop] } }', 'on:\n  push: { branches: ["develop", "main"] }'])
    assert.equal(sur(on), true, on);
  for (const on of ['on: pull_request', 'on:\n  pull_request:', 'on:\n  push:\n    branches: [main]', 'on:\n  push:\n    branches: ["**", "!develop"]', 'on:\n  push:\n    branches-ignore: ["dev*"]', 'on:\n  push:\n    tags: ["v*"]', 'on:\n  push:\n    branches: [developpement]', 'on:\n  # push:\n  schedule:\n    - cron: "0 0 * * 0"', 'on:\n  push: { branches: [main] }', 'on:\n  push:\n    branches:\n    - main\n  pull_request:\n    branches: [develop]'])
    assert.equal(sur(on), false, on);
  for (const on of ['on:\n  push:\n    branches: main', 'on:\n  push: *ancre', 'on:\n  push: { branches }']) assert.throws(() => sur(on), /ne se lit pas/, on);
  assert.equal(sur('on:\n  pull_request:\n    branches: ["sujet/**"]', 'pull_request', 'sujet/a/b'), true);
  assert.equal(sur('on:\n  pull_request:\n    branches: ["sujet/*"]', 'pull_request', 'sujet/a/b'), false);
});

test('jobsDuWorkflow : les jobs du workflow nommé, `name:` compris ; un workflow absent ou une matrice lève', () => {
  assert.deepEqual(jobsDuWorkflow(circleci(), 'push'), ['perimetre', 'qualite']);
  assert.deepEqual(jobsDuWorkflow(circleci({ matrice: '          name: "autre nom"\n' }), 'push'), ['perimetre', 'autre nom']);
  // CRLF, et une dernière ligne sans fin de ligne.
  const seul = circleci().replace(/ {2}mutation:\n {4}when:[\s\S]*$/, '').replace(/\n+$/, '');
  for (const texte of [seul, circleci().replace(/\n/g, '\r\n'), seul.replace(/\n/g, '\r\n')]) assert.deepEqual(jobsDuWorkflow(texte, 'push'), ['perimetre', 'qualite']);
  assert.throws(() => jobsDuWorkflow(circleci(), 'livraison'), /workflow livraison absent/);
  assert.throws(() => jobsDuWorkflow(circleci({ matrice: '          matrix:\n            parameters:\n              part: [1, 2]\n' }), 'push'), /qualite du workflow push a une matrice/);
});

test('evaluer : priorité de `and` sur `or`, `not`, parenthèses, `starts-with` ; une expression mal formée lève', () => {
  const c = contexteCircleci({ evenement: 'push', branche: 'sujet/a' });
  const v = (e) => evaluer(e, c);
  assert.equal(v('pipeline.event.name == "push" or pipeline.event.name == "api" and pipeline.git.branch == "x"'), true);
  assert.equal(v('(pipeline.event.name == "push" or pipeline.event.name == "api") and pipeline.git.branch == "x"'), false);
  assert.equal(v('not (pipeline.git.branch starts-with "sujet/")'), false);
  assert.equal(v('pipeline.git.branch starts-with "livraison/"'), false);
  for (const e of ['', 'pipeline.event.name ==', '(pipeline.event.name == "a"', 'pipeline.event.name == "a" "b"', 'branche == "a"', 'pipeline.git.branch matches "a"']) assert.throws(() => v(e), e);
});

test('lancesCircleci : un pipeline lancé à la main sur develop joue le workflow push, et la planification ne lance que mutation', () => {
  const lances = (cas) => lancesCircleci(circleci(), contexteCircleci(cas));
  assert.deepEqual(lances({ evenement: 'push', branche: 'develop' }), ['push']);
  assert.deepEqual(lances({ evenement: 'api', branche: 'develop' }), ['push']);
  assert.deepEqual(lances({ evenement: 'push', branche: 'feat/x' }), ['pr']);
  assert.deepEqual(lances({ evenement: 'schedule', branche: 'develop', planifie: 'mutation' }), ['mutation']);
});

test('en ligne de commande : 0 et une ligne quand tout concorde, 1 et le réglage nommé sinon', () => {
  const jouer = (racine) => {
    for (const f of ['verify/ci.mjs', 'ci/perimetre.mjs']) {
      mkdirSync(dirname(join(racine, 'scripts', f)), { recursive: true });
      copyFileSync(join(ICI, '..', f), join(racine, 'scripts', f));
    }
    return spawnSync(process.execPath, ['scripts/verify/ci.mjs'], { cwd: racine, encoding: 'utf8' });
  };
  const vert = jouer(projet(DEFAUT, { [ACTIONS]: actions() }));
  assert.equal(vert.status, 0, vert.stderr);
  assert.match(vert.stdout, /✔ check:ci/);
  const rouge = jouer(projet({ testDb: 'toujours' }, { [ACTIONS]: actions() }));
  assert.equal(rouge.status, 1);
  assert.match(rouge.stderr, /✗ ci\.testDb : différent du défaut/);
});

test('la couverture du diff, si socle-tests est posé : une CI qui ne la joue que sous le drapeau `api` est refusée', () => {
  const POSE = { 'scripts/verify/coverage-diff.mjs': '' };
  const etapeA = (si) => `      - name: Couverture\n        if: ${si}\n        run: |\n          pnpm check:coverage --base x\n`;
  const sousApi = etapeA("steps.perimetre.outputs.pret == 'true' && steps.perimetre.outputs.api == 'true'");
  const pret = etapeA("steps.perimetre.outputs.pret == 'true'");
  const enActions = (etapes, plus = POSE) => projet(DEFAUT, { [ACTIONS]: actions() + etapes, ...plus });
  assert.deepEqual(verifier(enActions(sousApi + pret)), []);
  for (const etapes of ['', sousApi, `      # pnpm check:coverage\n${sousApi}`]) {
    refuse(enActions(etapes), /^couverture du diff : \.github\/workflows\/ci\.yml ne la joue pas quand `test-db` est sauté/);
    assert.deepEqual(verifier(enActions(etapes, {})), [], 'sans socle-tests');
  }
  const etapeC = '      - run:\n          command: |\n            pnpm check:coverage --base x\n';
  const enCircleci = (job, drapeaux) => projet(DEFAUT, { [CIRCLECI]: circleci().replace(new RegExp(`( {2}${job}:\\n[\\s\\S]*?drapeaux: )pret\\n {6}- checkout\\n`), (_, avant) => `${avant}${drapeaux}\n      - checkout\n${etapeC}`), ...POSE });
  assert.deepEqual(verifier(enCircleci('qualite', 'pret')), []);
  refuse(enCircleci('test-db', 'pret api'), /^couverture du diff : \.circleci\/config\.yml ne la joue pas/);
  refuse(enCircleci('mutation', 'pret'), /^couverture du diff/);
  refuse(projet(DEFAUT, { [CIRCLECI]: circleci(), ...POSE }), /^couverture du diff/);
});

test('`sansApi` vaut `true` ou est absente ; toute autre valeur est refusée', () => {
  for (const [, fichier, ci] of CIS) {
    assert.deepEqual(verifier(projet({ ...DEFAUT, sansApi: true }, { [fichier]: ci() })), []);
    assert.deepEqual(verifier(projet(DEFAUT, { [fichier]: ci() })), []);
    for (const valeur of [false, 'true', 1, null, {}]) refuse(projet({ ...DEFAUT, sansApi: valeur }, { [fichier]: ci() }), /^ci\.sansApi : .*refusé/);
  }
});
