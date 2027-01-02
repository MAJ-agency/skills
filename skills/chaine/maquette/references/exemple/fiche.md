---
id: SCR_ALL_LIC-1
title: La confirmation d'un renouvellement
module: licences
persona: gestionnaire
rules: []
devices: [ordinateur]
boards:
  - { file: SCR_ALL_LIC-1.normal.ordinateur.html, state: normal, device: ordinateur }
notApplicable:
  - { state: vide, device: ordinateur, reason: l'écran s'ouvre seulement après un renouvellement enregistré }
  - { state: refus, device: ordinateur, reason: un refus s'affiche sur l'écran du renouvellement }
  - { state: charge, device: ordinateur, reason: une seule licence et trois valeurs courtes }
canvas: "https://exemple.invalid/canevas#SCR_ALL_LIC-1"
validation:
  by: Prénom Nom
  date: 2027-01-02
  boards:
    - { file: SCR_ALL_LIC-1.normal.ordinateur.html, sha256: "340877ec036eccf978cab092b59a90758f52372dff529b30b33213c049d67e38" }
---

# La confirmation d'un renouvellement
