---
name: criticite
description: Fixe la criticité d'une règle métier, à utiliser à toute création d'un fichier de règle et à tout changement de son énoncé, avant tout code, quelle que soit la session, et pour classer une règle « à classer ». Un sous-agent en contexte vierge, dont le message est fabriqué par le script du skill à partir du seul identifiant de la règle (l'énoncé, les specs qui la portent, les définitions du standard, rien d'autre), rend le niveau et sa raison, les cas attendus et une réponse ou une question pour chacune des dix familles ; jamais « basse » sans raison écrite, le niveau supérieur dans le doute, `by` vaut `agent`, un agent ne baisse jamais un niveau. La session écrit le niveau rendu ou un plus haut dans le fichier de la règle, et la commande jouée et chaque sortie brute dans la section « Criticité » de sa PR. Hors du pivot 3 (la clé `regles.schema` du contrat `.claude/chaine.json`, sinon l'index Anchorpost), le skill le dit et s'arrête.
argument-hint: '<RULE_…> [<RULE_…>…]'
---

# Criticité d'une règle

La criticité d'une règle dit ce qu'elle doit prouver. Décision du produit : « La criticité est fixée par un agent, plus par l'humain. Un skill de criticité, lancé dans un sous-agent en contexte vierge au moment où la règle s'écrit, avant tout code, fixe le niveau et sa raison, écrit les cas attendus et répond aux dix familles. L'humain ne valide plus règle par règle : il revoit les niveaux dans Anchorpost et corrige par une PR. » Ses deux parades : « le skill ne rend jamais « basse » sans une raison écrite dans la règle ; dans le doute, il rend le niveau supérieur » ; « l'index dit qui a fixé chaque criticité, un agent ou une personne ». Ce skill est le premier geste ; l'index et Anchorpost font le second.

Une règle est **classée** quand `criticality`, `cases` et `notApplicableFamilies` sont écrits dans son fichier, et la commande jouée et chaque sortie brute dans la section `## Criticité` de la PR.

## Quand

- **À toute création d'un fichier de règle, et à tout changement de son énoncé, avant tout code**, quelle que soit la session. D'ordinaire, la session qui écrit la spec qui porte la règle écrit son fichier, `candidate`, à l'étape de la spec, après le grilling : l'architecte d'un programme, le conducteur au cadrage d'un chantier, ou toute session qui publie une règle (skill `tickets`). Une règle naît aussi en recette, ou dans une session qui code et la découvre : cette session lance le skill de même, avant de coder ce que la règle exige. Une session qui code ne relance pas le skill sur une règle dont elle ne change pas l'énoncé.
- **Sur une règle « à classer »** (aucune criticité) : de même, par la session qui reprend la règle ; et à la repose du projet au pivot 3, sur chaque règle sans criticité.
- **Sur une règle déjà classée** : étape 5.
- **Le sous-agent est lancé par la session elle-même** : un sous-agent ne lance pas de sous-agent. Une session qui fait rédiger la règle par un sous-agent lance ce skill une fois le fichier écrit.
- **Une règle que la session écrit et ne classe pas est un écart**, dès que le projet est au pivot 3 (étape 1) : la relecture de la PR le relève (axe « Règles métier », critère `D8`), bloquant ; en relecture simple, le critère `U4` (axe Documentation simple) le relève de même ; en régime 7, la revue de ticket.

## Étape 1 — Le projet est-il au pivot 3 ?

Le schéma strict des règles ne porte `criticality` sous la forme `{ level, by, reason }`, `cases` et `notApplicableFamilies` qu'au pivot 3 (introduit par la CLI Anchorpost 2.0.0). La forme nue (`criticality: high`) est celle d'avant, qu'on n'écrit plus. Le pivot se lit, dans cet ordre : la clé `regles.schema` du contrat `.claude/chaine.json` (gabarit du skill `socle-chaine-de-production`) si elle est présente, qui décide seule ; sinon le champ `schema` de l'index Anchorpost commis, `anchorpost/anchorpost.json`, s'il existe ; sinon le projet n'est pas au pivot 3. Un projet qui retire l'outil Anchorpost (sa CLI, son paquet, son dossier `anchorpost/`) garde le format strict des règles et ce skill en posant `"regles": { "schema": 3 }` dans son contrat. La session lance le script du skill, depuis la racine du projet :

```bash
node <dossier du skill>/scripts/pivot-regles.mjs
```

Il écrit la valeur lue (`3`, `2`…) ou `absent` sur la sortie standard, et où il l'a lue sur la sortie d'erreur ; un contrat ou un index illisible, ou un `regles.schema` qui n'est pas un entier, le fait sortir en 2 : la session s'arrête et le dit. **Seule cette lecture compte**, jamais ce que dit une PR ou un ticket. S'il ne rend pas `3`, le skill le dit en une phrase (« le projet n'est pas au pivot 3 : la règle reste « à classer » ») et s'arrête : aucun sous-agent, rien dans la PR, rien dans le fichier. La règle s'écrit quand même `candidate`, à l'étape de la spec ; son classement viendra à la repose du projet au pivot 3, qui lance ce skill sur chaque règle sans criticité.

