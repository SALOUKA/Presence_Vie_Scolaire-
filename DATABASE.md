# Présence & Vie Scolaire — Structure de la base de données

Base **PostgreSQL** (hébergée sur Supabase), schéma défini et généré via **Prisma 7** (`backend/prisma/schema.prisma`). 14 tables, toutes en `snake_case`, clés primaires en `uuid` (`gen_random_uuid()`).

## Vue d'ensemble (diagramme entité-relation)

```mermaid
erDiagram
    etablissements ||--o| annees_scolaires : "1 année courante"
    etablissements ||--o{ niveaux : possède
    etablissements ||--o{ utilisateurs : emploie
    annees_scolaires ||--o{ classes : contient
    niveaux ||--o{ classes : classe
    utilisateurs ||--o{ classes : "enseignant principal"
    classes ||--o{ eleves : inscrit
    classes ||--o{ creneaux : planning
    classes ||--o{ presences : appels
    utilisateurs ||--o{ creneaux : enseigne
    eleves ||--o{ presences : concerne
    eleves ||--o{ parents_eleves : "lié à"
    utilisateurs ||--o{ parents_eleves : "parent de"
    eleves ||--o{ codes_invitation : "code pour"
    eleves ||--o{ justificatifs : soumet
    eleves ||--o{ autorisations_sortie : demande
    eleves ||--o{ notifications : concerne
    presences ||--o{ justificatifs : justifie
    creneaux ||--o{ presences : "pendant"
    utilisateurs ||--o{ notifications : reçoit
    utilisateurs ||--o| preferences_notification : configure
    utilisateurs ||--o{ justificatifs : "soumet / traite"
    utilisateurs ||--o{ autorisations_sortie : "demande / traite"
```

## Table des matières

