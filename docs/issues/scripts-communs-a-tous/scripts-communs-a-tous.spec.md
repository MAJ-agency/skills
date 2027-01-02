# Les scripts posés servent tout projet, sans copie adaptée

État : demande du responsable du produit du 2026-12-28. Part de `main` (10.8.0).

## Le problème

Un projet a adapté sa copie des scripts de la chaîne. Une repose efface ces adaptations. Celles qui servent à tous entrent dans le plugin ; les autres sont abandonnées.

## Faits établis

Chaque fichier du projet a été comparé à la version du plugin la plus proche, pour séparer ses ajouts de son retard. Les faits rejoués le sont sur `main` à la 10.8.0.

1. **L'attente d'une CI s'arrête à 60 minutes**, durée écrite dans `attendre_ci`. Quand les serveurs de la CI sont occupés, un lot sans aucun contrôle rouge est fermé et ses PR recommencent.
2. **`ENOBUFS` au-delà de 1 Mio.** Sur une liste de `docs/` de 1,28 Mo, `ticket-libre.mjs`, `vagues.mjs` et `archiver-tickets.mjs` s'arrêtent. `next-id-branches.mjs` avale l'erreur et ignore la branche : un numéro déjà pris peut sortir.
3. **`\s` n'est pas une classe POSIX.** `archiver-tickets.mjs` la passe à `git log -G`.
4. **Trois lectures échouent avec les outils de macOS.** `awk` refuse une variable `-v` de plusieurs lignes (rejoué avec `original-awk`, sortie 2). `tar` sort en 0 sur une archive vide (rejoué avec `bsdtar`). Les détenteurs du verrou de la boucle ne se lisent que dans `/proc`.
5. **`pr-ouvertes.mjs` manque dans un projet posé avant lui.** `ticket-libre.mjs` s'arrête alors sur `ERR_MODULE_NOT_FOUND`, et la section de repose du skill `tickets` ne le nomme pas.
6. **Le paquet dans un dossier à part.** L'ordre écrit dans le skill pose le réglage avant le lockfile : entre les deux, `paquet-des-skills.mjs installer` sort en 2. Sans le réglage, les messages donnent la commande de la racine, même quand le dossier existe.
7. **Le bloc `socle:poses-du-plugin` exclut six dossiers entiers.** Le ticket 91 de `gouverner-nos-boucles` (« Ce qui a été trouvé en plus », point 4) l'admettait parce qu'aucun code de projet n'y vivait. Le projet comparé y a 139 fichiers à lui, que ni Prettier ni ESLint ne lisent.
8. **Une attente finie ferme un lot sain.** Dans un projet, sur 80 lots relevés du 2026-12-27 au 2026-12-30, sept ont été fermés à la borne de 60 minutes, leur CI encore en attente.
9. **Un signal ferme aussi le lot.** La trappe de `lot.sh` ferme la PR du lot à tout TERM. La veille admet un passage jusqu'à 80 minutes après son départ et vit 120 minutes, alors qu'un lot peut attendre 60 minutes, plusieurs fois si `develop` bouge. Dans le même relevé, 16 lots ont été fermés par un signal ; cinq l'ont été sans contrôle en échec, après 51 à 102 minutes. Le lien entre ces cinq et la limite de la veille n'est pas prouvé.
10. **La reprise d'un lot ne regarde pas tout son contenu** (10.14.0). Elle vérifie que chaque PR annoncée est dans le lot, pas que le lot ne porte rien d'autre. La liste et le sommet attendu viennent du corps de la PR du lot, que tout compte avec l'écriture sur le dépôt peut modifier. Les contrôles exigés restent exigés.

## Décisions de conception