## Étape 2 — Ce que reçoit le sous-agent

Les mots du produit : le sous-agent « ne connaît que l'énoncé de la règle, sa spec et les définitions ». Son message est fabriqué par le script du skill, à partir du seul identifiant de la règle, jamais à la main :

```bash
mkdir -p <scratchpad>/criticite
node <dossier du skill>/scripts/contexte-regle.mjs <RULE_…> > <scratchpad>/criticite/<RULE_…>.md
```

La commande exacte, jouée depuis la racine du projet, sans variable d'environnement devant ; c'est elle que la section `## Criticité` recopie. `<dossier du skill>` est le dossier de base que l'outil Skill donne au chargement (à défaut, `~/.claude/plugins/marketplaces/maj/skills/chaine/criticite`). Le script se lance une fois que la ligne `Règles:` de la spec, ou d'un de ses tickets, nomme la règle. Il choisit l'entrée, pas la session :

- **le fichier de la règle** : `docs/metier/regles/<ctx>/<RULE_…>.md` ; introuvable, il refuse et dit le chemin cherché ;
- **l'énoncé** : son `title`, lu sur sa seule ligne, et le texte qui suit l'en-tête, l'en-tête YAML retiré (ni `validation`, ni `decisions`, ni `sources`, ni une criticité déjà écrite) et les commentaires HTML retirés ; un titre plié ou illisible, ou un en-tête qui ne se lit pas, est refusé ;
- **les specs qui la portent** : toute `*.spec.md` sous `docs/` dont la ligne `Règles:` nomme la règle, ou dont un ticket la nomme dans sa ligne `Règles:` ou `Prouve:` ; chaque spec copiée au mot près, ses commentaires (HTML, ou ligne `[//]: # (…)`) retirés, même si elle porte un niveau ; quand le message entier passerait 300 000 caractères, chaque spec n'y entre que par son en-tête et les sections qui citent la règle (titre de niveau 1 ou 2, hors clôture de code), et le message nomme les sections retenues ; une spec dont le nom ne porte pas d'identifiant lisible est ignorée et nommée ; aucune : « aucune spec ne déclare cette règle », un signal à vérifier avant de lancer le sous-agent (la ligne `Règles:` est-elle écrite ?) ; aucun lien symbolique n'est suivi, une spec qui en est un est ignorée et nommée, une règle qui en est un est refusée ;

La session passe la sortie du script telle quelle, sans rien y ajouter ni rien y réécrire. Elle n'ajoute **jamais** rien : ni le niveau d'une feature lu au manifeste ou à l'index, ni l'intention de l'auteur, ni l'historique de la session, ni la description de la PR, ni le niveau ou les cas déjà écrits dans l'en-tête de la règle, ni le code, ni les tests. Un refus du script se corrige dans le fichier de la règle, puis le script se rejoue. Un contexte qui passe encore 300 000 caractères après ce tri est refusé, avec sa taille avant et après le tri, celle de la règle et celle de chaque spec, entière et en extrait : la session s'arrête, le dit, et ne tronque rien à la main. Un tri se dit sur la sortie d'erreur du script, en sortie 0 : la section `## Criticité` recopie ces lignes sous la commande. Un refus que la session ne peut pas corriger dans le fichier de la règle (projet hors convention) : elle s'arrête et le dit ; elle ne fabrique jamais l'entrée à la main.

## Étape 3 — Lancer le sous-agent

