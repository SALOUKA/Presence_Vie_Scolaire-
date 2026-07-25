# Présence & Vie Scolaire — Dictionnaire de données

Légende des contraintes : **PK** = clé primaire, **FK** = clé étrangère, **UQ** = unique, **NN** = non nul (requis), **∅** = nullable (optionnel).

---

## `etablissements`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique de l'établissement | PK |
| `nom` | texte | Nom de l'établissement | NN |
| `adresse` | texte | Adresse postale | ∅ |
| `logo_url` | texte | URL du logo affiché dans l'interface | ∅ |
| `date_creation` | date/heure | Date de création de l'enregistrement | NN, défaut = maintenant |
| `date_modification` | date/heure | Date de dernière modification | NN, défaut = maintenant |

## `annees_scolaires`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique de l'année scolaire | PK |
| `etablissement_id` | uuid | Établissement propriétaire | FK → `etablissements.id`, NN |
| `libelle` | texte | Libellé de l'année (ex. "2025-2026") | NN, UQ avec `etablissement_id` |
| `date_debut` | date | Date de début de l'année scolaire | NN |
| `date_fin` | date | Date de fin de l'année scolaire | NN |
| `est_courante` | booléen | Indique s'il s'agit de l'année active | NN, défaut = faux ; UQ partielle sur `etablissement_id` (une seule année courante par établissement) |
| `date_creation` | date/heure | Date de création de l'enregistrement | NN, défaut = maintenant |

## `niveaux`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique du niveau | PK |
| `etablissement_id` | uuid | Établissement propriétaire | FK → `etablissements.id`, NN |
| `nom` | texte | Nom du niveau (ex. "6ème") | NN, UQ avec `etablissement_id` |
| `ordre_affichage` | entier court | Ordre de tri dans les listes déroulantes | NN, défaut = 0 |

## `classes`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique de la classe | PK |
| `annee_scolaire_id` | uuid | Année scolaire à laquelle appartient la classe | FK → `annees_scolaires.id`, NN |
| `niveau_id` | uuid | Niveau de la classe | FK → `niveaux.id`, NN |
| `nom` | texte | Nom de la classe (ex. "6ème A") | NN, UQ avec `annee_scolaire_id` |
| `salle` | texte | Salle habituelle de la classe | ∅ |
| `enseignant_id` | uuid | Enseignant principal de la classe | FK → `utilisateurs.id`, ∅ |
| `date_creation` | date/heure | Date de création de l'enregistrement | NN, défaut = maintenant |
| `date_modification` | date/heure | Date de dernière modification | NN, défaut = maintenant |

## `utilisateurs`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique du compte | PK |
| `etablissement_id` | uuid | Établissement de rattachement | FK → `etablissements.id`, NN |
| `role` | énumération `role_utilisateur` | Rôle du compte (droits associés) | NN |
| `nom_complet` | texte | Nom complet affiché | NN |
| `email` | texte (insensible à la casse) | Adresse email — identifiant de connexion | NN, UQ |
| `telephone` | texte | Numéro de téléphone | ∅ |
| `mot_de_passe_hash` | texte | Hash bcrypt du mot de passe | NN |
| `fonction` | texte | Intitulé de fonction (ex. "Professeure de Français") | ∅ |
| `actif` | booléen | Compte actif ou désactivé | NN, défaut = vrai |
| `deux_facteurs_active` | booléen | Authentification à deux facteurs activée | NN, défaut = faux |
| `deux_facteurs_secret` | texte | Secret TOTP (si 2FA activée) | ∅ |
| `date_creation` | date/heure | Date de création du compte | NN, défaut = maintenant |
| `date_modification` | date/heure | Date de dernière modification | NN, défaut = maintenant |

