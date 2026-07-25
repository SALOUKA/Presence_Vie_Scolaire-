// =====================================================================
// Seed — Présence & Vie Scolaire
//
// Reprend et réconcilie l'intégralité des données mock des 3 interfaces
// déjà construites :
//   - frontend/src/app/core/mock-data.ts   (École : Enseignant + Éducateur)
//   - parent/src/app/core/mock-data.ts     (Parent)
//   - frontend/.../settings.ts             (STAFF : comptes utilisateurs)
//
// Réconciliations effectuées (les 2 frontends avaient été écrits
// indépendamment et divergeaient sur quelques points) :
//   - "Camille Girard" (4ème A) existait côté Parent mais pas dans le
//     roster de 33 élèves côté École -> ajoutée comme 34e élève.
//   - Le statut du jour de Noah Girard divergeait (retard côté École,
//     absent côté Parent, avec une demande de justification en cours) ->
//     on retient "absent" + le justificatif du Parent, qui raconte une
//     histoire cohérente (l'École constate l'absence, le parent la
//     justifie).
//   - L'email/téléphone de Sophie Girard sont repris tels qu'affichés
//     dans parent/profile.ts plutôt que le pattern auto-généré.
// =====================================================================

import 'dotenv/config';
import bcrypt from 'bcrypt';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});
const prisma = new PrismaClient({ adapter });

// Mot de passe démo commun à tous les comptes seedés (déjà affiché en
// clair dans les écrans de connexion des 2 frontends). Hashé avec bcrypt
// pour permettre une vraie authentification.
const DEMO_PASSWORD = 'demodemo';
const DEMO_PASSWORD_HASH = bcrypt.hashSync(DEMO_PASSWORD, 10);

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function timeOf(hhmm: string): Date {
  return new Date(`1970-01-01T${hhmm}:00.000Z`);
}

const TODAY = isoDaysAgo(0);

interface SeedStudent {
  key: string;
  prenom: string;
  nom: string;
  classe: string;
  dateNaissance: string;
  parents: string[];
  garde: 'unique' | 'partagee';
}

