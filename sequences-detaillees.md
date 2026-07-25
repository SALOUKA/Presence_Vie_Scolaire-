# Présence & Vie Scolaire — Fiches de cas d'utilisation

---

## Fiche 1

**Nom** : S'authentifier
**Objectif** : Traiter la procédure de connexion à l'application (espace École ou espace Parent)
**Acteur** : Tout utilisateur du système (Enseignant, Vie scolaire, Parent)

### IDENTIFICATION

**Date** : 20/07/2026
**Responsable** : [Votre nom]
**Version** : 1.0

### PRE CONDITION

- Le système (API et base de données) fonctionne correctement ;
- L'utilisateur possède un compte actif.

### SEQUENCEMENT

**ENCHAINEMENT NOMINAL (EN)**

1. Le système invite l'utilisateur à saisir son email et son mot de passe ;
2. L'utilisateur saisit ses identifiants et valide ;
3. Le système vérifie l'existence du compte et la correspondance du mot de passe ;
4. Le système génère un jeton de connexion et redirige l'utilisateur vers l'espace correspondant à son rôle (enseignant, vie scolaire ou parent).

**EXCEPTIONS**

Point 3 de EN : compte introuvable, compte désactivé, ou mot de passe incorrect.
1. Le système affiche le message "Identifiant ou mot de passe incorrect" et vide le champ mot de passe ;
2. Reprise du séquencement au point 2 de EN.

### POST CONDITION

Authentification réussie ; l'utilisateur a accès aux fonctionnalités correspondant à son rôle.

---

## Fiche 2

**Nom** : Faire l'appel de classe en mode hors-ligne
**Objectif** : Permettre à un enseignant de saisir les présences de sa classe en l'absence de connexion réseau
**Acteur** : Enseignant

### IDENTIFICATION

**Date** : 20/07/2026
**Responsable** : [Votre nom]
**Version** : 1.0

### PRE CONDITION

- L'enseignant est authentifié ;
- Le planning et la liste des élèves de la classe ont été chargés et mis en cache local lors d'une précédente connexion ;
- La connexion réseau est absente ou instable.

### SEQUENCEMENT

**ENCHAINEMENT NOMINAL (EN)**

1. Le système détecte l'absence de connexion et affiche le bandeau "Hors ligne" ;
2. Le système affiche la liste des élèves de la classe à partir du cache local ;
3. L'enseignant sélectionne un statut de présence (présent, absent, retard, sortie) pour un élève ;
4. Le système met à jour l'affichage immédiatement et enregistre la saisie dans une file d'attente locale, avec l'horodatage réel de la saisie ;
5. Le système incrémente le compteur d'actions en attente de synchronisation ;
6. Reprise du séquencement au point 3 de EN pour chaque élève restant.

**EXCEPTIONS**

Point 2 de EN : aucune donnée n'est disponible en cache local (aucune connexion préalable n'a permis de charger la classe).
1. Le système affiche un message indiquant qu'aucune donnée hors-ligne n'est disponible pour cette classe ;
2. Fin du séquencement.

### POST CONDITION

Les saisies de présence sont enregistrées localement et en attente de synchronisation ; aucune donnée n'est perdue, même en cas de fermeture de l'application.

---

## Fiche 3

**Nom** : Synchroniser automatiquement les données
**Objectif** : Transmettre au serveur les présences saisies hors-ligne dès le retour de la connexion réseau
**Acteur** : Système (déclenchement automatique) ; Enseignant (bénéficiaire)

### IDENTIFICATION

**Date** : 20/07/2026
**Responsable** : [Votre nom]
**Version** : 1.0

### PRE CONDITION

- Des actions de présence sont en attente dans la file locale ;
- La connexion réseau vient d'être rétablie.

### SEQUENCEMENT

**ENCHAINEMENT NOMINAL (EN)**

1. Le système détecte le retour de la connexion réseau ;
2. Le système récupère la liste des actions en attente, triées par ordre chronologique de saisie ;
3. Le système transmet au serveur la première action de la liste ;
4. Le serveur vérifie l'existence d'une saisie concurrente pour le même élève, la même classe et le même jour ; en l'absence de conflit, il enregistre la présence ;
5. Le serveur confirme l'enregistrement au système ;
6. Le système supprime l'action de la file d'attente locale et décrémente le compteur ;
7. Reprise du séquencement au point 3 de EN pour l'action suivante, jusqu'à ce que la file soit vide ;
8. Le système affiche l'indicateur "Synchronisé".

**EXCEPTIONS**

Point 3 de EN : la connexion réseau est de nouveau perdue pendant la synchronisation.
1. Le système interrompt la synchronisation ;
2. Les actions non encore transmises restent dans la file d'attente locale ;
3. Fin du séquencement (une reprise automatique aura lieu au prochain retour de connexion détecté).

Point 4 de EN : une saisie concurrente existe déjà et l'emporte sur l'action en attente (règle de priorité : un enseignant l'emporte toujours sur la vie scolaire ; à rôle égal, l'horodatage le plus récent gagne).
1. Le serveur ne modifie pas la donnée existante et renvoie un indicateur de conflit ;
2. Le système supprime malgré tout l'action de la file, celle-ci ayant été traitée par le serveur bien que non appliquée ;
3. Reprise du séquencement au point 3 de EN pour l'action suivante.

### POST CONDITION

Toutes les présences saisies hors-ligne sont transmises et reflétées côté serveur ; les parents concernés par un changement de statut ont été notifiés.

---

## Fiche 4

**Nom** : Gérer une autorisation de sortie
**Objectif** : Permettre à un parent de demander une sortie exceptionnelle pour son enfant, et à la vie scolaire de traiter cette demande
**Acteur** : Parent ; Vie scolaire

### IDENTIFICATION

**Date** : 20/07/2026
**Responsable** : [Votre nom]
**Version** : 1.0

### PRE CONDITION

- Le parent est authentifié et rattaché à l'élève concerné ;
- La vie scolaire est authentifiée.

### SEQUENCEMENT

**ENCHAINEMENT NOMINAL (EN)**

1. Le parent renseigne la date, l'heure, le motif et la personne venant récupérer l'enfant, puis valide sa demande ;
2. Le système vérifie que l'élève désigné est bien rattaché à ce parent ;
3. Le système enregistre la demande avec le statut "en attente" ;
4. La vie scolaire consulte la liste des demandes en attente ;
5. La vie scolaire sélectionne une demande et choisit de la valider ou de la refuser ;
6. Le système enregistre la décision, ainsi que l'auteur et la date du traitement ;
7. Le système notifie le parent de la décision (notification dans l'application et email).

**EXCEPTIONS**

Point 2 de EN : l'élève désigné n'est pas rattaché au parent demandeur.
1. Le système refuse la demande (accès interdit) ;
2. Fin du séquencement.

### POST CONDITION

La demande d'autorisation de sortie est traitée (validée ou refusée) et le parent en a été informé.
