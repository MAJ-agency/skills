# Les défauts de la racine du socle, dans un dépôt sans API

Status: Fait — PR MAJ-agency/skills#412
Type: bug
Modèle: sonnet — des textes de skill, deux tickets gabarits et deux relais de hook, avec leurs bancs.
Blocked by: 13
Dépendances: aucune nouvelle
Fichiers chauds: `skills/monorepo/socle-monorepo/SKILL.md` (étapes 1, 3 et 8), `skills/monorepo/socle-monorepo/references/` (`tickets/1-modeliser-le-domaine.issue.md`, `tickets/7-pare-feu-ci.issue.md`, `husky/post-commit`, `husky/post-checkout`), `scripts/pose-du-socle.mjs`, `scripts/pose-du-socle-textes.test.mjs`, `scripts/socle-pose-passe-son-gate.test.mjs`, `scripts/bancs-lisent.json`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Spec : [`../strategie-de-ci.spec.md`](../strategie-de-ci.spec.md) (A-32). Suite du ticket [13](13-defauts-du-socle-de-la-chaine.issue.md), qui touche les mêmes bancs et rend `/graphify` jouable une fois la chaîne posée.

## Le défaut

Relevé le 2026-12-29 par la même pose que le ticket 13, relu le 2026-12-30 sur la 10.10.0 : chaque défaut y est encore. « Étape n » désigne une étape de `socle-monorepo`.

1. **Trois questions sans recommandation.** L'étape 1 demande de poser chaque question « avec une recommandation ». Les questions 1 à 3 (nom, portée npm, titre et description) n'en ont pas.
2. **Le ticket `1` cite ce que le projet n'a pas.** Sans API ni client, il parle de `packages/contracts`, de « l'écran de chaque client », de `SPEC_ALL_SOC-1.04` et de `SPEC_ALL_SOC-1.05`. Ses branches multi-tenant et rôles citent `ADR_ALL_ARC-2`, que seul `socle-nest-hexagonal` pose ; la branche multi-tenant du ticket `7` aussi.
3. **Le ticket `7` dit qu'aucune CI ne rejoue les gardes**, même quand la chaîne cochée pose cette CI.
4. **Le moment de `/graphify` est ambigu.** L'étape 3 le place « après le dernier commit de l'étape 8 ». Or la chaîne et Anchorpost s'installent pendant l'étape 8 et y ajoutent leurs propres commits.
5. **Deux relais font échouer git.** Husky joue ses hooks sous `sh -e`. Quand le hook de graphify sort en 3, `post-commit` et `post-checkout` sortent aussi en 3 ; `post-merge` et `post-rewrite` sortent en 0.

## Ce qui est à faire

1. **Les recommandations** des questions 1 à 3 : le nom du dossier du dépôt, en kebab-case ; le propriétaire du dépôt GitHub, en minuscules, lu dans `git remote get-url origin`, sinon le nom du projet ; un titre et une phrase que la session propose d'après ce que la personne a dit du projet.
2. **Les tickets `1` et `7`.**
   - Le ticket `1` décrit la première tranche verticale sans supposer un service : un use case réel, de l'entrée à ce que voit l'utilisateur, à travers les briques installées. Il renvoie aux tickets de couche « s'ils existent », sans numéro ni chemin de paquet.
   - Dans la branche `ROLES-B` du ticket `1`, le chemin `packages/contracts/src/roles.ts` s'écrit avec sa condition : ce paquet n'existe que si `api`, `web` ou `mobile` est posé. Sans lui, le catalogue naît avec la première de ces briques.
   - Dans les deux tickets, chaque citation d'`ADR_ALL_ARC-2` dit que cette ADR est posée avec l'API, comme `methode/pare-feu-ci.md` le fait déjà.
3. **Le ticket `7`** garde un seul texte, vrai avant comme après la pose de la chaîne. Il remplace la phrase « aucune CI ne les rejoue », et porte la condition :
   - **si `.claude/chaine.json` existe**, la CI de la chaîne rejoue déjà `pnpm check` ; il reste l'analyse des secrets, qu'aucune CI ni aucun hook de la chaîne ne joue, l'anti-dérive et les gates propres aux invariants ;
   - **sinon**, aucune CI ne rejoue les gardes, et la liste actuelle est à faire en entier.

   Ni marqueur nouveau, ni geste à la pose de la chaîne. Le paragraphe multi-tenant garde ses marqueurs `TENANT-B`.
