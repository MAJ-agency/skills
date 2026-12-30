# SPEC_ALL_SOC-1.07 — Poser le pare-feu CI

Status: ready-for-human
Type: task

Les gardes tournent en local (`pnpm check` au `git push`). Le principe est écrit : _aucun invariant critique ne dépend d'un relecteur._ Ce qui reste à faire en CI dépend de `.claude/chaine.json`, le contrat de la chaîne de production :

- **si `.claude/chaine.json` existe**, la CI de la chaîne de production rejoue déjà `pnpm check`. Il reste l'analyse des secrets, qu'aucune CI ni aucun hook de la chaîne ne joue, l'anti-dérive et les gates propres aux invariants ;
- **sinon**, aucune CI ne rejoue les gardes : la liste ci-dessous est à faire en entier.

## À faire

Un workflow qui rejoue, à chaque PR :

- **qualité** — build, lint, typecheck, détection de cycles ;
- **anti-dérive** — régénérer les types de la base et le document OpenAPI, échouer si le diff est non vide ;
- **secrets** — analyse du dépôt, configuration versionnée ;
- **tests** — avec une base de service si une brique en exige une ;
- **les gates déjà posés par les briques** (`pnpm check:gates`), que `pnpm check` joue en local : chaque brique expose le sien, la racine n'a pas à les connaître ; le plus long (un bundle mobile, par exemple) va dans un job séparé.

Puis, **au sprint où leur surface apparaît**, les gates propres aux invariants : isolation des données, concurrence sur une ressource plafonnée, canal sûr de transition d'état, accessibilité. Détail et patrons : `docs/methode/pare-feu-ci.md`.

<!-- ══ TENANT-B ══ -->

Le gate anti-fuite tenant de `ADR_ALL_ARC-2` (posée avec l'API) ne suit pas cette cadence : il est bloquant **dès la première table**, parce que la surface qu'il protège apparaît avec elle. Une migration qui crée une table sans sa politique RLS ne merge pas.
<!-- ══ /TENANT-B ══ -->

## La règle qui rend ça praticable

Un gate devient bloquant **au moment où apparaît la surface qu'il protège**, et cette surface **ne merge pas sans son gate**. Activer les cinq dès le premier jour teste du vide et donne une fausse assurance. Mais **aucun gate n'est jamais abandonné** : un gate désactivé est une dette, pas une simplification.

## Comments
