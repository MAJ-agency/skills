// Banc du formulaire des réglages de CI (`references/formulaire-ci.json`) et des textes qui le suivent. Banc du plugin,
// jamais posé. La conduite de la session (ordre des appels, ADR) se prouve par un essai, pas ici.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { poserLaChaineSeule, RACINE } from '../../../../scripts/pose-du-socle.mjs';
import { verifier } from '../references/scripts/verify/ci.mjs';

const SOCLE = 'skills/chaine/socle-chaine-de-production';
const lire = (f) => readFileSync(join(RACINE, f), 'utf8');
const formulaire = JSON.parse(lire(`${SOCLE}/references/formulaire-ci.json`));
const DEFAUT = JSON.parse(lire(`${SOCLE}/references/chaine.json`)).ci;
const skill = lire(`${SOCLE}/SKILL.md`);
const TEMP = mkdtempSync(join(tmpdir(), 'formulaire-ci-'));
after(() => rmSync(TEMP, { recursive: true, force: true }));

const questions = () => formulaire.appels.flatMap((a) => a.questions);
const REGLAGES = questions().filter((q) => q.reglage);

/** Les appels tels que la session les fait, avec les variantes `repose` et `sansApi` (projet sans `apps/api/`). */
function appels({ repose = false, sansApi = false } = {}) {
  const sans = repose ? formulaire.repose.sans : [];
  return formulaire.appels.map((a) =>
    a.questions
      .filter((q) => !sans.includes(q.id) && !(sansApi && q.exigeApi))
      .map((q) => (sansApi ? { ...q, options: q.options.filter((o) => !o.exigeApi) } : q))
      .filter((q) => q.options.length >= 2)
      .map((q) => {
        if (q.id !== 'reglages') return q;
        const options = repose ? formulaire.repose.options.map((o) => (typeof o === 'string' ? q.options.find((x) => x.label === o) : o)) : q.options;
        return { ...q, options, question: repose ? `${formulaire.repose.annonce} ${q.question}` : q.question };
      }),
  );
}
const VARIANTES = [false, true].flatMap((repose) => [false, true].map((sansApi) => ({ repose, sansApi })));
/** Ce que la personne lit d'une question : en-tête, question, libellés, effets et exemples. */
const affiche = (q) => [q.header, q.question, ...q.options.flatMap((o) => [o.label, o.effet, o.exemple])].join('\n');

test("chaque appel respecte les bornes de l'outil AskUserQuestion, et chaque option a son effet et son exemple", () => {
  assert.equal(formulaire.appels.length, 2);
  assert.equal(formulaire.appels[1].apres, 'Choisir un par un');
  for (const variante of VARIANTES)
    for (const appel of appels(variante)) {
      assert.ok(appel.length >= 1 && appel.length <= 4, `${appel.length} questions`);
      for (const q of appel) {
        assert.ok(q.header.length <= 12, q.header);
        assert.ok(q.question.endsWith('?'), q.question);
        assert.ok(q.options.length >= 2 && q.options.length <= 4, q.id);
        for (const o of q.options) {
          assert.ok(o.label && o.effet?.endsWith('.'), `${q.id} : effet de ${o.label}`);
          assert.match(o.exemple ?? '', /^Par exemple, .+\.$/, `${q.id} : exemple de ${o.label}`);
        }
      }
    }
});

test('GitHub Actions vient avant CircleCI et porte seule « (Recommandé) », avec une raison sans date', () => {
  const ci = questions().find((q) => q.id === 'ci');
  assert.deepEqual(ci.options.map((o) => o.valeur), ['actions', 'circleci']);
  assert.deepEqual(ci.options.map((o) => o.label), ['GitHub Actions (Recommandé)', 'CircleCI']);
  assert.match(ci.options[0].effet, /la CI qu'utilisent les projets de l'organisation\.$/);
  assert.doesNotMatch(JSON.stringify(ci), /\d{4}-\d{2}-\d{2}/);
  assert.match(ci.question, /facturation/);
});