4. **`/graphify`** se joue une fois, en tout dernier : après les commits de l'étape 8 et ceux de la chaîne et d'Anchorpost, pour celles des deux qui y sont réellement posées. Une brique cochée mais reportée ne le retarde pas, et sa pose plus tard ne le fait pas rejouer. L'étape 3 le dit, et l'étape 8 le rappelle à sa fin. L'étape 3 renvoie à `docs/agents/pieges.md` pour les blocs que la garde refuse, quand la chaîne est posée.
5. **Les relais** `post-commit` et `post-checkout` prennent la forme de `post-merge`, son commentaire sur `sh -e` compris : `[ ! -f "$g" ] || sh "$g" "$@" || true`.
6. **La version** : le correctif suivant de `main`, avec sa note. Un projet déjà posé reprend les deux relais.

## Tests attendus

| Comportement | Preuve |
| --- | --- |
| Chacune des huit questions de l'étape 1 porte une recommandation ; celles des questions 1 à 3 sont les valeurs du point 1 : le dossier du dépôt en kebab-case ; le propriétaire lu dans `git remote get-url origin`, en minuscules, et le nom du projet sans remote ; un titre et une phrase proposés par la session | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| La racine posée sans `api`, une fois sans les rôles et une fois avec : son ticket `1` ne cite ni un écran, ni un ticket absent du dossier, et ne cite `packages/contracts` que dans la phrase des rôles, avec sa condition ; il porte la tranche verticale, de l'entrée à ce que voit l'utilisateur, à travers les briques installées, et le renvoi aux tickets de couche « s'ils existent » | `scripts/socle-pose-passe-son-gate.test.mjs`, le test sur les tickets sans `api`, étendu ; `trancher` et `poserLaRacineSeule` reçoivent la branche des rôles à garder |
| Dans les gabarits des tickets `1` et `7`, chaque ligne ou phrase qui cite `ADR_ALL_ARC-2` dit qu'elle est posée avec l'API | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| Le ticket `7` posé porte les deux cas : avec `.claude/chaine.json`, la CI de la chaîne qui rejoue `pnpm check`, et l'analyse des secrets, l'anti-dérive et les gates propres aux invariants seuls à faire ; sans ce fichier, la liste entière. Il ne reste aucun marqueur, et le texte est le même sur la racine seule et avec la chaîne | `scripts/socle-pose-passe-son-gate.test.mjs`, test neuf, sur `poserLaRacineSeule` et `poserLaChaineSeule` |
| Le gabarit du ticket `7` garde son paragraphe multi-tenant entre `TENANT-B` et `/TENANT-B`, seuls marqueurs du fichier | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| L'étape 3 et la fin de l'étape 8 placent `/graphify` après la chaîne et Anchorpost réellement posées, et après l'étape 8 quand elles sont reportées ; les deux disent qu'il se joue une seule fois, et l'étape 3 qu'une brique posée plus tard ne le fait pas rejouer ; l'étape 3 renvoie à `pieges.md` | même fichier, test neuf |
| Sous `sh -e`, les quatre relais jouent le hook graphify avec ses arguments, et sortent en 0 s'il échoue ou s'il manque | `scripts/socle-pose-passe-son-gate.test.mjs`, le test des relais, étendu à `post-commit` et `post-checkout` |
| La note dit à un projet déjà posé de reprendre les deux relais, `post-commit` et `post-checkout` | `scripts/pose-du-socle-textes.test.mjs`, test neuf |
| La première note est celle de la version de `plugin.json` | `scripts/depot.test.mjs`, ses tests actuels |
| La version monte | sans test : aucun contrôle du dépôt ne la compare à celle de `main` ; lue sur le diff de la PR |
| La conduite d'une session qui suit ces textes | sans test : aucun banc ne joue une session |

## Hors périmètre

- Les documents qui citent `ADR_ALL_ARC-2`, `packages/contracts` ou un numéro de ticket comme exemple de forme (`agents/domain.md`, `methode/nomenclature.md`, `racine/.claude/rules/documentation.md`), et le `README.md`, corrigé par le ticket 12.
- La durée de `check:bancs` : traitée à part.

## Comments

2026-12-30 — Relu seul trois fois avant le code : 5, puis 6 bloquants, tous corrigés ; aucun écart au dernier passage — maj-skills:axe-de-relecture, Sonnet

2026-12-30 — Choix pris en codant, hors de ce que le ticket écrit :

- Dans `scripts/pose-du-socle.mjs`, le second paramètre de `poserLaRacineSeule` devient `{ roles, outils }` : la branche des rôles et les outils de pose s'y passent par leur nom.
- `scripts/bancs-lisent.json` déclare le dossier `references/tickets/` pour `pose-du-socle-textes.test.mjs`, qui le lit désormais.
- La phrase des rôles du ticket `1` dit « Le catalogue des rôles » : le test trouve ainsi le mot « rôles » et la condition dans la même ligne.
