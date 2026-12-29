/* Les données du planning : une mise à jour ne touche que ce fichier.
   Le sens de chaque champ et de chaque statut : references/methode.md du skill creation-planning.
   Exemple fictif, à remplacer en entier. */
const TITRE = "Planning du produit";
const RELEVE = "2030-01-24"; // jour du relevé : trait rouge, libellé « aujourd'hui » et date du relevé
const DEBUT = "2030-01-07"; // premier jour de l'axe
const FIN = "2030-02-16"; // dernier jour de l'axe
const JOURS_SANS_TRAVAIL = []; // par exemple ["2030-02-01"] ; vide si l'équipe travaille tous les jours
const PLANNING = [
  { cle: "cmd", nom: "Commandes", jalons: [
    { statut: "livre", de: "2030-01-07", fin: "2030-01-10", titre: "Liste des commandes", jauge: [100, 0], test: true, texte: "Le commercial consulte ses commandes et les filtre par client." },
    { statut: "recette", de: "2030-01-10", fin: "2030-01-22", titre: "Saisie d'une commande", jauge: [100, 0], test: true, texte: "Le commercial saisit une commande. Le responsable des ventes joue la recette depuis le 23 janvier." },
    { statut: "dev", de: "2030-01-22", fin: "2030-01-31", titre: "Export du mois", jauge: [60, 15], texte: "Le fichier est produit. Il reste le choix des colonnes et l'envoi par e-mail." },
    { statut: "bloque", fin: null, titre: "Reprise des anciennes commandes", jauge: [0, 0], texte: "Le client doit envoyer le fichier de ses anciennes commandes." },
  ] },
  { cle: "fac", nom: "Factures", jalons: [
    { statut: "attente", de: "2030-01-14", fin: "2030-01-23", titre: "Facture en PDF", jauge: [100, 0], test: true, texte: "Le comptable ouvre et télécharge une facture. La recette n'a pas commencé." },
    { statut: "spec", de: "2030-01-31", fin: "2030-02-08", titre: "Relance des impayés", jauge: [0, 0], texte: "Le comptable enverra une relance. Les écrans sont décrits, le développement n'est pas commencé." },
    { statut: "faire", fin: null, titre: "Paiement en ligne", jauge: [0, 0], texte: "Le client paiera sa facture en ligne. Le besoin n'est pas encore décrit." },
  ] },
];
