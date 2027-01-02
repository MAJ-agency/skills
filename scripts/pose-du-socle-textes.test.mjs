// Ticket 11 (A-30) : les textes des skills disent les gestes de la pose que `socle-pose-passe-son-gate.test.mjs` rejoue.
// Un banc à part, joué avec `rapides` : il lit des `SKILL.md`, qu'un banc de pose saute sur un diff de documentation
// seule (`.claude/rules/documentation-seule.md`).
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { appendFileSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { decisionCommande } from '../skills/chaine/socle-chaine-de-production/references/agent/regles.mjs';
import { environnementDeBanc } from '../skills/monorepo/socle-monorepo/references/scripts/docs/environnement-de-banc.mjs';
import { poserLaChaineSeule, RACINE } from './pose-du-socle.mjs';

test('les textes des skills disent les gestes de la pose (ticket 11)', () => {
  const lire = (chemin) => readFileSync(join(RACINE, chemin), 'utf8');
  const etape = (texte, n) => texte.split(/^(?=## )/m).find((s) => s.startsWith(`## Étape ${n} `));
  const monorepo = lire('skills/monorepo/socle-monorepo/SKILL.md');
  const chaine = lire('skills/chaine/socle-chaine-de-production/SKILL.md');
  const attendus = [
    ['étape 7, les deux références', etape(monorepo, 7), /`docs\/couts\/index\.md` dans `\.claude\/rules\/documentation\.md`, et `\.claude\/chaine\.json` dans `\.claude\/rules\/tests\.md`/],
    ['étape 7, leur raison et la chaîne cochée', etape(monorepo, 7), /la chaîne n'étant pas encore posée[\s\S]*même quand \*\*chaîne\*\* est cochée/],
    ['étape 7, git add avant pnpm check', etape(monorepo, 7), /git add -A[^\n]*\npnpm check/],
    ['étape 5, les contrats', etape(monorepo, 5), /dès que `api`, `web` ou `mobile` est choisi \(les services \*\*tests\*\* et \*\*chaîne\*\*, seuls, ne les posent pas\)/],
    ['étape 4, la copie', etape(monorepo, 4), /\[`references\/agents\/\*`\][^\n]* vers `docs\/agents\/`/],
    ['la liste des repères', etape(monorepo, 1), /`\{\{ADR_REGISTRE\}\}` : l'identifiant complet que `next-id\.mjs` a donné à l'ADR du registre/],
    ['étape 3 de la chaîne', etape(chaine, 3), /git add -A[\s\S]*references-agent\.mjs --elaguer`, qui retire les deux entrées/],
    ['anchorpost, la lecture du numéro', lire('skills/chaine/anchorpost/SKILL.md'), /`\{\{ADR_REGISTRE\}\}` vaut l'identifiant du registre, lu dans le nom du fichier `docs\/adr\/ADR_ALL_ARC-<n>-registre-un-fichier-par-regle\.md`/],
    ['anchorpost, le fichier absent', lire('skills/chaine/anchorpost/SKILL.md'), /si le projet n'a pas ce fichier, retirer de l'ADR posée la citation du registre, du point-virgule à la fin de la ligne/],
    ['question 1 sans apps/api/', etape(chaine, 1), /sans `apps\/api\/`, aucun de plus que les gardes de la chaîne/],
    ['question 3 avec apps/api/', etape(chaine, 1), /Avec `apps\/api\/`, une seule valeur est recommandée : `apps\/api\/prisma\/migrations\/` si le projet a `apps\/api\/prisma\/`, sinon `apps\/api\/src\/db\/migrations\/`/],
    ['question 3 sans apps/api/', etape(chaine, 1), /Sans `apps\/api\/` : garder la valeur du gabarit `chaine\.json`, sans effet tant que le dossier n'existe pas/],
  ];
  for (const [nom, texte, motif] of attendus) assert.match(texte, motif, nom);
  assert.doesNotMatch(etape(monorepo, 4), /setup-matt-pocock-skills|GitHub à la place/, 'étape 4 : ni invocation, ni choix de GitHub');
  assert.doesNotMatch(lire('skills/monorepo/socle-monorepo/references/agents/issue-tracker.md'), /setup-matt-pocock-skills|basculer vers `gh`/);
});

test("les textes des skills disent les tickets sans api, les hooks de graphify et les relais (ticket 12)", () => {
  const lire = (chemin) => readFileSync(join(RACINE, chemin), 'utf8');
  const etape = (texte, n) => texte.split(/^(?=## )/m).find((s) => s.startsWith(`## Étape ${n} `));
  const monorepo = lire('skills/monorepo/socle-monorepo/SKILL.md');
  const nest = lire('skills/backend/socle-nest-hexagonal/SKILL.md');
  const note = lire('NOTES-DE-VERSION.md').split(/^(?=## )/m).find((s) => s.startsWith('## 10.8.2 '));
  const attendus = [
    ['étape 6, sans api', etape(monorepo, 6), /\*\*Sans `api`, ne pas copier les tickets `2`, `3` et `8`\*\*/],
    ['étape 4 de nest, l\'API ajoutée plus tard', etape(nest, 4), /`docs\/features\/socle\/all\/issues\/` existe déjà[\s\S]*ceux des tickets `2`, `3` et `8` qui manquent[\s\S]*`skills\/monorepo\/socle-monorepo\/references\/tickets\/`[\s\S]*sauf si une ADR du projet a déjà tranché/],
    ['étape 4 de nest, la pose initiale', etape(nest, 4), /Pendant la pose initiale, `socle-monorepo` seul les copie, à son étape 6/],
    ['étape 3, les quatre hooks', etape(monorepo, 3), /`post-commit`, `post-checkout`, `post-merge` et `post-rewrite`/],
    ['étape 3, le chemin de chaque hook', etape(monorepo, 3), /chaque hook de `\.claude\/settings\.json` qui appelle graphify, `SessionStart` compris/],
    ['étape 3, .gitattributes', etape(monorepo, 3), /`\.gitattributes`[^\n]*se commite telle quelle/],
    ['la note, les deux relais', note ?? '', /déjà posé[^\n]* reprend les deux relais, `post-merge` et `post-rewrite`/],
  ];
  for (const [nom, texte, motif] of attendus) assert.match(texte, motif, nom);
});

// Ticket 13 (A-32, A-33) : les textes du socle de la chaîne.
const CHAINE = 'skills/chaine/socle-chaine-de-production';
const lireDuPlugin = (chemin) => readFileSync(join(RACINE, chemin), 'utf8');
const etapeDeLaChaine = (n) => lireDuPlugin(`${CHAINE}/SKILL.md`).split(/^(?=## )/m).find((s) => s.startsWith(`## Étape ${n} `));
/** Les textes entre accents graves d'une étape, hors des blocs de code. */
const codesDe = (texte) => [...texte.replace(/^```[\s\S]*?^```$/gm, '').matchAll(/`([^`\n]+)`/g)].map((m) => m[1]);
/** Vrai si chaque motif se trouve dans `texte`, après le précédent. */
function dansLOrdre(texte, motifs) {
  let i = 0;
  for (const motif of motifs) {
    const m = motif.exec(texte.slice(i));
    assert.ok(m, `${motif} absent, ou avant le précédent`);
    i += m.index + m[0].length;
  }
}

test("étape 4 de la chaîne : chaque en-tête de commit imposé a 120 caractères au plus", () => {
  const enTetes = codesDe(etapeDeLaChaine(4)).filter((c) => /^[a-z]+(?:\([a-z-]+\))?!?: /.test(c));
  assert.equal(enTetes.length, 2, enTetes.join('\n'));
  for (const e of enTetes) assert.ok(e.length <= 120, `${e.length} caractères : ${e}`);
  assert.ok(enTetes.includes('docs(adr): consigne la chaîne de production, les sujets, la recette, la relecture indépendante et la CI'));
});

test("étape 4 de la chaîne : la branche part d'origin/develop, se pousse, et sa PR s'ouvre en brouillon vers develop, sans push direct", () => {
  const etape = etapeDeLaChaine(4);
  dansLOrdre(etape, [
    /avant le premier commit : `git switch -c chore\/chaine-de-production origin\/develop`/,
    /`chore\(chaine\): pose le socle/,
    /après le dernier commit : `git push -u origin chore\/chaine-de-production`, puis une PR \*\*en brouillon\*\* vers `develop`/,
  ]);
  assert.match(etape, /Jamais de push direct dans `develop`/);
  const commandes = codesDe(etape).filter((c) => /^(?:git|gh) /.test(c));
  assert.deepEqual(commandes.filter((c) => /\bpush\b/.test(c)), ['git push -u origin chore/chaine-de-production']);
  // La garde posée laisse passer ces commandes, depuis la branche de la pose.
  const contexte = { brancheCourante: () => 'chore/chaine-de-production', brancheParDefaut: () => 'develop' };
  for (const c of commandes) assert.equal(decisionCommande(c, contexte), null, c);
  assert.equal(decisionCommande('git push origin HEAD:develop', contexte)?.decision, 'refuser');
});

test("étape 4 de la chaîne : la PR entre sans revue, par les gestes de l'administrateur, jamais par la session", () => {
  const etape = etapeDeLaChaine(4);
  assert.match(etape, /Sa description dit qu'elle entre sans revue/);
  assert.match(etape, /`pr-titre` reste rouge sur cette PR[^.]*ne bloque pas la fusion/);
  dansLOrdre(etape, [/L'administrateur du dépôt, dans cet ordre/, /sort la PR du brouillon/, /attend que les contrôles exigés soient verts sur ce sommet/, /la fusionne/]);
  assert.match(etape, /Un vert obtenu sur un brouillon ne suffit pas/);
  assert.match(etape, /La session ne sort pas la PR du brouillon et ne la fusionne pas/);
});

test('étape 3 de la chaîne : les hooks se nomment, sans aucun compte', () => {
  const etape = etapeDeLaChaine(3);
  const fragment = JSON.parse(lireDuPlugin(`${CHAINE}/references/settings-hooks.json`)).hooks;
  const scripts = Object.values(fragment).flat().flatMap((g) => g.hooks).map((h) => /scripts\/agent\/([a-z-]+)\.mjs/.exec(h.command)[1]);
  assert.ok(scripts.length >= 6, scripts.join(', '));
  const phrase = etape.split('\n').find((l) => l.startsWith('`pnpm check:settings` est vert'));
  assert.ok(phrase, 'la phrase des hooks');
  for (const nom of [...scripts, 'garde-documentation']) assert.ok(phrase.includes(`\`${nom}\``), `${nom} non nommé`);
  assert.match(phrase, /ceux de graphify/);
  assert.doesNotMatch(etape, /\b(?:\d+|un|deux|trois|quatre|cinq|six|sept|huit|neuf|dix) (?:hooks|graphify|agent)\b/i);
});

test("étape 3 de la chaîne : la recherche des repères ne rend rien sur la chaîne posée, et trouve un repère oublié", () => {
  const recherche = /^git grep .*$/m.exec(etapeDeLaChaine(3))?.[0];
  assert.ok(recherche, "la commande de recherche dans l'étape 3");
  const projet = mkdtempSync(join(tmpdir(), 'socle-textes-reperes-'));
  try {
    poserLaChaineSeule(projet);
    const env = { ...environnementDeBanc(), GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };
    const chercher = () => {
      execFileSync('git', ['add', '-A'], { cwd: projet, env });
      const r = spawnSync('bash', ['-c', recherche], { cwd: projet, env, encoding: 'utf8' });
      return [r.status, r.stdout, r.stderr];
    };
    execFileSync('git', ['init', '-q'], { cwd: projet, env });
    assert.deepEqual(chercher(), [1, '', ''], 'git grep sort en 1 quand il ne trouve rien');
    appendFileSync(join(projet, 'docs/agents/chaine-admin.md'), '{{PROJET}}\n');
    const [status, trouve] = chercher();
    assert.equal(status, 0);
    assert.match(trouve, /^docs\/agents\/chaine-admin\.md:\d+:\{\{PROJET\}\}\n$/);
  } finally {
    rmSync(projet, { recursive: true, force: true });
  }
});

test("le Relecteur ne se demande qu'à `active`, le gabarit vaut sa clé, et chaque CI dit qu'elle est seule", () => {
  const contrat = JSON.parse(lireDuPlugin(`${CHAINE}/references/chaine.json`));
  const { mode } = contrat.relecture;
  assert.match(etapeDeLaChaine(3), /Si `relecture\.mode` vaut `active`, et seulement alors, dire [^.]* qu'un Relecteur doit tourner/);
  const point2 = etapeDeLaChaine(2).split('\n').find((l) => l.startsWith('2. **Le contrat**'));
  assert.ok(point2.includes(`**\`${mode}\`, la valeur du gabarit**`), "étape 2 : la valeur du gabarit");
  dansLOrdre(point2, [/\*\*`suspendue`, la valeur du gabarit\*\* : ni Relecteur ni session de relecture/, /\*\*`active`, la valeur lue quand la sous-clé manque\*\* : toute PR/]);
  assert.equal(point2.split('ni Relecteur ni session de relecture').length, 2, 'une seule fois, à `suspendue`');
  assert.ok(contrat.$comment.includes(`\`${mode}\` (la valeur du gabarit) ou \`active\` (la valeur lue sans la sous-clé`), '$comment');
  assert.doesNotMatch(contrat.$comment, /`active` \(le gabarit/);
  for (const [f, autre] of [['ci/ci.yml', 'CircleCI'], ['circleci/config.yml', 'GitHub Actions']]) {
    const enTete = /^(?:#.*\n)+/.exec(lireDuPlugin(`${CHAINE}/references/${f}`))[0].replace(/\n# ?/g, ' ');
    assert.ok(enTete.includes(`Le dépôt ne porte que cette CI : l'entrée \`changer-de-ci\` du skill la remplace par l'autre, ${autre}.`), f);
    assert.doesNotMatch(enTete, /Posée avec|une seule des deux/, f);
  }
});

test('pieges.md donne la commande qui remplace deux blocs du skill graphify, et la garde la laisse passer', () => {
  const commande = /deux blocs du skill `graphify`[\s\S]*?```bash\n([\s\S]*?)\n *```/.exec(lireDuPlugin(`${CHAINE}/references/docs-agents/pieges.md`))?.[1].trim();
  assert.match(commande ?? '', /^mkdir -p graphify-out && uv tool run --from graphifyy python -c "[^\n]*\.graphify_python[^\n]*\.graphify_root[^\n]*"$/);
  assert.equal(decisionCommande(commande, { brancheCourante: () => 'feat/x' }), null);
});

test('la note 10.10.1 nomme les fichiers qu\'un projet déjà posé reprend', () => {
  const note = lireDuPlugin('NOTES-DE-VERSION.md').split(/^(?=## )/m).find((s) => s.startsWith('## 10.10.1 ')) ?? '';
  const reprise = note.slice(note.indexOf("### Ce qu'un projet fait"));
  assert.match(reprise, /Un projet déjà posé reprend/);
  for (const f of ['.circleci/config.yml', '.github/workflows/ci.yml', 'pr-titre.yml', 'mutation.yml', 'scripts/agent/regles.mjs', 'docs/agents/pieges.md', 'contexte-ticket.test.mjs', 'tickets-gate.test.mjs', 'tickets.test.mjs'])
    assert.ok(reprise.includes(f), f);
});

test('socle-nest-hexagonal signale la repose des réglages de CI quand la clé porte `sansApi`, sans poser les questions', () => {
  const l = lireDuPlugin('skills/backend/socle-nest-hexagonal/SKILL.md').split('\n').find((x) => x.includes('`sansApi`')) ?? '';
  for (const attendu of ['Si la chaîne est posée', '`ci`', '`.claude/chaine.json`', '« La repose des réglages de CI »', 'ne pose pas les questions lui-même'])
    assert.ok(l.includes(attendu), attendu);
});

test('la note 10.13.0 nomme `scripts/verify/ci.mjs`, qu\'un projet déjà posé reprend', () => {
  const note = lireDuPlugin('NOTES-DE-VERSION.md').split(/^(?=## )/m).find((s) => s.startsWith('## 10.13.0 ')) ?? '';
  const reprise = note.slice(note.indexOf("### Ce qu'un projet fait"));
  assert.match(reprise, /Un projet déjà posé reprend `scripts\/verify\/ci\.mjs`/);
});

// Ticket 14 (A-32) : les textes de la racine, pour un dépôt sans API.
const MONOREPO = 'skills/monorepo/socle-monorepo';
const etapeDuMonorepo = (n) => lireDuPlugin(`${MONOREPO}/SKILL.md`).split(/^(?=## )/m).find((s) => s.startsWith(`## Étape ${n} `));
const gabarit = (nom) => lireDuPlugin(`${MONOREPO}/references/tickets/${nom}.issue.md`);

test("étape 1 : chacune des huit questions porte une recommandation", () => {
  const questions = etapeDuMonorepo(1).split(/^(?=\d\. )/m).filter((q) => /^\d\. /.test(q));
  assert.deepEqual(questions.map((q) => q.slice(0, 2)), ['1.', '2.', '3.', '4.', '5.', '6.', '7.', '8.']);
  for (const q of questions) assert.match(q, /Recommandé/, q);
  assert.match(questions[0], /Recommandé : le nom du dossier du dépôt, en kebab-case\./);
  assert.match(questions[1], /Recommandé : le propriétaire du dépôt GitHub, en minuscules, lu dans `git remote get-url origin` ; sans remote, le nom du projet\./);
  assert.match(questions[2], /Recommandé : un titre et une phrase que la session propose d'après ce que la personne a dit du projet\./);
});

test("tickets 1 et 7 : chaque ligne qui cite ADR_ALL_ARC-2 dit qu'elle est posée avec l'API", () => {
  for (const nom of ['1-modeliser-le-domaine', '7-pare-feu-ci']) {
    const lignes = gabarit(nom).split('\n').filter((l) => l.includes('ADR_ALL_ARC-2'));
    assert.ok(lignes.length > 0, nom);
    for (const l of lignes) assert.match(l, /`ADR_ALL_ARC-2` \(posée avec l'API\)/, `${nom} : ${l}`);
  }
});

test('ticket 7 : le paragraphe multi-tenant reste entre ses marqueurs, seuls marqueurs du fichier', () => {
  const texte = gabarit('7-pare-feu-ci');
  assert.deepEqual(texte.match(/<!-- ══ [^ ]+ ══ -->/g), ['<!-- ══ TENANT-B ══ -->', '<!-- ══ /TENANT-B ══ -->']);
  assert.match(texte, /<!-- ══ TENANT-B ══ -->\n\nLe gate anti-fuite tenant[\s\S]*?\n<!-- ══ \/TENANT-B ══ -->/);
});

test('/graphify se joue une fois, après les briques réellement posées (étapes 3 et 8)', () => {
  const trois = etapeDuMonorepo(3);
  const fin = etapeDuMonorepo(8).split('\n\n').find((p) => p.startsWith('**`/graphify` en tout dernier.**')) ?? '';
  assert.ok(etapeDuMonorepo(8).trimEnd().endsWith(fin) && fin, "le rappel à la fin de l'étape 8");
  for (const texte of [trois, fin]) {
    assert.match(texte, /après les commits de l'étape 8, puis ceux de la chaîne et d'Anchorpost, pour celles des deux qui sont réellement posées/);
    assert.match(texte, /Une brique cochée mais reportée ne le retarde pas/);
    assert.match(texte, /une seule fois/);
  }
  assert.match(trois, /sa pose plus tard ne le fait pas rejouer/);
  assert.match(trois, /la chaîne est posée[^\n]*`docs\/agents\/pieges\.md`/);
  assert.doesNotMatch(trois, /Après le dernier commit de l'étape 8/);
});

test('la note 10.11.1 dit à un projet déjà posé de reprendre les deux relais', () => {
  const note = lireDuPlugin('NOTES-DE-VERSION.md').split(/^(?=## )/m).find((s) => s.startsWith('## 10.11.1 ')) ?? '';
  assert.match(note.slice(note.indexOf("### Ce qu'un projet fait")), /Un projet déjà posé reprend les deux relais, `\.husky\/post-commit` et `\.husky\/post-checkout`/);
});

// Ticket 2 de `pose-du-socle` : un fragment que la table du `SKILL.md` ne nomme pas ne serait jamais inséré. Ce test est
// ici, et non avec les autres du ticket : il lit un `SKILL.md`.
test('chaque fragment du service Nest est dans la table de son SKILL.md', () => {
  const service = join(RACINE, 'skills/backend/socle-nest-hexagonal');
  const table = new Map(
    [...readFileSync(join(service, 'SKILL.md'), 'utf8').matchAll(/^\| `references\/fragments\/([^`]+)` *\| `([^`]+)` *\| (.+?) *\|$/gm)].map(
      (m) => [m[1], [m[2], m[3]]],
    ),
  );
  assert.deepEqual([...table.keys()].sort(), readdirSync(join(service, 'references/fragments')).sort());
  assert.deepEqual(table.get('tests-types.md'), ['.claude/rules/tests.md', '`<!-- socle:tests -->`']);
  assert.deepEqual(table.get('tests-commandes.md'), ['.claude/rules/tests.md', '`<!-- socle:tests-commandes -->`']);
});
