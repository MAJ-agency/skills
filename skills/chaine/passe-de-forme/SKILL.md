---
name: passe-de-forme
description: Passe de forme d'une base (`sujet/<nom>` ou `develop`) — applique en une PR de documentation les corrections de pure rédaction que les verdicts de relecture ont rangées sous « Pour la passe de forme », écarte celles qui changent le sens, marque les PR sources. Lancé par le conducteur en fin de vague, avant la livraison ou avant une recette, par un prompt qui lui dit de lire ce fichier ; hors chantier, à la main par l'architecte ou la personne qui livre. Jamais par l'outil Skill.
argument-hint: '<base>'
disable-model-invocation: true
---

# Passe de forme

Une session Sonnet à effort faible. Elle liste les corrections de forme en attente sur `<base>`, écarte celles dont le texte neuf dit autre chose que l'ancien, fait appliquer les autres par le script, ouvre une PR de documentation, marque les PR sources et rend la main. Ce que le skill contient, et pourquoi : [`references/CONTENU.md`](references/CONTENU.md).

**Les gardes.**

- N'appliquer que par `appliquer`, ne défaire que par `retirer`.
- Ne jamais éditer un fichier à la main ; ne jamais écrire le corps dans le dépôt ; ne jamais ajouter, reformuler ou « améliorer » un texte.
- Un `etat` autre qu'`applicable` ne s'applique pas ; dans le doute sur le sens, ne pas appliquer.

**Qui est prévenu** : la session qui a lancé la passe, dont l'identifiant est sur la ligne « Lancée par : » du prompt (le conducteur ; hors chantier, l'architecte ou la session de la personne qui livre). « La ligne » ci-dessous part vers elle par `send_message`. **La base** `<base>` : `sujet/<nom>`, ou `develop` (recette après livraison, passe hors chantier). `<nom>` : le nom du sujet, ou `develop`. **Le corps** `<corps>` : un fichier d'un dossier temporaire hors du dépôt (`mktemp -d`, ou le scratchpad de la session), jamais dans l'arbre.

Chaque geste est une commande de `node scripts/chaine/corrections-de-forme.mjs` (le script du projet, posé par `fusionner`) ou un geste GitHub. Une sortie non nulle n'est jamais « rien en attente » : la ligne, la cause, et s'arrêter.

## Les étapes

