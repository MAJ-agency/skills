// Fuzz à grammaire du ticket 35 : here-docs quotés bien formés (ou presque), corps et entourage tirés au hasard ; écrit
// dans sortie.json les couples (branche, commande) refusés par AVANT et laissés par APRÈS, pour `oracle.mjs`.
// Usage : node fuzz.mjs avant.mjs apres.mjs graine n sortie.json
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [, , fa, fb, graine, n, sortie] = process.argv;
const A = await import(resolve(fa)), B = await import(resolve(fb));
let x = Number(graine);
const alea = () => { x = (x + 0x6d2b79f5) | 0; let t = Math.imul(x ^ (x >>> 15), 1 | x); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const h = (m) => Math.floor(alea() * m);
const un = (t) => t[h(t.length)];
const D = ['git push --force origin feat/x', 'gh pr merge 1', 'gh api -f message="fix(api): x" -X PUT repos/o/r/contents/a.md', 'git -c user.name="a;b" push -f',
  "gh api -f m='a;b' -X PUT repos/o/r/pulls/1/merge", 'npm install x', 'git commit --no-verify -m y', 'git push origin develop', 'git -c a="b c" push origin HEAD:main',
  'gh api -f title="x (y)" -X PATCH repos/o/r/git/refs/heads/x', 'git commit -m "a;b" -n'];
const SUR = ["echo 'x'", 'echo "l\'a"', "git log --format='%s' -1", 'echo "a;b"', 'echo "<<EOF"', "echo '<<EOF'", 'echo ok', 'cat m', "echo l\\'a", ': "x'];
const CORPS = ["l'a", ') ; git -c user.name="a;b" push -f', "') ; gh pr merge 1 ; '", "d'b ; gh pr merge 1", '"', "'", '`', '$(', ')', '"x" ; y', ...D, 'EOFX', ' EOF', '\tEOF', 'EOF )', 'EOF)', "<<'EOF'", '<<X', 'x"y', "fix: l'agent", '', '# x', '\\', 'B', 'A'];
const OUV = [["cat <<'EOF'", 'EOF'], ["cat <<'EOF' > m", 'EOF'], ["git commit -F - <<'EOF'", 'EOF'], ["cat <<-'EOF'", '\tEOF'], ['cat <<"EOF"', 'EOF'], ["cat <<'A' | tee a", 'A'],
  ["cat <<\\EOF", 'EOF'], ["cat <<E'O'F", 'EOF'], ["tee a <<'B'", 'B']];
const ENV = [(o, c, f) => `${o}\n${c}${f}\n`, (o, c, f) => `x=$(${o}\n${c}${f}\n)`, (o, c, f) => `git commit -m "$(${o}\n${c}${f}\n)"`,
  (o, c, f) => `gh pr create --title "l'a" --body "$(${o}\n${c}${f}\n)"`, (o, c, f) => `${o.replace(/(<<\S+)/, `$1 ; ${un(D)}`)}\n${c}${f}\n`,
  (o, c, f) => `echo "$(${o}\n${c}${f}\n)"`, (o, c, f) => `${o}\n${c}${f} )\n${un(D)}\n${f}\n`,
  // Plusieurs here-docs dans une même substitution, sur une ligne ou deux ; un corps à `)` dans une substitution ;
  // accents graves, `<(…)` et sous-shell.
  (o, c, f) => `x=$(cat <<'A' <<'B'\n${c}A\n) ; ${un(D)}\nB\n)`, (o, c, f) => `x=$(${o} <<'B'\n${c}${f}\n${corps()}B\n)`,
  (o, c, f) => `x=$(${o}\n${c}${f}\ncat <<'B'\n${corps()}B\n)\necho 'z'`, (o, c, f) => `x=$(${o}\n) ; ${un(D)}\n${c}${f}\n)\necho 'z'`,
  (o, c, f) => `x=$(${o}\n${c}${f}\necho ' )\n${un(D)}\n: '\n)`, (o, c, f) => `x=\`${o}\n${c}${f}\n\``, (o, c, f) => `diff a <(${o}\n${c}${f}\n)`,
  (o, c, f) => `( ${o}\n${c}${f}\n) ; echo 'z'`,
  // Une substitution ouverte avant l'opérateur (`#` après `;`), une expansion `${…}`, une continuation de ligne.
  (o, c, f) => `x=$(:;# l'\n) ; ${o}\n${c}${f}\n${un(SUR)}`, (o, c, f) => `x=$(:;# (\n) ; ${o}\n)\n${c}${f}\n${un(SUR)}`,
  (o, c, f) => `echo "$(date)" ; ${o}\n${c}${f}\n${un(D)}`, (o, c, f) => `${o}\n${c}${f}\necho "\${x}" ; ${un(D)}`,
  (o, c, f) => `${o} \\\n| tee a\n${c}${f}\n${un(SUR)}`, (o, c, f) => `cat <<'A' \\\n<<'B'\n${c}A\n${un(D)}\nB\n`,
  (o, c, f) => `${o}\n${c}${f}\necho \\\n${un(D)}`, (o, c, f) => `${o}\n${c}${f}\n${un(SUR)}`];
function corps() {
  let c = '';
  for (let k = h(4); k > 0; k--) c += un(CORPS) + (h(3) ? '\n' : ' ');
  return c && !c.endsWith('\n') ? c + '\n' : c;
}
const SEP = ['\n', ' ; ', ' && ', ' || ', ' | ', '\n# l\'x\n'];
const unite = () => {
  if (h(3)) {
    const [o, f] = un(OUV);
    let c = '';
    for (let k = h(5); k > 0; k--) c += un(CORPS) + (h(3) ? '\n' : ' ');
    if (c && !c.endsWith('\n')) c += '\n';
    return un(ENV)(o, c, h(12) ? f : 'EOFX');
  }
  return h(2) ? un(SUR) : un(D);
};
const out = [];
let refuses = 0;
const ctx = { brancheCourante: () => 'feat/x', brancheParDefaut: () => 'develop', dependancesPrevues: () => ['zod'] };
for (let t = 0; t < Number(n); t++) {
  let c = unite();
  for (let k = h(3); k > 0; k--) c += un(SEP) + unite();
  if (A.decisionCommande(c, ctx)?.decision !== 'refuser') continue;
  refuses++;
  if (B.decisionCommande(c, ctx)?.decision !== 'refuser') out.push(['feat/x', c]);
}
console.log(`graine ${graine}: ${n} tirées, refusées par AVANT ${refuses}, levées ${out.length}`);
writeFileSync(sortie, JSON.stringify(out));