// Roster complet : les 33 élèves de frontend/mock-data.ts + Camille Girard
// (ajoutée pour réconcilier avec le frontend Parent).
const SEED_STUDENTS: SeedStudent[] = [
  { key: 'stu-01', prenom: 'Lina', nom: 'Belhadj', classe: '6ème A', dateNaissance: '2014-03-12', parents: ['Karim Belhadj'], garde: 'unique' },
  { key: 'stu-02', prenom: 'Noah', nom: 'Girard', classe: '6ème A', dateNaissance: '2014-06-02', parents: ['Sophie Girard', 'Marc Girard'], garde: 'partagee' },
  { key: 'stu-03', prenom: 'Camille', nom: 'Petit', classe: '6ème A', dateNaissance: '2014-01-27', parents: ['Anne Petit'], garde: 'unique' },
  { key: 'stu-04', prenom: 'Yanis', nom: 'Roche', classe: '6ème A', dateNaissance: '2014-09-15', parents: ['Nadia Roche'], garde: 'unique' },
  { key: 'stu-05', prenom: 'Emma', nom: 'Faure', classe: '6ème A', dateNaissance: '2014-04-30', parents: ['Julien Faure'], garde: 'unique' },
  { key: 'stu-06', prenom: 'Adam', nom: 'Benali', classe: '6ème A', dateNaissance: '2014-11-08', parents: ['Yasmine Benali'], garde: 'unique' },
  { key: 'stu-07', prenom: 'Chloé', nom: 'Marchand', classe: '6ème A', dateNaissance: '2014-02-19', parents: ['Pierre Marchand', 'Isabelle Marchand'], garde: 'partagee' },

  { key: 'stu-08', prenom: 'Sofia', nom: 'Costa', classe: '6ème B', dateNaissance: '2014-05-21', parents: ['Ana Costa'], garde: 'unique' },
  { key: 'stu-09', prenom: 'Ethan', nom: 'Rousseau', classe: '6ème B', dateNaissance: '2014-07-03', parents: ['Claire Rousseau'], garde: 'unique' },
  { key: 'stu-10', prenom: 'Manon', nom: 'Le Gall', classe: '6ème B', dateNaissance: '2014-08-14', parents: ['Erwan Le Gall'], garde: 'unique' },
  { key: 'stu-11', prenom: 'Rayan', nom: 'Aziz', classe: '6ème B', dateNaissance: '2014-12-01', parents: ['Samira Aziz'], garde: 'unique' },
  { key: 'stu-12', prenom: 'Léa', nom: 'Fontaine', classe: '6ème B', dateNaissance: '2014-03-25', parents: ['Vincent Fontaine'], garde: 'unique' },
  { key: 'stu-13', prenom: 'Hugo', nom: 'Simon', classe: '6ème B', dateNaissance: '2014-10-09', parents: ['Delphine Simon', 'Olivier Simon'], garde: 'partagee' },

  { key: 'stu-14', prenom: 'Nour', nom: 'El Idrissi', classe: '5ème A', dateNaissance: '2013-01-17', parents: ['Fatima El Idrissi'], garde: 'unique' },
  { key: 'stu-15', prenom: 'Louis', nom: 'Bonnet', classe: '5ème A', dateNaissance: '2013-02-22', parents: ['Thomas Bonnet'], garde: 'unique' },
  { key: 'stu-16', prenom: 'Inès', nom: 'Charpentier', classe: '5ème A', dateNaissance: '2013-06-30', parents: ['Caroline Charpentier'], garde: 'unique' },
  { key: 'stu-17', prenom: 'Mathis', nom: 'Perrin', classe: '5ème A', dateNaissance: '2013-09-11', parents: ['Sandrine Perrin', 'David Perrin'], garde: 'partagee' },
  { key: 'stu-18', prenom: 'Zoé', nom: 'Lambert', classe: '5ème A', dateNaissance: '2013-04-05', parents: ['Nicolas Lambert'], garde: 'unique' },
  { key: 'stu-19', prenom: 'Gabriel', nom: 'Renard', classe: '5ème A', dateNaissance: '2013-11-19', parents: ['Aurélie Renard'], garde: 'unique' },
  { key: 'stu-20', prenom: 'Alice', nom: 'Moreau', classe: '5ème A', dateNaissance: '2013-07-08', parents: ['Guillaume Moreau'], garde: 'unique' },

  { key: 'stu-21', prenom: 'Sami', nom: 'Ouedraogo', classe: '4ème A', dateNaissance: '2012-03-03', parents: ['Awa Ouedraogo'], garde: 'unique' },
  { key: 'stu-22', prenom: 'Jade', nom: 'Lefebvre', classe: '4ème A', dateNaissance: '2012-05-27', parents: ['Stéphane Lefebvre'], garde: 'unique' },
  { key: 'stu-23', prenom: 'Tom', nom: 'Garnier', classe: '4ème A', dateNaissance: '2012-08-16', parents: ['Elodie Garnier'], garde: 'unique' },
  { key: 'stu-24', prenom: 'Léna', nom: 'Dumas', classe: '4ème A', dateNaissance: '2012-01-29', parents: ['Fabrice Dumas', 'Nathalie Dumas'], garde: 'partagee' },
  { key: 'stu-25', prenom: 'Nathan', nom: 'Picard', classe: '4ème A', dateNaissance: '2012-10-04', parents: ['Julie Picard'], garde: 'unique' },
  { key: 'stu-26', prenom: 'Yasmine', nom: 'Karray', classe: '4ème A', dateNaissance: '2012-06-13', parents: ['Mehdi Karray'], garde: 'unique' },
  { key: 'stu-camille-girard', prenom: 'Camille', nom: 'Girard', classe: '4ème A', dateNaissance: '2012-09-14', parents: ['Sophie Girard'], garde: 'unique' },

  { key: 'stu-27', prenom: 'Enzo', nom: 'Blanchard', classe: '3ème B', dateNaissance: '2011-02-14', parents: ['Céline Blanchard'], garde: 'unique' },
  { key: 'stu-28', prenom: 'Maëlys', nom: 'Robin', classe: '3ème B', dateNaissance: '2011-04-22', parents: ['Antoine Robin'], garde: 'unique' },
  { key: 'stu-29', prenom: 'Théo', nom: 'Caron', classe: '3ème B', dateNaissance: '2011-09-07', parents: ['Virginie Caron'], garde: 'unique' },
  { key: 'stu-30', prenom: 'Sarah', nom: 'Benyamina', classe: '3ème B', dateNaissance: '2011-12-18', parents: ['Rachid Benyamina'], garde: 'unique' },
  { key: 'stu-31', prenom: 'Lucas', nom: 'Guérin', classe: '3ème B', dateNaissance: '2011-05-09', parents: ['Marion Guérin', 'Sébastien Guérin'], garde: 'partagee' },
  { key: 'stu-32', prenom: 'Nina', nom: 'Vasseur', classe: '3ème B', dateNaissance: '2011-07-25', parents: ['Camille Vasseur'], garde: 'unique' },
  { key: 'stu-33', prenom: 'Amir', nom: 'Cherif', classe: '3ème B', dateNaissance: '2011-03-30', parents: ['Leïla Cherif'], garde: 'unique' },
];