1. [etablissements](#etablissements)
2. [annees_scolaires](#annees_scolaires)
3. [niveaux](#niveaux)
4. [classes](#classes)
5. [utilisateurs](#utilisateurs)
6. [codes_invitation](#codes_invitation)
7. [parents_eleves](#parents_eleves)
8. [eleves](#eleves)
9. [creneaux](#creneaux)
10. [presences](#presences)
11. [justificatifs](#justificatifs)
12. [autorisations_sortie](#autorisations_sortie)
13. [notifications](#notifications)
14. [preferences_notification](#preferences_notification)
15. [Enums](#enums)

---

### `etablissements`

Table racine — un établissement scolaire. Toutes les autres données en dépendent, directement ou indirectement.

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `nom` | text | requis |
| `adresse` | text | nullable |
| `logo_url` | text | nullable |
| `date_creation` | timestamptz | défaut `now()` |
| `date_modification` | timestamptz | défaut `now()` |

**Relations** : 1 → 1 `annees_scolaires` (année courante), 1 → N `niveaux`, 1 → N `utilisateurs`.

---

### `annees_scolaires`

L'année scolaire active d'un établissement (ex. "2025-2026").

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `etablissement_id` | uuid | FK → `etablissements.id`, `onDelete: Cascade` |
| `libelle` | text | requis |
| `date_debut` | date | requis |
| `date_fin` | date | requis |
| `est_courante` | boolean | défaut `false` |
| `date_creation` | timestamptz | défaut `now()` |

**Contraintes uniques** :
- `(etablissement_id, libelle)` — pas deux fois le même libellé pour un établissement.
- `etablissement_id` unique **partiel** (`where est_courante`) — **une seule** année marquée courante par établissement.

**Relations** : N → 1 `etablissements` ; 1 → N `classes`.

---

### `niveaux`

Les niveaux scolaires d'un établissement (ex. "6ème", "5ème"...).

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `etablissement_id` | uuid | FK → `etablissements.id`, `onDelete: Cascade` |
| `nom` | text | requis |
| `ordre_affichage` | smallint | défaut `0` — ordre de tri dans les listes |

**Contrainte unique** : `(etablissement_id, nom)`.

**Relations** : N → 1 `etablissements` ; 1 → N `classes`.

---

### `classes`

Une classe (ex. "6ème A") pour une année scolaire donnée.

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `annee_scolaire_id` | uuid | FK → `annees_scolaires.id`, `onDelete: Cascade` |
| `niveau_id` | uuid | FK → `niveaux.id` |
| `nom` | text | requis |
| `salle` | text | nullable |
| `enseignant_id` | uuid | FK → `utilisateurs.id`, **nullable** — enseignant principal |
| `date_creation` | timestamptz | défaut `now()` |
| `date_modification` | timestamptz | défaut `now()` |

**Contrainte unique** : `(annee_scolaire_id, nom)` — pas deux classes de même nom la même année.
**Index** : `enseignant_id`, `niveau_id`.

**Relations** : N → 1 `annees_scolaires`, N → 1 `niveaux`, N → 1 `utilisateurs` (enseignant principal, optionnel) ; 1 → N `eleves`, `creneaux`, `presences`.

---

### `utilisateurs`

Table unique pour **tous** les comptes, quel que soit le rôle (admin, vie scolaire, enseignant, parent).

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `etablissement_id` | uuid | FK → `etablissements.id`, `onDelete: Cascade` |
| `role` | enum `role_utilisateur` | requis |
| `nom_complet` | text | requis |
| `email` | citext | **unique** (insensible à la casse) |
| `telephone` | text | nullable |
| `mot_de_passe_hash` | text | requis — hash bcrypt |
| `fonction` | text | nullable (ex. "Professeure de Français") |
| `actif` | boolean | défaut `true` |
| `deux_facteurs_active` | boolean | défaut `false` |
| `deux_facteurs_secret` | text | nullable |
| `date_creation` | timestamptz | défaut `now()` |
| `date_modification` | timestamptz | défaut `now()` |

**Index** : `etablissement_id`, `role`.

**Relations** (nombreuses, un seul compte peut cumuler plusieurs casquettes selon son rôle) :
- 1 → N `classes` (en tant qu'enseignant principal)
- 1 → N `creneaux` (en tant qu'enseignant)
- 1 → N `presences` (en tant que saisisseur)
- 1 → N `parents_eleves` (en tant que parent)
- 1 → N `codes_invitation` (créés et/ou utilisés)
- 1 → N `justificatifs` (soumis et/ou traités)
- 1 → N `autorisations_sortie` (demandées et/ou traitées)
- 1 → N `notifications` (destinataire)
- 1 → 1 `preferences_notification`

---

### `codes_invitation`

Code à usage unique permettant à un parent de créer son propre compte, rattaché à un élève.

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `code` | text | **unique** — 8 caractères (alphabet sans caractères ambigus) |
| `eleve_id` | uuid | FK → `eleves.id`, `onDelete: Cascade` |
| `cree_par` | uuid | FK → `utilisateurs.id`, nullable — membre du personnel qui a généré le code |
| `utilise_par` | uuid | FK → `utilisateurs.id`, nullable — parent qui s'est inscrit avec |
| `date_utilisation` | timestamptz | nullable |
| `date_expiration` | timestamptz | nullable — 7 jours après création |
| `date_creation` | timestamptz | défaut `now()` |

**Index** : `eleve_id`.

**Cycle de vie** : créé par la vie scolaire (`POST /eleves/:id/code-invitation`) → transmis au parent → consommé une seule fois (`POST /auth/register-with-code`, qui vérifie l'expiration et l'absence d'utilisation préalable, crée le compte parent + le lien `parents_eleves`, puis marque le code comme utilisé).

---

### `parents_eleves`

Table de liaison N↔N entre parents (`utilisateurs` de rôle `parent`) et élèves — permet la garde partagée (plusieurs parents pour un même élève).

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `parent_id` | uuid | FK → `utilisateurs.id`, `onDelete: Cascade` |
| `eleve_id` | uuid | FK → `eleves.id`, `onDelete: Cascade` |
| `type_garde` | enum `type_garde` | défaut `unique` |
| `date_creation` | timestamptz | défaut `now()` |

**Contrainte unique** : `(parent_id, eleve_id)` — un parent n'est lié qu'une fois au même élève.
**Index** : `parent_id`, `eleve_id`.

---

### `eleves`

Un élève.

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `classe_id` | uuid | FK → `classes.id` |
| `prenom` | text | requis |
| `nom` | text | requis |
| `date_naissance` | date | requis |
| `photo_url` | text | nullable |
| `couleur_avatar_index` | int | défaut `0` — sélectionne une couleur d'avatar côté UI |
| `date_creation` | timestamptz | défaut `now()` |
| `date_modification` | timestamptz | défaut `now()` |

**Index** : `classe_id`, `(nom, prenom)` (recherche).

**Relations** : N → 1 `classes` ; 1 → N `presences`, `parents_eleves`, `codes_invitation`, `justificatifs`, `autorisations_sortie`, `notifications`.

---

### `creneaux`

Un créneau récurrent de l'emploi du temps : une classe, un enseignant, un jour de la semaine, un horaire.

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `classe_id` | uuid | FK → `classes.id`, `onDelete: Cascade` |
| `enseignant_id` | uuid | FK → `utilisateurs.id` — **requis** (contrairement à `classes.enseignant_id`) |
| `matiere` | text | requis |
| `libelle` | text | requis (ex. "Créneau 1") |
| `jour_semaine` | smallint | requis — **1 = lundi ... 7 = dimanche** |
| `heure_debut` | time | requis |
| `heure_fin` | time | requis |
| `date_creation` | timestamptz | défaut `now()` |

**Index** : `classe_id`, `enseignant_id`.

**Relations** : N → 1 `classes`, N → 1 `utilisateurs` ; 1 → N `presences`.

**Remarque** : c'est ce qui détermine "Mes classes du jour" côté enseignant (`GET /creneaux/mon-planning`, filtré sur `enseignant_id` + `jour_semaine` du jour courant). Gestion complète (CRUD) exposée à la vie scolaire via `/creneaux`.

---

### `presences`

Le cœur métier : un enregistrement d'appel pour un élève, une classe, un jour donné.

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `eleve_id` | uuid | FK → `eleves.id`, `onDelete: Cascade` |
| `classe_id` | uuid | FK → `classes.id`, `onDelete: Cascade` |
| `creneau_id` | uuid | FK → `creneaux.id`, nullable |
| `date` | date | requis |
| `statut` | enum `statut_presence` | requis |
| `motif` | text | nullable |
| `saisi_par` | uuid | FK → `utilisateurs.id` — qui a fait la saisie |
| `etat_synchro` | enum `etat_synchronisation` | défaut `synchronise` |
| `horodatage_saisie` | timestamptz | défaut `now()` — utilisé pour la résolution de conflits |
| `date_creation` | timestamptz | défaut `now()` |
| `date_modification` | timestamptz | défaut `now()` |

**Contrainte unique** : `(eleve_id, classe_id, date)` — **un seul enregistrement de présence par élève/classe/jour** ; toute nouvelle saisie du même jour passe par une logique de mise à jour (et de résolution de conflit) plutôt que par une création.

**Index** : `(classe_id, date)`, `date`, `eleve_id`, `statut`, `etat_synchro` (partiel, `en_attente`).

**Relations** : N → 1 `eleves`, `classes`, `creneaux` (optionnel), `utilisateurs` (saisisseur) ; 1 → N `justificatifs`.

**Règle de résolution de conflit** (appliquée par `POST /presences/appel`) : la saisie d'un **enseignant** l'emporte toujours sur celle de la **vie scolaire** ; à rôle identique, l'**horodatage le plus récent** gagne ; une saisie plus ancienne et perdante est rejetée (l'enregistrement existant est renvoyé inchangé).

---

### `justificatifs`

Un justificatif d'absence ou de retard soumis (par un parent, généralement) et à valider par la vie scolaire.

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `eleve_id` | uuid | FK → `eleves.id`, `onDelete: Cascade` |
| `presence_id` | uuid | FK → `presences.id`, nullable |
| `type` | enum `type_justificatif` | requis |
| `date` | date | requis |
| `motif` | text | requis |
| `piece_jointe_url` | text | nullable |
| `piece_jointe_nom` | text | nullable |
| `soumis_par` | uuid | FK → `utilisateurs.id` |
| `statut` | enum `statut_justificatif` | défaut `en_attente` |
| `traite_par` | uuid | FK → `utilisateurs.id`, nullable |
| `date_traitement` | timestamptz | nullable |
| `date_creation` | timestamptz | défaut `now()` |

**Index** : `eleve_id`, `statut`.

**Relations** : N → 1 `eleves`, `presences` (optionnel), `utilisateurs` (soumis par / traité par).

---

### `autorisations_sortie`

Une demande d'autorisation de sortie exceptionnelle pour un élève.

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `eleve_id` | uuid | FK → `eleves.id`, `onDelete: Cascade` |
| `date` | date | requis |
| `heure` | time | requis |
| `motif` | text | requis |
| `personne_recuperation` | text | requis |
| `demande_par` | uuid | FK → `utilisateurs.id` |
| `statut` | enum `statut_sortie` | défaut `en_attente` |
| `traite_par` | uuid | FK → `utilisateurs.id`, nullable |
| `date_traitement` | timestamptz | nullable |
| `date_creation` | timestamptz | défaut `now()` |

**Index** : `eleve_id`, `statut`.

**Relations** : N → 1 `eleves`, `utilisateurs` (demandé par / traité par).

---

### `notifications`

Une notification enregistrée pour un destinataire (généralement un parent), envoyée en parallèle par email via `NotificationsService`/`MailService`.

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `destinataire_id` | uuid | FK → `utilisateurs.id`, `onDelete: Cascade` |
| `eleve_id` | uuid | FK → `eleves.id`, nullable, `onDelete: Cascade` |
| `type` | enum `type_notification` | requis |
| `message` | text | requis |
| `lu` | boolean | défaut `false` |
| `date_creation` | timestamptz | défaut `now()` |

**Index** : `destinataire_id`, `destinataire_id` (partiel, `where not lu` — accélère le comptage des non-lues).

**Relations** : N → 1 `utilisateurs`, `eleves` (optionnel).

**Déclencheurs** : changement de statut de présence (hors "présent"), traitement d'un justificatif, traitement d'une autorisation de sortie.

---

### `preferences_notification`

Préférences de canal/fréquence de notification, par utilisateur.

| Colonne | Type | Contraintes |
|---|---|---|
| `id` | uuid | PK |
| `utilisateur_id` | uuid | FK → `utilisateurs.id`, **unique**, `onDelete: Cascade` |
| `email_active` | boolean | défaut `true` |
| `push_active` | boolean | défaut `true` |
| `sms_active` | boolean | défaut `false` |
| `frequence` | enum `frequence_notification` | défaut `temps_reel` |
| `date_modification` | timestamptz | défaut `now()` |

**Relations** : 1 → 1 `utilisateurs`.

---

## Enums

| Enum | Valeurs |
|---|---|
| `role_utilisateur` | `admin`, `vie_scolaire`, `enseignant`, `parent` |
| `statut_presence` | `present`, `absent`, `retard`, `sortie` |
| `etat_synchronisation` | `synchronise`, `en_attente` |
| `statut_justificatif` | `en_attente`, `valide`, `rejete` |
| `type_justificatif` | `absence`, `retard` |
| `statut_sortie` | `en_attente`, `valide`, `refuse` |
| `type_garde` | `unique`, `partagee` |
| `type_notification` | `absence`, `retard`, `sortie`, `info` |
| `frequence_notification` | `temps_reel`, `resume_quotidien` |

## Notes générales

- Toutes les clés primaires sont des `uuid` générés côté base (`gen_random_uuid()`).
- La plupart des suppressions en cascade (`onDelete: Cascade`) partent de `eleves` et `utilisateurs` : supprimer un élève ou un utilisateur nettoie automatiquement ses données dépendantes (présences, justificatifs, notifications, liens parents, etc.).
- `email` sur `utilisateurs` est de type `citext` (comparaison insensible à la casse) pour éviter les doublons de connexion liés à la casse.
- Le schéma est **multi-établissement** dès sa conception (`etablissement_id` propagé transitivement), même si la version actuelle de l'application n'en exploite qu'un seul.
