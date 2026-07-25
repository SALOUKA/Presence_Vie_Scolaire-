# 3) Présentation de quelques interfaces de l'application

Les maquettes ci-dessous, réalisées lors de la phase de cadrage, illustrent les principaux écrans de l'application pour chacun des trois profils utilisateurs concernés. Elles sont organisées ici selon l'architecture de la solution, qui compte deux applications Angular distinctes : l'espace École (partagé entre Enseignant et Vie scolaire, avec un écran de connexion commun aux deux) et l'espace Parent (application séparée, avec son propre écran de connexion incluant la création de compte par code d'invitation).

*(Insérer chaque capture d'écran à l'emplacement indiqué, en conservant le nom de fichier suggéré ou en l'adaptant.)*

---

## 3.1 Espace École — écran de connexion (commun à l'Enseignant et à la Vie scolaire)

### a) Écran de connexion

L'écran de connexion de l'espace École est commun aux deux profils qui y accèdent, l'Enseignant et la Vie scolaire : c'est le même écran, au sein de la même application, avec un simple formulaire email + mot de passe. Le rôle de l'utilisateur n'est pas choisi sur cet écran : il est déterminé automatiquement par le serveur à partir du compte utilisé. Deux raccourcis y sont toutefois proposés pour préremplir un identifiant de démonstration selon le profil (Enseignant ou Vie scolaire), à des fins de test.

![Figure 11 — Maquette de l'écran de connexion (espace École)](./captures/figure-11-connexion.png)

*Figure 11 : Maquette de l'écran de connexion, espace École*

---

## 3.2 Espace École — Enseignant

### b) Mes classes du jour

Premier écran affiché après connexion pour un enseignant, ce tableau présente les créneaux de cours planifiés pour la journée en cours, avec pour chacun la classe concernée, la matière, l'horaire et un indicateur signalant si l'appel a déjà été fait. Un simple clic ouvre l'interface d'appel du créneau sélectionné.

![Figure 12 — Maquette de l'écran "Mes classes du jour"](./captures/figure-12-planning-enseignant.png)

*Figure 12 : Maquette de l'écran "Mes classes du jour" (espace Enseignant)*

### c) Interface d'appel de classe (mode hors-ligne)

L'interface d'appel, pensée pour une saisie rapide par l'enseignant, affiche la liste des élèves de la classe avec, pour chacun, quatre boutons de marquage (présent, absent, retard, sortie). Un bandeau d'alerte signale explicitement lorsque l'application fonctionne hors-ligne et que des saisies sont en attente de synchronisation.

![Figure 13 — Maquette de l'interface d'appel de classe en mode hors-ligne](./captures/figure-13-appel-hors-ligne.png)

*Figure 13 : Maquette de l'interface d'appel de classe en mode hors-ligne*

---

## 3.3 Espace École — Vie scolaire (Éducateur)

### d) Tableau de bord Vie scolaire

Le tableau de bord de la vie scolaire présente une vue synthétique de quatre indicateurs clés du jour (élèves attendus, absences non justifiées, retards, taux de présence global) ainsi qu'un tableau des évènements du jour filtrable par élève, par classe et par statut, accessible depuis un menu latéral regroupant l'ensemble des modules de gestion.

![Figure 14 — Maquette du tableau de bord Vie scolaire](./captures/figure-14-dashboard-vie-scolaire.png)

*Figure 14 : Maquette du tableau de bord Vie scolaire*

### e) Gestion des classes et de l'emploi du temps

Cet écran liste les classes de l'établissement (niveau, salle, enseignant principal, effectif) et permet d'en créer de nouvelles ou de modifier une classe existante. Pour chaque classe, un panneau déroulant donne accès à la liste des élèves ainsi qu'à la gestion de ses créneaux d'emploi du temps (jour, horaire, matière, enseignant assigné).

![Figure 15 — Maquette de l'écran de gestion des classes et de l'emploi du temps](./captures/figure-15-gestion-classes.png)

*Figure 15 : Maquette de l'écran de gestion des classes et de l'emploi du temps*

### f) Comptes parents et génération de code d'invitation

Cet écran recense les comptes parents existants et les élèves auxquels ils sont rattachés (avec leur type de garde). Il permet également de générer, pour un élève donné, un code d'invitation à usage unique que la vie scolaire transmet ensuite au parent afin qu'il crée lui-même son compte.

![Figure 16 — Maquette de l'écran de gestion des comptes parents](./captures/figure-16-comptes-parents.png)

*Figure 16 : Maquette de l'écran de gestion des comptes parents et de génération d'un code d'invitation*

### g) Traitement des justificatifs

Cet écran liste, par onglet "En attente" / "Traités", les justificatifs d'absence ou de retard soumis par les parents (élève, classe, date, motif, pièce jointe éventuelle). Pour chaque demande en attente, la vie scolaire peut ajuster le motif puis valider ou rejeter, ce qui déclenche automatiquement une notification (in-app et email) vers le parent concerné.

![Figure 17 — Maquette de l'écran de traitement des justificatifs](./captures/figure-17-justificatifs.png)

*Figure 17 : Maquette de l'écran de traitement des justificatifs*

### h) Traitement des autorisations de sortie

Cet écran, distinct du précédent, liste de la même façon (onglets "En attente" / "Traitées") les demandes d'autorisation de sortie anticipée (élève, date/heure, motif, personne venant chercher l'enfant). La vie scolaire y valide ou refuse chaque demande, ce qui déclenche également une notification vers le parent.

![Figure 18 — Maquette de l'écran de traitement des autorisations de sortie](./captures/figure-18-autorisations-sortie.png)

*Figure 18 : Maquette de l'écran de traitement des autorisations de sortie*

---

## 3.4 Espace Parent

### i) Écran de connexion et création de compte

L'espace Parent est une application distincte de l'espace École, avec son propre écran de connexion — visuellement cohérent avec celui de l'espace École, mais techniquement séparé. Il propose un second onglet, absent côté École, permettant à un parent de créer son compte à l'aide du code d'invitation transmis par la vie scolaire (saisie du code, du nom, de l'email et d'un mot de passe).

![Figure 19 — Maquette de l'écran de connexion et de création de compte (espace Parent)](./captures/figure-19-connexion-parent.png)

*Figure 19 : Maquette de l'écran de connexion et de création de compte, espace Parent*

### j) Tableau de bord Parent

Le tableau de bord parent affiche, pour chaque enfant rattaché au compte, le statut du jour ainsi que le motif associé le cas échéant, le taux de présence global, et un accès à la fiche détaillée de l'enfant. Les autorisations de sortie et les notifications sont accessibles séparément depuis le menu latéral.

![Figure 20 — Maquette du tableau de bord Parent](./captures/figure-20-dashboard-parent.png)

*Figure 20 : Maquette du tableau de bord Parent (gestion multi-enfants)*

### k) Fiche détaillée d'un enfant

En sélectionnant un enfant depuis le tableau de bord, le parent accède à une fiche détaillée présentant son taux de présence global et l'historique complet de ses statuts de présence, jour par jour. Lorsque l'enfant est marqué absent le jour même, un bouton permet également au parent de soumettre directement un justificatif (motif et pièce jointe optionnelle) depuis cet écran.

![Figure 21 — Maquette de la fiche détaillée d'un enfant](./captures/figure-21-fiche-enfant.png)

*Figure 21 : Maquette de la fiche détaillée d'un enfant (espace Parent)*

### l) Notifications et préférences

Cet écran centralise l'ensemble des notifications reçues par le parent (absence, retard, sortie, information générale), avec la possibilité de les marquer comme lues individuellement ou toutes à la fois. Un panneau attenant permet de gérer les préférences de notification par canal (email — obligatoire, push, SMS) ainsi que la fréquence d'envoi souhaitée.

![Figure 22 — Maquette de l'écran des notifications et préférences](./captures/figure-22-notifications-parent.png)

*Figure 22 : Maquette de l'écran des notifications et des préférences, espace Parent*
