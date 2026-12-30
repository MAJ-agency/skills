---
paths:
  {{les chemins de la commande de contrôle, du fichier des déclarations, du hook pre-push, de package.json, de la configuration de la CI et du dossier des gates, un motif par ligne au format - "scripts/check.mjs"}}
---

# Diff de documentation seule : chaque contrôle déclare ce qu'il lit

Cette fiche s'applique dès qu'une session ajoute, retire ou modifie un contrôle de la commande de contrôle ({{la commande de contrôle}}), du hook pre-push ou de la CI. Claude Code la charge dès qu'un fichier de ses chemins est lu ou modifié. Le skill `maj-skills:documentation-seule` dit quand la charger et comment la poser.

**Elle est au dépôt.** Tirée du gabarit du skill `documentation-seule` du plugin `maj-skills`, ses marques remplies pour le dépôt, elle est ensuite à lui. Une différence se garde dans le dépôt, jamais dans le plugin.

## Le mécanisme

Sur un diff qui ne touche que de la documentation, le hook pre-push et la CI ne jouent que les contrôles que ce diff peut faire échouer. Le fichier des déclarations, {{le fichier des déclarations}}, porte deux choses :

- **le classement** : ce qui compte comme documentation (`prefixes`, `extensions`) et ce qui n'en est jamais (`exclus`) ;
- **les déclarations** : la clé `controles`, une entrée `{ "nom": …, "lit": […] }` par étape de la commande de contrôle et par contrôle du pre-push hors de cette commande.

Le module `scripts/verify/documentation-seule.mjs` lit ce fichier et le diff, puis décide pour chaque contrôle. Son en-tête dit les règles de décision et ses replis. Ce fichier fait foi pour les listes : cette fiche ne les recopie pas.

## Déclarer un contrôle

Une session qui ajoute un contrôle écrit sa déclaration dans le même commit. Une session qui modifie ce qu'un contrôle lit met sa déclaration à jour dans le même commit. Une session qui retire un contrôle retire sa déclaration.

1. **Relever ce que le script ouvre, dans son code.** Chaque lecture de fichier, chaque parcours de dossier, chaque `git ls-files` filtré, chaque fichier dont il vérifie l'existence. Les fichiers que lit un script appelé comptent aussi.
2. **Écrire `"lit": []`** si aucun de ces fichiers n'est de la documentation au sens du classement. Le contrôle ne joue alors jamais sur un diff de documentation seule.
3. **Sinon, écrire ces chemins.** Un dossier se termine par `/` (`"docs/adr/"`). Un motif prend `*`, qui ne traverse pas `/`, ou `**/`, qui vaut tout sous-dossier (`"docs/**/issues/*.issue.md"`). Tout autre chemin est un fichier exact (`"GLOSSARY.md"`).
4. **Dans le doute, déclarer un chemin plus large.** Un chemin trop large fait jouer un contrôle de trop. Un chemin trop étroit laisse passer une PR que le contrôle aurait refusée.

Un contrôle propre à une PR, qui juge son corps, ses commits ou sa base (commitlint, le titre de la PR), ne se déclare pas : il joue sur toute PR.

## Les tests des scripts installés : `horsDocumentation`

`check:bancs` joue les tests des scripts que les skills installent dans le dépôt. Son entrée porte une seconde liste, `horsDocumentation` : les fichiers, hors documentation, que ces tests lisent. Sa forme est celle de `lit`. Aucune autre entrée ne la porte.

`scripts/verify/jouer-les-bancs.mjs`, la commande de `check:bancs`, compare le diff depuis `CHECK_BASE` à ces deux listes. Si le diff n'en touche aucun chemin, il saute les tests et sort en succès. Dans le doute, il les joue : l'en-tête du module `documentation-seule.mjs` donne les cas. Son journal dit la base, la raison et le fichier qui fait jouer les tests.

Quand les tests jouent, le script note chaque fichier du dépôt que Node lit et chaque dossier qu'il liste. Il refuse une lecture que l'entrée ne déclare pas, même si tous les tests sont verts. Son message nomme le chemin, le script qui le lit et la clé à compléter :

1. **Un fichier manque à la liste** : ajouter le chemin à `horsDocumentation`, ou à `lit` si c'est de la documentation.
2. **Un dossier listé** se déclare avec son `/` final. Déclarer un fichier qu'il contient ne suffit pas.
3. **La racine du dépôt est listée** : aucune déclaration ne la couvre. Changer le test ou le script pour qu'il n'ouvre que les fichiers dont il a besoin.
4. **La lecture vient de git ou d'un script shell** : le script ne la voit pas. La session qui écrit le test la relève dans le code et la déclare.

## Ce qui vérifie

- **Le contrôle** `check:documentation-seule` de la commande de contrôle refuse une étape de la commande de contrôle ou un contrôle du pre-push sans déclaration. Il refuse aussi une déclaration dont le nom ne correspond à aucun contrôle. Il refuse enfin `horsDocumentation` sur une autre entrée que `check:bancs`, vide ou mal formée. Son message nomme le contrôle et renvoie ici.
- **Le repli** : une étape non déclarée joue toujours. Un oubli ne fait donc perdre aucun contrôle à l'exécution, mais le contrôle le refuse avant le push.

## Cas propres au dépôt

<!-- Un contrôle dont la déclaration demande une explication (un gate de brique qui lit docs/, un script qui lit un .md comme donnée) se note ici, une ligne chacun : son nom, ce qu'il lit, pourquoi. -->