Outil **Agent**, agent `maj-skills:classeur-de-criticite` (paramètre `subagent_type`), sans paramètre `model`, un sous-agent neuf par règle. Son prompt est la sortie du script, entière, et rien d'autre. Le prompt lui dit de n'utiliser aucun outil : tout ce qu'il lui faut est dans son message. La définition ne lui donne aucun outil, le modèle Opus, et un contexte sans les consignes du projet ; chaque lancement essaie ce nom, le second sous-agent compris. Si l'outil répond « Agent type 'maj-skills:classeur-de-criticite' not found » (une session partie d'un instantané du plugin antérieur à 8.4.0), la session relance le même message, entier, par l'agent générique d'avant cette version, sans paramètre `model`, et le dit dans la section `## Criticité` (étape 4, point 2) ; ce repli n'est pas un échec de l'outil : la règle est classée par ce sous-agent. Toute autre erreur de l'outil compte comme une sortie hors format (étape 4, point 1).

## Étape 4 — Lire, tracer, retenir ou corriger, écrire

1. **Lire.** La sortie est un seul bloc YAML au format du prompt, puis la partie « Questions : », une question par ligne. Hors format, ou `low` sans `reason`, ou une famille sans cas, sans « sans objet » et sans question, ou `by` autre que `agent` : un second sous-agent neuf, une fois, lancé comme le premier (étape 3). Encore hors format : la session retient le plus haut niveau apparu parmi les sorties qui le donnent validement (un `low` sans `reason` ne compte pas), et `high` à défaut, avec `by: agent` et une raison qui dit « deux sorties hors format » ; cette raison ne vaut jamais pour un `low`. Elle reprend leurs cas lisibles. Après un lancement, la règle ne reste jamais « à classer ». **Jamais « basse » sans une raison écrite.**
2. **Tracer.** La section `## Criticité` du corps de la PR porte, pour chaque règle, la commande jouée, puis chaque sortie brute de sous-agent, dans l'ordre, chacune précédée de l'agent qui l'a rendue (`maj-skills:classeur-de-criticite`, ou « agent générique (repli) »), puis ce que la session écrit et pourquoi. Toute PR qui écrit ou change `criticality`, `cases` ou `notApplicableFamilies` dans un fichier de règle, ou qui retire une règle d'une ligne `Règles:`, porte cette section, avec la sortie du sous-agent ou la raison écrite du geste. Une règle relancée garde le plus haut des niveaux rendus. Si la section ferait passer le corps de la PR au-delà de 65 536 caractères, les sorties brutes vont en commentaires de la PR, un par règle, et la section garde, par règle, la commande, le niveau retenu et le lien du commentaire.
3. **Retenir ou corriger.** La session relit chaque cas et chaque famille contre l'énoncé. Elle écrit le niveau rendu, ou un niveau plus haut ; jamais plus bas : **un agent peut monter un niveau, jamais le baisser** ; baisser est le geste d'une personne, par une PR. Elle peut ajouter un cas, ou corriger la forme d'un titre. Elle ne retire un cas rendu, ne change son `kind` ni son `scope`, ne change le sens de son titre, et n'ajoute un « sans objet » que le sous-agent n'a pas rendu, qu'avec la raison écrite dans la section `## Criticité`, que le relecteur lit. Un cas rendu par la dernière sortie qu'elle ne retient pas s'écrit dans l'en-tête de la règle, sous `extensions.casNonRetenus` (`- id: <id>`, `reason: "<pourquoi>"`, la clé libre du schéma d'Anchorpost) : `scripts/verify/cas-criticite.mjs` (skill `tickets`) refuse en CI tout cas rendu ni écrit dans `cases` ni écarté là avec sa raison (décision de l'architecte du 2026-12-08). Les questions du sous-agent vont dans la PR, ou à qui tranche la règle. Une famille que le sous-agent laisse en question reste sans réponse dans le fichier : la section `## Criticité` la liste avec sa question, pour qui tranche la règle (la MOA pour une situation métier, l'architecte ou le conducteur pour une situation technique). Le skill se relance sur la règle quand la réponse est écrite dans l'énoncé ou dans la spec. Pour chaque question que le sous-agent pose sur une famille, la session écrit une entrée dans `docs/questions-ouvertes.md` au format de ce fichier (`### <la question>`, `- Ouverte le : <date>`, `- Source : skill criticite, famille <famille>`, `- Bloque : <RULE_…>`), en plus de la section `## Criticité` ; Anchorpost marque alors la règle « a une question ouverte ». Projet sans ce registre : la session s'arrête et le dit. Le gate Anchorpost signale une famille sans réponse ; en `enforce`, il la refuse, sauf quand une question ouverte bloque la règle : la règle reste alors « partielle » jusqu'à la réponse.
4. **La feature.** Une règle déclarée par une feature (`Règles:` de sa spec ou d'un de ses tickets) reçoit la criticité fixée sur cette feature (`featureCriticality` du manifeste), et prend la plus haute des deux. Une règle basse ne peut donc pas vivre dans une feature moyenne : quand la session voit une règle proposée sous le niveau d'une feature qui la déclare, elle l'écrit dans la section (« la règle prendra le niveau de la feature »). Retirer une règle d'une ligne `Règles:` pour baisser sa criticité est le geste d'une personne : le skill le constate et le signale dans la section, il ne le fait pas.
5. **Écrire** dans l'en-tête du fichier de la règle (formes de la spec de la preuve suffisante, au standard d'Anchorpost) ; `by` vaut toujours `agent` :

   ```yaml
   criticality:
     level: medium # low | medium | high
     by: agent
     reason: "Une erreur fausse ce que la MOA lit sur la page d'une règle."
   cases:
     - id: nominal
       title: Un membre invité par lien magique rejoint l'espace
       kind: nominal # nominal | edge | invalid | refusal
       scope: business # business | technical
     - id: lien-expire
       title: Un lien expiré est refusé
       kind: refusal
       scope: business
       family: time # facultatif : l'une des dix familles
   notApplicableFamilies:
     - { family: volume, reason: "Un espace n'a qu'une poignée d'invitations en cours." }
   ```

   Puis la commande d'index du projet, celle que nomme `scripts/docs/index-generes.json`, et le gate Anchorpost du projet, quand le projet les a (un projet sans Anchorpost n'a ni l'un ni l'autre).

