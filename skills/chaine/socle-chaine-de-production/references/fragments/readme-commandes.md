| `pnpm check:tickets`                                 | le gate des tickets (`Status:`, `Type:`, `Règles:`, `Blocked by:`, format prêt pour agent) |
| `pnpm check:tests-du-projet`                         | les tests que le projet a écrits pour ses scripts, et ceux d'un script du plugin qu'il a adapté |
| `node scripts/docs/ticket-libre.mjs <id>`            | un ticket est-il libre ? à lancer avant de coder                                                        |
| `node scripts/docs/next-id.mjs <TYPE> <CTX> <TRI>`   | le prochain numéro libre d'un type, d'un contexte et d'un trigramme (`SPEC ALL SOC`, `ADR ALL ARC`)     |
| `node scripts/docs/next-id.mjs <SPEC>`               | le prochain index de ticket d'une spec, sur deux chiffres (`SPEC_ALL_SOC-1` → `79`)                     |
| `node scripts/docs/avancement.mjs <sujet/x\|SPEC>`   | l'avancement d'un chantier, sans réveiller le conducteur                                                |
