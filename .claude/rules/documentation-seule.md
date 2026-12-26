---
paths:
  - "scripts/bancs.mjs"
  - "scripts/bancs-lisent.json"
  - "scripts/**/*.test.mjs"
  - "skills/**/*.test.mjs"
---

# Diff de documentation seule : chaque banc déclare ce qu'il lit

Cette fiche s'applique dès qu'une session ajoute, retire ou modifie un banc de `pnpm test`, ou un script qu'un banc appelle. Claude Code la charge dès qu'un fichier de ses chemins est lu ou modifié.

**Elle est au dépôt.** Tirée du gabarit du skill `documentation-seule` du plugin `maj-skills`, elle est ensuite à lui. Une différence se garde dans le dépôt, jamais dans le plugin. Ce dépôt n'a ni `scripts/check.mjs` ni hook pre-push : les contrôles sont ses bancs, et seule la CI les choisit.

## Le mécanisme

Sur une PR qui ne touche que de la documentation, le job `rapides` de la CI ne joue que les bancs que cette PR peut faire échouer. Deux fichiers portent ce choix :

- **le classement** : `DOCUMENTATION_SEULE`, dans `scripts/bancs.mjs`, dit ce qui compte comme documentation ;
- **les déclarations** : `scripts/bancs-lisent.json` porte la clé `controles`, une entrée `{ "nom": <chemin du banc>, "lit": […] }` par banc, et la clé `inconnus`, la liste des bancs dont les lectures ne se relèvent pas.

`scripts/bancs.mjs` lit ces déclarations et le diff, puis décide pour chaque banc. Ces deux fichiers font foi pour les listes : cette fiche ne les recopie pas.

## Déclarer un banc

Une session qui ajoute un banc écrit sa déclaration dans le même commit. Une session qui modifie ce qu'un banc lit met sa déclaration à jour dans le même commit. Une session qui retire un banc retire sa déclaration.

1. **Relever ce que le banc ouvre, dans son code.** Chaque lecture de fichier, chaque parcours de dossier, chaque `git ls-files`, chaque fichier dont il vérifie l'existence. Les fichiers que lit un script appelé ou un module importé comptent aussi. Un dossier `docs/` créé dans un projet temporaire n'est pas une lecture du dépôt.
2. **Écrire `"lit": []`** si aucun de ces fichiers n'est de la documentation au sens du classement. Le banc ne joue alors jamais sur un diff de documentation seule.
3. **Sinon, écrire ces chemins.** Un dossier se termine par `/` (`"docs/adr/"`). Un motif prend `*`, qui ne traverse pas `/`, ou `**/`, qui vaut tout sous-dossier (`"skills/**/SKILL.md"`). Tout autre chemin est un fichier exact (`"README.md"`).
4. **Dans le doute, déclarer un chemin plus large**, ou inscrire le banc dans `inconnus` : il joue alors toujours. Un chemin trop large fait jouer un banc de trop. Un chemin trop étroit laisse passer une PR que le banc aurait refusée.

Un banc ajouté n'exige pas de durée dans `scripts/bancs-durees.json` : sans elle, il joue avec la durée médiane. La commande `node scripts/bancs.mjs mesurer` remesure tout le fichier. Elle se joue quand l'écart de durée entre les deux tranches de `rapides` gêne, jamais à chaque banc ajouté.

Un banc de `poses` ou de `references` (`LOURDS`, dans `scripts/bancs.mjs`) saute déjà en entier sur un diff de documentation seule : seule la déclaration `"lit": []` y est admise. Un banc de ces groupes qui lit de la documentation passe dans `rapides`.

## Ce qui vérifie

- **Le contrôle** : `scripts/bancs.test.mjs` refuse un banc sans déclaration, une déclaration sans banc, et un banc de `poses` ou de `references` qui déclare une lecture ou figure dans `inconnus`. Son message nomme le fichier. Il ne vérifie pas que la déclaration est complète.
- **Le repli** : un banc non déclaré joue toujours.