const STAFF = [
  { nom: 'Nadia Chraibi', email: 'n.chraibi@college-demo.fr', role: 'admin' as const, fonction: null as string | null, actif: true },
  { nom: 'Karim Ferreira', email: 'k.ferreira@college-demo.fr', role: 'vie_scolaire' as const, fonction: 'Vie scolaire — Référent absences', actif: true },
  { nom: 'Sarah Dubois', email: 's.dubois@college-demo.fr', role: 'enseignant' as const, fonction: 'Professeure de Français', actif: true },
  { nom: 'Camille Laurent', email: 'c.laurent@college-demo.fr', role: 'enseignant' as const, fonction: null, actif: true },
  { nom: 'Minh Nguyen', email: 'm.nguyen@college-demo.fr', role: 'enseignant' as const, fonction: null, actif: true },
  { nom: 'Amadou Diallo', email: 'a.diallo@college-demo.fr', role: 'enseignant' as const, fonction: null, actif: false },
];

const CLASS_META = [
  { classe: '6ème A', niveau: '6ème', salle: 'Salle 12', enseignant: 'Sarah Dubois' },
  { classe: '6ème B', niveau: '6ème', salle: 'Salle 14', enseignant: 'Camille Laurent' },
  { classe: '5ème A', niveau: '5ème', salle: 'Salle 08', enseignant: 'Sarah Dubois' },
  { classe: '4ème A', niveau: '4ème', salle: 'Salle 21', enseignant: 'Minh Nguyen' },
  { classe: '3ème B', niveau: '3ème', salle: 'Salle 05', enseignant: 'Sarah Dubois' },
];

