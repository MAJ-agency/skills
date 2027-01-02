# Défauts relevés pendant la repose d'un projet au régime 8 (plugin 9.51.0)

Source : la repose du socle d'un projet par le plugin 9.51.0, le 2026-12-15, relecture suspendue. La session de repose a contourné chaque défaut dans le projet, sans affaiblir un contrôle. À la prochaine repose, la copie du plugin écrasera ces contournements : la correction se fait ici.

## Le besoin

Un projet qui repose le socle 9.51.0 sur un dépôt existant obtient des gates et des gardes qui passent du premier coup, sans retouche locale d'une copie du plugin.

## Les défauts

1. **Le gate `tickets` ne trouve pas un test dont le titre est sur la ligne qui suit `test(`.** `etatDuTest` (`skills/chaine/tickets/references/scripts/verify/tickets-regles.mjs`, l. 153) cherche l'appel et le titre sur la même ligne. Le plugin pose lui-même un fichier de cette forme : `skills/chaine/sujet/scripts/environnement-des-bancs.test.mjs`, l. 51-52. Dans le projet, le ticket qui cite ce test (un défaut de l'environnement des bancs) devient rouge. Contournement du projet : le titre remis sur la ligne de `test(`, seule retouche d'une copie du plugin.
2. **La dette `tickets` déclare « éteintes » des entrées qu'elle doit encore couvrir.** Le contrôle 17 (`tickets.mjs`, l. 57 : un test par comportement attendu) n'entre pas dans `ecartsFormatPret` (`tickets-regles.mjs`, l. 414), dont dépend `detteActive` (`tickets.mjs`, l. 305). Les cinq tickets prêts d'avant ce contrôle, gelés sous `tickets` dans la dette, sont aussitôt comptés « éteintes, à retirer par --elaguer » ; `--elaguer` les remettrait rouges. Contournement du projet : ne pas élaguer.
3. **La garde de commandes refuse `[ ! -e "$f" ]` dans une boucle**, avec le motif « hooks git sautés » (`skills/chaine/socle-chaine-de-production/references/agent/regles.mjs`, message l. 2170 sur `main` en 9.53.0). La commande ne touche ni git ni ses hooks. Contournement du projet : la même vérification écrite autrement. **Cause, rejouée le 2027-01-01 en 11.0.2 :** la boucle n'y est pour rien. Toute commande dont le premier mot est `[` est refusée, `[ -f a ]` compris ; `test -f a` et `[[ -f a ]]` passent. `motifExact` (`regles.mjs`, l. 2217) prend un `[` seul pour un motif de nom de fichier, et un motif à la place du programme vaut refus (l. 2763). Un `[` seul n'en est pas un pour bash ; `g[i]t` doit rester refusé.
4. **Le bloc `socle:poses-du-plugin` de `.prettierignore` sort aussi du lint les scripts propres au projet** rangés sous `scripts/verify/` et `scripts/ci/`, à côté des copies du plugin. Le bloc doit ne nommer que les fichiers copiés, jamais un dossier entier où le projet range les siens.
5. **Le gabarit `skills/chaine/tickets/references/gabarits/ticket.issue.md` est en retard sur le régime 8** (l. 11-12) : il dit encore que `Label: contre-revue` est « vérifié » et qu'« aucune garde ne lit `Sensibles:` », alors que la garde de fichiers la lit en régime 8.
6. **À étudier : le pré-contrôle sur un projet pas encore reposé.** Une session qui suit les skills 9.51.0 dans un projet resté au régime 7 joue `pre-controle.sh` (`skills/chaine/fusionner/scripts/pre-controle.sh`), qui charge `revue-exigee.mjs` d'`origin/develop`. L'ancienne copie n'exporte pas `regimeDeLaPr`, et le pré-contrôle sort en 7 (« régime illisible »). Les sessions l'ont lu comme un état connu, mais rien ne le leur dit. Le pré-contrôle devrait reconnaître ce cas et dire « projet au régime 7, socle à reposer ».

## Quand c'est fait

Chaque défaut 1 à 5 a son banc rouge avant la correction et vert après ; le point 6 a sa décision écrite. Le plugin monte sa version, avec sa note dans `NOTES-DE-VERSION.md`, qui dit ce qu'un projet déjà reposé retire de ses contournements.
