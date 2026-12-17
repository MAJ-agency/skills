# Ce que contient le skill passation-architecte, et pourquoi

Le skill n'a aucun script à lui. Il s'appuie sur le skill `architecte` (carte, lancement, archivage), sur les outils de session (`list_sessions`, `get_session`, `send_message`, `list_triggers`, `delete_trigger`, `archive_session`, `send_later`) et sur `gh api` en REST.

`messages.md` : les messages d'arrêt, un par rôle, et la confirmation à une session qui la demande. Un message direct part à chaque session, fille comprise, parce qu'une fille qui ne reçoit l'arrêt que de son conducteur demande confirmation à l'architecte.

`prompt-de-suite.md` : le gabarit du prompt de la session de suite, ses sections dans l'ordre. Le prompt porte, dans le cas où le produit exige l'arrêt immédiat, les décisions et les coûts que la carte n'a pas encore reçus : le successeur les inscrit dans sa première PR.

Ce qui le rend sûr : chaque état relu à la source avant d'être écrit, `list_sessions` lu jusqu'à sa dernière page, le coût lu par `get_session` et jamais estimé, et rien laissé dans la conversation.
