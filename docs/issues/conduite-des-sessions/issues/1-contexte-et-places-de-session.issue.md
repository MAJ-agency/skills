# Relever le contexte à temps, et lancer sous un plafond de sessions

Status: needs-triage
Type: feat
Modèle: sonnet
Blocked by: aucun

Spec : [`../conduite-des-sessions.spec.md`](../conduite-des-sessions.spec.md).

## Les constats

1. **Le contexte se lit trop tard.** `context_usage.used_tokens`, rendu par `get_session`, ne change qu'à la fin d'un tour. Il vaut 0 pendant le premier. Une session qui travaille longtemps dans un seul tour dépasse son plafond sans que personne le voie.
2. **Une session créée peut ne pas démarrer.** Le nombre de sessions ouvertes en même temps est plafonné pour tout le compte. Au plafond, `create_session` rend une session qui ne part pas, et un message à une session au repos est gardé sans la réveiller. Le réveil d'un capitaine a ainsi sonné pour rien.
3. **Le retrait d'une étiquette accentuée.** La garde de `gh api` d'un projet accepte `labels/à-fusionner` et refuse la forme encodée `labels/%C3%A0-fusionner`. Un skill qui montre ce geste dans un projet à garde écrit la première.

## À trancher au triage

- Constat 1 : demander des tours courts dans `chantier`, avec une lecture du contexte à chaque début de tour, et un relevé de tous les contextes toutes les 30 minutes par l'architecte.
- Constat 2 : l'ordre des départs (les conducteurs avant les filles, aucune fille neuve pendant une relève), et le geste quand une session ne part pas : un message court plus tard, jamais une seconde session.
- Constat 3 : chercher d'abord quels skills montrent ce geste dans un projet à garde.

## Comments
