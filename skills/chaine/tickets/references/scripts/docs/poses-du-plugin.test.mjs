// Banc de poses-du-plugin.mjs : le bloc `socle:poses-du-plugin` de `.prettierignore` s'écrit, se met à jour sans rien
// toucher hors de lui, garde les fins de ligne, et ne change plus rien au second passage ; `--check` le juge, avec le
// relevé des scripts posés, `.claude/scripts-poses.json`.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import {
  AIDES_DES_TESTS, ANCIENS_SCRIPTS, BlocMalForme, DEBUT, DONNEES, ecarts, ecrireBloc, empreinte, FICHIERS_POSES, FICHIERS_RETIRES, FIN, JOUER_LES_BANCS, LIGNES,
  lireBloc, RELEVE, SCRIPTS_SUIVIS, TESTS_DU_PLUGIN,
} from './poses-du-plugin.mjs';

const SCRIPT = fileURLToPath(new URL('./poses-du-plugin.mjs', import.meta.url));
const LISTE = LIGNES;
const SANS_RELEVE = `${RELEVE} : absent ; la repose est à moitié faite, la terminer (skill « tickets » du plugin, « Reposer un projet déjà posé »)`;
/** Un relevé qui ne suit rien, pour les tests qui ne jugent que le bloc. */
const releveVide = (d) => {
  mkdirSync(join(d, '.claude'));
  writeFileSync(join(d, RELEVE), JSON.stringify({ plugin: '1.0.0', scripts: {} }));
};

test('ecrireBloc : écrit le bloc dans un fichier absent ou vide, puis ne change plus rien', () => {
  for (const depart of [null, '']) {
    const un = ecrireBloc(depart);
    assert.deepEqual(lireBloc(un), LISTE);
    assert.equal(ecrireBloc(un), un, 'second passage : rien ne change');
    assert.deepEqual(ecarts(un), []);
  }
});

test('ecrireBloc : ajoute le bloc en fin de fichier sans toucher aux lignes du projet, ni aux chemins ajoutés à la main', () => {
  const projet = 'node_modules\ndist\n# ajoutés à la main\nscripts/chaine/sujet.sh\n';
  const un = ecrireBloc(projet);
  assert.ok(un.startsWith(projet), 'le début du fichier est intact');
  assert.deepEqual(lireBloc(un), LISTE);
  assert.ok(un.endsWith(`${FIN}\n`));
  assert.equal(ecrireBloc(un), un);
});

test('ecrireBloc : met à jour la liste d’un bloc périmé, à sa place, et laisse ce qui l’entoure', () => {
  const avant = `a\n${DEBUT}\nscripts/chaine/sujet.sh\nscripts/chaine/ancien.sh\n${FIN}\nb\n`;
  const apres = ecrireBloc(avant);
  assert.equal(apres, `a\n${DEBUT}\n${LIGNES.join('\n')}\n${FIN}\nb\n`);
  assert.deepEqual(ecarts(avant), [
    ...LISTE.filter((d) => d !== 'scripts/chaine/sujet.sh').map((d) => `.prettierignore : ${d} manque au bloc « ${DEBUT} »`),
    `.prettierignore : scripts/chaine/ancien.sh est dans le bloc « ${DEBUT} » sans être posé par le plugin`,
  ]);
});

test('ecrireBloc : un fichier en CRLF reste en CRLF', () => {
  const un = ecrireBloc('node_modules\r\ndist\r\n');
  assert.ok(!/[^\r]\n/.test(un), 'aucune fin de ligne nue');
  assert.deepEqual(lireBloc(un), LISTE);
  assert.equal(ecrireBloc(un), un);
});

test('un bloc mal formé (marqueur seul, en double, inversé) n’est jamais réécrit', () => {
  for (const t of [`${DEBUT}\nx\n`, `${FIN}\n`, `${DEBUT}\n${FIN}\n${DEBUT}\n${FIN}\n`, `${FIN}\n${DEBUT}\n`]) {
    assert.throws(() => ecrireBloc(t), BlocMalForme, JSON.stringify(t));
    assert.throws(() => lireBloc(t), BlocMalForme, JSON.stringify(t));
  }
});

