# Le renvoi « en retard » ne compte plus dans le plafond du capitaine d'un dépôt sans la chaîne

Status: ready-for-agent
Type: task
Modèle: sonnet — une phrase de procédure à réécrire dans `architecte/references/lancement.md` et les deux bancs qui l'épinglent ; la décision est prise ici.
Blocked by: aucun
Dépendances: aucune nouvelle
Fichiers chauds: `skills/chaine/architecte/references/lancement.md`, `scripts/depot.test.mjs`, `.claude-plugin/plugin.json`, `NOTES-DE-VERSION.md`

Programme : « définitions d'agents », suite du 2026-12-18 (décision `P-2` de la spec). Part de `main`.

## Le besoin

Le capitaine d'un dépôt sans la chaîne renvoie une PR en retard sur la branche par défaut (`mergeable_state` `behind`), et ce renvoi compte dans son plafond de trois renvois. Or chaque fusion met en retard toutes les autres PR ouvertes : une PR saine atteint le plafond sans aucun défaut de sa part, et part au produit. Le 2026-12-18, la PR #333 de `MAJ-agency/skills` y est arrivée ainsi.

La décision 2 du ticket 20 de `capitaine-a-jour-et-teste` (`docs/issues/capitaine-a-jour-et-teste/issues/20-capitaine-sans-chaine-renvoie-une-pr-en-retard.issue.md`) faisait compter ce renvoi. `P-2` la remplace.

Le capitaine de la chaîne complète (`skills/chaine/fusionner/`) n'est pas concerné : il met lui-même les branches à jour, et ne renvoie pas une PR en retard.

## Ce qui est à faire

1. **La procédure.** Dans le bloc « Procédure : » de `skills/chaine/architecte/references/lancement.md`, la phrase du renvoi « en retard » finit par « ce renvoi ne compte pas dans le plafond de trois » au lieu de « ce renvoi compte dans le plafond de trois ». La phrase du plafond (« Trois de tes renvois ou plus sur la PR … ») dit que ce renvoi ne compte pas parmi les trois, et comment le capitaine le reconnaît : son corps commence exactement par `à-fusionner retiré par le capitaine : en retard sur `, comme le renvoi « ordre mal formé » se reconnaît au sien. La forme du commentaire de renvoi ne change pas.
2. **Pas de plafond propre.** Le renvoi « en retard » n'a pas de garde-fou à part, à la différence de l'ordre mal formé : chaque renvoi demande à la session un nouveau push, donc un pas en avant.
3. **Les bancs.** Dans `scripts/depot.test.mjs`, le banc du ticket 20 (« la procédure du capitaine sans la chaîne renvoie une PR en retard … ») exige la nouvelle phrase, et refuse l'ancienne « ce renvoi compte dans le plafond de trois » juste après le renvoi « en retard ». Le banc de la liste des phrases de la procédure exige la phrase qui exclut ce renvoi du plafond. Un banc se réécrit, il ne s'assouplit pas : les phrases du plafond qui restent (contre-relecture, sommet bougé, contrôles rouges) restent exigées.
4. **Les autres textes.** `git grep -n "plafond de trois\|Trois de tes renvois" -- skills` : tout autre texte qui décrit ce plafond pour le capitaine sans la chaîne dit la même chose.
5. **Version et note.** Le plugin prend une version mineure, la suivante de `main` au moment de livrer. `NOTES-DE-VERSION.md` dit qu'un capitaine sans la chaîne déjà lancé garde l'ancienne procédure jusqu'à sa relance.

## Hors périmètre

- La procédure du capitaine de la chaîne complète.
- Les autres renvois et leur place dans le plafond.
- La PR #333 : le produit décide de son sort.

## Comments

- Écart relevé par l'architecte sur la PR #338 : la première version réunissait les renvois « ordre mal formé » et « en retard » dans une seule phrase, ce qui faisait entrer les renvois « en retard » dans le garde-fou de cinq. Corrigé : la phrase de l'ordre mal formé reste celle de `main`, et une phrase à part dit que le renvoi « en retard » ne compte ni parmi les trois ni parmi les cinq. Le banc exige les deux phrases.
