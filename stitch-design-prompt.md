# Prompt de design — Application « Présence & Vie Scolaire »

## Contexte général

Application web/mobile responsive de suivi de présence scolaire. Deux interfaces principales à concevoir :

1. **Interface École** : partagée par deux rôles — l'**Enseignant** (fait l'appel en classe) et la **Vie scolaire** (vérifie/valide les justificatifs d'absence et gère l'administratif).
2. **Interface Parent** : lecture seule, dédiée aux parents/tuteurs.

## Style visuel / Design system

- Design épuré, clair, accessible à des utilisateurs non-technophiles (parents, personnel administratif).
- Palette de statut intuitive : **vert** = présent, **rouge** = absent, **orange** = retard, **bleu** = sortie autorisée.
- Typographie lisible, contrastes suffisants, conforme WCAG AA.
- Interface enseignant pensée pour une saisie très rapide (gros boutons tactiles, peu d'étapes).
- Interface parent : dashboard simple affichant immédiatement le statut du jour, sans navigation complexe.
- Coins arrondis, cartes (cards) pour les statuts élèves, navigation par onglets en bas sur mobile.

---

## PARTIE 1 — Interface École (Enseignant + Vie scolaire)

### Écran commun

1. **Connexion** : champ identifiant/mot de passe, logo établissement, lien "mot de passe oublié". Après connexion, redirection selon le rôle (enseignant ou vie scolaire).

### Espace Enseignant

2. **Sélection classe / créneau** : liste des classes du jour de l'enseignant avec l'heure du créneau en cours mise en avant.
3. **Appel de classe** : liste des élèves de la classe sous forme de cartes/lignes, avec 3 boutons rapides par élève (Présent / Absent / Retard), champ motif optionnel, indicateur d'état de synchronisation en haut (« En attente de synchronisation » / « Synchronisé ») avec icône offline/online.
4. **Historique de la classe** : liste des appels précédents (par date), avec résumé du taux de présence par jour.

### Espace Vie scolaire (back-office)

5. **Tableau de bord** : vue centralisée filtrable (par classe, élève, date, type d'évènement) des absences/retards/sorties du jour, avec compteurs (nombre d'absences non justifiées, etc.).
6. **Gestion des élèves** : liste des élèves avec recherche/filtre par classe, bouton d'ajout, import en masse (Excel/CSV), fiche élève détaillée (nom, prénom, date de naissance, classe, photo, parents associés).
7. **Gestion des classes** : liste des classes, affectation des élèves et des enseignants par classe/matière/créneau.
8. **Gestion des comptes parents** : liste des comptes parents, association à un ou plusieurs élèves, gestion des droits (garde alternée, parent unique).
9. **Validation des motifs et justificatifs** : file d'attente des absences/retards à traiter, avec pour chaque cas : élève concerné, date, motif proposé (par l'enseignant ou le parent), pièce jointe/justificatif à consulter, boutons Valider / Rejeter / Modifier le motif.
10. **Gestion des autorisations de sortie** : liste des demandes de sortie anticipée (venant des enseignants ou des parents), avec détail (élève, date, heure, motif, personne venant chercher l'enfant), boutons Valider / Refuser.
11. **Rapports et statistiques** : génération de rapports d'assiduité (par élève, classe, période), export PDF/Excel, graphiques de taux d'absentéisme.
12. **Paramètres de l'établissement** : logo, coordonnées, années scolaires, niveaux de classes, gestion des utilisateurs (comptes enseignants/vie scolaire/admin).

---

## PARTIE 2 — Interface Parent

1. **Connexion / Création de compte** : connexion identifiant/mot de passe, ou création de compte via code d'invitation lié à l'élève.
2. **Tableau de bord (vue par enfant)** : cartes affichant chaque enfant rattaché au compte avec son statut du jour en gros (badge coloré présent/absent/retard/sortie) et sa photo/avatar.
3. **Détail du jour** : détail du statut de l'enfant sélectionné pour la journée en cours, avec le motif renseigné s'il y a lieu.
4. **Historique de présence** : liste chronologique des absences/retards/sorties sur une période choisie (semaine/mois/trimestre), avec filtres.
5. **Demande d'autorisation de sortie** : formulaire simple (date, heure, motif, personne venant chercher l'enfant), avec statut de la demande (en attente/validée/refusée).
6. **Justification d'absence en ligne** : formulaire pour signaler/justifier une absence, avec possibilité de joindre un fichier (certificat médical, courrier).
7. **Notifications et préférences** : historique des notifications reçues, réglages des canaux (email, push, SMS en option) et de leur fréquence.
8. **Profil** : informations de contact du parent, liste des enfants rattachés, gestion du mot de passe.

---

## Notes d'usage pour Stitch

- Générer d'abord les écrans de **Connexion**, **Appel de classe** (enseignant), **Validation des motifs** (vie scolaire) et **Tableau de bord enfants** (parent) en priorité : ce sont les écrans-clés de chaque parcours.
- Conserver la même charte graphique (couleurs de statut, typographie, style de carte) entre les deux interfaces pour une cohérence visuelle globale, tout en adaptant la densité d'information (interface école plus dense/technique, interface parent plus épurée).
- Prévoir une version mobile (parent, enseignant) et une version desktop élargie (vie scolaire, back-office).