test('chaque réglage de la clé `ci` a sa question, sauf `machines`', () => {
  assert.deepEqual(REGLAGES.map((q) => q.reglage).sort(), ['apresFusionDevelop', 'brouillon', 'prePush', 'testDb']);
  assert.deepEqual(Object.keys(DEFAUT).filter((k) => k !== 'machines' && k !== 'ecarts').sort(), REGLAGES.map((q) => q.reglage).sort());
  assert.ok(!questions().some((q) => q.id === 'machines' || q.reglage === 'machines'), '`machines` ne se demande pas');
});

test('la première option de chaque réglage est le défaut du gabarit et porte « (Recommandé) »', () => {
  for (const q of REGLAGES) {
    assert.deepEqual(q.options[0].valeur, DEFAUT[q.reglage], q.reglage);
    assert.match(q.options[0].label, / \(Recommandé\)$/, q.reglage);
    assert.ok(q.options.slice(1).every((o) => !o.label.includes('(Recommandé)')), q.reglage);
  }
});

test('la variante de la repose a ses trois options, dans l’ordre, sans la question de la CI', () => {
  const [premier] = appels({ repose: true });
  assert.deepEqual(premier.map((q) => q.id), ['reglages']);
  assert.deepEqual(premier[0].options.map((o) => o.label), ['Garder tous les réglages recommandés', 'Garder les réglages en place', 'Choisir un par un']);
  // La CI en place est nommée avant tout choix : « Garder tous les réglages recommandés » ne la change pas en silence.
  assert.match(premier[0].question, /^La CI de ce projet est <ci>, et ces réglages ne la changent pas/);
});

test('après une fusion dans develop : comparer, recommandé, ou tout ; aucune variante selon la protection de develop', () => {
  const q = questions().find((x) => x.id === 'apresFusionDevelop');
  assert.deepEqual(q.options.map((o) => [o.valeur, o.label]), [['comparer', 'Rien si le code est identique (Recommandé)'], ['tout', 'Toute la CI']]);
  assert.equal(DEFAUT.apresFusionDevelop, 'comparer');
  assert.deepEqual(Object.keys(formulaire), ['$comment', 'appels', 'repose', 'sansApi']);
  for (const texte of [JSON.stringify(formulaire), skill, lire('skills/chaine/architecte/SKILL.md')]) assert.doesNotMatch(texte, /developSansExigence|lecture de la protection/);
});

/** Une chaîne posée sous `ci`, avec la clé `ci` voulue ; l'ADR est posée ou non. */
function pose(ci, reglages, { adr = true } = {}) {
  const d = mkdtempSync(join(TEMP, `${ci}-`));
  poserLaChaineSeule(d, { ci });
  const cle = { ...DEFAUT, ...reglages, ecarts: {} };
  const ecarts = Object.keys(reglages).filter((k) => JSON.stringify(reglages[k]) !== JSON.stringify(DEFAUT[k]));
  mkdirSync(join(d, 'docs/adr'), { recursive: true });
  for (const [i, reglage] of ecarts.entries()) {
    const id = `ADR_ALL_ARC-${90 + i}`;
    cle.ecarts[reglage] = id;
    if (adr) writeFileSync(join(d, `docs/adr/${id}-ecart-de-ci-${reglage}.md`), lire(`${SOCLE}/references/adr/ADR_ALL_ARC-N-ecart-de-ci.md`).replaceAll('{{N}}', String(90 + i)));
  }
  const contrat = join(d, '.claude/chaine.json');
  writeFileSync(contrat, `${JSON.stringify({ ...JSON.parse(readFileSync(contrat, 'utf8')), ci: cle }, null, 2)}\n`);
  return d;
}

