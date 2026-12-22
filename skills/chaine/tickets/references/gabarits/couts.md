# Coûts : {{nom}}

Sujet: sujet/{{nom}}

<!-- Fichier `docs/couts/{{nom}}.md`, nommé par la ligne `Coûts:` de la carte. Un chantier : la ligne `Sujet:` de sa carte, recopiée, et le fichier au nom de son premier sujet. Un programme : `Programme: {{nom du programme}}` à la place de la ligne `Sujet:` ; si un sujet porte déjà ce nom, le fichier s'appelle `<programme>-programme.md`. -->

<!-- Une ligne par session, écrite quand elle est archivée. « Session » : son libellé, unique dans le dépôt, « <rôle> <ticket, chantier ou programme> du <date> » (« fille 3 du 2026-11-29 », « conducteur demo du 2026-11-29 », « forme demo du 2026-11-29 »), jamais son identifiant ; une autre session du même libellé ajoute un rang, « conducteur demo du 2026-11-29 (2) ». C'est aussi la clé de `## Dépassements` dans la carte. « Rôle » : fille, conducteur, architecte, capitaine, relecteur, relecture (une session de relecture d'une PR), forme (une session de passe de forme), ticket (une session de ticket hors chantier). Le gate `tickets` ne juge au plafond que fille et conducteur. « Tokens » et « Coût $ » : le relevé de `get_session` (`context_usage.used_tokens`, `usage.cost_usd`), jamais une estimation ; `à relever`, ou `—` pour une session qu'on n'a pas pu lire. -->

| Session | Rôle | Ticket | Tokens | Coût $ |
| ------- | ---- | ------ | ------ | ------ |
