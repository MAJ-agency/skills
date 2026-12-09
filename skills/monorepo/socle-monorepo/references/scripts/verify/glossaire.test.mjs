import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { after, test } from 'node:test';
import { environnementDeBanc } from '../docs/environnement-de-banc.mjs';
import { ecartsDuGlossaire, entreesTouchees, lignesJugees, lignesTouchees, marqueurs, MARQUEURS, message, renvois } from './glossaire-regles.mjs';

const GLOSSAIRE = `# Contexte

Ce que le contexte est. Le préambule n'est jamais jugé : RULE_ALL_LIC-2, A-3.

## Règles de tenue

- Une entrée ne porte jamais un énoncé de règle, ni un renvoi (\`ADR_ALL_ARC-4\`, P-9) : la tenue n'est pas jugée.

### Sous-titre de la tenue

- Toujours en ligne.

## Langage

<!-- Format :
**code_name** — terme : doit être tranchant, RULE_ALL_X-1.
-->

**licence** — licence :
Le titre annuel délivré à une personne.
_Éviter_ : carte, permis

**holder** — titulaire :
La personne qui doit être majeure (RULE_ALL_LIC-2).

**season** — saison :
Une période d'activité, d'un an au plus, voir A-12.

| Terme | Nom en code |
| ----- | ----------- |
| **club** | Structure qui refuse un dossier incomplet |
`;

test('frontière : le préambule, la section « Règles de tenue » (sous-titres compris) et les commentaires HTML ne sont pas jugés', () => {
  const jugees = lignesJugees(GLOSSAIRE);
  assert.ok(jugees.every((l) => l.ligne >= 13), 'rien avant « ## Langage »');
  assert.ok(!jugees.some((l) => /code_name/.test(l.texte)), 'le commentaire HTML est retiré');
  assert.deepEqual(jugees[0], { ligne: 13, texte: '## Langage', entree: '§ Langage' });
});

test('écarts : un renvoi et un énoncé de règle, par entrée, avec leur ligne ; une définition seule passe', () => {
  const e = ecartsDuGlossaire(GLOSSAIRE);
  assert.deepEqual(
    e.map(({ ligne, entree, nature, trouves }) => [ligne, entree, nature, trouves.join(',')]),
    [
      [24, 'holder', 'renvoi', 'RULE_ALL_LIC-2'],
      [24, 'holder', 'règle', 'doit'],
      [27, 'season', 'renvoi', 'A-12'],
      [27, 'season', 'règle', 'au plus'],
      [31, 'club', 'règle', 'refuse'],
    ],
  );
  assert.ok(!e.some((x) => x.entree === 'licence'), 'une définition, « Éviter » compris (« permis » est un nom), passe');
});

test('renvois : les types de la nomenclature, A-<n> et P-<n> ; pas un trigramme ni un mot composé', () => {
  assert.deepEqual(renvois('voir SPEC_ALL_SOC-1, ADR_NORD_ARC-3, DOC_ALL_X-2, P-79 et A-1.'), ['SPEC_ALL_SOC-1', 'ADR_NORD_ARC-3', 'DOC_ALL_X-2', 'P-79', 'A-1']);
  assert.deepEqual(renvois('ARC-4, LIC-05, SPA-3, Wi-Fi, type-A-1, AP-2, A-b'), []);
});

test('marqueurs : comparés entiers, sans casse, accents et apostrophe typographique compris ; la liste est fermée', () => {
  assert.deepEqual(marqueurs('Il DOIT être fourni, sauf  si absent ; Par défaut vide.'), ['doit', 'sauf si', 'par défaut']);
  assert.deepEqual(marqueurs('Une demande refusée ; un dossier bloquant ; à condition qu’il paie.'), ['bloquant', 'refusée']);
  assert.deepEqual(marqueurs('Le doigté, les refusniks, toujoursx, déjà, interdits'), ['interdits']);
  assert.deepEqual(marqueurs('Un permis, une adhésion, la date de début.'), []);
  assert.equal(new Set(MARQUEURS).size, MARQUEURS.length, 'aucun marqueur en double');
});

test('fin de ligne CRLF : même lecture ; la dernière ligne sans fin de ligne est jugée', () => {
  const crlf = '# T\r\n\r\n## Langage\r\n\r\n**a** — a :\r\nCe qui doit être.';
  assert.deepEqual(ecartsDuGlossaire(crlf).map((e) => [e.ligne, e.entree, e.nature]), [[6, 'a', 'règle']]);
});

test('message : la ligne, l’entrée, ce qui est trouvé et la correction, en français', () => {
  const [renvoi, regle] = ecartsDuGlossaire(GLOSSAIRE);
  assert.equal(
    message('GLOSSARY.md', regle),
    "GLOSSARY.md:24 — entrée « holder » : énoncé de règle (« doit »). Déplacer l'énoncé dans le fichier de la règle (docs/metier/regles/<ctx>/RULE_<CTX>_<TRI>-<n>.md), le glossaire ne garde que la définition.",
  );
  assert.match(message('GLOSSARY.md', renvoi), /renvoi « RULE_ALL_LIC-2 »\. Retirer le renvoi : le glossaire ne cite ni décision, ni règle, ni ADR, ni spec/);
});

test('lignes touchées par un diff, et les entrées qu’elles touchent', () => {
  const diff = ['diff --git a/GLOSSARY.md b/GLOSSARY.md', '--- a/GLOSSARY.md', '+++ b/GLOSSARY.md', '@@ -23,0 +24,1 @@', '+La personne', '@@ -40 +41,0 @@', '-x'].join('\n');
  const t = lignesTouchees(diff);
  assert.deepEqual([...t.get('GLOSSARY.md')], [24]);
  assert.deepEqual([...entreesTouchees(GLOSSAIRE, t.get('GLOSSARY.md'))], ['holder']);
});

