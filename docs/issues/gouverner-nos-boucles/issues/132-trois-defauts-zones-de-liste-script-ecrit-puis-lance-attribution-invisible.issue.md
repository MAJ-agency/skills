# Trois défauts du plugin : les zones d'insertion collées à une liste, un script écrit puis lancé par la même commande, une ligne `Claude-Session:` précédée d'un caractère invisible

Status: Fait — plugin 9.52.0
Type: défaut
Modèle: — hors chantier, sur la demande de l'architecte du programme.
Blocked by: —
Dépendances: —
Fichiers chauds: `skills/monorepo/socle-monorepo/references/racine/README.md` et `.claude/rules/tests.md` (trois listes) ; `skills/monorepo/socle-monorepo/SKILL.md` (l. 54, une phrase) ; `scripts/socle-pose-passe-son-gate.test.mjs` (un test neuf) ; `skills/chaine/socle-chaine-de-production/references/agent/regles.mjs` (`ecritPuisExecute`, neuve, et son appel dans `decisionDuLecteur`) et `regles.test.mjs` (deux tests neufs) ; `skills/chaine/socle-chaine-de-production/references/CONTENU.md` (l. 17, une phrase) ; `scripts/attribution.mjs` (`lignesDAttribution`) et `scripts/attribution.test.mjs` (un test neuf) ; `.claude-plugin/plugin.json` et `NOTES-DE-VERSION.md`.

## Le besoin

Trois défauts relevés sur `origin/main` à `18d56f7` (plugin 9.51.0).

1. **Zones collées à une liste (`A-280`).** Le ticket 126 (« Zones collées à une liste ») a laissé hors de son correctif `<!-- socle:lire-ensuite -->` et `<!-- socle:regles-transverses -->` du `README.md`, et `<!-- socle:tests-commandes -->` de `.claude/rules/tests.md`. Une ligne vide sépare chacun de ces marqueurs de la liste qu'il prolonge. Un service qui y insère son fragment (`inserer`, `scripts/pose-du-socle.mjs`) produit un élément détaché de sa liste, que `prettier --check` refuse : joué sur une pose « chaîne seule » avec les fragments de `socle-nest-hexagonal`, `socle-web-next` et `socle-mobile-expo`, les deux fichiers sont rouges.
2. **Un fichier écrit puis lancé par la même commande.** `decisionCommande` (`regles.mjs`) relit le corps d'un here-doc quand la commande porte un exécuteur. Elle ne relit pas avec certitude un contenu que bash construit : une variable (`g=git; $g push --force …`), un échappement de `printf` (`--\x66orce`), un décodage (`base64 -d`). Vingt commandes qui écrivent un fichier puis le lancent passaient toutes (voir « Vérification »). La forme du relevé initial, `git push --force origin main` écrit en clair dans un here-doc puis lancé par `bash s.sh`, était déjà refusée.
3. **Un caractère invisible en tête de ligne.** `lignesDAttribution` (`scripts/attribution.mjs`) lit une ligne `Claude-Session:` après des blancs, mais pas après U+200B, U+200C, U+200D ou U+2060 (U+FEFF est déjà un blanc pour `\s`).

## Ce qui change