## `codes_invitation`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique du code | PK |
| `code` | texte | Code à 8 caractères transmis au parent | NN, UQ |
| `eleve_id` | uuid | Élève auquel le code donne accès | FK → `eleves.id`, NN |
| `cree_par` | uuid | Membre du personnel ayant généré le code | FK → `utilisateurs.id`, ∅ |
| `utilise_par` | uuid | Parent ayant consommé le code | FK → `utilisateurs.id`, ∅ |
| `date_utilisation` | date/heure | Date d'utilisation du code | ∅ |
| `date_expiration` | date/heure | Date limite de validité (7 jours après création) | ∅ |
| `date_creation` | date/heure | Date de création de l'enregistrement | NN, défaut = maintenant |

## `parents_eleves`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique du lien | PK |
| `parent_id` | uuid | Compte parent | FK → `utilisateurs.id`, NN |
| `eleve_id` | uuid | Élève rattaché | FK → `eleves.id`, NN |
| `type_garde` | énumération `type_garde` | Type de garde du parent sur l'élève | NN, défaut = `unique` ; UQ avec `(parent_id, eleve_id)` |
| `date_creation` | date/heure | Date de création du lien | NN, défaut = maintenant |

## `eleves`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique de l'élève | PK |
| `classe_id` | uuid | Classe d'affectation | FK → `classes.id`, NN |
| `prenom` | texte | Prénom de l'élève | NN |
| `nom` | texte | Nom de l'élève | NN |
| `date_naissance` | date | Date de naissance | NN |
| `photo_url` | texte | URL de la photo de profil | ∅ |
| `couleur_avatar_index` | entier | Index de couleur pour l'avatar généré (UI) | NN, défaut = 0 |
| `date_creation` | date/heure | Date de création de l'enregistrement | NN, défaut = maintenant |
| `date_modification` | date/heure | Date de dernière modification | NN, défaut = maintenant |

## `creneaux`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique du créneau | PK |
| `classe_id` | uuid | Classe concernée | FK → `classes.id`, NN |
| `enseignant_id` | uuid | Enseignant assurant le créneau | FK → `utilisateurs.id`, NN |
| `matiere` | texte | Matière enseignée | NN |
| `libelle` | texte | Libellé du créneau (ex. "Créneau 1") | NN |
| `jour_semaine` | entier court | Jour de la semaine (1 = lundi ... 7 = dimanche) | NN |
| `heure_debut` | heure | Heure de début | NN |
| `heure_fin` | heure | Heure de fin | NN |
| `date_creation` | date/heure | Date de création de l'enregistrement | NN, défaut = maintenant |

## `presences`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique de l'enregistrement de présence | PK |
| `eleve_id` | uuid | Élève concerné | FK → `eleves.id`, NN |
| `classe_id` | uuid | Classe concernée | FK → `classes.id`, NN |
| `creneau_id` | uuid | Créneau pendant lequel la saisie a eu lieu | FK → `creneaux.id`, ∅ |
| `date` | date | Jour concerné par la présence | NN, UQ avec `(eleve_id, classe_id)` |
| `statut` | énumération `statut_presence` | Statut de présence saisi | NN |
| `motif` | texte | Motif associé (absence, retard, sortie) | ∅ |
| `saisi_par` | uuid | Utilisateur ayant réalisé la saisie | FK → `utilisateurs.id`, NN |
| `etat_synchro` | énumération `etat_synchronisation` | État de synchronisation côté serveur | NN, défaut = `synchronise` |
| `horodatage_saisie` | date/heure | Horodatage réel de la saisie (utilisé pour la résolution de conflit) | NN, défaut = maintenant |
| `date_creation` | date/heure | Date de création de l'enregistrement | NN, défaut = maintenant |
| `date_modification` | date/heure | Date de dernière modification | NN, défaut = maintenant |