- **A-1 — La durée de l'attente se règle, dans une borne.** _(Amendée par A-6 et A-7 : ne vaut plus pour un lot.)_ La clé facultative `attenteCi` vaut pour un lot comme pour une PR seule. Sa borne haute vient de la tâche de fond du capitaine, qui vit deux heures. Écarté : attendre tant que des contrôles avancent, car la même limite de deux heures tuerait l'attente en route. Écrit dans `skills/chaine/fusionner/SKILL.md` (« Lots ») et `attente_ci_reglee` de `github.sh`.
- **A-2 — `maxBuffer` va à tout appel git qui liste `docs/`**, et pas aux trois scripts signalés seulement.
- **A-3 — Un banc garde les outils de macOS** par ce qu'ils refusent : une variable `awk` de plusieurs lignes, un `tar` qui accepte une archive vide, l'absence de `/proc`.
- **A-4 — Les bancs qui ont besoin du paquet échouent toujours sans lui.** La décision 19 du ticket 3 de `paquet-des-skills` et `scripts/sautes-admis.mjs` n'admettent aucun saut. Seuls le message et l'ordre du skill changent.
- **A-5 — Le bloc `socle:poses-du-plugin` liste des fichiers.** Amende les décisions 1 et 2 du ticket 91 de `gouverner-nos-boucles` et la décision 4 de `copies-reformatees`. Les données que les scripts posés écrivent dans ces dossiers restent dans le bloc. `--check` refuse une `eslint.config.mjs` qui lit encore le bloc comme une liste de dossiers : elle relirait les scripts posés.
- **A-6 — Un lot n'a pas de borne d'attente** (`P-22`). Une lecture toutes les 30 secondes la première heure, puis toutes les 5 minutes. Écarté : relever la borne, qui ferme encore un lot sain quand la file de la CI est plus longue. Écrit dans le ticket 8.
- **A-7 — Un lot survit à l'arrêt du capitaine.** La limite de deux heures d'une tâche de fond, qui avait fait écarter l'attente sans borne en `A-1`, ne compte plus dès qu'un lancement suivant reprend le lot. Écrit dans le ticket 8.
- **A-8 — L'état d'un lot en attente se lit sur GitHub.** Écarté : un fichier local, perdu quand la machine du capitaine est recyclée ou le capitaine relevé. Écrit dans le ticket 8.
- **A-9 — Pendant l'attente d'un lot, la boucle ne fait rien d'autre**, comme aujourd'hui. Écarté pour ce ticket : traiter les sous-PR des sujets en même temps, qui demande deux worktrees. Écrit ici.
- **A-10 — Le corps de la PR du lot dit quoi chercher, jamais quoi croire.** La reprise recalcule le contenu du lot depuis les PR relues sur GitHub, avant d'exécuter quoi que ce soit. Précise A-8. Écarté : signer le corps, car le capitaine n'a aucun secret à lui. Écrit dans le ticket 9.

## Abandonné, propre à un projet

- Le compte du capitaine lu dans un fichier local quand `gh api user` répond 403 : seul un capitaine lancé par une application GitHub en a besoin, et le plugin n'en propose pas. Dans une session cloud, `gh api user` rend le compte de la personne.
- Le label d'arrêt dans le faux GitHub des bancs, qui sert ce même capitaine.
- Un paragraphe du registre des coûts qui renvoie à une page du projet.

## Hors du périmètre

- Un sujet gelé reste rafraîchi par la boucle, et le gate `tickets` reste strict : voulu.
- `paste -sd ,` sous macOS : PR MAJ-agency/skills#292.

## Tickets

1. [L'attente de la CI se règle](issues/1-attente-de-la-ci-reglable.issue.md)
2. [Une liste de `docs/` de plus de 1 Mio](issues/2-liste-de-docs-au-dela-d-un-mio.issue.md)
3. [La classe d'espaces de `git log -G`](issues/3-classe-posix-dans-git-log.issue.md)
4. [Les outils de macOS](issues/4-outils-de-macos.issue.md)
5. [`pr-ouvertes.mjs` dans la repose](issues/5-pr-ouvertes-dans-la-repose.issue.md)
6. [L'ordre et le message du paquet à part](issues/6-ordre-et-message-du-paquet-a-part.issue.md)
7. [Le bloc des scripts posés liste des fichiers](issues/7-bloc-des-fichiers-poses.issue.md)
8. [Un lot attend sa CI sans borne](issues/8-un-lot-attend-sa-ci-sans-borne.issue.md)
9. [La reprise d'un lot vérifie tout son contenu](issues/9-la-reprise-d-un-lot-verifie-tout-son-contenu.issue.md)
10. [L'avertissement de git sur les greffes](issues/10-avertissement-de-git-sur-les-greffes.issue.md)
11. [Une PR qui a plusieurs bases communes avec `develop` n'entre pas](issues/11-plusieurs-bases-communes-avec-develop.issue.md)
12. [Une PR n'entre que si son diff part de la ligne principale de sa cible](issues/12-la-base-sur-la-ligne-principale.issue.md)
13. [`livrer` à la main sur un sujet qui n'apporte rien](issues/13-livrer-a-la-main-un-sujet-sans-changement.issue.md)
