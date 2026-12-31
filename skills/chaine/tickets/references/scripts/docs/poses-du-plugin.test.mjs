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
  AIDES_DES_TESTS, BlocMalForme, DEBUT, DONNEES, ecarts, ecrireBloc, empreinte, FICHIERS_RETIRES, FIN, LIGNES, lireBloc, RELEVE, SCRIPTS_SUIVIS,
  scriptsSuivis,
} from './poses-du-plugin.mjs';

const SCRIPT = fileURLToPath(new URL('./poses-du-plugin.mjs', import.meta.url));
const LISTE = LIGNES;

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
    assert.deepEqual([jouer('--check').status, jouer('--check').stdout], [0, 'poses-du-plugin : bloc conforme\n']);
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

test('un relevé absent avertit : le code reste celui du bloc, et rien d’autre n’est vérifié', () => {
  avecProjet((p) => {
    p.retirer(RELEVE);
    p.ecrire(UN, 'changé');
    p.ecrire(FICHIERS_RETIRES[0], 'retiré');
    const averti = `avertissement : ${RELEVE} est absent, le contenu des scripts posés n'est pas vérifié ; le plugin l'écrit à la prochaine repose`;
    assert.deepEqual(p.check(), [0, [averti]]);
    p.ecrire('.prettierignore', 'dist\n');
    const [code, lignes] = p.check();
    assert.deepEqual([code, lignes[0], lignes[1]], [1, averti, `.prettierignore : le bloc « ${DEBUT} » manque`]);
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
    for (const s of FICHIERS_RETIRES) {
      p.ecrire(s, 'du projet\n');
      assert.equal(refuse(p, `${s} : le plugin ne pose plus ce script`).length, 1);
      p.ecrire('tests/a-moi.test.mjs', '');
      p.ecrireReleve(p.releve({ adaptes: { [s]: { raison: 'un script du projet', tests: ['tests/a-moi.test.mjs'] } } }));
      accepte(p, `${s} déclaré`);
      p.retirer(s);
      assert.equal(refuse(p, `${s} : déclaré sous « adaptes », mais le script est absent`).length, 1);
      p.ecrireReleve();
      accepte(p, `${s} retiré`);
    }
  });
});

test('ce que le relevé ne couvre pas : un test, une aide ou un JSON changé ou absent, un script du projet à côté', () => {
  avecProjet((p) => {
    accepte(p, 'tous absents');
    const hors = LIGNES.filter((l) => !DONNEES.includes(l) && !SCRIPTS_SUIVIS.includes(l));
    for (const f of [...hors, 'scripts/docs/a-moi.mjs', 'scripts/verify/a-moi.test.mjs']) p.ecrire(f, 'changé');
    accepte(p, 'tous changés');
  });
});

test('une copie adaptée : une déclaration juste passe, chaque déclaration fausse est refusée', () => {
  avecProjet((p) => {
    p.ecrire('tests/adapte.test.mjs', '');
    p.ecrire('tests/aide/a.json', '{}');
    p.ecrire(DEUX, 'adapté\n');
    const juste = { raison: 'le besoin du projet', tests: ['tests/adapte.test.mjs'], fichiers: ['tests/aide'] };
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
      [{ tests: ['tests/absent.test.mjs'] }, '« tests/absent.test.mjs » (tests) est absent'],
      [{ tests: ['tests'] }, "« tests » (tests) n'est pas un fichier"],
      [{ fichiers: ['tests/absent'] }, '« tests/absent » (fichiers) est absent'],
      ...['../ailleurs', '', '.', p.d, 'sortie'].map((c) => [{ fichiers: [c] }, `« ${c} » (fichiers) n'est pas un chemin du projet`]),
      [{ tests: ['../ailleurs.test.mjs'] }, "« ../ailleurs.test.mjs » (tests) n'est pas un chemin du projet"],
    ];
    for (const [change, attendu] of faux) {
      declarer(change);
      assert.equal(refuse(p, `${DEUX} : déclaré sous « adaptes », mais ${attendu}`).length, 1);
    }
    for (const inconnu of ['scripts/docs/a-moi.mjs', 'scripts/docs/poses-du-plugin.test.mjs', AIDES_DES_TESTS[0], `./${UN}`]) {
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
    const [retire] = FICHIERS_RETIRES;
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

test('le retrait des tests ne change pas les scripts suivis', () => {
  const poses = LIGNES.filter((l) => !DONNEES.includes(l));
  assert.equal(SCRIPTS_SUIVIS.length, 84);
  assert.equal(new Set(AIDES_DES_TESTS).size, 6);
  assert.deepEqual(AIDES_DES_TESTS.filter((a) => !poses.includes(a)), [], 'chaque aide est posée');
  assert.deepEqual(scriptsSuivis(poses.filter((f) => !f.endsWith('.test.mjs') && !AIDES_DES_TESTS.includes(f))), SCRIPTS_SUIVIS);
  assert.deepEqual(SCRIPTS_SUIVIS, [...SCRIPTS_SUIVIS].sort());
  assert.deepEqual(FICHIERS_RETIRES.filter((f) => poses.includes(f)), [], 'un script retiré n’est plus posé');
});
