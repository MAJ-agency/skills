// Banc du formulaire des réglages de CI (`references/formulaire-ci.json`) et des textes qui le suivent. Banc du plugin,
// jamais posé. La conduite de la session (ordre des appels, lecture de la protection, ADR) se prouve par un essai, pas ici.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { poserLaChaineSeule, RACINE } from '../../../../scripts/pose-du-socle.mjs';
import { ACTIONS, CIRCLECI, verifier } from '../references/scripts/verify/ci.mjs';

const SOCLE = 'skills/chaine/socle-chaine-de-production';
const lire = (f) => readFileSync(join(RACINE, f), 'utf8');
const formulaire = JSON.parse(lire(`${SOCLE}/references/formulaire-ci.json`));
const DEFAUT = JSON.parse(lire(`${SOCLE}/references/chaine.json`)).ci;
const skill = lire(`${SOCLE}/SKILL.md`);
const TEMP = mkdtempSync(join(tmpdir(), 'formulaire-ci-'));
after(() => rmSync(TEMP, { recursive: true, force: true }));

const questions = () => formulaire.appels.flatMap((a) => a.questions);
const REGLAGES = questions().filter((q) => q.reglage);

/** Les appels tels que la session les fait, avec les variantes `repose` et `developSansExigence`. */
function appels({ repose = false, sansExigence = false } = {}) {
  const sans = [...(repose ? formulaire.repose.sans : []), ...(sansExigence ? formulaire.developSansExigence.sans : [])];
  return formulaire.appels.map((a) =>
    a.questions
      .filter((q) => !sans.includes(q.id))
      .map((q) => {
        if (q.id !== 'reglages') return q;
        const options = repose ? formulaire.repose.options.map((o) => (typeof o === 'string' ? q.options.find((x) => x.label === o) : o)) : q.options;
        const annonces = [repose && formulaire.repose.annonce, sansExigence && formulaire.developSansExigence.annonce].filter(Boolean);
        return { ...q, options, question: [...annonces, q.question].join(' ') };
      }),
  );
}

test("chaque appel respecte les bornes de l'outil AskUserQuestion, et chaque option a son effet et son exemple", () => {
  assert.equal(formulaire.appels.length, 2);
  assert.equal(formulaire.appels[1].apres, 'Choisir un par un');
  for (const repose of [false, true])
    for (const sansExigence of [false, true])
      for (const appel of appels({ repose, sansExigence })) {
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

test("la variante d'un develop sans exigence annonce « tout » et la case de chaine-admin.md, sans question sur apresFusionDevelop", () => {
  const [premier, second] = appels({ sansExigence: true });
  assert.ok(!second.some((q) => q.id === 'apresFusionDevelop'));
  assert.match(premier[0].question, /« tout ».*chaine-admin\.md/);
  assert.deepEqual(formulaire.developSansExigence.impose, { apresFusionDevelop: 'tout' });
});

/** Les déclencheurs que donne l'étape 6 du skill, pour chaque CI : `[fichier, avant, après]`. */
function declencheurs() {
  const lus = [...skill.matchAll(/sous (CircleCI|GitHub Actions), dans `([^`]+)`,(?: sous `push:`,)? `([^`]+)` devient `([^`]+)`/g)];
  assert.deepEqual(lus.map((m) => m[1]), ['CircleCI', 'GitHub Actions'], 'les deux CI ont leur déclencheur dans le skill');
  return Object.fromEntries(lus.map(([, ci, fichier, avant, apres]) => [ci === 'CircleCI' ? 'circleci' : 'actions', [fichier, avant, apres]]));
}

/** Une chaîne posée sous `ci`, avec la clé `ci` voulue ; les déclencheurs de `tout` sont ceux du skill, l'ADR est posée ou non. */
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
  if (cle.apresFusionDevelop === 'tout') {
    const [fichier, avant, apres] = declencheurs()[ci];
    assert.equal(fichier, ci === 'circleci' ? CIRCLECI : ACTIONS);
    const texte = readFileSync(join(d, fichier), 'utf8');
    assert.equal(texte.split(avant).length, 2, `${fichier} : « ${avant} » une seule fois`);
    writeFileSync(join(d, fichier), texte.replace(avant, () => apres));
  }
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
    "1. **Chemins sensibles** — les dossiers du code où un diff passe en plus `/security-review` : authentification, droits, chiffrement, paiement, export de données. _(Recommandé : `apps/api/src/infrastructure/**/auth/`, et ce que le projet a déjà nommé.)_ Les gardes de la chaîne (`scripts/agent/**`, `scripts/chaine/**`, `scripts/github/**`, `.husky/**`, `.circleci/**`, `scripts/ci/**`, `.github/workflows/**`, `.github/actions/**`, `scripts/docs/identifiants.mjs`, `.claude/**`) y sont déjà : un diff qui touche un hook, un script de la chaîne ou la CI est relu en régime sensible (le couple `relecture.sensible`, effort élevé dans le gabarit, et `/security-review`), et ne s'écrit qu'avec l'accord du produit (ligne `Sensibles:` du ticket).",
    "2. **Filles par vague** — combien de sessions filles en parallèle par défaut. _(Recommandé : 6.)_",
    "3. **Dossier des migrations** — ce que le hook de fichiers protège. _(Recommandé : `apps/api/src/db/migrations/` pour le socle API ; `apps/api/prisma/migrations/` pour un projet Prisma.)_",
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
