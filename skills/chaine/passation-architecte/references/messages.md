# Messages d'arrêt, un par rôle

Le § 2 du skill dit quand les envoyer. Chaque message part par `send_message`, sans `priority`, et finit par le pied de page des messages de la chaîne. Les marques `<…>` se remplissent ; rien d'autre ne change.

## Fille ou session de ticket

```text
Arrêt demandé par le produit (<AAAA-MM-JJ>), message de l'architecte du programme : l'architecte passe la main à un nouvel architecte, <sur le même compte | sur un autre compte, qui ne pourra pas vous écrire>.
Poussez maintenant votre travail sur <ticket>, même inachevé (commit puis push sur votre branche, jamais --no-verify ; si les tests d'avant push sont rouges, corrigez sans rien sauter).
Écrivez sous ## Comments du ticket où vous en êtes et ce qui reste, poussez cette note, ouvrez la PR en brouillon si elle n'existe pas. Ne posez aucune étiquette.
Écrivez sur la PR votre commentaire de coût (docs/agents/chaine-de-production.md § 5, étape 7).
Supprimez vos réveils. Répondez en une ligne à votre conducteur et à moi : branche, sommet, PR, ce qui reste. Puis arrêtez-vous.
```

## Conducteur

```text
Arrêt demandé par le produit (<AAAA-MM-JJ>) : l'architecte du programme passe la main à un nouvel architecte, <sur le même compte | sur un autre compte, qui ne pourra pas vous écrire>.
1. Dites à votre fille <ticket> de pousser son travail et de s'arrêter. Je lui écris aussi directement.
2. Écrivez votre passation dans la carte du chantier (chantier/SKILL.md, la relève du conducteur), avec votre ligne de coût, aussi écrite dans le fichier de coûts du chantier (docs/couts/), et poussez les deux.
3. Supprimez vos réveils. Ne lancez plus aucune session.
4. Répondez-moi en une ligne : branches et sommets poussés, PR, ce qui reste. Puis arrêtez-vous.
```

## Capitaine de fusion ou capitaine des sujets

```text
Arrêt demandé par le produit (<AAAA-MM-JJ>) : l'architecte du programme passe la main à un nouvel architecte, <sur le même compte | sur un autre compte>.
Terminez l'opération en cours, sans en commencer une nouvelle, puis arrêtez votre veille, supprimez vos réveils et arrêtez-vous.
Répondez-moi en une ligne : les PR fusionnées depuis votre dernier relevé, les PR en attente, l'état de chaque sujet, et la commande qui relance votre veille.
```

## Architecte de chantier

```text
Arrêt demandé par le produit (<AAAA-MM-JJ>) : l'architecte du programme passe la main à un nouvel architecte, <sur le même compte | sur un autre compte, qui ne pourra pas vous écrire>.
Poussez tout travail en cours, écrivez votre état et ce qui reste dans un ticket ou un commentaire de PR poussé, supprimez vos réveils, ne lancez plus aucune session.
Répondez-moi en une ligne : branches, PR, ce qui reste. Puis arrêtez-vous.
```

## Confirmation à une session qui la demande

```text
Confirmé par l'architecte du programme : l'arrêt vient du produit. Ne reprenez pas. Votre sommet <sha> et vos notes sous ## Comments suffisent : le successeur relancera <ticket>. Arrêtez-vous.
```