// ── La coquille, sur un dépôt jouet : dette gelée une fois, élaguée, et `--base` qui retire la dette d'une entrée touchée ──
const DOSSIERS = [];
after(() => {
  for (const d of DOSSIERS) rmSync(d, { recursive: true, force: true });
});
const ICI = dirname(new URL(import.meta.url).pathname);
const env = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1', GIT_AUTHOR_NAME: 'banc', GIT_AUTHOR_EMAIL: 'banc@exemple.invalid', GIT_COMMITTER_NAME: 'banc', GIT_COMMITTER_EMAIL: 'banc@exemple.invalid' };
function jouet(glossaire) {
  const racine = mkdtempSync(join(tmpdir(), 'glossaire-'));
  DOSSIERS.push(racine);
  const git = (...a) => execFileSync('git', a, { cwd: racine, env, encoding: 'utf8' });
  git('init', '-q', '-b', 'main');
  mkdirSync(join(racine, 'scripts/verify'), { recursive: true });
  mkdirSync(join(racine, 'scripts/docs'), { recursive: true });
  for (const f of ['glossaire.mjs', 'glossaire-regles.mjs', 'glossaire-dette.json']) writeFileSync(join(racine, 'scripts/verify', f), readFileSync(join(ICI, f)));
  writeFileSync(join(racine, 'scripts/docs/identifiants.mjs'), readFileSync(join(ICI, '../docs/identifiants.mjs')));
  writeFileSync(join(racine, 'GLOSSARY.md'), glossaire);
  git('add', '-A');
  git('commit', '-q', '-m', 'départ');
  return { racine, git };
}
const gate = (racine, ...a) => spawnSync(process.execPath, [join(racine, 'scripts/verify/glossaire.mjs'), ...a], { env: { ...env, PROJET_RACINE: racine }, encoding: 'utf8' });
const lireDette = (racine) => JSON.parse(readFileSync(join(racine, 'scripts/verify/glossaire-dette.json'), 'utf8'));

// Le gabarit du socle dans le plugin ; posé dans un projet, le banc n'a pas le gabarit à côté de lui : un extrait de
// même forme (préambule, « Règles de tenue » qui cite des règles, gabarit d'entrée en commentaire HTML) le remplace.
const GABARIT = join(ICI, '../../racine/GLOSSARY.md');
const EXTRAIT = '# Projet\n\n> Se construit au grilling.\n\n## Règles de tenue\n\n- Jamais un énoncé de règle, jamais un renvoi (`ADR_ALL_ARC-4`, `A-n`, `RULE_…`).\n\n## Langage\n\n<!-- Format :\n**code_name** — terme français :\n-->\n\n_À remplir pendant le grilling._\n';
test('coquille : le gabarit posé par le socle passe le gate', () => {
  const { racine } = jouet(existsSync(GABARIT) ? readFileSync(GABARIT, 'utf8') : EXTRAIT);
  const r = gate(racine);
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /glossaire : OK — 1 glossaire\(s\), 0 entrée\(s\) gelée\(s\)/);
});

test('coquille : écart nommé ; gelé une seule fois ; une entrée gelée touchée par la PR est refusée sous --base ; élaguée une fois corrigée', () => {
  const { racine, git } = jouet(GLOSSAIRE);
  const r1 = gate(racine);
  assert.equal(r1.status, 1);
  assert.match(r1.stderr, /GLOSSARY\.md:24 — entrée « holder » : énoncé de règle \(« doit »\)\. Déplacer l'énoncé dans le fichier de la règle/);
  assert.equal(gate(racine, '--geler').status, 0);
  assert.deepEqual(lireDette(racine).entrees, ['GLOSSARY.md#club', 'GLOSSARY.md#holder', 'GLOSSARY.md#season']);
  assert.equal(gate(racine, '--geler').status, 2, 'la dette ne se gèle qu’une fois');
  assert.equal(gate(racine).status, 0);
  git('add', '-A');
  git('commit', '-q', '-m', 'dette');
  git('switch', '-q', '-c', 'pr');
  // La PR touche l'entrée « season » sans en retirer le renvoi : la dette ne la couvre plus.
  writeFileSync(join(racine, 'GLOSSARY.md'), GLOSSAIRE.replace("Une période d'activité", "Une période d'activité sportive"));
  git('commit', '-q', '-am', 'touche season');
  const r2 = gate(racine, '--base', 'main');
  assert.equal(r2.status, 1);
  assert.match(r2.stderr, /entrée « season » : renvoi « A-12 ».*touchée par la PR : la dette ne la couvre plus/);
  assert.doesNotMatch(r2.stderr, /holder|club/);
  assert.equal(gate(racine).status, 0, 'sans --base, la dette couvre encore l’entrée');
  assert.equal(gate(racine, '--base', 'inconnue').status, 2);
  // La PR corrige « season » : passe, et l'entrée s'éteint.
  writeFileSync(join(racine, 'GLOSSARY.md'), GLOSSAIRE.replace(", d'un an au plus, voir A-12.", '.'));
  git('commit', '-q', '-am', 'corrige season');
  assert.equal(gate(racine, '--base', 'main').status, 0);
  assert.match(gate(racine).stdout, /2 entrée\(s\) gelée\(s\) ; 1 entrée\(s\) éteinte\(s\), à retirer par --elaguer/);
  assert.equal(gate(racine, '--elaguer').status, 0);
  assert.deepEqual(lireDette(racine).entrees, ['GLOSSARY.md#club', 'GLOSSARY.md#holder']);
});
