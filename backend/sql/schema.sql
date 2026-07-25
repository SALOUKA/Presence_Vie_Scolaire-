-- =====================================================================
-- Présence & Vie Scolaire — Schéma de base de données (PostgreSQL)
--
-- Ce schéma est dérivé de l'intégralité des trois interfaces déjà
-- construites :
--   - frontend/  (espace École : Enseignant + Vie scolaire / Éducateur)
--   - parent/    (espace Parent)
--   - Cahier_des_charges_Application_Suivi_Scolaire.docx (règles métier :
--     mode hors-ligne, conflits de saisie, garde alternée, RGPD, etc.)
--
-- Chaque table est annotée (COMMENT ON) avec l'écran / le composant
-- frontend qui a servi de source, pour ne rien oublier.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------
CREATE EXTENSION IF NOT EXISTS pgcrypto; -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS citext;   -- email insensible à la casse

-- ---------------------------------------------------------------------
-- Types énumérés
-- ---------------------------------------------------------------------

-- Les 4 profils du cahier des charges (section 2) :
-- Administrateur, Vie scolaire, Enseignant, Parent / Tuteur légal.
CREATE TYPE role_utilisateur AS ENUM ('admin', 'vie_scolaire', 'enseignant', 'parent');

-- Statuts affichés par app-status-badge (vert/rouge/orange/bleu) dans
-- les 2 frontends : présent / absent / retard / sortie.
CREATE TYPE statut_presence AS ENUM ('present', 'absent', 'retard', 'sortie');

-- Indicateur de synchronisation affiché sur l'écran d'appel enseignant
-- (roll-call.ts : "En attente de synchronisation" / "Synchronisé").
CREATE TYPE etat_synchronisation AS ENUM ('synchronise', 'en_attente');

-- Type de justificatif (justifications.ts côté Éducateur, child-detail.ts
-- côté Parent : une absence OU un retard peuvent être justifiés).
CREATE TYPE type_justificatif AS ENUM ('absence', 'retard');

-- Statut de traitement d'un justificatif (onglets "En attente" / "Traités").
CREATE TYPE statut_justificatif AS ENUM ('en_attente', 'valide', 'rejete');

-- Statut de traitement d'une autorisation de sortie (onglets
-- "En attente" / "Traitées", boutons Valider/Refuser).
CREATE TYPE statut_sortie AS ENUM ('en_attente', 'valide', 'refuse');

-- Droits de garde d'un parent sur un élève (parent-accounts.ts :
-- "Titulaire unique" / "Garde partagée").
CREATE TYPE type_garde AS ENUM ('unique', 'partagee');

-- Types de notification (notifications.ts côté Parent).
CREATE TYPE type_notification AS ENUM ('absence', 'retard', 'sortie', 'info');

-- Fréquence de notification (notifications.ts : select "Temps réel" /
-- "Résumé quotidien").
CREATE TYPE frequence_notification AS ENUM ('temps_reel', 'resume_quotidien');

-- ---------------------------------------------------------------------
-- Fonction utilitaire : mise à jour automatique de la colonne
-- "date_modification"
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION maj_date_modification()
RETURNS TRIGGER AS $$
BEGIN
  NEW.date_modification = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- =====================================================================