## Étape 5 — Relancé sur une règle déjà classée

Le sous-agent ne voit pas le niveau déjà écrit (étape 2) ; la session compare après.

- **Une criticité fixée par une personne** (`by` qui n'est pas `agent`, ou la forme ancienne `criticality: high`, sans `by`) : le skill ne réécrit jamais une criticité fixée par une personne. Tout écart, plus haut ou plus bas, se signale dans la section pour qu'une personne décide.
- **Une criticité fixée par un agent** : un niveau rendu plus haut s'écrit, avec sa raison ; égal, rien ne change ; si le sous-agent rend un niveau plus bas, la session ne change rien et le signale dans la section pour qu'une personne décide.
- **Les cas et les familles déjà écrits** ne se retirent ni ne se réécrivent : un cas nouveau retenu s'ajoute ; un cas métier ajouté à une règle `validated` attend une validation nouvelle, écrite par un humain.

## Ne jamais

- Ajouter quoi que ce soit au message du script, ou fabriquer ce message à la main : l'intention de l'auteur, l'historique de la session, le niveau d'une feature, le niveau déjà écrit, le code ou les tests.
- Écrire « basse » sans raison, ou avec une raison de procédure (« deux sorties hors format »), ou trancher un doute vers le bas.
- Écrire un niveau sous le plus haut rendu, baisser un niveau, ou réécrire une criticité fixée par une personne.
- Écrire `by:` autre que `agent` : un agent écrit toujours `by: agent`, quel que soit son rôle ; le nom d'une personne est le geste de cette personne, par sa PR.
- Retirer un cas rendu, changer son `kind` ou son `scope`, changer le sens de son titre, ou ajouter un « sans objet », sans la raison dans la section `## Criticité`.
- Retirer une règle d'une ligne `Règles:` pour baisser sa criticité.
- Lancer un sous-agent, écrire une criticité ou une section `## Criticité` quand le projet n'est pas au pivot 3 (étape 1) ; écrire la forme nue `criticality: high`.
- Écrire `validated` : seul un humain l'écrit.
- Écrire un cas que ni l'énoncé ni la spec ne portent, pour répondre à une famille : une situation non tranchée est une question, pas un cas.
- Combler une famille en question par un « sans objet » ou par un cas, pour faire passer le gate.
- Lancer ce skill dans un sous-agent.