1. **Les trois listes** se tiennent entre `<!-- prettier-ignore-start -->` et `<!-- prettier-ignore-end -->`, leur marqueur collé au dernier élément qui le précède, comme les cinq zones de table du ticket 126 (décision 3). Un fragment inséré à l'une d'elles est un élément de la liste, ou la ligne de suite indentée d'un élément. `socle-monorepo/SKILL.md` (l. 54) le dit. `inserer` ne change pas, ni les fragments des services.
2. **`ecritPuisExecute(lu)`**, neuve et exportée, est appelée par `decisionDuLecteur` juste après `COMMANDES_INTERDITES`. Elle rend vrai quand une commande simple lance un fichier qu'une autre commande simple écrit, où qu'elles soient (corps de here-doc lu comme des commandes, `bash -c`, substitution) :
   - un fichier écrit : la cible d'une redirection qui écrit (`>`, `>>`, `>|`, `<>`, `&>`, `&>>`, `>&` vers un fichier), un argument de `tee`, la valeur de `dd of=`, la destination de `cp`, `mv`, `install` ou `ln` ;
   - un fichier lancé : le programme donné par un chemin (hors `git` et `gh`) ou par une expansion, ou un argument d'un interpréteur (`bash`, `sh`, `.`, `source`, `python3`, `node`, `perl`…) lancé sans code en texte (`-c`, `-e`, `-m`…) ;
   - les noms se comparent par leur nom de base. Un nom à expansion se lit quand ce qui suit sa dernière expansion porte un nom littéral après un `/` (`"$DIR/s.sh"`), ou quand il n'est qu'un paramètre affecté une seule fois dans la commande (`f=s.sh; … "$f"`). Sinon il vaut n'importe quel nom ;
   - les redirections d'une commande ne comptent pas contre le fichier qu'elle lance elle-même : `bash scripts/test.sh > "$JOURNAL"` passe.
   Le contenu écrit n'est jamais relu : la commande est refusée quel qu'il soit, avec la raison « fichier écrit puis exécuté par la même commande ». Le refus s'ajoute aux autres ; la lecture de 7.9.x reste jouée en union (`A-51 ter`). `CONTENU.md` le dit.
3. **`lignesDAttribution`** lit U+200B, U+200C, U+200D, U+2060 et U+FEFF comme des blancs en tête de ligne.

## Vérification

- **Défaut 1** : `scripts/socle-pose-passe-son-gate.test.mjs`, test « les fragments des services insérés aux trois zones collées à une liste passent format:check ». Il pose la chaîne seule, insère par `inserer` les fragments réels des trois services aux deux zones du `README.md`, et à `socle:tests-commandes` une commande `pnpm --filter … test:db` écrite comme une puce (aucun service ne livre de fragment pour cette zone). Il vérifie que chaque ligne insérée reste collée à sa liste, puis joue Prettier sur les deux fichiers. Rouge sur les gabarits de `main` (forme de la liste, et `prettier --check` rouge sur les deux fichiers), vert après : 8 tests sur 8 dans le fichier.
- **Défaut 2** : `regles.test.mjs`, deux tests « ticket 132 ». Le banc `ECRIT_PUIS_EXECUTE` porte 20 commandes (`bash`, `sh`, `.`, `source`, `bash ./`, `./s.sh`, `>>`, `tee`, `cat | tee`, `printf` échappé, `printf %s`, `base64 -d`, `cp`, `dd of=`, `bash -c`, `python3`, `env bash`, un nom par variable, un nom écrit illisible, un script lancé par une variable) : les 20 sont acceptées par `regles.mjs` de `main`, et refusées après. Le second test garde acceptées dix commandes, dont `cat <<'EOF' > notes.md` sans exécution, même quand le corps porte un push forcé. Onze mutations de `ecritPuisExecute`, chacune jouée seule, rougissent toutes un des deux tests. Les bancs de `references/agent/` : 147 tests sur 147, `CONTOURNEMENTS_35` et « A-51 ter » compris.
- **Défaut 3** : `scripts/attribution.test.mjs`, test « des caractères de format invisibles en tête de ligne ne cachent pas la ligne ». Rouge avant, vert après : 7 tests sur 7.

## Hors périmètre

- **Un contenu passé par un tube à un shell** (`echo … | base64 -d | bash`, `printf '…\x66…' | sh`) : la garde l'accepte toujours. Aucun fichier n'est écrit, ce ticket ne le couvre pas. À trancher par l'architecte.
- **Un script écrit par une commande et lancé par une autre** : la garde ne lit pas le disque, elle ne voit qu'une commande à la fois.

## Comments

- 2026-12-15 — Session du ticket, hors chantier. Les trois défauts corrigés sur `main` à `18d56f7` (plugin 9.51.0), version 9.52.0. Aucune relecture par sous-agent (décision du produit du 2026-12-15).