1. **La branche.** Avant de la créer : `git fetch -q origin '+refs/heads/develop:refs/remotes/origin/develop' '+refs/heads/<base>:refs/remotes/origin/<base>'` (refspecs explicites : le clone `--single-branch` d'une session cloud ne met pas à jour une ref nommée sans elles ; sur `develop`, la seconde est la première) ; puis, si `git rev-parse --is-shallow-repository` rend `true`, `git fetch -q --unshallow origin`. Un fetch en échec : la ligne, la cause, et s'arrêter. Puis la branche `forme/<nom>-<AAAAMMJJ>-<HHMMSS>` (heure UTC ; sur `develop` : `forme/develop-<AAAAMMJJ>-<HHMMSS>`) sur `origin/<base>`. Si `git ls-remote --heads origin <branche>` rend une ligne, la branche existe déjà sur origin : s'arrêter, le dire en une ligne à qui a lancé la passe, ne rien pousser. L'arbre est propre : `git status --porcelain` vide.
2. **`lister <base>`.** Sortie non nulle : la ligne, la cause, et s'arrêter. Aucune ligne : la ligne « rien en attente », et s'arrêter.
3. **Le sens.** Pour chaque correction `applicable`, une seule question : « le texte neuf dit-il autre chose que l'ancien ? » (un nombre, un nom, une négation, une règle, une décision, un sens de phrase qui change). Oui, ou dans le doute : écartée, raison `sens`. La session ne relit rien d'autre et ne cherche aucun défaut.
4. **`<retenues>`** : les `applicable` gardées, dans l'ordre de `lister`.
5. **`<retenues>` vide** : aucune PR ; la marque `Forme — passe sans PR` sur chaque PR source (« La marque ») ; la ligne ; s'arrêter.
6. **Sinon**, dans cet ordre, quel que soit le nombre de corrections retenues, sans commit vide ni push forcé :
   - `appliquer <base> <retenues> --corps <corps>`, un seul appel. `## Non appliquées` du brouillon liste les corrections en attente non `applicable`, avec leur `etat` ; les `applicable` non nommées à `appliquer` n'y sont pas : la session les ajoute elle-même avec la raison `sens`, et corrige la ligne de tête `<a> appliquées, <b> non appliquées`. Ce qu'elle ajoute suit la forme des puces, `id` en tête : ``- `<id>` `<fichier>:<ligne>` remplacer `<ancien>` par `<nouveau>` — sens`` (ou la forme « ajouter après »), les textes recopiés de la ligne de `lister`. Sortie non nulle (21, 69 ou 4) : la ligne, la cause, et s'arrêter ;
   - un commit `docs: passe de forme <nom>`, son push ;
   - aussitôt, la PR **en brouillon** vers la base, titre identique, corps `<corps>`. Elle y reste : la relecture peut demander des corrections, et le capitaine la sort du brouillon à sa validation (skill `fusionner`, « Les brouillons validés ») ;
   - juste après l'ouverture : la déclaration `Périmètre — passe de forme`, `Fichiers:` les fichiers du commit, `Décisions: —`, `Sujets: —` ; puis la marque `Forme — passe #<p>` sur chaque PR source ;
   - puis la demande de relecture, comme une fille (`chaine-de-production.md` § 5, étape 5) : la ligne de `node scripts/chaine/demande.mjs`, puis `à-relire`.
7. **La ligne** : `passe de forme <base> : PR #<p>, <a> appliquées, <b> signalées`.
8. **Renvoyée (`à-reprendre`).** La session lit les `id` à retirer dans `## Appliquées` du corps de sa PR : pour chaque bloquant, la puce dont le `<fichier>` et le texte neuf (`<nouveau>`, ou `<nouvelle>` pour un ajout) sont ceux que nomme le bloquant. Elle ne passe jamais par `lister`, qui ne rend plus ces corrections une fois les marques posées. Un bloquant qu'aucune puce ne rejoint : la ligne, la cause, et s'arrêter. Puis `retirer <id>… --pr <p>`, sur la même branche ; un commit `docs: passe de forme <nom>, corrections retirées` ; une section `## Retirées` au corps de la PR ; push simple ; puis la demande de relecture neuve, au nouveau sommet, comme une fille (§ 5, étape 6). Jamais de remise à zéro de la branche, jamais de push forcé, jamais de texte neuf, aucune contestation. `retirer` en sortie non nulle : la ligne, la cause, et s'arrêter.

## La marque

Un commentaire d'une PR source dont la **première ligne** est seule `Forme — passe #<p>` (`<p>` un entier, sans zéro de tête) ou `Forme — passe sans PR`, rien avant ; des lignes peuvent suivre. Lue après `corpsLu` (`verdict.mjs` : forme NFC, fins de ligne ramenées à `\n`, blancs de bord retirés, pied de page des sessions cloud retiré), blancs de bord retirés, la première ligne est exactement l'une des deux formes. Le commentaire vient d'un compte `OWNER`, `MEMBER` ou `COLLABORATOR` et n'a jamais été modifié : la session l'écrit sous son compte, sans jamais le modifier ensuite. Une marque ne compte que si elle suit le dernier verdict de la PR source ; une marque `Forme — passe #<p>` dont la PR `<p>` est fermée sans fusion, ou introuvable, ne ferme rien (`corrections-de-forme.mjs`).

## Hors chantier

Rien n'est automatique : l'architecte, ou la personne qui livre, joue `node scripts/chaine/corrections-de-forme.mjs compter develop --seuil 1`, puis lance la session de la même façon que le conducteur (`create_session`, `source_revision` `develop`, `model` `sonnet`, `effort` `low`, `tags` `["role:forme"]`, titre « `<Projet> — Passe de forme develop <AAAA-MM-JJ>` », le prompt de [`references/prompt.md`](references/prompt.md)), sa propre session sur la ligne « Lancée par : ».

## Ne jamais

- Éditer un fichier à la main, écrire le corps dans le dépôt, ajouter, reformuler ou « améliorer » un texte.
- Appliquer une correction dont l'`etat` n'est pas `applicable`, ou dont le sens change ou fait douter.
- Pousser en force, remettre la branche à zéro, commiter à vide.
- Ouvrir la PR autrement qu'en brouillon, ou l'en sortir : le capitaine le fait.
- Poser `à-fusionner` ou arbitrer : le Relecteur et le capitaine le font.
- Contester un bloquant de la relecture de sa PR : elle retire les corrections qu'il nomme.
- Lancer le skill par l'outil Skill, ou s'en servir pour chercher un défaut.