## `justificatifs`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique du justificatif | PK |
| `eleve_id` | uuid | Élève concerné | FK → `eleves.id`, NN |
| `presence_id` | uuid | Enregistrement de présence justifié | FK → `presences.id`, ∅ |
| `type` | énumération `type_justificatif` | Type de justificatif | NN |
| `date` | date | Date concernée par le justificatif | NN |
| `motif` | texte | Motif détaillé fourni par le parent | NN |
| `piece_jointe_url` | texte | URL du fichier joint | ∅ |
| `piece_jointe_nom` | texte | Nom du fichier joint | ∅ |
| `soumis_par` | uuid | Utilisateur ayant soumis le justificatif | FK → `utilisateurs.id`, NN |
| `statut` | énumération `statut_justificatif` | Statut de traitement | NN, défaut = `en_attente` |
| `traite_par` | uuid | Membre du personnel ayant traité la demande | FK → `utilisateurs.id`, ∅ |
| `date_traitement` | date/heure | Date de traitement | ∅ |
| `date_creation` | date/heure | Date de soumission | NN, défaut = maintenant |

## `autorisations_sortie`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique de la demande | PK |
| `eleve_id` | uuid | Élève concerné | FK → `eleves.id`, NN |
| `date` | date | Date de la sortie | NN |
| `heure` | heure | Heure de la sortie | NN |
| `motif` | texte | Motif de la sortie | NN |
| `personne_recuperation` | texte | Personne venant récupérer l'élève | NN |
| `demande_par` | uuid | Utilisateur ayant fait la demande | FK → `utilisateurs.id`, NN |
| `statut` | énumération `statut_sortie` | Statut de traitement | NN, défaut = `en_attente` |
| `traite_par` | uuid | Membre du personnel ayant traité la demande | FK → `utilisateurs.id`, ∅ |
| `date_traitement` | date/heure | Date de traitement | ∅ |
| `date_creation` | date/heure | Date de soumission | NN, défaut = maintenant |

## `notifications`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique de la notification | PK |
| `destinataire_id` | uuid | Utilisateur destinataire | FK → `utilisateurs.id`, NN |
| `eleve_id` | uuid | Élève concerné par la notification | FK → `eleves.id`, ∅ |
| `type` | énumération `type_notification` | Type d'évènement notifié | NN |
| `message` | texte | Contenu textuel de la notification | NN |
| `lu` | booléen | Notification lue ou non par le destinataire | NN, défaut = faux |
| `date_creation` | date/heure | Date d'émission de la notification | NN, défaut = maintenant |

## `preferences_notification`

| Champ | Type | Description | Contraintes |
|---|---|---|---|
| `id` | uuid | Identifiant unique de l'enregistrement de préférences | PK |
| `utilisateur_id` | uuid | Utilisateur concerné | FK → `utilisateurs.id`, NN, UQ |
| `email_active` | booléen | Notifications par email activées | NN, défaut = vrai |
| `push_active` | booléen | Notifications push activées | NN, défaut = vrai |
| `sms_active` | booléen | Notifications SMS activées | NN, défaut = faux |
| `frequence` | énumération `frequence_notification` | Fréquence d'envoi souhaitée | NN, défaut = `temps_reel` |
| `date_modification` | date/heure | Date de dernière modification des préférences | NN, défaut = maintenant |

---

## Domaines de valeurs (énumérations)

| Énumération | Valeurs possibles | Utilisée par |
|---|---|---|
| `role_utilisateur` | `admin`, `vie_scolaire`, `enseignant`, `parent` | `utilisateurs.role` |
| `statut_presence` | `present`, `absent`, `retard`, `sortie` | `presences.statut` |
| `etat_synchronisation` | `synchronise`, `en_attente` | `presences.etat_synchro` |
| `statut_justificatif` | `en_attente`, `valide`, `rejete` | `justificatifs.statut` |
| `type_justificatif` | `absence`, `retard` | `justificatifs.type` |
| `statut_sortie` | `en_attente`, `valide`, `refuse` | `autorisations_sortie.statut` |
| `type_garde` | `unique`, `partagee` | `parents_eleves.type_garde` |
| `type_notification` | `absence`, `retard`, `sortie`, `info` | `notifications.type` |
| `frequence_notification` | `temps_reel`, `resume_quotidien` | `preferences_notification.frequence` |
