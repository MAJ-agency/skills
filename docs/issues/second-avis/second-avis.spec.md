# Second avis : une PR qui exige deux relectures n'en reçoit plus qu'une par tour

État : décision du produit du 2026-12-06 (P-16 de la carte `chaine-aikido`) ; décisions de conception tranchées par l'architecte le 2026-12-06 (`## Décisions de l'architecte`), aucune question ouverte. Part de `main` (9.15.0).

## Le problème

Au régime 8, une PR qui exige deux relectures (« double relecture exigée », typiquement une PR qui touche une règle de criticité haute) reçoit à chaque tour deux sessions de relecture, créées en parallèle par le Relecteur. Le tour est refusé dès qu'un verdict refuse, validé quand les deux valident.

Mesure dans un projet en régime 8 : 79 tours à deux verdicts. Dans 11 tours seulement, une session valide et l'autre refuse. Dans les autres tours refusés, les deux sessions refusent : le second verdict n'apporte rien à l'auteur, et il coûte une session Opus, de 8 à 28 $ par tour.

## Faits établis

Relevé du 2026-12-06 sur `main` (9.15.0). Les chemins sont relatifs à `skills/chaine/` sauf mention.

1. **Le nombre de sessions d'un tour.** `fusionner/scripts/decision-relecteur.mjs`, `decider` : le geste `distribuer` (l. 618-622) rend `nombre: exiges`, pour la règle 6 (tour neuf, `preferees: []`, `archiver` les sessions du tour clos) comme pour la règle 4 (reprise au même sommet, `preferees` les sessions du tour, `archiver: []`). `exiges` vaut 1 ou 2 : le mot de `double-relecture.mjs` (`exigée` sortie 20), lu par `relecteur/scripts/relecteur.mjs` l. 264-266 et passé à `decider` l. 354.
2. **Le geste `completer` existe déjà.** Règle 5 (l. 707-729), sur un tour en cours dont le sommet porte le contenu de la tête : `if (sessions.length < exiges) return geste('completer', { manque: exiges - sessions.length })` (l. 711), **avant** toute attente, relance ou remplacement. Il sert aujourd'hui à une PR devenue double en cours de tour (banc `decision-relecteur.test.mjs`, H14, l. 406-421). `relecteur.mjs distribuer` (l. 488, l. 501) écrit alors `Relecture — tour <k> — sommet <sha> — sessions <s1>, <s2> (complète)` : la mention `complète` est déjà dans la forme lue (`FORME_DISTRIBUTION`, l. 97).
3. **L'état d'un tour.** `tours` (l. 439-476) : `valides` compte les sessions de la **dernière** distribution du tour dont le dernier verdict est `validé` (l. 472) ; un verdict qui a relu un autre sommet se lit `incomplet` (l. 448). `etat` (l. 473) vaut `refuse` dès qu'un `refusé` compte contre le tour, `valide` quand `valides >= exiges`, `en-cours` sur la tête, `abandonne` sinon. Un tour compte au plafond quand il est refusé, sans mention « non compté », distribué après la dernière décision de plafond (l. 474-475).
4. **L'attente d'un tour refusé.** l. 649-658 : un tour refusé dont une session de la dernière distribution n'a pas rendu de verdict n'annonce son refus qu'une fois tous ses verdicts rendus, l'échéance passée, ou une attendue `morte` ou `plafond` (A-265 (1), A-269, A-270 ; `relecteur/SKILL.md` l. 76 et l. 80). La ligne dit alors « (sans le verdict de <id>…) ». Le tour compte dès son premier refus.
5. **Les mentions `, double`.** `const double = exiges >= 2 ? ', double' : ''` (l. 612) ; `REFUS` = `verdict écrit sur la PR <n> : refusé, double` (l. 623) ; la validation, `verdict écrit sur la PR <n> : validé, double` (l. 676). La règle 3 dit `une seconde relecture est exigée : règle passée à haute` (l. 691) quand une PR `à-fusionner` a un tour en cours.
6. **Le plafond.** `PLAFOND = 3` (l. 74). Au premier plafond, `plafonner` avec `Plafond — régime restreint — tour <k> — sommet <sha>` (l. 660-670) ; ensuite `Plafond — décision attendue`. Rien dans ce calcul ne dépend de `exiges`, sinon la mention `, double` de la ligne à l'auteur.
7. **Le remplacement, une fois par tour.** l. 725 : `remplacer` n'est rendu que si aucune distribution du tour ne porte `remplace` ; sinon `Relecture en panne`. L'échéance d'une session (`depuis`, l. 632) part de sa relance ou de la distribution qui l'a nommée la première.
8. **Le Relecteur.** `relecteur/SKILL.md` : `distribuer` crée ou relance les sessions (l. 43) ; `completer` en crée `manque`, neuves (l. 44) ; `remplacer` (l. 45) ; « Une session neuve à chaque tour » (l. 68) ; réemploi d'une session de `preferees` (l. 69), et « Une PR devenue sensible ou « double » reçoit des sessions neuves au couple sensible (`P-64` prime sur `P-52`) » ; « Deux sessions quand `nombre` vaut 2 » (l. 71) ; « `jouer` ne rend une ligne qu'au changement d'étiquette » (l. 80). `relecteur.mjs` l. 358 : le couple est `relecture.sensible` dès que `faits.exiges >= 2`. `distribuer` (l. 471-508) contrôle le nombre de sessions reçues contre `g.nombre` ou `g.manque` (l. 488) : il ne porte aucun nombre en dur.
9. **La ligne « Seconde relecture ».** `relecteur/references/prompt-session.md` l. 5 : elle ne s'écrit « que quand le geste demande deux sessions (`nombre` 2, ou `completer`) ». Texte, l. 12 : `Seconde relecture : une autre session relit la même PR. Tu ne lis pas son verdict et tu ne lui écris pas.`
10. **La relecture lit cette ligne pour le diff entier.** `relecture/SKILL.md` l. 101 : la PR est relue par deux sessions quand le prompt porte la ligne « Seconde relecture » ou que la distribution de son tour nomme deux sessions ; elle ne joue alors jamais `delta` (`Diff relu : entier — règle haute`). C'est la décision A-17, cas 13, de la spec `relecture-bornee` (A-6 de la demande du produit : une PR relue par deux sessions est relue en entier à chaque tour). Même règle : l. 167, l. 182, l. 197 ; l. 175 (une PR devenue double, `completer`, après une relecture du delta : ne pas publier, rejouer sur le diff entier) ; `relecture/references/cas-limites.md` l. 69 (cas 4 bis) et l. 88 (étape 8, cas 8) ; `relecture/references/verdict.md` l. 71. L'indépendance : `relecture/SKILL.md` l. 55, « Elle ne lit le verdict d'aucune autre session de relecture ».
11. **Le capitaine.** `fusionner/scripts/revue-exigee.mjs`, `verdictDuCapitaine` (l. 487-490) : `tourValide` de `decision-relecteur.mjs` (l. 525-532), donc `etat === 'valide'` et `valides >= exiges` sur la dernière distribution du tour ; le motif dit « deux verdicts validés de deux sessions exigés ». `fusionner/SKILL.md` l. 29 : « « double relecture exigée » (`double-relecture.mjs`) veut deux verdicts validés de deux sessions ». Une distribution `(complète)` qui nomme les deux sessions, chacune `validé` au sommet du tour, suffit déjà.
12. **Les textes qui décrivent la double relecture.** L'ADR `socle-chaine-de-production/references/adr/ADR_ALL_ARC-N-relecture-independante.md` point 2 (l. 15, « deux pour une règle de criticité haute ») et point 11 (l. 24, « une ou des sessions neuves ») ; `socle-chaine-de-production/references/docs-agents/chaine-de-production.md` l. 22 (rôle du Relecteur, « deux pour une règle haute »), l. 42 (§ 2, point 4 bis, « deux verdicts validés de deux sessions »), l. 71 (`Relecture: double`, « deux sessions de relecture ») ; `CONTEXT.md` l. 62 (« Tour » : « une ou deux sessions ») et l. 66 (« Delta d'un tour » : « pour une PR relue par deux sessions, le diff entier ») ; `fusionner/references/CONTENU.md` l. 69 (`decision-relecteur.mjs`) et l. 83 (`double-relecture.mjs`) ; l'en-tête de `decision-relecteur.mjs` l. 8-11.
13. **Les bancs qui tiennent ce comportement.**
    - `fusionner/scripts/decision-relecteur.test.mjs` : H7 (l. 139-163, deux sessions distribuées, l'attente de la seconde, le refus annoncé avec tous les verdicts) ; H14 (l. 406-421, `completer` après une règle passée à haute) ; « les règles sont ordonnées » (l. 859-899 : l. 895-896, un `incomplet` sur une PR double rend `completer` avant `reecrire`) ; A-115 (l. 584-600, la reprise `nombre: 2, preferees: ['r1', 'r2']`, l. 586) ; A-182 (2) (l. 1080-1100 : l. 1087-1089, une PR devenue double complète avant de remplacer la session au mauvais couple) ; périmètre (l. 1336, `nombre: 2`) ; A-265 (1) (l. 1396-1456 : l. 1430 et l. 1449, `nombre: 2`).
    - `relecteur/scripts/relecteur.test.mjs` : N1 à N4, N7 (l. 842, l. 867 : `[['distribuer', 2, 2, 'xhigh']]`, « une PR double : deux sessions au couple sensible ») ; N9 (l. 978-991, `completer` : une seconde session ajoutée, `(complète)`).
    - `fusionner/scripts/verdict-du-capitaine.test.mjs` l. 339-379 : un seul verdict validé ne suffit pas, deux de deux sessions, si. `fusionner/scripts/revue-exigee.test.mjs` l. 595-596 : le motif « deux verdicts validés de deux sessions exigés ».
    - `scripts/relecteur.test.mjs` l. 166 : le prompt porte une ligne qui commence par `Seconde relecture : ` et dit « Tu ne lis pas son verdict » (A-90). `scripts/relecture.test.mjs` l. 2973-3002 : la phrase de la règle haute, la ligne « Seconde relecture » mot pour mot (l. 2974), les lignes de `verdict.md` et `cas-limites.md`.
14. **Ce qui se pose chez un projet.** `decision-relecteur.mjs` est posé dans `scripts/chaine/` du projet (étape 0 de `fusionner`, `fusionner/SKILL.md` l. 16). Le Relecteur joue celui de `develop` (`relecteur.mjs`, `OUTILS` l. 115 ; `relecteur/references/CONTENU.md` l. 11) ; le capitaine aussi (`revue-exigee.mjs` l. 557-560). `relecteur.mjs`, `prompt-session.md` et le skill `relecture` vivent dans le plugin. Un projet qui n'a pas reposé le script garde `nombre: exiges`.
15. **Une garde du push en préparation.** Le ticket 4 de `relecture-bornee` (`Status: prêt pour agent`, absent de `main` : `ETIQUETTE_A_RELIRE` n'existe pas encore dans `socle-chaine-de-production/references/agent/regles.mjs`) refuse en régime 8 un `git push` vers la branche d'une PR qui porte `à-relire`.
16. **La version.** `.claude-plugin/plugin.json` porte 9.15.0. `README.md` l. 203 : « Patch pour une correction, mineure pour un skill ou un gabarit ajouté, majeure quand un skill existant change de contrat ». Le plafond d'office, qui changeait aussi un geste de la décision, est entré en mineure (9.14.0).

## Ce que le produit a décidé (2026-12-06, P-16)

1. Une PR qui exige deux relectures n'en reçoit plus qu'une par tour.
2. La seconde session n'est lancée qu'au même sommet, quand la première valide.
3. Un refus de la première renvoie la PR à l'auteur sans attendre de second verdict.
4. La seconde session reste indépendante : elle ne lit pas le verdict de la première.
5. La décision A-17, cas 13, de `relecture-bornee` ne change pas : une PR qui exige deux relectures est relue en entier à chaque tour, par chaque session, jamais en delta.

## Ce qui change, vu par le produit

- Une PR qui touche une règle haute reçoit d'abord une seule session de relecture. Si elle refuse, l'auteur reçoit le refus aussitôt, avec un seul verdict.
- Si elle valide, le Relecteur lance une seconde session, au même sommet. La PR garde `à-relire` pendant ce second avis.
- La PR passe `à-fusionner` quand la seconde valide aussi. Le capitaine exige toujours deux verdicts validés de deux sessions.
- Un tour refusé par la première coûte une session au lieu de deux. Un tour validé coûte deux sessions, comme aujourd'hui, mais en série : la PR attend deux relectures l'une après l'autre.
- Chaque session relit le diff entier, à chaque tour, comme aujourd'hui.
- Un projet en profite en reposant `scripts/chaine/decision-relecteur.mjs`. Sans cela, rien ne change chez lui.

## Décisions de conception

Proposées par la spec ; à trancher par l'architecte. Les choix qui ne sont pas évidents ont leur alternative dans `## Décisions de l'architecte