for (const ci of ['circleci', 'actions']) {
  test(`sous ${ci}, chaque valeur que le formulaire écrit passe check:ci, avec son ADR quand ce n'est pas le défaut`, () => {
    for (const q of REGLAGES)
      for (const o of q.options) assert.deepEqual(verifier(pose(ci, { [q.reglage]: o.valeur })), [], `${q.reglage} = ${JSON.stringify(o.valeur)}`);
  });

  test(`sous ${ci}, le même écart sans son ADR est refusé`, () => {
    const fautes = verifier(pose(ci, { apresFusionDevelop: 'tout' }, { adr: false }));
    assert.ok(fautes.some((f) => f.includes('ADR_ALL_ARC-90')), fautes.join('\n'));
  });
}

test("l'étape 1 renvoie au fichier, garde ses trois autres questions et nomme le repli en texte", () => {
  const etape = skill.slice(skill.indexOf('## Étape 1 — les questions'), skill.indexOf('## Étape 2 — poser'));
  assert.ok(etape.includes('[`references/formulaire-ci.json`](references/formulaire-ci.json)'));
  for (const q of [
    "1. **Chemins sensibles** — les dossiers du code où un diff passe en plus `/security-review` : authentification, droits, chiffrement, paiement, export de données. _(Recommandé : `apps/api/src/infrastructure/**/auth/`, et ce que le projet a déjà nommé ; sans `apps/api/`, aucun de plus que les gardes de la chaîne.)_ Les gardes de la chaîne (`scripts/agent/**`, `scripts/chaine/**`, `scripts/github/**`, `.husky/**`, `.circleci/**`, `scripts/ci/**`, `.github/workflows/**`, `.github/actions/**`, `scripts/docs/identifiants.mjs`, `scripts/docs/poses-du-plugin.mjs`, `.claude/**`) y sont déjà : un diff qui touche un hook, un script de la chaîne ou la CI est relu en régime sensible (le couple `relecture.sensible`, effort élevé dans le gabarit, et `/security-review`), et ne s'écrit qu'avec l'accord du produit (ligne `Sensibles:` du ticket).",
    "2. **Filles par vague** — combien de sessions filles en parallèle par défaut. _(Recommandé : 6.)_",
    "3. **Dossier des migrations** — ce que le hook de fichiers protège. _(Avec `apps/api/`, une seule valeur est recommandée : `apps/api/prisma/migrations/` si le projet a `apps/api/prisma/`, sinon `apps/api/src/db/migrations/`. Sans `apps/api/` : garder la valeur du gabarit `chaine.json`, sans effet tant que le dossier n'existe pas.)_",
  ])
    assert.ok(etape.split('\n').includes(q), q);
  assert.match(etape, /Sans l'outil `AskUserQuestion`, la session pose les mêmes questions en texte, dans le même ordre\./);
  assert.ok(!questions().some((q) => q.options.some((o) => etape.includes(o.effet))), "l'étape 1 ne recopie pas le formulaire");
});

test('le skill architecte porte la repose des réglages de CI', () => {
  const architecte = lire('skills/chaine/architecte/SKILL.md');
  const section = architecte.slice(architecte.indexOf('**La repose des réglages de CI**'), architecte.indexOf('## Ne jamais'));
  assert.ok(section.startsWith('**La repose des réglages de CI**, indépendante du régime'));
  for (const attendu of ['references/formulaire-ci.json', '« Garder les réglages en place »', '`machines`', '« inconnue »', '« remplacée »', '`changer-de-ci`']) assert.ok(section.includes(attendu), attendu);
});

const ANNONCE = "Ce projet n'a pas d'API : les questions sur les tests de base de données ne vous sont pas posées. Elles le seront à l'arrivée de l'API.";
const RETRAIT = "Les tests de base de données sont retirés des réglages en place, car ce projet n'a pas d'API.";
const reposeCi = () => {
  const architecte = lire('skills/chaine/architecte/SKILL.md');
  return architecte.slice(architecte.indexOf('**La repose des réglages de CI**'), architecte.indexOf('## Ne jamais'));
};
const ligne = (texte, debut) => texte.split('\n').find((l) => l.startsWith(debut)) ?? '';

test('sans API, le second appel pose `apresFusionDevelop` et `brouillon` seulement, et `brouillon` a deux options', () => {
  for (const repose of [false, true]) {
    const [premier, second] = appels({ repose, sansApi: true });
    assert.deepEqual(premier.map((q) => q.id), repose ? ['reglages'] : ['reglages', 'ci']);
    assert.deepEqual(second.map((q) => q.id), ['apresFusionDevelop', 'brouillon']);
    assert.deepEqual(second[1].options.map((o) => o.valeur), [[], ['qualite']]);
  }
});

test('sans API, aucun texte affiché ne cite `test-db`, et « base de données » n’est que dans `sansApi`', () => {
  for (const repose of [false, true]) {
    const textes = appels({ repose, sansApi: true }).flat().map(affiche);
    if (repose) textes.push(formulaire.repose.annonce, formulaire.repose.valeurEnPlace, formulaire.repose.inconnue);
    for (const texte of textes) assert.doesNotMatch(texte, /test-db|base de données/);
  }
  assert.deepEqual(Object.keys(formulaire.sansApi), ['annonce', 'retrait']);
  for (const texte of Object.values(formulaire.sansApi)) assert.match(texte, /base de données/);
});

test('`sansApi.annonce` et `sansApi.retrait` sont, mot pour mot, les textes décidés', () => {
  assert.equal(formulaire.sansApi.annonce, ANNONCE);
  assert.equal(formulaire.sansApi.retrait, RETRAIT);
});

test('l’exemple de « Garder tous les réglages recommandés » parle du brouillon, avec et sans API', () => {
  for (const variante of VARIANTES)
    assert.equal(appels(variante)[0][0].options[0].exemple, 'Par exemple, la CI ne joue aucun job du projet sur un brouillon.');
});

test('avec une API, les questions, leurs options et leur ordre ne changent pas', () => {
  const lus = (repose) => appels({ repose }).map((a) => a.map((q) => [q.id, q.options.map((o) => o.label)]));
  const reglages = [
    ['testDb', ['Si le diff le demande (Recommandé)', 'Sur toute PR']],
    ['apresFusionDevelop', ['Rien si le code est identique (Recommandé)', 'Toute la CI']],
    ['brouillon', ['Rien de plus (Recommandé)', 'qualite', 'qualite et test-db']],
    ['prePush', ['qualite (Recommandé)', 'qualite et test-db']],
  ];
  const premier = ['reglages', ['Garder tous les réglages recommandés', 'Choisir un par un']];
  assert.deepEqual(lus(false), [[premier, ['ci', ['GitHub Actions (Recommandé)', 'CircleCI']]], reglages]);
  assert.deepEqual(lus(true), [[['reglages', ['Garder tous les réglages recommandés', 'Garder les réglages en place', 'Choisir un par un']]], reglages]);
});

/** Une chaîne posée sans API : aucune `apps/api/`, et la clé porte `sansApi`. */
function poseSansApi(ci, reglages, options) {
  const d = pose(ci, reglages, options);
  assert.ok(!existsSync(join(d, 'apps/api')), 'le projet posé n’a pas d’API');
  const contrat = join(d, '.claude/chaine.json');
  const lu = JSON.parse(readFileSync(contrat, 'utf8'));
  writeFileSync(contrat, `${JSON.stringify({ ...lu, ci: { ...lu.ci, sansApi: true } }, null, 2)}\n`);
  return d;
}

for (const ci of ['circleci', 'actions']) {
  test(`sous ${ci}, chaque réponse possible sans API passe check:ci avec \`sansApi\`, sans ADR pour \`testDb\` ni \`prePush\``, () => {
    const posees = appels({ sansApi: true })[1];
    for (const apres of posees[0].options)
      for (const brouillon of posees[1].options) {
        const ecrites = { testDb: 'si-concerne', prePush: 'qualite', apresFusionDevelop: apres.valeur, brouillon: brouillon.valeur };
        const d = poseSansApi(ci, ecrites);
        assert.deepEqual(verifier(d), [], JSON.stringify(ecrites));
        const { ecarts } = JSON.parse(readFileSync(join(d, '.claude/chaine.json'), 'utf8')).ci;
        assert.ok(!('testDb' in ecarts) && !('prePush' in ecarts), JSON.stringify(ecarts));
      }
  });

  test(`sous ${ci}, les valeurs en place réduites à la repose sans API passent check:ci`, () => {
    // `qualite+test-db` avant un push et `qualite` et `test-db` sur un brouillon, réduits à `qualite`.
    const d = poseSansApi(ci, { prePush: 'qualite', brouillon: ['qualite'] });
    assert.deepEqual(verifier(d), []);
    const { ecarts } = JSON.parse(readFileSync(join(d, '.claude/chaine.json'), 'utf8')).ci;
    assert.deepEqual(Object.keys(ecarts), ['brouillon']);
  });
}

test('le gabarit `chaine.json` ne porte pas `sansApi`, et son `$comment` dit qui l’écrit et qui la retire', () => {
  const gabarit = JSON.parse(lire(`${SOCLE}/references/chaine.json`));
  assert.ok(!('sansApi' in gabarit.ci));
  assert.match(gabarit.$comment, /`sansApi`, `true` ou absente[^.]*écrite par la pose ou par la repose[^.]*retirée par l'architecte/);
});

test("l'étape 1 dit le critère, ce qui se retire, les valeurs écrites et l'annonce ; l'étape 2 écrit `sansApi`", () => {
  const etape1 = skill.slice(skill.indexOf('## Étape 1 — les questions'), skill.indexOf('## Étape 2 — poser'));
  const sansApi = ligne(etape1, '**Sans API.**');
  for (const attendu of ['Avant le premier appel', '`apps/api/`', '`test:db`', '`exigeApi`', 'moins de deux options', '`testDb` vaut `si-concerne`', '`prePush` vaut `qualite`', '`sansApi.annonce`', 'ni raison, ni ADR'])
    assert.ok(sansApi.includes(attendu), attendu);
  assert.ok(!etape1.includes(formulaire.sansApi.annonce), "l'étape 1 ne recopie pas le formulaire");
  const point2 = ligne(skill.slice(skill.indexOf('## Étape 2 — poser')), '2. **Le contrat**');
  assert.ok(point2.includes('`"sansApi": true`'), point2);
});

test('la repose sans API retire `test-db` des valeurs en place avant l’affichage, et dit quelles valeurs elle garde', () => {
  const section = reposeCi();
  const sansApi = ligne(section, '- **Sans API**');
  for (const attendu of ['`apps/api/`', 'garde sa valeur en place', 'prend la valeur recommandée si elle est inconnue ou si la personne garde tous les réglages recommandés', '`sansApi.annonce`', '`"sansApi": true`'])
    assert.ok(sansApi.includes(attendu), attendu);
  const retrait = ligne(section, '- **Sans API, avant l\'affichage**');
  for (const attendu of ['retire `test-db` des valeurs en place de `brouillon` et de `prePush`', '`qualite` et `test-db` devient `qualite`', '`ci.ecarts`', '`sansApi.retrait`', 'Rien à retirer'])
    assert.ok(retrait.includes(attendu), attendu);
});

test("à l'arrivée de l'API, la repose entière se joue, compte trois réglages comme inconnus et retire `sansApi`", () => {
  const section = reposeCi();
  assert.match(section.split('\n')[0], /ou quand `apps\/api\/` existe et que `ci\.sansApi` vaut `true`/);
  const arrivee = ligne(section, "- **À l'arrivée de l'API**");
  for (const attendu of ['repose ordinaire entière', '`testDb`, `brouillon` et `prePush` y comptent comme « inconnus »', '« Garder les réglages en place » les pose', 'retire `sansApi`, quelle que soit la réponse'])
    assert.ok(arrivee.includes(attendu), attendu);
});
