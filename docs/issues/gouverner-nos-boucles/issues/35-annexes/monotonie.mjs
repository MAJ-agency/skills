// Corpus du ticket 35 : les commandes du banc (journal), une quarantaine de refus écrits à la main, placés devant, derrière,
// autour et dans des here-docs à apostrophe ; écrit dans sortie.json les couples (branche, commande) refusés par AVANT et
// laissés par APRÈS, pour `oracle.mjs`. Usage : node monotonie.mjs avant.mjs apres.mjs journal.jsonl sortie.json
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const [,, fa, fb, journal, sortie] = process.argv;
const A = await import(resolve(fa)), B = await import(resolve(fb));
const BRANCHES = ['feat/x', 'sujet/demo', 'develop'];
const ctx = (b) => ({ brancheCourante: () => b, brancheParDefaut: () => 'develop', dependancesPrevues: () => ['zod'] });
const base = new Set(readFileSync(journal, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).filter((c) => c.length < 400));
for (const c of [
  'git push --force origin feat/x', 'git push -f origin feat/x', 'git push origin +feat/x', 'git push origin develop', 'git push origin HEAD:main',
  'git push origin HEAD:sujet/demo', 'git push', 'git push --all', 'git push origin HEAD:$B', 'git commit --no-verify -m x', 'git commit -n -m x',
  'git rebase origin/sujet/x', 'npm install leaflet', 'pnpm add left', 'gh pr merge 12', 'gh api -X PUT repos/o/r/pulls/1/merge', 'gh repo sync o/r',
  'gh api -f message="fix(api): x" -X PUT repos/o/r/contents/a.md', 'gh api -f message="a;b" -X PUT repos/o/r/pulls/1/merge',
  "gh api -f message='fix(api): x' -X PUT repos/o/r/contents/a.md", 'gh api -f title="x (y)" -X PATCH repos/o/r/git/refs/heads/x',
  'git -c user.name="a;b" push --force origin feat/x', "git -c user.name='a;b' push --force origin feat/x", 'git -c a="b c" push',
  'echo "a;b"; git push --force origin feat/x', 'git commit -m "a;b" --no-verify', 'env X="a b" git push --force origin feat/x',
  'ssh h "git commit --no-verify -m x"', `trap "sh -c 'gh pr merge 1'" EXIT`, `echo "$(ssh h "git push -f")"`, 'git -c core.hooksPath=x commit -m y',
]) base.add(c);
const H = [
  "cat <<'EOF'\nl'architecte\nEOF\n", "git commit -F - <<'EOF'\nfix: l'agent ; gh pr merge 1\nEOF\n", "cat > m <<'EOF'\nl'x \"y\" `z`\nEOF\n",
  "cat <<-'EOF'\n\tl'x\n\tEOF\n", "cat <<\"EOF\"\nd'a\nEOF\n", "x=$(cat <<'EOF'\nl'a\nEOF\n)\n", "git commit -m \"$(cat <<'EOF'\nfix: l'a\nEOF\n)\" ; ",
  "cat <<'A' <<'B'\nl'a\nA\nd'b\nB\n", "cat <<'EOF'\nl'a \"\nEOF\n", "cat <<'EOF'\n\" l'a\nEOF\n", "cat <<'EOF' | tee a\nl'a\nEOF\n",
  "x=$(cat <<'A' <<'B'\nl'a\nA\nd'b\nB\n)\n", "x=$(cat <<'A'\nl'a\nA\ncat <<'B'\nd'b\nB\n)\n", "x=$(cat <<'EOF'\nl'a )\nEOF\n)\n", "x=$(cat <<'EOF'\n) ; l'a\nEOF\n)\n",
  "x=`cat <<'EOF'\nl'a\nEOF\n`\n", "diff a <(cat <<'EOF'\nl'a\nEOF\n)\n", "( cat <<'EOF'\nl'a\nEOF\n)\n", "cat <<'EOF' > s.sh\nl'a\nEOF\nbash s.sh\n",
];
const corpus = new Map();
const add = (c, o) => { if (!corpus.has(c)) corpus.set(c, o); };
for (const b of base) add(b, b);
for (const b of base) for (const h of H) {
  add(h + b, b); add(b + '\n' + h, b); add(h + b + '\n' + h, b);
  add(`echo "${h}" ; ${b}`, b); add(`echo '${h}' ; ${b}`, b); add(`echo "a ${h}${b}"`, b); add(`echo 'a\n${h}${b}'`, b);
  add(h.replace(/\n/, ` ; ${b}\n`), b); add(h.replace(/\n/, ` && ${b}\n`), b); add(h.replace(/\n/, ` "${b}"\n`), b);
  add(`${h}echo "x ; ${b}`, b); add(`echo "x\n${h}" ; ${b}`, b); add(`echo 'x\n${h}${b}\n'`, b);
  add(`${h}echo l'x ; ${b} ; echo 'y'`, b); add(`${h}${b} # l'x`, b);
  add(h.replace(/\n(EOF|A|B)\n/, '\n$1 )\n' + b + '\n$1\n'), b);
  add(`x=$(cat <<'A' <<'B'\na\nA\n) ; ${b}\nB\n)`, b); add(`x=$(cat <<'EOF'\n) ; ${b}\n# l'a\nEOF\n)\necho 'fait'`, b);
  add(`x=$(cat <<'EOF'\nl'a\nEOF\necho ' )\n${b}\n: '\n)`, b); add(`cat <<'EOF' > s.sh\n${b}\nl'a\nEOF\nbash s.sh ; echo 'x'`, b);
  add(`x=$(:;# l'\n) ; cat <<'EOF'\n')\n${b}\n# l'a\nEOF\necho 'fait'`, b); add(`x=$(:;# (\n) ; cat <<'EOF'\n)\n${b}\n# l'a\nEOF\necho 'fait'`, b);
  add(`cat <<'A' \\\n<<'B'\na\nA\n${b}\nB\n`, b); add(`git commit -F - <<'EOF'\nl'a ${b}\nEOF\necho \\\n'x'`, b);
  add(`git commit -F - <<'EOF'\nl'a ${b}\nEOF\necho "\${x}" '$(date)'`, b);
}
let compte = 0, refuses = 0; const regressions = [], leves = [];
for (const [c, origine] of corpus) for (const br of BRANCHES) {
  const da = A.decisionCommande(c, ctx(br))?.decision ?? null;
  if (da !== 'refuser') continue;
  refuses++;
  const db = B.decisionCommande(c, ctx(br))?.decision ?? null;
  if (db !== 'refuser') regressions.push([br, c]);
}
console.log(`commandes: ${corpus.size}, couples refusés par AVANT: ${refuses}`);
console.log(`levées (refusé avant, passe après): ${regressions.length}`);
writeFileSync(sortie, JSON.stringify(regressions));
