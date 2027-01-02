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
  - Autre voie, essayée le 2027-01-02 : la session lit elle-même sa transcription locale (`~/.claude/projects/<dossier>/<session>.jsonl`). La dernière ligne qui porte `message.usage` donne le contexte pendant le tour : `input_tokens` + `cache_read_input_tokens` + `cache_creation_input_tokens`. À vérifier : la même lecture dans une session de ticket, et la place du geste (un script posé, ou un hook qui avertit au plafond).
  - Proposition de l'architecte du premier projet : le prompt d'une session de ticket demande de clore le tour après chaque étape (code, contrôles, revue), et le conducteur la relance d'un mot.
- Constat 2 : l'ordre des départs (les conducteurs avant les filles, aucune fille neuve pendant une relève), et le geste quand une session ne part pas : un message court plus tard, jamais une seconde session.
- Constat 3 : chercher d'abord quels skills montrent ce geste dans un projet à garde.

## Comments

- 2027-01-02 — Constat 1 revu dans un projet : sur trois sessions de ticket, chacune en un seul tour, deux finissent au-delà de l'arrêt prévu à 380 000 jetons, à 398 000 et 566 000 ; la troisième finit à 360 000.
