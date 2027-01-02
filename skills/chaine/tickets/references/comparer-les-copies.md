# Lire la comparaison des copies

La sortie de `comparer-copies.mjs` (`SKILL.md`, « Comparer les copies d'un projet »). Une ligne par copie à lire.

- **Aucune ligne** : la copie est celle d'une version du plugin, ou elle est absente. Elle peut être reposée. Un fichier que le plugin ne copie plus n'a pas de ligne non plus s'il est conforme : il ne se repose pas, il se supprime. Un test ou une aide des tests est dans ce cas : la commande de retrait le supprime (`reposer-un-projet-equipe.md`, étape 6).
- **`à vérifier : …`** : la mise en forme diffère et le code peut différer. La comparer par la commande ci-dessous.
- **`différente : …, à comparer à …`** : aucune version du plugin n'a ce code, ou le fichier ne se lit pas. Comparer la copie à l'original nommé.
- **`différente : …, plus posé par le plugin …`** : il n'y a plus d'original. La comparer par la commande ci-dessous.

La dernière ligne compte les copies par état. Sorties : 0, toutes conformes ou absentes ; 1, au moins une ligne ; 2, usage, dossier hors d'un dépôt git, relevé ou chemin illisible.

## Retrouver le texte d'une version

`<objet>` est l'identifiant git du contenu, donné par la ligne ; la commande le lit sur GitHub, le met en forme avec la configuration Prettier du projet et le compare à la copie, sans rien écrire dans le projet :

```bash
o=$(mktemp) && gh api repos/MAJ-agency/skills/git/blobs/<objet> --jq .content | base64 --decode > "$o" && pnpm exec prettier --stdin-filepath <chemin> --ignore-path /dev/null < "$o" | diff - <chemin>
```

Aucun écart : la copie est seulement remise en forme, elle peut être reposée, ou supprimée si le plugin ne la copie plus. Sinon, lire l'écart. S'il ne porte que sur des commentaires, la copie peut venir d'une version plus ancienne, dont le code est le même. Pour un `.sh`, comparer sans Prettier.

### Sans accès `gh` au dépôt du plugin

Le dépôt du plugin est public. Le cloner en entier dans un dossier temporaire, hors du projet. `<clone>` est ce dossier :

```bash
c=$(mktemp -d) && git clone --bare https://github.com/MAJ-agency/skills "$c" && echo "$c"
```

Puis, à la place de l'appel `gh api`, lire l'objet dans ce clone :

```bash
o=$(mktemp) && git -C <clone> cat-file blob <objet> > "$o" && pnpm exec prettier --stdin-filepath <chemin> --ignore-path /dev/null < "$o" | diff - <chemin>
```

Le clone installé du plugin ne suffit pas : il est superficiel, il n'a pas les anciennes versions. N'ajouter à la commande ni `--filter` ni `--depth` : un clone partiel ou superficiel ne contient pas tous les textes. Si le clone est refusé aussi, demander le texte à l'architecte. Ne pas trancher le fichier sans l'avoir lu.