Le 2026-12-06, l'architecte adopte toutes les décisions A-1 à A-23 telles qu'écrites, et tranche les sept questions de la rédaction ainsi.

- **Q-1 — Aucune ligne quand la première session valide** (A-10). Raison : la règle « une ligne au changement d'étiquette » tient ; l'étiquette `à-relire` ne change pas pendant le second avis.
- **Q-2 — Les lignes de refus restent `refusé, double`** (A-6, A-7). Raison : l'auteur corrige à partir des verdicts écrits sur la PR, pas à partir de la ligne ; les bancs qui lisent ces lignes ne changent pas.
- **Q-3 — La reprise commence par la session qui a refusé, puis une session neuve complète** (A-13). Raison : le second avis reste porté par une session qui n'a pas lu la PR sous un autre verdict.
- **Q-4 — Le remplacement se compte une fois par avis** (A-9). Raison : avec une fois par tour, une PR dont la première session a été remplacée passerait en panne dès que la seconde se tait.
- **Q-5 — La limite de A-14 est tolérée.** Raison : la seconde session reçoit toujours la ligne « Seconde relecture » et relit le diff entier ; A-6 de `relecture-bornee` reste donc tenue par au moins une session au sommet validé.
- **Q-6 — Une version mineure par ticket** (A-21). Raison : aucune forme lue ne change, et un projet qui ne repose pas le script garde deux sessions en parallèle ; le plafond d'office est entré de la même façon.
- **Q-7 — La ligne « Seconde relecture » reste mot pour mot** (A-2). Raison : `relecture/SKILL.md` et deux bancs la lisent ; la changer n'apporte rien à la relecture.