async function main() {
  console.log('Seed — Présence & Vie Scolaire\n');

  // 1. Établissement
  const etablissement = await prisma.etablissements.create({
    data: { nom: 'Collège Démo — Paris', adresse: '12 rue des Écoles, 75005 Paris' },
  });
  console.log('✔ établissement');

  // 2. Année scolaire
  const anneeScolaire = await prisma.annees_scolaires.create({
    data: {
      etablissement_id: etablissement.id,
      libelle: '2025 - 2026',
      date_debut: new Date('2025-09-01'),
      date_fin: new Date('2026-07-05'),
      est_courante: true,
    },
  });
  console.log('✔ année scolaire');

  // 3. Niveaux
  const niveauIds: Record<string, string> = {};
  for (const [i, nom] of ['6ème', '5ème', '4ème', '3ème'].entries()) {
    const niveau = await prisma.niveaux.create({
      data: { etablissement_id: etablissement.id, nom, ordre_affichage: i + 1 },
    });
    niveauIds[nom] = niveau.id;
  }
  console.log('✔ niveaux');

  // 4. Utilisateurs — staff (admin, vie scolaire, enseignants)
  const userIds: Record<string, string> = {};
  for (const s of STAFF) {
    const u = await prisma.utilisateurs.create({
      data: {
        etablissement_id: etablissement.id,
        role: s.role,
        nom_complet: s.nom,
        email: s.email,
        mot_de_passe_hash: DEMO_PASSWORD_HASH,
        fonction: s.fonction,
        actif: s.actif,
      },
    });
    userIds[s.nom] = u.id;
  }
  console.log('✔ utilisateurs (staff)');

  // 5. Classes
  const classeIds: Record<string, string> = {};
  for (const c of CLASS_META) {
    const cls = await prisma.classes.create({
      data: {
        annee_scolaire_id: anneeScolaire.id,
        niveau_id: niveauIds[c.niveau],
        nom: c.classe,
        salle: c.salle,
        enseignant_id: userIds[c.enseignant],
      },
    });
    classeIds[c.classe] = cls.id;
  }
  console.log('✔ classes');

  // 6. Élèves
  const eleveIds: Record<string, string> = {};
  const eleveClasse: Record<string, string> = {};
  let avatarSeed = 0;
  for (const s of SEED_STUDENTS) {
    const el = await prisma.eleves.create({
      data: {
        classe_id: classeIds[s.classe],
        prenom: s.prenom,
        nom: s.nom,
        date_naissance: new Date(s.dateNaissance),
        couleur_avatar_index: avatarSeed++,
      },
    });
    eleveIds[s.key] = el.id;
    eleveClasse[s.key] = s.classe;
  }
  console.log(`✔ élèves (${SEED_STUDENTS.length})`);

  // 7. Parents (utilisateurs role=parent) + parents_eleves
  const parentIds: Record<string, string> = {};
  let studentIndex = 0;
  for (const s of SEED_STUDENTS) {
    for (const [pi, nomParent] of s.parents.entries()) {
      if (!parentIds[nomParent]) {
        const emailName = nomParent
          .toLowerCase()
          .replace(/[^a-z\s]/g, '')
          .trim()
          .replace(/\s+/g, '.');
        let email = `${emailName}@famille-mail.fr`;
        let telephone = `06 ${String(10 + studentIndex).padStart(2, '0')} ${String(20 + pi).padStart(2, '0')} 33 44`;

        // Sophie Girard : téléphone repris tel quel de parent/profile.ts
        if (nomParent === 'Sophie Girard') {
          telephone = '06 12 34 56 78';
        }

        const parentUser = await prisma.utilisateurs.create({
          data: {
            etablissement_id: etablissement.id,
            role: 'parent',
            nom_complet: nomParent,
            email,
            telephone,
            mot_de_passe_hash: DEMO_PASSWORD_HASH,
          },
        });
        parentIds[nomParent] = parentUser.id;
      }

      await prisma.parents_eleves.create({
        data: {
          parent_id: parentIds[nomParent],
          eleve_id: eleveIds[s.key],
          type_garde: s.garde,
        },
      });
    }
    studentIndex++;
  }
  console.log(`✔ parents (${Object.keys(parentIds).length}) + liens parents_eleves`);

  // 8. Créneaux (emploi du temps de Sarah Dubois, "aujourd'hui")
  const jourSemaine = ((new Date().getUTCDay() + 6) % 7) + 1; // 1 = lundi ... 7 = dimanche
  const creneauIds: Record<string, string> = {};
  const CRENEAUX = [
    { key: 'creneau-1', classe: '6ème A', matiere: 'Français', libelle: 'Créneau 1', debut: '08:00', fin: '09:00' },
    { key: 'creneau-2', classe: '5ème A', matiere: 'Français', libelle: 'Créneau 2', debut: '09:00', fin: '10:00' },
    { key: 'creneau-3', classe: '3ème B', matiere: 'Français', libelle: 'Créneau 3', debut: '10:15', fin: '11:15' },
    { key: 'creneau-4', classe: '6ème A', matiere: 'Vie de classe', libelle: 'Créneau 4', debut: '14:00', fin: '15:00' },
  ];
  for (const c of CRENEAUX) {
    const cr = await prisma.creneaux.create({
      data: {
        classe_id: classeIds[c.classe],
        enseignant_id: userIds['Sarah Dubois'],
        matiere: c.matiere,
        libelle: c.libelle,
        jour_semaine: jourSemaine,
        heure_debut: timeOf(c.debut),
        heure_fin: timeOf(c.fin),
      },
    });
    creneauIds[c.key] = cr.id;
  }
  console.log('✔ créneaux');

  // 9. Présences du jour (curées, reprises des 2 frontends et réconciliées)
  interface TodayPresence {
    eleve: string;
    classe: string;
    creneau?: string;
    statut: 'present' | 'absent' | 'retard' | 'sortie';
    motif?: string;
    saisiPar: string;
    etatSynchro?: 'synchronise' | 'en_attente';
  }

  const TODAY_PRESENCES: TodayPresence[] = [
    // 6ème A — Sarah Dubois (creneau-1)
    { eleve: 'stu-01', classe: '6ème A', creneau: 'creneau-1', statut: 'absent', motif: 'Non justifié', saisiPar: 'Sarah Dubois' },
    // Noah Girard : réconcilié en "absent" (justification en cours côté parent)
    { eleve: 'stu-02', classe: '6ème A', creneau: 'creneau-1', statut: 'absent', saisiPar: 'Sarah Dubois', etatSynchro: 'en_attente' },
    { eleve: 'stu-03', classe: '6ème A', creneau: 'creneau-1', statut: 'present', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-04', classe: '6ème A', creneau: 'creneau-1', statut: 'sortie', motif: 'Rendez-vous médical', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-05', classe: '6ème A', creneau: 'creneau-1', statut: 'present', saisiPar: 'Sarah Dubois', etatSynchro: 'en_attente' },
    { eleve: 'stu-06', classe: '6ème A', creneau: 'creneau-1', statut: 'present', saisiPar: 'Sarah Dubois', etatSynchro: 'en_attente' },
    { eleve: 'stu-07', classe: '6ème A', creneau: 'creneau-1', statut: 'absent', motif: 'Signalé malade par les parents', saisiPar: 'Sarah Dubois' },

    // 5ème A — Sarah Dubois (creneau-2)
    { eleve: 'stu-14', classe: '5ème A', creneau: 'creneau-2', statut: 'present', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-15', classe: '5ème A', creneau: 'creneau-2', statut: 'absent', motif: 'Non justifié', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-16', classe: '5ème A', creneau: 'creneau-2', statut: 'present', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-17', classe: '5ème A', creneau: 'creneau-2', statut: 'retard', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-18', classe: '5ème A', creneau: 'creneau-2', statut: 'present', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-19', classe: '5ème A', creneau: 'creneau-2', statut: 'present', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-20', classe: '5ème A', creneau: 'creneau-2', statut: 'present', saisiPar: 'Sarah Dubois' },

    // 3ème B — Sarah Dubois (creneau-3)
    { eleve: 'stu-27', classe: '3ème B', creneau: 'creneau-3', statut: 'present', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-28', classe: '3ème B', creneau: 'creneau-3', statut: 'present', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-29', classe: '3ème B', creneau: 'creneau-3', statut: 'absent', motif: 'Certificat médical à venir', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-30', classe: '3ème B', creneau: 'creneau-3', statut: 'present', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-31', classe: '3ème B', creneau: 'creneau-3', statut: 'sortie', motif: 'Sortie autorisée — orthodontiste', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-32', classe: '3ème B', creneau: 'creneau-3', statut: 'present', saisiPar: 'Sarah Dubois' },
    { eleve: 'stu-33', classe: '3ème B', creneau: 'creneau-3', statut: 'present', saisiPar: 'Sarah Dubois' },

    // 6ème B — Camille Laurent (pas de créneau défini pour elle)
    { eleve: 'stu-08', classe: '6ème B', statut: 'present', saisiPar: 'Camille Laurent' },
    { eleve: 'stu-09', classe: '6ème B', statut: 'retard', motif: 'Retard de transport', saisiPar: 'Camille Laurent' },
    { eleve: 'stu-10', classe: '6ème B', statut: 'present', saisiPar: 'Camille Laurent' },
    { eleve: 'stu-11', classe: '6ème B', statut: 'absent', saisiPar: 'Camille Laurent' },
    { eleve: 'stu-12', classe: '6ème B', statut: 'present', saisiPar: 'Camille Laurent' },
    { eleve: 'stu-13', classe: '6ème B', statut: 'present', saisiPar: 'Camille Laurent' },

    // 4ème A — Minh Nguyen (seule Camille Girard a un appel du jour, cf. Parent)
    { eleve: 'stu-camille-girard', classe: '4ème A', statut: 'present', saisiPar: 'Minh Nguyen' },
  ];

  const presenceIds: Record<string, string> = {};
  for (const p of TODAY_PRESENCES) {
    const rec = await prisma.presences.create({
      data: {
        eleve_id: eleveIds[p.eleve],
        classe_id: classeIds[p.classe],
        creneau_id: p.creneau ? creneauIds[p.creneau] : null,
        date: new Date(TODAY),
        statut: p.statut,
        motif: p.motif ?? null,
        saisi_par: userIds[p.saisiPar],
        etat_synchro: p.etatSynchro ?? 'synchronise',
      },
    });
    presenceIds[p.eleve] = rec.id;
  }
  console.log(`✔ présences du jour (${TODAY_PRESENCES.length})`);

  // 10. Historique de présence (9 jours, génération pseudo-aléatoire
  // identique à celle des 2 frontends) pour tous les élèves.
  const STATUSES: Array<'present' | 'absent' | 'retard' | 'sortie'> = [
    'present', 'present', 'present', 'present', 'present', 'absent', 'retard', 'sortie',
  ];
  const historyRows: Array<{
    eleve_id: string;
    classe_id: string;
    date: Date;
    statut: 'present' | 'absent' | 'retard' | 'sortie';
    motif: string | null;
    saisi_par: string;
    etat_synchro: 'synchronise';
  }> = [];

  for (let dayOffset = 1; dayOffset <= 9; dayOffset++) {
    const date = new Date(isoDaysAgo(dayOffset));
    for (const c of CLASS_META) {
      const eleveKeysInClass = SEED_STUDENTS.filter((s) => s.classe === c.classe).map((s) => s.key);
      eleveKeysInClass.forEach((key, idx) => {
        const seed = dayOffset * 97 + idx * 13 + c.classe.length;
        const r = pseudoRandom(seed);
        const statut = STATUSES[Math.floor(r * STATUSES.length)];
        historyRows.push({
          eleve_id: eleveIds[key],
          classe_id: classeIds[c.classe],
          date,
          statut,
          motif: statut === 'present' ? null : 'Motif renseigné',
          saisi_par: userIds[c.enseignant],
          etat_synchro: 'synchronise',
        });
      });
    }
  }
  await prisma.presences.createMany({ data: historyRows, skipDuplicates: true });
  console.log(`✔ historique de présence (${historyRows.length} lignes sur 9 jours)`);

  // 11. Justificatifs
  const JUSTIFICATIFS = [
    {
      eleve: 'stu-02', // Noah Girard — cf. parent/child-detail.ts
      presenceId: presenceIds['stu-02'],
      type: 'absence' as const,
      date: TODAY,
      motif: 'Rendez-vous médical, certificat à venir',
      soumisPar: 'Sophie Girard',
      statut: 'en_attente' as const,
    },
    {
      eleve: 'stu-01',
      type: 'absence' as const,
      date: TODAY,
      motif: 'Absence signalée par l’enseignant, motif non renseigné',
      soumisPar: 'Sarah Dubois',
      statut: 'en_attente' as const,
    },
    {
      eleve: 'stu-07',
      type: 'absence' as const,
      date: TODAY,
      motif: 'Enfant malade, certificat médical joint',
      pieceJointe: 'certificat_medical_marchand.pdf',
      soumisPar: 'Pierre Marchand',
      statut: 'en_attente' as const,
    },
    {
      eleve: 'stu-15',
      type: 'absence' as const,
      date: TODAY,
      motif: 'Non justifié à ce jour',
      soumisPar: 'Sarah Dubois',
      statut: 'en_attente' as const,
    },
    {
      eleve: 'stu-29',
      type: 'absence' as const,
      date: TODAY,
      motif: 'Certificat médical à venir',
      soumisPar: 'Sarah Dubois',
      statut: 'en_attente' as const,
    },
    {
      eleve: 'stu-09',
      type: 'retard' as const,
      date: isoDaysAgo(1),
      motif: 'Retard de transport en commun',
      soumisPar: 'Camille Laurent',
      statut: 'valide' as const,
      traitePar: 'Karim Ferreira',
    },
    {
      eleve: 'stu-18',
      type: 'absence' as const,
      date: isoDaysAgo(2),
      motif: 'Convenance personnelle — non recevable',
      soumisPar: 'Nicolas Lambert',
      statut: 'rejete' as const,
      traitePar: 'Karim Ferreira',
    },
    {
      eleve: 'stu-camille-girard', // cf. parent/child-detail.ts
      type: 'absence' as const,
      date: isoDaysAgo(5),
      motif: 'Enfant malade, certificat médical joint',
      pieceJointe: 'certificat_medical_camille.pdf',
      soumisPar: 'Sophie Girard',
      statut: 'valide' as const,
      traitePar: 'Karim Ferreira',
    },
  ];

  for (const j of JUSTIFICATIFS) {
    await prisma.justificatifs.create({
      data: {
        eleve_id: eleveIds[j.eleve],
        presence_id: 'presenceId' in j ? (j.presenceId ?? null) : null,
        type: j.type,
        date: new Date(j.date),
        motif: j.motif,
        piece_jointe_nom: 'pieceJointe' in j ? (j.pieceJointe ?? null) : null,
        soumis_par: parentIds[j.soumisPar] ?? userIds[j.soumisPar],
        statut: j.statut,
        traite_par: 'traitePar' in j && j.traitePar ? userIds[j.traitePar] : null,
        date_traitement: 'traitePar' in j && j.traitePar ? new Date() : null,
      },
    });
  }
  console.log(`✔ justificatifs (${JUSTIFICATIFS.length})`);

  // 12. Autorisations de sortie
  const AUTORISATIONS_SORTIE = [
    { eleve: 'stu-04', date: TODAY, heure: '11:30', motif: 'Rendez-vous médical', pickup: 'Nadia Roche (mère)', demandePar: 'Nadia Roche', statut: 'valide' as const },
    { eleve: 'stu-31', date: TODAY, heure: '15:00', motif: 'Orthodontiste', pickup: 'Marion Guérin (mère)', demandePar: 'Marion Guérin', statut: 'valide' as const },
    { eleve: 'stu-22', date: TODAY, heure: '16:00', motif: 'Rendez-vous administratif (préfecture)', pickup: 'Stéphane Lefebvre (père)', demandePar: 'Stéphane Lefebvre', statut: 'en_attente' as const },
    { eleve: 'stu-11', date: isoDaysAgo(1), heure: '10:00', motif: 'Convenance personnelle', pickup: 'Samira Aziz (mère)', demandePar: 'Samira Aziz', statut: 'refuse' as const },
    // Girard (cf. parent/exit-requests.ts)
    { eleve: 'stu-camille-girard', date: isoDaysAgo(-2), heure: '16:00', motif: 'Rendez-vous chez l’orthodontiste', pickup: 'Sophie Girard (mère)', demandePar: 'Sophie Girard', statut: 'en_attente' as const },
    { eleve: 'stu-02', date: isoDaysAgo(6), heure: '11:30', motif: 'Rendez-vous médical', pickup: 'Marc Girard (père)', demandePar: 'Marc Girard', statut: 'valide' as const },
    { eleve: 'stu-camille-girard', date: isoDaysAgo(9), heure: '10:00', motif: 'Convenance personnelle', pickup: 'Sophie Girard (mère)', demandePar: 'Sophie Girard', statut: 'refuse' as const },
  ];

  for (const a of AUTORISATIONS_SORTIE) {
    await prisma.autorisations_sortie.create({
      data: {
        eleve_id: eleveIds[a.eleve],
        date: new Date(a.date),
        heure: timeOf(a.heure),
        motif: a.motif,
        personne_recuperation: a.pickup,
        demande_par: parentIds[a.demandePar],
        statut: a.statut,
        traite_par: a.statut !== 'en_attente' ? userIds['Karim Ferreira'] : null,
        date_traitement: a.statut !== 'en_attente' ? new Date() : null,
      },
    });
  }
  console.log(`✔ autorisations de sortie (${AUTORISATIONS_SORTIE.length})`);

  // 13. Notifications (Sophie Girard — cf. parent/notifications.ts)
  const dateSortieCamille = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(
    new Date(isoDaysAgo(-2)),
  );
  const NOTIFICATIONS = [
    { eleve: 'stu-02', type: 'absence' as const, message: 'Noah a été marqué absent aujourd’hui à 08:00 (Français).', date: TODAY, lu: false },
    { eleve: 'stu-camille-girard', type: 'sortie' as const, message: `La demande de sortie de Camille pour le ${dateSortieCamille} est en attente de validation.`, date: TODAY, lu: false },
    { eleve: 'stu-02', type: 'retard' as const, message: 'Noah a été marqué en retard (retard de bus).', date: isoDaysAgo(2), lu: true },
    { eleve: 'stu-camille-girard', type: 'absence' as const, message: 'Camille a été marquée absente.', date: isoDaysAgo(5), lu: true },
    { eleve: null, type: 'info' as const, message: 'Bienvenue sur votre espace Présence & Vie Scolaire.', date: isoDaysAgo(14), lu: true },
  ];

  for (const n of NOTIFICATIONS) {
    await prisma.notifications.create({
      data: {
        destinataire_id: parentIds['Sophie Girard'],
        eleve_id: n.eleve ? eleveIds[n.eleve] : null,
        type: n.type,
        message: n.message,
        lu: n.lu,
        date_creation: new Date(n.date),
      },
    });
  }
  console.log(`✔ notifications (${NOTIFICATIONS.length})`);

  // 14. Préférences de notification (Sophie Girard)
  await prisma.preferences_notification.create({
    data: {
      utilisateur_id: parentIds['Sophie Girard'],
      email_active: true,
      push_active: true,
      sms_active: false,
      frequence: 'temps_reel',
    },
  });
  console.log('✔ préférences de notification');

  // 15. Code d'invitation (cf. parent/login.ts)
  await prisma.codes_invitation.create({
    data: {
      code: 'COLLEGE-DEMO-8F31',
      eleve_id: eleveIds['stu-02'],
      cree_par: userIds['Karim Ferreira'],
    },
  });
  console.log('✔ code d’invitation');

  console.log('\nSeed terminé avec succès.');
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