-- etablissements — Établissement (Paramètres > Établissement, settings.ts)
-- =====================================================================
CREATE TABLE etablissements (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nom                text NOT NULL,               -- "Nom de l'établissement"
  adresse            text,                        -- "Adresse"
  logo_url           text,                        -- "Choisir un logo"
  date_creation      timestamptz NOT NULL DEFAULT now(),
  date_modification  timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_etablissements_date_modification
  BEFORE UPDATE ON etablissements
  FOR EACH ROW EXECUTE FUNCTION maj_date_modification();

COMMENT ON TABLE etablissements IS 'Établissement scolaire — settings.ts (bloc "Établissement")';

-- =====================================================================
-- annees_scolaires — Années scolaires (settings.ts : select "Année scolaire")
-- =====================================================================
CREATE TABLE annees_scolaires (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  etablissement_id  uuid NOT NULL REFERENCES etablissements(id) ON DELETE CASCADE,
  libelle           text NOT NULL,               -- ex. "2025 - 2026"
  date_debut        date NOT NULL,
  date_fin          date NOT NULL,
  est_courante      boolean NOT NULL DEFAULT false,
  date_creation     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (etablissement_id, libelle)
);

COMMENT ON TABLE annees_scolaires IS 'Années scolaires — settings.ts (select "Année scolaire")';

-- Une seule année scolaire "courante" par établissement.
CREATE UNIQUE INDEX ux_annees_scolaires_courante
  ON annees_scolaires (etablissement_id)
  WHERE est_courante;

-- =====================================================================
-- niveaux — Niveaux de classes (settings.ts : select "Niveaux", ex. 6e-3e)
-- =====================================================================
CREATE TABLE niveaux (
  id                uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  etablissement_id  uuid NOT NULL REFERENCES etablissements(id) ON DELETE CASCADE,
  nom               text NOT NULL,               -- ex. "6ème", "5ème", "4ème", "3ème"
  ordre_affichage   smallint NOT NULL DEFAULT 0,
  UNIQUE (etablissement_id, nom)
);

COMMENT ON TABLE niveaux IS 'Niveaux de classes — settings.ts (select "Niveaux")';

-- =====================================================================
-- utilisateurs — Comptes (Administrateur / Vie scolaire / Enseignant / Parent)
-- Couvre CurrentUser (frontend), ParentProfile (parent) et la table
-- "Utilisateurs" de settings.ts (nom, email, rôle, statut actif/inactif).
-- =====================================================================
CREATE TABLE utilisateurs (
  id                       uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  etablissement_id         uuid NOT NULL REFERENCES etablissements(id) ON DELETE CASCADE,
  role                     role_utilisateur NOT NULL,
  nom_complet              text NOT NULL,          -- ex. "Sarah Dubois", "Sophie Girard"
  email                    citext NOT NULL UNIQUE, -- identifiant de connexion (écran Login)
  telephone                text,                   -- affiché côté Parent (profile.ts) et Éducateur (student-detail.ts)
  mot_de_passe_hash        text NOT NULL,
  fonction                 text,                   -- ex. "Professeure de Français", "Vie scolaire — Référent absences"
  actif                    boolean NOT NULL DEFAULT true, -- settings.ts colonne "Statut" (Actif/Inactif)
  deux_facteurs_active     boolean NOT NULL DEFAULT false, -- settings.ts "Authentification à deux facteurs"
  deux_facteurs_secret     text,
  date_creation            timestamptz NOT NULL DEFAULT now(),
  date_modification        timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_utilisateurs_date_modification
  BEFORE UPDATE ON utilisateurs
  FOR EACH ROW EXECUTE FUNCTION maj_date_modification();

CREATE INDEX ix_utilisateurs_role ON utilisateurs (role);
CREATE INDEX ix_utilisateurs_etablissement ON utilisateurs (etablissement_id);

COMMENT ON TABLE utilisateurs IS 'Comptes utilisateurs (4 rôles) — CurrentUser/ParentProfile + settings.ts "Utilisateurs"';
COMMENT ON COLUMN utilisateurs.role IS 'admin | vie_scolaire | enseignant | parent';

-- =====================================================================
-- classes — Classes (classes-list.ts côté Éducateur)
-- =====================================================================
CREATE TABLE classes (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  annee_scolaire_id  uuid NOT NULL REFERENCES annees_scolaires(id) ON DELETE CASCADE,
  niveau_id          uuid NOT NULL REFERENCES niveaux(id) ON DELETE RESTRICT,
  nom                text NOT NULL,            -- ex. "6ème A" (SchoolClass.name)
  salle              text,                     -- ex. "Salle 12" (SchoolClass.room)
  enseignant_id      uuid REFERENCES utilisateurs(id) ON DELETE SET NULL, -- "enseignant principal" / SchoolClass.teacherName
  date_creation      timestamptz NOT NULL DEFAULT now(),
  date_modification  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (annee_scolaire_id, nom)
);

CREATE TRIGGER trg_classes_date_modification
  BEFORE UPDATE ON classes
  FOR EACH ROW EXECUTE FUNCTION maj_date_modification();

CREATE INDEX ix_classes_enseignant ON classes (enseignant_id);
CREATE INDEX ix_classes_niveau ON classes (niveau_id);

COMMENT ON TABLE classes IS 'Classes — classes-list.ts (SchoolClass : name, level, room, teacherName, studentIds)';

-- =====================================================================
-- eleves — Élèves (students-list.ts / student-detail.ts / Child)
-- =====================================================================
CREATE TABLE eleves (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  classe_id            uuid NOT NULL REFERENCES classes(id) ON DELETE RESTRICT,
  prenom               text NOT NULL,
  nom                  text NOT NULL,
  date_naissance       date NOT NULL,
  photo_url            text,                  -- "photo (optionnelle)" — cahier des charges 3.1
  couleur_avatar_index integer NOT NULL DEFAULT 0, -- Student.colorSeed / Child.colorSeed (couleur d'avatar déterministe)
  date_creation        timestamptz NOT NULL DEFAULT now(),
  date_modification    timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_eleves_date_modification
  BEFORE UPDATE ON eleves
  FOR EACH ROW EXECUTE FUNCTION maj_date_modification();

CREATE INDEX ix_eleves_classe ON eleves (classe_id);
CREATE INDEX ix_eleves_nom ON eleves (nom, prenom);

COMMENT ON TABLE eleves IS 'Élèves — students-list.ts, student-detail.ts (École) et Child (Parent)';

-- =====================================================================
-- parents_eleves — Association parent(s) / enfant(s)
-- Supporte le multi-enfants (Parent : "Gestion multi-enfants") et la
-- garde alternée à deux comptes (parent-accounts.ts : type_garde).
-- =====================================================================
CREATE TABLE parents_eleves (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  parent_id      uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE,
  eleve_id       uuid NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  type_garde     type_garde NOT NULL DEFAULT 'unique',
  date_creation  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (parent_id, eleve_id)
);

CREATE INDEX ix_parents_eleves_parent ON parents_eleves (parent_id);
CREATE INDEX ix_parents_eleves_eleve ON parents_eleves (eleve_id);

COMMENT ON TABLE parents_eleves IS 'Association parent <-> élève — ParentAccount.studentIds / Child (multi-enfants, garde alternée)';

-- =====================================================================
-- codes_invitation — Code d'invitation pour la création de compte parent
-- (login.ts côté Parent, onglet "Code d'invitation" ; cahier des
-- charges 2.1 : "crée son compte via un code d'invitation lié à l'élève")
-- =====================================================================
CREATE TABLE codes_invitation (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code            text NOT NULL UNIQUE,        -- ex. "COLLEGE-DEMO-8F31"
  eleve_id        uuid NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  cree_par        uuid REFERENCES utilisateurs(id) ON DELETE SET NULL, -- vie scolaire émettrice
  utilise_par     uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  date_utilisation timestamptz,
  date_expiration timestamptz,
  date_creation   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_codes_invitation_eleve ON codes_invitation (eleve_id);

COMMENT ON TABLE codes_invitation IS 'Codes d''invitation parent — login.ts (Parent), onglet "Code d''invitation"';

-- =====================================================================
-- creneaux — Emploi du temps (TimeSlot : class-selection.ts Enseignant)
-- =====================================================================
CREATE TABLE creneaux (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  classe_id      uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  enseignant_id  uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE RESTRICT,
  matiere        text NOT NULL,               -- ex. "Français", "Vie de classe"
  libelle        text NOT NULL,               -- ex. "Créneau 1"
  jour_semaine   smallint NOT NULL CHECK (jour_semaine BETWEEN 1 AND 7), -- 1 = lundi ... 7 = dimanche
  heure_debut    time NOT NULL,
  heure_fin      time NOT NULL,
  date_creation  timestamptz NOT NULL DEFAULT now(),
  CHECK (heure_fin > heure_debut)
);

CREATE INDEX ix_creneaux_classe ON creneaux (classe_id);
CREATE INDEX ix_creneaux_enseignant ON creneaux (enseignant_id);

COMMENT ON TABLE creneaux IS 'Créneaux/emploi du temps — TimeSlot (class-selection.ts Enseignant)';

-- =====================================================================
-- presences — Présences (cœur du système)
-- Écrans sources : roll-call.ts, class-history.ts, dashboard.ts
-- (École) ; dashboard.ts, child-detail.ts (Parent).
-- =====================================================================
CREATE TABLE presences (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  eleve_id           uuid NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  classe_id          uuid NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  creneau_id         uuid REFERENCES creneaux(id) ON DELETE SET NULL,
  date               date NOT NULL,
  statut             statut_presence NOT NULL,
  motif              text,                      -- motif rapide (retard de bus, etc.)
  saisi_par          uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE RESTRICT, -- enseignant ou vie scolaire
  etat_synchro       etat_synchronisation NOT NULL DEFAULT 'synchronise', -- indicateur mode hors-ligne (roll-call.ts)
  horodatage_saisie  timestamptz NOT NULL DEFAULT now(),    -- horodatage réel de la saisie côté client (règle de conflit : "dernier horodatage prévaut")
  date_creation      timestamptz NOT NULL DEFAULT now(),
  date_modification  timestamptz NOT NULL DEFAULT now(),
  -- Un seul statut par élève / classe / jour (l'enseignant peut le
  -- corriger, mais pas dupliquer l'appel) — reflète exactement
  -- DataService.setAttendance() (frontend) qui fait un upsert sur
  -- (studentId, classId, date).
  UNIQUE (eleve_id, classe_id, date)
);

CREATE TRIGGER trg_presences_date_modification
  BEFORE UPDATE ON presences
  FOR EACH ROW EXECUTE FUNCTION maj_date_modification();

CREATE INDEX ix_presences_eleve ON presences (eleve_id);
CREATE INDEX ix_presences_classe_date ON presences (classe_id, date);
CREATE INDEX ix_presences_date ON presences (date);
CREATE INDEX ix_presences_statut ON presences (statut);
CREATE INDEX ix_presences_en_attente_synchro ON presences (etat_synchro) WHERE etat_synchro = 'en_attente';

COMMENT ON TABLE presences IS 'Présences/absences/retards/sorties — roll-call.ts, dashboard.ts, child-detail.ts';
COMMENT ON COLUMN presences.horodatage_saisie IS 'Horodatage local réel de la saisie (mode hors-ligne) — sert à la règle de résolution de conflit';

-- =====================================================================
-- justificatifs — Justificatifs d'absence/retard
-- Écrans sources : justifications.ts (Éducateur, validation), et
-- child-detail.ts (Parent, "Justifier cette absence").
-- =====================================================================
CREATE TABLE justificatifs (
  id                    uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  eleve_id              uuid NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  presence_id           uuid REFERENCES presences(id) ON DELETE SET NULL,
  type                  type_justificatif NOT NULL,
  date                  date NOT NULL,
  motif                 text NOT NULL,
  piece_jointe_url      text,             -- ex. "certificat_medical_marchand.pdf"
  piece_jointe_nom      text,
  soumis_par            uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE RESTRICT, -- parent OU enseignant OU vie scolaire
  statut                statut_justificatif NOT NULL DEFAULT 'en_attente',
  traite_par            uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  date_traitement       timestamptz,
  date_creation         timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_justificatifs_eleve ON justificatifs (eleve_id);
CREATE INDEX ix_justificatifs_statut ON justificatifs (statut);

COMMENT ON TABLE justificatifs IS 'Justificatifs d''absence/retard — justifications.ts (Éducateur) + child-detail.ts (Parent)';

-- =====================================================================
-- autorisations_sortie — Autorisations de sortie anticipée
-- Écrans sources : exit-authorizations.ts (Éducateur, validation) et
-- exit-requests.ts (Parent, demande).
-- =====================================================================
CREATE TABLE autorisations_sortie (
  id                   uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  eleve_id             uuid NOT NULL REFERENCES eleves(id) ON DELETE CASCADE,
  date                 date NOT NULL,
  heure                time NOT NULL,
  motif                text NOT NULL,
  personne_recuperation text NOT NULL,       -- "personne venant chercher l'enfant" (texte libre : nom + lien)
  demande_par          uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE RESTRICT, -- parent ou enseignant
  statut               statut_sortie NOT NULL DEFAULT 'en_attente',
  traite_par           uuid REFERENCES utilisateurs(id) ON DELETE SET NULL,
  date_traitement      timestamptz,
  date_creation        timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_autorisations_sortie_eleve ON autorisations_sortie (eleve_id);
CREATE INDEX ix_autorisations_sortie_statut ON autorisations_sortie (statut);

COMMENT ON TABLE autorisations_sortie IS 'Autorisations de sortie — exit-authorizations.ts (Éducateur) + exit-requests.ts (Parent)';

-- =====================================================================
-- notifications — Notifications parent (notifications.ts, Parent)
-- =====================================================================
CREATE TABLE notifications (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  destinataire_id uuid NOT NULL REFERENCES utilisateurs(id) ON DELETE CASCADE, -- toujours un parent
  eleve_id        uuid REFERENCES eleves(id) ON DELETE CASCADE,       -- NULL si notification générique (ex. "Bienvenue")
  type            type_notification NOT NULL,
  message         text NOT NULL,
  lu              boolean NOT NULL DEFAULT false,
  date_creation   timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ix_notifications_destinataire ON notifications (destinataire_id);
CREATE INDEX ix_notifications_non_lues ON notifications (destinataire_id) WHERE NOT lu;

COMMENT ON TABLE notifications IS 'Notifications — notifications.ts (Parent) : NotificationItem';

-- =====================================================================
-- preferences_notification — Préférences de canaux (notifications.ts)
-- =====================================================================
CREATE TABLE preferences_notification (
  id                 uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utilisateur_id     uuid NOT NULL UNIQUE REFERENCES utilisateurs(id) ON DELETE CASCADE,
  email_active       boolean NOT NULL DEFAULT true,  -- canal obligatoire (cahier des charges 3.3)
  push_active        boolean NOT NULL DEFAULT true,
  sms_active         boolean NOT NULL DEFAULT false, -- option payante
  frequence          frequence_notification NOT NULL DEFAULT 'temps_reel',
  date_modification  timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER trg_preferences_notification_date_modification
  BEFORE UPDATE ON preferences_notification
  FOR EACH ROW EXECUTE FUNCTION maj_date_modification();

COMMENT ON TABLE preferences_notification IS 'Préférences de notification — notifications.ts (Parent) : NotificationPreferences';

-- =====================================================================
-- Fin du schéma
-- =====================================================================
