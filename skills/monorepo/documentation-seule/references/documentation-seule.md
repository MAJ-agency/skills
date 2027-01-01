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

## Ce qui vérifie

- **Le contrôle** `check:documentation-seule` de la commande de contrôle refuse une étape de la commande de contrôle ou un contrôle du pre-push sans déclaration. Il refuse aussi une déclaration dont le nom ne correspond à aucun contrôle. Son message nomme le contrôle et renvoie ici.
- **Le repli** : une étape non déclarée joue toujours. Un oubli ne fait donc perdre aucun contrôle à l'exécution, mais le contrôle le refuse avant le push.

## Cas propres au dépôt

<!-- Un contrôle dont la déclaration demande une explication (un gate de brique qui lit docs/, un script qui lit un .md comme donnée) se note ici, une ligne chacun : son nom, ce qu'il lit, pourquoi. -->
