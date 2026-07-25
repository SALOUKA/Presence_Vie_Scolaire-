# Présence & Vie Scolaire — Cas d'utilisation et diagrammes de séquence

## 1. Acteurs

| Acteur | Description |
|---|---|
| **Enseignant** | Membre du personnel enseignant. Fait l'appel dans ses classes, y compris hors connexion, et consulte son historique. |
| **Vie scolaire (Éducateur)** | Personnel administratif/pédagogique. Gère les élèves, les classes, l'emploi du temps, les comptes parents, et traite justificatifs et autorisations de sortie. |
| **Parent / tuteur légal** | Suit la présence de son ou ses enfants, soumet des justificatifs, demande des autorisations de sortie, reçoit des notifications. |
| **Admin** | Rôle technique de plus haut niveau (gestion de l'établissement) — peu exposé dans l'interface actuelle, hérite des droits de la vie scolaire. |
| **Système (acteur secondaire)** | Le backend lui-même lorsqu'il agit de façon autonome : envoi d'emails de notification, synchronisation automatique des données hors-ligne. |

Les quatre premiers acteurs sont des acteurs **principaux** (humains, déclenchent les cas d'utilisation). Le "Système" est un acteur **secondaire**, sollicité en réaction à une action d'un acteur principal.

---

## 2. Cas d'utilisation par acteur

### 2.1 Enseignant

| Cas d'utilisation | Description |
|---|---|
| **Se connecter** | S'authentifie avec email + mot de passe pour accéder à l'espace École. |
| **Consulter ses classes du jour** | Affiche la liste de ses créneaux planifiés pour la journée en cours (planning). |
| **Faire l'appel** | Pour chaque élève d'une classe, saisit un statut de présence (présent, absent, retard, sortie) et un motif optionnel. |
| **Travailler hors connexion** | Continue à faire l'appel même sans réseau ; les saisies sont mises en file d'attente locale. |
| **Synchroniser les saisies en attente** | Renvoie au serveur les actions accumulées hors-ligne dès le retour de la connexion (automatique ou manuel). |
| **Consulter l'historique de ses classes** | Visualise les statistiques de présence passées de ses classes (par jour, par statut). |

### 2.2 Vie scolaire (Éducateur)

| Cas d'utilisation | Description |
|---|---|
| **Se connecter** | S'authentifie avec email + mot de passe pour accéder à l'espace École. |
| **Consulter le tableau de bord** | Vue d'ensemble de l'activité du jour (taux de présence, absences, retards). |
| **Gérer les élèves** | Recherche, consultation de fiche détaillée, création d'un nouvel élève. |
| **Gérer les classes** | Création d'une classe, modification (nom, niveau, salle, enseignant principal). |
| **Gérer l'emploi du temps** | Création, modification et suppression des créneaux (jour, horaire, matière, enseignant) d'une classe. |
| **Générer un code d'invitation parent** | Sélectionne un élève et génère un code à usage unique à transmettre à un parent pour qu'il crée son compte. |
| **Consulter les comptes parents** | Liste les comptes parents existants et les élèves auxquels ils sont rattachés. |
| **Traiter un justificatif** | Valide ou rejette un justificatif d'absence/retard soumis par un parent. |
| **Traiter une autorisation de sortie** | Valide ou refuse une demande de sortie exceptionnelle soumise par un parent. |
| **Consulter les rapports** | Visualise des statistiques de présence agrégées sur une période et par classe. |
| **Gérer les paramètres de l'établissement** | Modifie les informations de l'établissement et consulte la liste des comptes du personnel. |

### 2.3 Parent / tuteur légal

| Cas d'utilisation | Description |
|---|---|
| **Créer un compte via code d'invitation** | Saisit le code fourni par la vie scolaire, son nom, son email et un mot de passe pour créer son propre compte. |
| **Se connecter** | S'authentifie avec email + mot de passe pour accéder à l'espace Parent. |
| **Consulter la liste de ses enfants** | Affiche ses enfants rattachés avec leur statut de présence du jour. |
| **Consulter la fiche d'un enfant** | Visualise le détail d'un enfant : taux de présence, historique des statuts. |
| **Soumettre un justificatif** | Transmet un motif (et éventuellement une pièce jointe) pour justifier une absence ou un retard. |
| **Demander une autorisation de sortie** | Formule une demande de sortie exceptionnelle (date, heure, motif, personne récupérant l'enfant). |
| **Consulter ses notifications** | Liste les notifications reçues (absence, retard, sortie, info) et les marque comme lues. |
| **Gérer ses préférences de notification** | Active/désactive les canaux (email, push, SMS) et choisit la fréquence (temps réel ou résumé quotidien). |

### 2.4 Système (acteur secondaire)

| Cas d'utilisation | Description |
|---|---|
| **Envoyer une notification email** | Déclenché automatiquement lors d'un changement de statut de présence, du traitement d'un justificatif ou d'une autorisation de sortie ; envoie un email réel au(x) parent(s) concerné(s). |
| **Résoudre un conflit de saisie** | Déclenché lors d'une saisie de présence concurrente ; applique la règle de priorité (enseignant > vie scolaire, puis horodatage le plus récent) pour déterminer la donnée à conserver. |

---

## 3. Diagrammes de séquence (description textuelle)

### 3.1 Connexion à l'application

**Acteurs impliqués** : Utilisateur (Enseignant / Vie scolaire / Parent), Frontend (Angular), Backend (API), Base de données.

1. L'utilisateur saisit son email et son mot de passe puis valide le formulaire.
2. Le Frontend envoie une requête `POST /auth/login` au Backend avec les identifiants.
3. Le Backend recherche l'utilisateur par email en base de données.
4. Le Backend compare le mot de passe fourni au hash stocké (bcrypt).
5. Si la vérification échoue, le Backend renvoie une erreur 401 ; le Frontend affiche un message d'erreur.
6. Si la vérification réussit, le Backend génère un jeton JWT (contenant l'identifiant utilisateur et son rôle) et le renvoie avec les informations du profil.
7. Le Frontend stocke le jeton (en session, isolé par onglet) et redirige l'utilisateur vers l'espace correspondant à son rôle (enseignant, éducateur, ou parent).

### 3.2 Faire l'appel en mode hors connexion, puis synchronisation automatique

**Acteurs impliqués** : Enseignant, Frontend (Angular + IndexedDB), Backend, Système (notification email), Parent.

1. L'enseignant ouvre l'écran d'appel d'une classe ; le Frontend tente de charger la liste des élèves depuis le Backend.
2. La connexion réseau est perdue (détectée par le Frontend).
3. L'enseignant sélectionne un statut (ex. "absent") pour un élève.
4. Le Frontend met à jour l'affichage immédiatement (optimiste) et enregistre l'action dans une file d'attente locale (IndexedDB), horodatée au moment de la saisie.
5. Un indicateur "hors ligne — en attente de synchronisation" s'affiche.
6. La connexion réseau revient (détectée par le Frontend).
7. Le Frontend rejoue automatiquement, dans l'ordre chronologique, chaque action en attente vers `POST /presences/appel`.
8. Pour chaque action, le Backend applique la logique de résolution de conflit si une saisie concurrente existe déjà, puis enregistre la présence.
9. Le Backend déclenche l'envoi d'une notification (enregistrement + email) au(x) parent(s) de l'élève concerné, via le Système.
10. Une fois toutes les actions rejouées avec succès, le Frontend vide la file d'attente locale et affiche "Synchronisé".

### 3.3 Résolution de conflit entre une saisie enseignant et une saisie vie scolaire

**Acteurs impliqués** : Vie scolaire, Enseignant, Backend, Base de données.

1. La vie scolaire saisit un statut de présence pour un élève (ex. "retard") ; la saisie est enregistrée avec son horodatage.
2. Peu après, l'enseignant saisit un statut différent (ex. "absent") pour le même élève, la même classe, le même jour — éventuellement avec un horodatage antérieur (cas d'une saisie faite hors-ligne puis synchronisée en retard).
3. Le Backend retrouve l'enregistrement de présence existant (saisi par la vie scolaire).
4. Le Backend détermine que l'auteur de la nouvelle saisie est un enseignant et que l'auteur existant est un membre de la vie scolaire : la règle de priorité s'applique — l'enseignant l'emporte, quel que soit l'horodatage.
5. Le Backend met à jour l'enregistrement avec la saisie de l'enseignant et signale qu'un conflit a été résolu (remplacement).
6. Le Backend déclenche une notification au parent, le statut ayant changé.
7. Le Frontend de l'enseignant affiche la confirmation ; si un autre utilisateur (vie scolaire) consulte l'écran, il verra la donnée mise à jour à son prochain chargement.

### 3.4 Création d'un compte parent via code d'invitation

**Acteurs impliqués** : Vie scolaire, Backend, Parent, Base de données.

1. La vie scolaire sélectionne un élève dans l'interface "Comptes parents" et demande la génération d'un code d'invitation.
2. Le Backend génère un code aléatoire à 8 caractères, l'associe à l'élève, fixe une date d'expiration (7 jours) et l'enregistre en base.
3. Le Backend renvoie le code au Frontend, qui l'affiche à l'écran pour que la vie scolaire le transmette au parent (oralement, par écrit, etc.).
4. Le parent ouvre l'application Parent, choisit "Créer un compte avec un code", saisit le code reçu ainsi que son nom, son email et un mot de passe.
5. Le Frontend envoie ces informations au Backend (`POST /auth/register-with-code`).
6. Le Backend vérifie que le code existe, n'est pas expiré et n'a pas déjà été utilisé.
7. Le Backend crée le compte utilisateur (rôle parent), crée le lien entre ce parent et l'élève concerné, puis marque le code comme utilisé.
8. Le Backend connecte automatiquement le parent (génère un jeton) et renvoie la réponse.
9. Le Frontend redirige le parent vers son tableau de bord, où apparaît désormais l'enfant concerné.

### 3.5 Soumission et traitement d'un justificatif

**Acteurs impliqués** : Parent, Backend, Vie scolaire, Système (notification email).

1. Le parent consulte la fiche d'un enfant et constate une absence non justifiée.
2. Le parent soumet un justificatif : type (absence/retard), date, motif, et éventuellement une pièce jointe.
3. Le Frontend Parent envoie la demande au Backend, qui l'enregistre avec le statut "en attente".
4. La vie scolaire consulte la liste des justificatifs en attente dans son espace.
5. La vie scolaire valide (ou rejette) le justificatif, avec un motif de traitement optionnel.
6. Le Backend met à jour le statut du justificatif et enregistre qui l'a traité.
7. Le Backend déclenche, via le Système, une notification (enregistrement + email) informant le parent de la décision.
8. Le parent voit la notification apparaître dans son espace et reçoit l'email correspondant.

### 3.6 Gestion de l'emploi du temps d'une classe

**Acteurs impliqués** : Vie scolaire, Backend, Base de données, Enseignant.

1. La vie scolaire ouvre le détail d'une classe et consulte la liste de ses créneaux existants.
2. La vie scolaire ajoute un nouveau créneau : matière, libellé, jour de la semaine, heure de début, heure de fin, et sélectionne un enseignant.
3. Le Frontend envoie la demande de création au Backend.
4. Le Backend vérifie que la classe et l'enseignant appartiennent bien au même établissement, et que la plage horaire est cohérente (heure de fin après heure de début).
5. Le Backend crée le créneau et le renvoie au Frontend, qui met à jour l'affichage.
6. Le lendemain (ou le jour correspondant au créneau), l'enseignant se connecte : son planning du jour ("Mes classes du jour") inclut désormais automatiquement ce nouveau créneau.