test('la ligne de commande : écrire, --check, et leurs sorties', () => {
  const d = mkdtempSync(join(tmpdir(), 'poses-du-plugin-'));
  try {
    const jouer = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: d, encoding: 'utf8' });
    releveVide(d);
    const absent = jouer('--check');
    assert.equal(absent.status, 1);
    assert.match(absent.stderr, /le bloc « # socle:poses-du-plugin » manque \(pas de fichier\)/);
    assert.match(absent.stderr, /remède : node scripts\/docs\/poses-du-plugin\.mjs/);
    writeFileSync(join(d, '.prettierignore'), 'dist\n');
    assert.deepEqual([jouer().status, readFileSync(join(d, '.prettierignore'), 'utf8').startsWith('dist\n')], [0, true]);
    const premier = readFileSync(join(d, '.prettierignore'), 'utf8');
    const encore = jouer();
    assert.deepEqual([encore.status, encore.stdout], [0, 'poses-du-plugin : bloc déjà à jour\n']);
    assert.equal(readFileSync(join(d, '.prettierignore'), 'utf8'), premier);
    assert.deepEqual([jouer('--check').status, jouer('--check').stdout], [0, 'poses-du-plugin : bloc conforme\nposes-du-plugin : relevé conforme, 0 script(s)\n']);
    writeFileSync(join(d, '.prettierignore'), `${DEBUT}\n`);
    const mal = jouer();
    assert.equal(mal.status, 2);
    assert.match(mal.stderr, /vont par paire/);
    assert.equal(readFileSync(join(d, '.prettierignore'), 'utf8'), `${DEBUT}\n`, 'rien d’écrit');
    assert.equal(jouer('--autre').status, 2);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

test('un bloc aux dossiers entiers est refusé, en disant qu’il exclut les scripts du projet ; l’outil le remplace par la liste des fichiers', () => {
  const vieux = `${DEBUT}\nscripts/agent/\nscripts/docs/\n${FIN}\n`;
  assert.deepEqual(ecarts(vieux), ['.prettierignore : le bloc « # socle:poses-du-plugin » liste des dossiers entiers (scripts/agent/, scripts/docs/), donc aussi les scripts du projet : il liste les fichiers posés']);
  assert.deepEqual(lireBloc(ecrireBloc(vieux)), LISTE);
  const [un, ...reste] = LISTE;
  assert.deepEqual(ecarts(`${DEBUT}\n${reste.join('\n')}\nscripts/docs/a-moi.mjs\n${FIN}\n`), [
    `.prettierignore : ${un} manque au bloc « ${DEBUT} »`,
    `.prettierignore : scripts/docs/a-moi.mjs est dans le bloc « ${DEBUT} » sans être posé par le plugin`,
  ]);
});

test('une eslint.config.mjs qui lit le bloc comme des dossiers est refusée par --check, et dite à l’écriture : elle relirait les fichiers posés', () => {
  const d = mkdtempSync(join(tmpdir(), 'poses-du-plugin-'));
  try {
    const jouer = (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: d, encoding: 'utf8' });
    releveVide(d);
    const config = (lecture) => writeFileSync(join(d, 'eslint.config.mjs'), `// # socle:poses-du-plugin\nconst posesDuPlugin = lignes\n  .map(${lecture});\n`);
    for (const lecture of ['(dossier) => `${dossier.replace(/\\/$/, "")}/**`', "(dossier) => `${dossier.replace(/\\/$/, '')}/**`"]) {
      config(lecture);
      const ecrit = jouer();
      assert.equal(ecrit.status, 0, ecrit.stderr);
      assert.match(ecrit.stderr, /^eslint\.config\.mjs : lit le bloc comme des dossiers/m);
      const r = jouer('--check');
      assert.equal(r.status, 1);
      assert.doesNotMatch(r.stderr, /remède/, 'rejouer l’outil n’y change rien');
      assert.match(r.stderr, /^eslint\.config\.mjs : lit le bloc comme des dossiers, .*\.map\(\(ligne\) => \(ligne\.endsWith\("\/"\) \? `\$\{ligne\}\*\*` : ligne\)\)/m);
    }
    config('(ligne) => (ligne.endsWith("/") ? `${ligne}**` : ligne)');
    assert.equal(jouer('--check').status, 0);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
});

// Le relevé (ticket 2 de `tests-des-scripts-copies`). Le projet jouet porte chaque script suivi, au contenu inventé : le
// contrôle ne connaît que les empreintes. L'écriture par le plugin a son banc, dans le skill `tickets`.
const [UN, DEUX, TROIS] = SCRIPTS_SUIVIS;
const contenu = (script) => `// ${script}\nexport const un = 1;\n`;
const DEMI_TOUR = /ecrire-scripts-poses|réécri|régénér|regénér|recalcul/i;

/** Joue `corps` dans un projet conforme : ses scripts, son relevé, son bloc. `check()` rend `[code, lignes d'erreur]`. */
function avecProjet(corps) {
  const d = mkdtempSync(join(tmpdir(), 'poses-du-plugin-'));
  try {
    const p = {
      d,
      ecrire(f, texte) {
        mkdirSync(dirname(join(d, f)), { recursive: true });
        writeFileSync(join(d, f), texte);
      },
      retirer: (f) => rmSync(join(d, f), { recursive: true, force: true }),
      releve: (change = {}) => ({ plugin: '1.0.0', scripts: Object.fromEntries(SCRIPTS_SUIVIS.map((s) => [s, empreinte(Buffer.from(contenu(s)))])), ...change }),
      ecrireReleve: (r = p.releve()) => p.ecrire(RELEVE, typeof r === 'string' ? r : `${JSON.stringify(r, null, 2)}\n`),
      jouer: (...args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: d, encoding: 'utf8' }),
      check() {
        const r = p.jouer('--check');
        assert.doesNotMatch(r.stderr + r.stdout, DEMI_TOUR, 'aucun message ne propose de réécrire le relevé');
        return [r.status, r.stderr.split('\n').filter(Boolean)];
      },
    };
    for (const s of SCRIPTS_SUIVIS) p.ecrire(s, contenu(s));
    p.ecrireReleve();
    assert.equal(p.jouer().status, 0);
    corps(p);
  } finally {
    rmSync(d, { recursive: true, force: true });
  }
}
/** Le projet est refusé, et une ligne d'erreur contient `attendu`. */
const refuse = (p, attendu, cas = attendu) => {
  const [code, lignes] = p.check();
  assert.equal(code, 1, `${cas} : ${lignes.join('\n')}`);
  assert.ok(lignes.some((l) => l.includes(attendu)), `${cas} : « ${attendu} » dans ${lignes.join('\n')}`);
  return lignes;
};
const accepte = (p, cas) => assert.deepEqual(p.check(), [0, []], cas);

test('le relevé conforme : code 0, les copies en CRLF aussi', () => {
  avecProjet((p) => {
    assert.equal(p.jouer('--check').stdout, `poses-du-plugin : bloc conforme\nposes-du-plugin : relevé conforme, ${SCRIPTS_SUIVIS.length} script(s)\n`);
    accepte(p, 'en LF');
    for (const s of SCRIPTS_SUIVIS) p.ecrire(s, contenu(s).replaceAll('\n', '\r\n'));
    accepte(p, 'en CRLF');
    p.ecrire(RELEVE, readFileSync(join(p.d, RELEVE), 'utf8').replaceAll('\n', '\r\n'));
    accepte(p, 'le relevé en CRLF');
  });
});

test('l’empreinte : le SHA-256 des octets, CRLF ramené à LF, un octet hors UTF-8 et un CR seul comptés', () => {
  assert.equal(empreinte(Buffer.from('abc')), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  assert.equal(empreinte(Buffer.from('a\r\nb\r\n')), empreinte(Buffer.from('a\nb\n')));
  assert.notEqual(empreinte(Buffer.from('a\rb')), empreinte(Buffer.from('a\nb')));
  assert.notEqual(empreinte(Buffer.from([0xe9])), empreinte(Buffer.from([0xe8])));
});

test('un relevé absent est refusé, et rien d’autre n’en est vérifié ; le bloc reste jugé', () => {
  avecProjet((p) => {
    p.retirer(RELEVE);
    p.ecrire(UN, 'changé');
    p.ecrire(FICHIERS_RETIRES[0], 'retiré');
    assert.deepEqual(p.check(), [1, [SANS_RELEVE]], 'bloc conforme');
    p.ecrire('.prettierignore', 'dist\n');
    const [code, lignes] = p.check();
    assert.deepEqual([code, lignes.slice(0, 2)], [1, [`.prettierignore : le bloc « ${DEBUT} » manque`, SANS_RELEVE]]);
    assert.equal(lignes.length, 3, 'puis le remède du bloc');
  });
});

test('un relevé illisible est refusé, ou mal formé : une clé absente, inconnue ou d’un mauvais type', () => {
  avecProjet((p) => {
    const decl = { raison: 'r', tests: [UN] };
    const sans = (cle) => Object.fromEntries(Object.entries(p.releve()).filter(([c]) => c !== cle));
    const cas = [
      ['{', 'illisible'],
      ['', 'illisible'],
      ['[]', 'un objet JSON est attendu'],
      ['null', 'un objet JSON est attendu'],
      [sans('plugin'), '« plugin » manque'],
      [sans('scripts'), '« scripts » manque'],
      [{ adaptes: { [UN]: decl } }, '« plugin » manque'],
      ...[1, '', null].map((plugin) => [p.releve({ plugin }), '« plugin »']),
      ...[[], 'x', null].map((scripts) => [p.releve({ scripts }), '« scripts »']),
      ...[1, 'abc', 'A'.repeat(64)].map((e) => [p.releve({ scripts: { ...p.releve().scripts, [UN]: e } }), `« ${UN} »`]),
      ...[[], 'x', null].map((adaptes) => [p.releve({ adaptes }), '« adaptes »']),
      [p.releve({ adapte: { [UN]: decl } }), 'clé inconnue « adapte »'],
      [p.releve({ adaptes: { [UN]: [] } }), `« ${UN} »`],
      [p.releve({ adaptes: { [UN]: { ...decl, test: [] } } }), 'clé inconnue « test »'],
      [p.releve({ adaptes: { [UN]: { tests: [UN] } } }), '« raison » manque'],
      [p.releve({ adaptes: { [UN]: { raison: 'r' } } }), '« tests » manque'],
      ...[{ raison: 1 }, { tests: UN }, { tests: [1] }, { fichiers: UN }, { fichiers: [null] }].map((c) => [p.releve({ adaptes: { [UN]: { ...decl, ...c } } }), `« ${Object.keys(c)[0]} »`]),
    ];
    for (const [releve, attendu] of cas) {
      p.ecrireReleve(releve);
      const lignes = refuse(p, attendu, JSON.stringify(releve).slice(-120));
      assert.equal(lignes.length, 1, 'le reste n’est pas jugé');
      assert.ok(lignes[0].startsWith(`${RELEVE} : `) && lignes[0].endsWith(' ; remettre la version commitée'), lignes[0]);
    }
    p.retirer(RELEVE);
    mkdirSync(join(p.d, RELEVE));
    refuse(p, `${RELEVE} : illisible`, 'un dossier');
    p.retirer(RELEVE);
    symlinkSync('nulle-part', join(p.d, RELEVE));
    refuse(p, `${RELEVE} : illisible`, 'un lien mort n’est pas un relevé absent');
  });
});

test('une copie qui n’est plus celle du plugin est refusée : changée, reformatée, supprimée, dossier ou lien', () => {
  avecProjet((p) => {
    const remis = () => {
      p.retirer(DEUX);
      p.ecrire(DEUX, contenu(DEUX));
      accepte(p, 'remis');
    };
    for (const texte of [contenu(DEUX).replace('1', '2'), contenu(DEUX).replace(';', ''), '']) {
      p.ecrire(DEUX, texte);
      assert.equal(refuse(p, `${DEUX} : n'est plus le fichier du plugin`).length, 1);
    }
    p.retirer(DEUX);
    assert.equal(refuse(p, `${DEUX} : inscrit dans ${RELEVE}, mais absent`).length, 1);
    mkdirSync(join(p.d, DEUX));
    assert.equal(refuse(p, `${DEUX} : n'est pas un fichier ordinaire`).length, 1);
    remis();
    p.ecrire('ailleurs.mjs', contenu(DEUX));
    p.retirer(DEUX);
    symlinkSync(join(p.d, 'ailleurs.mjs'), join(p.d, DEUX));
    assert.equal(refuse(p, `${DEUX} : n'est pas un fichier ordinaire`, 'un lien vers le même contenu').length, 1);
    remis();
  });
});

test('une repose à moitié est refusée : un script suivi présent hors du relevé, ou un script inconnu dedans', () => {
  avecProjet((p) => {
    const { [UN]: _, ...reste } = p.releve().scripts;
    p.ecrireReleve(p.releve({ scripts: reste }));
    assert.equal(refuse(p, `${UN} : présent, mais hors de ${RELEVE}`).length, 1);
    p.retirer(UN);
    accepte(p, 'ni posé ni inscrit : un projet ne pose pas tous les skills');
    p.ecrireReleve(p.releve({ scripts: { ...reste, 'scripts/docs/a-moi.mjs': empreinte(Buffer.from('')) } }));
    assert.equal(refuse(p, `scripts/docs/a-moi.mjs : inscrit dans ${RELEVE}, mais le plugin ne pose pas ce script`).length, 1);
  });
});

test('un script que le plugin ne pose plus est refusé tant qu’il est là, sauf déclaré', () => {
  avecProjet((p) => {
    for (const s of ANCIENS_SCRIPTS) {
      p.ecrire(s, 'du projet\n');
      assert.equal(refuse(p, `${s} : le plugin ne pose plus ce script`).length, 1);
      p.ecrire('scripts/docs/a-moi.test.mjs', '');
      p.ecrireReleve(p.releve({ adaptes: { [s]: { raison: 'un script du projet', tests: ['scripts/docs/a-moi.test.mjs'] } } }));
      accepte(p, `${s} déclaré`);
      p.retirer(s);
      assert.equal(refuse(p, `${s} : déclaré sous « adaptes », mais le script est absent`).length, 1);
      p.ecrireReleve();
      accepte(p, `${s} retiré`);
    }
  });
});

/** Un script adapté, déclaré avec `tests` et `fichiers`. */
const declare = (p, { tests = ['scripts/docs/a-moi.test.mjs'], fichiers = [], script = DEUX } = {}) => p.releve({ adaptes: { [script]: { raison: 'r', tests, fichiers } } });
const avecAdaptation = (corps) =>
  avecProjet((p) => {
    p.ecrire(DEUX, 'adapté\n');
    p.ecrire('scripts/docs/a-moi.test.mjs', '');
    p.ecrireReleve(declare(p));
    accepte(p, 'l’adaptation déclarée');
    corps(p);
  });
const resteDuPlugin = (c) => `${c} : test ou aide du plugin, que les projets ne gardent plus ; le supprimer, ou le nommer sous « tests » ou « fichiers » de la déclaration d'un script adapté, dans ${RELEVE}`;
const ANCIENS_TESTS = FICHIERS_RETIRES.filter((c) => ![...TESTS_DU_PLUGIN, ...JOUER_LES_BANCS, ...ANCIENS_SCRIPTS].includes(c));

test('un test du plugin resté dans un projet est refusé : test, aide, ancien test, tous nommés', () => {
  avecProjet((p) => {
    const restes = [...TESTS_DU_PLUGIN, ...ANCIENS_TESTS].sort();
    assert.equal(restes.length, 102);
    assert.ok(restes.includes('scripts/docs/depot-jouet.mjs') && restes.includes('scripts/github/develop.test.mjs'));
    for (const c of restes) p.ecrire(c, 'du plugin\n');
    assert.deepEqual(p.check(), [1, restes.map(resteDuPlugin)]);
    for (const c of restes) p.retirer(c);
    mkdirSync(join(p.d, restes[0]));
    assert.deepEqual(p.check(), [1, [resteDuPlugin(restes[0])]], 'un dossier à ce nom');
    p.retirer(restes[0]);
    accepte(p, 'tous retirés');
  });
});

test('une déclaration garde ses tests et ses aides, par leur chemin exact ; leur dossier nommé ne garde rien', () => {
  avecAdaptation((p) => {
    for (const c of ['scripts/docs/vagues.test.mjs', 'scripts/docs/depot-jouet.mjs', 'scripts/github/develop.test.mjs']) {
      p.ecrire(c, 'du plugin, changé ou non\n');
      assert.deepEqual(p.check(), [1, [resteDuPlugin(c)]]);
      p.ecrireReleve(declare(p, { tests: ['scripts/docs/a-moi.test.mjs', c] }));
      accepte(p, `${c} sous tests`);
      p.ecrireReleve(declare(p, { fichiers: [c] }));
      accepte(p, `${c} sous fichiers`);
      for (const autre of [c.slice(0, c.lastIndexOf('/')), `./${c}`, 'scripts']) {
        p.ecrireReleve(declare(p, { fichiers: [autre] }));
        assert.deepEqual(p.check(), [1, [resteDuPlugin(c)]], autre);
      }
      p.retirer(c);
      p.ecrireReleve(declare(p));
    }
  });
});

test('rien ne garde jouer-les-bancs : ses trois fichiers sont refusés, même nommés par une déclaration', () => {
  avecAdaptation((p) => {
    assert.equal(JOUER_LES_BANCS.length, 3);
    for (const c of JOUER_LES_BANCS) {
      p.ecrire(c, '');
      const ligne = `${c} : le plugin ne pose plus ce fichier ; le supprimer, et remplacer check:bancs par check:tests-du-projet (skill « tickets » du plugin, « Reposer un projet déjà posé »)`;
      for (const releve of [declare(p), declare(p, { tests: ['scripts/docs/a-moi.test.mjs', c] }), declare(p, { fichiers: [c] })]) {
        p.ecrireReleve(releve);
        assert.deepEqual(p.check(), [1, [ligne]]);
      }
      p.ecrireReleve(declare(p, { script: c }));
      p.ecrire(DEUX, contenu(DEUX));
      assert.deepEqual(p.check(), [1, [ligne, `${c} : déclaré sous « adaptes », mais le plugin ne pose ni n'a posé ce script : corriger le chemin, ou retirer la déclaration`]]);
      p.ecrire(DEUX, 'adapté\n');
      p.retirer(c);
    }
  });
});

test('une adaptation porte sur un script : un test ou une aide en clé de adaptes ne garde rien', () => {
  avecProjet((p) => {
    p.ecrire('scripts/docs/a-moi.test.mjs', '');
    for (const c of ['scripts/docs/vagues.test.mjs', ...AIDES_DES_TESTS, ANCIENS_TESTS[0]]) {
      p.ecrire(c, 'changé\n');
      p.ecrireReleve(declare(p, { script: c }));
      assert.deepEqual(p.check(), [1, [resteDuPlugin(c), `${c} : déclaré sous « adaptes », mais le plugin ne pose ni n'a posé ce script : corriger le chemin, ou retirer la déclaration`]]);
      p.retirer(c);
    }
  });
});

test('une déclaration nomme un test que la commande joue : un *.test.mjs placé directement dans un dossier posé', () => {
  avecAdaptation((p) => {
    const attendu = `${DEUX} : déclaré sous « adaptes », mais aucun de ses tests n'est un « *.test.mjs » d'un dossier de scripts posés, donc check:tests-du-projet n'en joue aucun`;
    const faux = ['scripts/docs/essai.sh', 'tests/ailleurs.test.mjs', 'scripts/docs/sous/dedans.test.mjs'];
    for (const f of faux) {
      p.ecrire(f, '');
      p.ecrireReleve(declare(p, { tests: [f] }));
      assert.deepEqual(p.check(), [1, [attendu]], f);
    }
    p.ecrireReleve(declare(p, { tests: [...faux, 'scripts/docs/a-moi.test.mjs'] }));
    accepte(p, 'un seul suffit, les autres entrées sont libres');
  });
});

test('ce que le relevé ne couvre pas : un JSON changé ou absent, un script et un test du projet à côté', () => {
  avecProjet((p) => {
    accepte(p, 'tous absents');
    const json = LIGNES.filter((l) => l.endsWith('.json') && !DONNEES.includes(l));
    assert.equal(json.length, 5);
    for (const f of [...json, 'scripts/docs/a-moi.mjs', 'scripts/verify/a-moi.test.mjs']) p.ecrire(f, 'changé');
    accepte(p, 'tous changés');
  });
});

test('une copie adaptée : une déclaration juste passe, chaque déclaration fausse est refusée', () => {
  avecProjet((p) => {
    p.ecrire('scripts/docs/adapte.test.mjs', '');
    p.ecrire('tests/aide/a.json', '{}');
    p.ecrire(DEUX, 'adapté\n');
    const juste = { raison: 'le besoin du projet', tests: ['scripts/docs/adapte.test.mjs'], fichiers: ['tests/aide'] };
    const declarer = (change, script = DEUX) => p.ecrireReleve(p.releve({ adaptes: { [script]: { ...juste, ...change } } }));
    declarer({});
    accepte(p, 'avec fichiers');
    p.ecrireReleve(p.releve({ adaptes: { [DEUX]: { raison: juste.raison, tests: juste.tests } } }));
    accepte(p, 'sans fichiers');
    symlinkSync(tmpdir(), join(p.d, 'sortie'));
    const faux = [
      [{ raison: '' }, 'sa raison est vide'],
      [{ raison: ' \n' }, 'sa raison est vide'],
      [{ tests: [] }, 'elle ne nomme aucun test'],
      [{ tests: ['scripts/docs/absent.test.mjs'] }, '« scripts/docs/absent.test.mjs » (tests) est absent'],
      [{ tests: [...juste.tests, 'tests'] }, "« tests » (tests) n'est pas un fichier"],
      [{ fichiers: ['tests/absent'] }, '« tests/absent » (fichiers) est absent'],
      ...['../ailleurs', '', '.', p.d, 'sortie'].map((c) => [{ fichiers: [c] }, `« ${c} » (fichiers) n'est pas un chemin du projet`]),
      [{ tests: [...juste.tests, '../ailleurs.test.mjs'] }, "« ../ailleurs.test.mjs » (tests) n'est pas un chemin du projet"],
    ];
    for (const [change, attendu] of faux) {
      declarer(change);
      assert.equal(refuse(p, `${DEUX} : déclaré sous « adaptes », mais ${attendu}`).length, 1);
    }
    for (const inconnu of ['scripts/docs/a-moi.mjs', 'scripts/docs/poses-du-plugin.test.mjs', `./${UN}`]) {
      p.ecrire(DEUX, contenu(DEUX));
      declarer({}, inconnu);
      assert.equal(refuse(p, `${inconnu} : déclaré sous « adaptes », mais le plugin ne pose ni n'a posé ce script`).length, 1);
    }
    declarer({});
    assert.equal(refuse(p, `${DEUX} : déclaré sous « adaptes », mais la copie est celle du plugin`).length, 1);
    p.retirer(DEUX);
    assert.equal(refuse(p, `${DEUX} : déclaré sous « adaptes », mais le script est absent`).length, 1);
    p.ecrire('ailleurs.mjs', 'adapté\n');
    symlinkSync(join(p.d, 'ailleurs.mjs'), join(p.d, DEUX));
    assert.equal(refuse(p, `${DEUX} : déclaré sous « adaptes », mais le script n'est pas un fichier ordinaire`).length, 1);
    // Sans empreinte, la reprise d'un original changé n'est pas finie : le script est hors du relevé.
    p.retirer(DEUX);
    p.ecrire(DEUX, 'adapté\n');
    const { [DEUX]: _, ...scripts } = p.releve().scripts;
    p.ecrireReleve(p.releve({ scripts, adaptes: { [DEUX]: juste } }));
    assert.equal(refuse(p, `${DEUX} : présent, mais hors de ${RELEVE}`).length, 1);
  });
});

test('tous les écarts sortent, un par ligne ; un bloc mal formé sort en 2 avant le relevé', () => {
  avecProjet((p) => {
    const [retire] = ANCIENS_SCRIPTS;
    p.ecrire('.prettierignore', ecrireBloc(null).replace(`${UN}\n`, ''));
    p.ecrire(UN, 'changé');
    p.retirer(DEUX);
    p.ecrire(retire, '');
    p.ecrireReleve(p.releve({ adaptes: { [TROIS]: { raison: '', tests: [] } } }));
    const [code, lignes] = p.check();
    assert.equal(code, 1);
    assert.deepEqual(
      lignes.map((l) => l.split(' : ')[0]),
      ['.prettierignore', UN, DEUX, retire, TROIS, TROIS, TROIS, 'remède'],
      lignes.join('\n'),
    );
    p.ecrire('.prettierignore', `${DEBUT}\n`);
    const [mal, sorties] = p.check();
    assert.deepEqual([mal, sorties.length], [2, 1], sorties.join('\n'));
    assert.match(sorties[0], /vont par paire/);
  });
});

test('les messages donnent l’issue et ne nomment pas l’écriture', () => {
  avecProjet((p) => {
    p.ecrire(UN, 'changé');
    assert.deepEqual(p.check(), [1, [`${UN} : n'est plus le fichier du plugin ; le remettre, ou déclarer l'adaptation sous « adaptes » de ${RELEVE}`]]);
  });
  // Tous les messages du script, pas seulement ceux que ces tests font sortir : hors des commentaires, rien ne le nomme.
  const code = readFileSync(SCRIPT, 'utf8').split('\n').filter((l) => !/^\s*(\/\/|\/?\*)/.test(l));
  assert.deepEqual(code.filter((l) => DEMI_TOUR.test(l)), []);
});

// Les scripts suivis avant que les tests quittent les projets (10.16.0).
const SUIVIS_AVANT = [
  'scripts/agent/apres-edition.mjs', 'scripts/agent/demarrage.mjs', 'scripts/agent/entree.mjs', 'scripts/agent/fin-de-tour.mjs',
  'scripts/agent/garde-commandes.mjs', 'scripts/agent/garde-documentation-regles.mjs', 'scripts/agent/garde-documentation.mjs',
  'scripts/agent/garde-fichiers.mjs', 'scripts/agent/garde-github.mjs', 'scripts/agent/regles.mjs', 'scripts/chaine/boucle.sh',
  'scripts/chaine/chemins-sensibles.mjs', 'scripts/chaine/commits-a-relire.mjs', 'scripts/chaine/contexte-ticket.mjs',
  'scripts/chaine/corrections-de-forme.mjs', 'scripts/chaine/decision-relecteur.mjs', 'scripts/chaine/demande.mjs', 'scripts/chaine/diff-revue.sh',
  'scripts/chaine/double-relecture.mjs', 'scripts/chaine/file.sh', 'scripts/chaine/github.sh', 'scripts/chaine/identifiant.mjs',
  'scripts/chaine/integration.mjs', 'scripts/chaine/integration.sh', 'scripts/chaine/lot.sh', 'scripts/chaine/meme-contenu.sh',
  'scripts/chaine/migrations-ordre.mjs', 'scripts/chaine/passer.sh', 'scripts/chaine/pre-controle.sh', 'scripts/chaine/proprietaire.sh',
  'scripts/chaine/refus.sh', 'scripts/chaine/renvoyer.sh', 'scripts/chaine/revue-exigee.mjs', 'scripts/chaine/sujet.sh',
  'scripts/chaine/titre-court.mjs', 'scripts/chaine/veille.sh', 'scripts/chaine/verdict.mjs', 'scripts/ci/comparer-fusion.mjs',
  'scripts/ci/index-a-jour.sh', 'scripts/ci/perimetre.mjs', 'scripts/docs/archiver-tickets.mjs', 'scripts/docs/avancement-regles.mjs',
  'scripts/docs/avancement.mjs', 'scripts/docs/couts-regles.mjs', 'scripts/docs/couts.mjs', 'scripts/docs/identifiants.mjs',
  'scripts/docs/index-fusion.mjs', 'scripts/docs/ligne-sujet.mjs', 'scripts/docs/migrer-couts.mjs', 'scripts/docs/migrer-tickets.mjs',
  'scripts/docs/next-id-branches.mjs', 'scripts/docs/next-id.mjs', 'scripts/docs/paquet-des-skills.mjs', 'scripts/docs/poses-du-plugin.mjs',
  'scripts/docs/pr-ouvertes.mjs', 'scripts/docs/renvois.mjs', 'scripts/docs/ticket-libre.mjs', 'scripts/docs/vagues.mjs', 'scripts/github/develop.sh',
  'scripts/github/pr-titre.mjs', 'scripts/verify/actions-durcie.mjs', 'scripts/verify/anchorpost.mjs', 'scripts/verify/budget-contexte.mjs',
  'scripts/verify/cas-criticite.mjs', 'scripts/verify/ci.mjs', 'scripts/verify/circleci-durcie.mjs', 'scripts/verify/circleci-valider.mjs',
  'scripts/verify/coherence-doc.mjs', 'scripts/verify/coverage-diff-regles.mjs', 'scripts/verify/coverage-diff.mjs',
  'scripts/verify/criteres-diff.mjs', 'scripts/verify/documentation-regles.mjs', 'scripts/verify/documentation-seule.mjs',
  'scripts/verify/documentation.mjs', 'scripts/verify/mutation-regles-synthese.mjs', 'scripts/verify/mutation-regles.mjs',
  'scripts/verify/preuves.mjs', 'scripts/verify/references-agent-regles.mjs', 'scripts/verify/references-agent.mjs',
  'scripts/verify/settings-json-regles.mjs', 'scripts/verify/settings-json.mjs', 'scripts/verify/tests-creux.mjs',
  'scripts/verify/tickets-regles.mjs', 'scripts/verify/tickets.mjs',
];

test('le retrait des tests ne change pas les scripts suivis : les 84 d’avant, et tests-du-projet.mjs', () => {
  assert.equal(SUIVIS_AVANT.length, 84);
  assert.deepEqual(SCRIPTS_SUIVIS, [...SUIVIS_AVANT, 'scripts/verify/tests-du-projet.mjs'].sort());
});

test('les listes : ce qui reste dans le plugin, ce qui est retiré, et le bloc', () => {
  assert.deepEqual([TESTS_DU_PLUGIN.length, FICHIERS_RETIRES.length, ANCIENS_TESTS.length, ANCIENS_SCRIPTS.length], [95, 112, 7, 7]);
  assert.equal(new Set(FICHIERS_RETIRES).size, FICHIERS_RETIRES.length);
  assert.deepEqual(TESTS_DU_PLUGIN.filter((c) => !c.endsWith('.test.mjs')).sort(), [...AIDES_DES_TESTS].sort());
  assert.deepEqual(FICHIERS_RETIRES.filter((c) => SCRIPTS_SUIVIS.includes(c)), [], 'un fichier retiré n’est plus posé');
  const lignes = LIGNES.filter((l) => !DONNEES.includes(l));
  assert.deepEqual(lignes, [...lignes].sort());
  assert.deepEqual(lignes.filter((l) => !l.endsWith('.json')), [...SCRIPTS_SUIVIS, ...TESTS_DU_PLUGIN].sort());
  assert.equal(lignes.filter((l) => l.endsWith('.json')).length, 5, 'les cinq JSON que le projet remplit restent dans le bloc');
});

test('le bloc de .prettierignore garde les cinq JSON de FICHIERS_POSES : Prettier récrirait ceux que le plugin livre', () => {
  const cinq = [
    'scripts/ci/jobs.json', 'scripts/verify/glossaire-dette.json', 'scripts/verify/references-agent-dette.json',
    'scripts/verify/references-agent-integrees.json', 'scripts/verify/tickets-dette.json',
  ];
  assert.deepEqual(Object.entries(FICHIERS_POSES).flatMap(([d, noms]) => noms.filter((n) => n.endsWith('.json')).map((n) => d + n)).sort(), cinq);
  for (const depart of [null, 'dist\n', `${DEBUT}\n${LISTE.filter((l) => !cinq.includes(l)).join('\n')}\n${FIN}\n`]) {
    const bloc = lireBloc(ecrireBloc(depart));
    assert.deepEqual(bloc.filter((l) => cinq.includes(l)), cinq, 'chacun par son chemin, une seule fois');
  }
  const sans = `${DEBUT}\n${LISTE.filter((l) => !cinq.includes(l)).join('\n')}\n${FIN}\n`;
  assert.deepEqual(ecarts(sans), cinq.map((c) => `.prettierignore : ${c} manque au bloc « ${DEBUT} »`));
});
