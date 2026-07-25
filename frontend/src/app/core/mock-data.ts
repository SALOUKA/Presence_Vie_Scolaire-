import {
  AttendanceRecord,
  AttendanceStatus,
  ExitAuthorization,
  JustificationRequest,
  ParentAccount,
  SchoolClass,
  Student,
  TimeSlot,
} from './models';

function isoDaysAgo(n: number): string {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
}

export const TODAY = isoDaysAgo(0);

interface SeedStudent {
  id: string;
  firstName: string;
  lastName: string;
  classId: string;
  birthDate: string;
  parentNames: string[];
  custody: 'unique' | 'partagee';
}

const SEED_STUDENTS: SeedStudent[] = [
  // 6e A
  { id: 'stu-01', firstName: 'Lina', lastName: 'Belhadj', classId: 'cls-6a', birthDate: '2014-03-12', parentNames: ['Karim Belhadj'], custody: 'unique' },
  { id: 'stu-02', firstName: 'Noah', lastName: 'Girard', classId: 'cls-6a', birthDate: '2014-06-02', parentNames: ['Sophie Girard', 'Marc Girard'], custody: 'partagee' },
  { id: 'stu-03', firstName: 'Camille', lastName: 'Petit', classId: 'cls-6a', birthDate: '2014-01-27', parentNames: ['Anne Petit'], custody: 'unique' },
  { id: 'stu-04', firstName: 'Yanis', lastName: 'Roche', classId: 'cls-6a', birthDate: '2014-09-15', parentNames: ['Nadia Roche'], custody: 'unique' },
  { id: 'stu-05', firstName: 'Emma', lastName: 'Faure', classId: 'cls-6a', birthDate: '2014-04-30', parentNames: ['Julien Faure'], custody: 'unique' },
  { id: 'stu-06', firstName: 'Adam', lastName: 'Benali', classId: 'cls-6a', birthDate: '2014-11-08', parentNames: ['Yasmine Benali'], custody: 'unique' },
  { id: 'stu-07', firstName: 'Chloé', lastName: 'Marchand', classId: 'cls-6a', birthDate: '2014-02-19', parentNames: ['Pierre Marchand', 'Isabelle Marchand'], custody: 'partagee' },

  // 6e B
  { id: 'stu-08', firstName: 'Sofia', lastName: 'Costa', classId: 'cls-6b', birthDate: '2014-05-21', parentNames: ['Ana Costa'], custody: 'unique' },
  { id: 'stu-09', firstName: 'Ethan', lastName: 'Rousseau', classId: 'cls-6b', birthDate: '2014-07-03', parentNames: ['Claire Rousseau'], custody: 'unique' },
  { id: 'stu-10', firstName: 'Manon', lastName: 'Le Gall', classId: 'cls-6b', birthDate: '2014-08-14', parentNames: ['Erwan Le Gall'], custody: 'unique' },
  { id: 'stu-11', firstName: 'Rayan', lastName: 'Aziz', classId: 'cls-6b', birthDate: '2014-12-01', parentNames: ['Samira Aziz'], custody: 'unique' },
  { id: 'stu-12', firstName: 'Léa', lastName: 'Fontaine', classId: 'cls-6b', birthDate: '2014-03-25', parentNames: ['Vincent Fontaine'], custody: 'unique' },
  { id: 'stu-13', firstName: 'Hugo', lastName: 'Simon', classId: 'cls-6b', birthDate: '2014-10-09', parentNames: ['Delphine Simon', 'Olivier Simon'], custody: 'partagee' },

  // 5e A
  { id: 'stu-14', firstName: 'Nour', lastName: 'El Idrissi', classId: 'cls-5a', birthDate: '2013-01-17', parentNames: ['Fatima El Idrissi'], custody: 'unique' },
  { id: 'stu-15', firstName: 'Louis', lastName: 'Bonnet', classId: 'cls-5a', birthDate: '2013-02-22', parentNames: ['Thomas Bonnet'], custody: 'unique' },
  { id: 'stu-16', firstName: 'Inès', lastName: 'Charpentier', classId: 'cls-5a', birthDate: '2013-06-30', parentNames: ['Caroline Charpentier'], custody: 'unique' },
  { id: 'stu-17', firstName: 'Mathis', lastName: 'Perrin', classId: 'cls-5a', birthDate: '2013-09-11', parentNames: ['Sandrine Perrin', 'David Perrin'], custody: 'partagee' },
  { id: 'stu-18', firstName: 'Zoé', lastName: 'Lambert', classId: 'cls-5a', birthDate: '2013-04-05', parentNames: ['Nicolas Lambert'], custody: 'unique' },
  { id: 'stu-19', firstName: 'Gabriel', lastName: 'Renard', classId: 'cls-5a', birthDate: '2013-11-19', parentNames: ['Aurélie Renard'], custody: 'unique' },
  { id: 'stu-20', firstName: 'Alice', lastName: 'Moreau', classId: 'cls-5a', birthDate: '2013-07-08', parentNames: ['Guillaume Moreau'], custody: 'unique' },

  // 4e A
  { id: 'stu-21', firstName: 'Sami', lastName: 'Ouedraogo', classId: 'cls-4a', birthDate: '2012-03-03', parentNames: ['Awa Ouedraogo'], custody: 'unique' },
  { id: 'stu-22', firstName: 'Jade', lastName: 'Lefebvre', classId: 'cls-4a', birthDate: '2012-05-27', parentNames: ['Stéphane Lefebvre'], custody: 'unique' },
  { id: 'stu-23', firstName: 'Tom', lastName: 'Garnier', classId: 'cls-4a', birthDate: '2012-08-16', parentNames: ['Elodie Garnier'], custody: 'unique' },
  { id: 'stu-24', firstName: 'Léna', lastName: 'Dumas', classId: 'cls-4a', birthDate: '2012-01-29', parentNames: ['Fabrice Dumas', 'Nathalie Dumas'], custody: 'partagee' },
  { id: 'stu-25', firstName: 'Nathan', lastName: 'Picard', classId: 'cls-4a', birthDate: '2012-10-04', parentNames: ['Julie Picard'], custody: 'unique' },
  { id: 'stu-26', firstName: 'Yasmine', lastName: 'Karray', classId: 'cls-4a', birthDate: '2012-06-13', parentNames: ['Mehdi Karray'], custody: 'unique' },

  // 3e B
  { id: 'stu-27', firstName: 'Enzo', lastName: 'Blanchard', classId: 'cls-3b', birthDate: '2011-02-14', parentNames: ['Céline Blanchard'], custody: 'unique' },
  { id: 'stu-28', firstName: 'Maëlys', lastName: 'Robin', classId: 'cls-3b', birthDate: '2011-04-22', parentNames: ['Antoine Robin'], custody: 'unique' },
  { id: 'stu-29', firstName: 'Théo', lastName: 'Caron', classId: 'cls-3b', birthDate: '2011-09-07', parentNames: ['Virginie Caron'], custody: 'unique' },
  { id: 'stu-30', firstName: 'Sarah', lastName: 'Benyamina', classId: 'cls-3b', birthDate: '2011-12-18', parentNames: ['Rachid Benyamina'], custody: 'unique' },
  { id: 'stu-31', firstName: 'Lucas', lastName: 'Guérin', classId: 'cls-3b', birthDate: '2011-05-09', parentNames: ['Marion Guérin', 'Sébastien Guérin'], custody: 'partagee' },
  { id: 'stu-32', firstName: 'Nina', lastName: 'Vasseur', classId: 'cls-3b', birthDate: '2011-07-25', parentNames: ['Camille Vasseur'], custody: 'unique' },
  { id: 'stu-33', firstName: 'Amir', lastName: 'Cherif', classId: 'cls-3b', birthDate: '2011-03-30', parentNames: ['Leïla Cherif'], custody: 'unique' },
];

export const STUDENTS: Student[] = SEED_STUDENTS.map((s, i) => ({
  id: s.id,
  firstName: s.firstName,
  lastName: s.lastName,
  classId: s.classId,
  birthDate: s.birthDate,
  colorSeed: i,
  parents: s.parentNames.map((name, pi) => ({ id: `${s.id}-parent-${pi}`, name })),
}));

const CLASS_META: Array<Pick<SchoolClass, 'id' | 'name' | 'level' | 'room' | 'teacherName'>> = [
  { id: 'cls-6a', name: '6ème A', level: '6ème', room: 'Salle 12', teacherName: 'Sarah Dubois' },
  { id: 'cls-6b', name: '6ème B', level: '6ème', room: 'Salle 14', teacherName: 'Camille Laurent' },
  { id: 'cls-5a', name: '5ème A', level: '5ème', room: 'Salle 08', teacherName: 'Sarah Dubois' },
  { id: 'cls-4a', name: '4ème A', level: '4ème', room: 'Salle 21', teacherName: 'Minh Nguyen' },
  { id: 'cls-3b', name: '3ème B', level: '3ème', room: 'Salle 05', teacherName: 'Sarah Dubois' },
];

export const CLASSES: SchoolClass[] = CLASS_META.map((c) => ({
  ...c,
  studentIds: STUDENTS.filter((s) => s.classId === c.id).map((s) => s.id),
}));

export const TIME_SLOTS: TimeSlot[] = [
  { id: 'slot-1', classId: 'cls-6a', label: 'Créneau 1', start: '08:00', end: '09:00', subject: 'Français' },
  { id: 'slot-2', classId: 'cls-5a', label: 'Créneau 2', start: '09:00', end: '10:00', subject: 'Français' },
  { id: 'slot-3', classId: 'cls-3b', label: 'Créneau 3', start: '10:15', end: '11:15', subject: 'Français' },
  { id: 'slot-4', classId: 'cls-6a', label: 'Créneau 4', start: '14:00', end: '15:00', subject: 'Vie de classe' },
];

function studentIdsFor(classId: string): string[] {
  return STUDENTS.filter((s) => s.classId === classId).map((s) => s.id);
}

let recordSeq = 1;
function nextRecordId(): string {
  return `att-${recordSeq++}`;
}

function buildTodayRecords(): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];

  const push = (studentId: string, classId: string, status: AttendanceStatus, motif: string | undefined, syncState: 'synced' | 'pending', recordedBy: string) => {
    records.push({
      id: nextRecordId(),
      studentId,
      classId,
      date: TODAY,
      slotLabel: 'Créneau 1',
      status,
      motif,
      recordedBy,
      syncState,
    });
  };

  // 6e A — appel du matin, quelques cas variés + une saisie encore non synchronisée
  const a = studentIdsFor('cls-6a');
  push(a[0], 'cls-6a', 'absent', 'Non justifié', 'synced', 'Sarah Dubois');
  push(a[1], 'cls-6a', 'retard', 'Retard de bus', 'synced', 'Sarah Dubois');
  push(a[2], 'cls-6a', 'present', undefined, 'synced', 'Sarah Dubois');
  push(a[3], 'cls-6a', 'sortie', 'Rendez-vous médical', 'synced', 'Sarah Dubois');
  push(a[4], 'cls-6a', 'present', undefined, 'pending', 'Sarah Dubois');
  push(a[5], 'cls-6a', 'present', undefined, 'pending', 'Sarah Dubois');
  push(a[6], 'cls-6a', 'absent', 'Signalé malade par les parents', 'synced', 'Sarah Dubois');

  // 5e A
  const b = studentIdsFor('cls-5a');
  push(b[0], 'cls-5a', 'present', undefined, 'synced', 'Sarah Dubois');
  push(b[1], 'cls-5a', 'absent', 'Non justifié', 'synced', 'Sarah Dubois');
  push(b[2], 'cls-5a', 'present', undefined, 'synced', 'Sarah Dubois');
  push(b[3], 'cls-5a', 'retard', undefined, 'synced', 'Sarah Dubois');
  push(b[4], 'cls-5a', 'present', undefined, 'synced', 'Sarah Dubois');
  push(b[5], 'cls-5a', 'present', undefined, 'synced', 'Sarah Dubois');
  push(b[6], 'cls-5a', 'present', undefined, 'synced', 'Sarah Dubois');

  // 3e B
  const c = studentIdsFor('cls-3b');
  push(c[0], 'cls-3b', 'present', undefined, 'synced', 'Sarah Dubois');
  push(c[1], 'cls-3b', 'present', undefined, 'synced', 'Sarah Dubois');
  push(c[2], 'cls-3b', 'absent', 'Certificat médical à venir', 'synced', 'Sarah Dubois');
  push(c[3], 'cls-3b', 'present', undefined, 'synced', 'Sarah Dubois');
  push(c[4], 'cls-3b', 'sortie', 'Sortie autorisée — orthodontiste', 'synced', 'Sarah Dubois');
  push(c[5], 'cls-3b', 'present', undefined, 'synced', 'Sarah Dubois');
  push(c[6], 'cls-3b', 'present', undefined, 'synced', 'Sarah Dubois');

  // 6e B — enseignante différente
  const d = studentIdsFor('cls-6b');
  push(d[0], 'cls-6b', 'present', undefined, 'synced', 'Camille Laurent');
  push(d[1], 'cls-6b', 'retard', 'Retard de transport', 'synced', 'Camille Laurent');
  push(d[2], 'cls-6b', 'present', undefined, 'synced', 'Camille Laurent');
  push(d[3], 'cls-6b', 'absent', undefined, 'synced', 'Camille Laurent');
  push(d[4], 'cls-6b', 'present', undefined, 'synced', 'Camille Laurent');
  push(d[5], 'cls-6b', 'present', undefined, 'synced', 'Camille Laurent');

  return records;
}

function pseudoRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function buildHistoryRecords(): AttendanceRecord[] {
  const records: AttendanceRecord[] = [];
  const statuses: AttendanceStatus[] = ['present', 'present', 'present', 'present', 'present', 'absent', 'retard', 'sortie'];

  for (let dayOffset = 1; dayOffset <= 6; dayOffset++) {
    const date = isoDaysAgo(dayOffset);
    for (const cls of CLASSES) {
      cls.studentIds.forEach((studentId, idx) => {
        const seed = dayOffset * 97 + idx * 13 + cls.id.length;
        const r = pseudoRandom(seed);
        const status = statuses[Math.floor(r * statuses.length)];
        records.push({
          id: nextRecordId(),
          studentId,
          classId: cls.id,
          date,
          slotLabel: 'Créneau 1',
          status,
          motif: status === 'present' ? undefined : 'Motif renseigné',
          recordedBy: cls.teacherName,
          syncState: 'synced',
        });
      });
    }
  }
  return records;
}

export const ATTENDANCE_RECORDS: AttendanceRecord[] = [...buildTodayRecords(), ...buildHistoryRecords()];

export const JUSTIFICATIONS: JustificationRequest[] = [
  {
    id: 'just-1',
    studentId: 'stu-01',
    date: TODAY,
    type: 'absence',
    motif: 'Absence signalée par l’enseignant, motif non renseigné',
    submittedBy: 'Sarah Dubois (enseignante)',
    status: 'pending',
  },
  {
    id: 'just-2',
    studentId: 'stu-07',
    date: TODAY,
    type: 'absence',
    motif: 'Enfant malade, certificat médical joint',
    submittedBy: 'Pierre Marchand (parent)',
    attachmentName: 'certificat_medical_marchand.pdf',
    status: 'pending',
  },
  {
    id: 'just-3',
    studentId: 'stu-15',
    date: TODAY,
    type: 'absence',
    motif: 'Non justifié à ce jour',
    submittedBy: 'Sarah Dubois (enseignante)',
    status: 'pending',
  },
  {
    id: 'just-4',
    studentId: 'stu-29',
    date: TODAY,
    type: 'absence',
    motif: 'Certificat médical à venir',
    submittedBy: 'Sarah Dubois (enseignante)',
    status: 'pending',
  },
  {
    id: 'just-5',
    studentId: 'stu-09',
    date: isoDaysAgo(1),
    type: 'retard',
    motif: 'Retard de transport en commun',
    submittedBy: 'Camille Laurent (enseignante)',
    status: 'validated',
  },
  {
    id: 'just-6',
    studentId: 'stu-18',
    date: isoDaysAgo(2),
    type: 'absence',
    motif: 'Convenance personnelle — non recevable',
    submittedBy: 'Nicolas Lambert (parent)',
    status: 'rejected',
  },
];

export const EXIT_AUTHORIZATIONS: ExitAuthorization[] = [
  {
    id: 'exit-1',
    studentId: 'stu-04',
    date: TODAY,
    time: '11:30',
    motif: 'Rendez-vous médical',
    pickupPerson: 'Nadia Roche (mère)',
    requestedBy: 'Nadia Roche (parent)',
    status: 'validated',
  },
  {
    id: 'exit-2',
    studentId: 'stu-31',
    date: TODAY,
    time: '15:00',
    motif: 'Orthodontiste',
    pickupPerson: 'Marion Guérin (mère)',
    requestedBy: 'Marion Guérin (parent)',
    status: 'validated',
  },
  {
    id: 'exit-3',
    studentId: 'stu-22',
    date: TODAY,
    time: '16:00',
    motif: 'Rendez-vous administratif (préfecture)',
    pickupPerson: 'Stéphane Lefebvre (père)',
    requestedBy: 'Stéphane Lefebvre (parent)',
    status: 'pending',
  },
  {
    id: 'exit-4',
    studentId: 'stu-11',
    date: isoDaysAgo(1),
    time: '10:00',
    motif: 'Convenance personnelle',
    pickupPerson: 'Samira Aziz (mère)',
    requestedBy: 'Samira Aziz (parent)',
    status: 'refused',
  },
];

export const PARENT_ACCOUNTS: ParentAccount[] = SEED_STUDENTS.reduce<ParentAccount[]>((acc, s, idx) => {
  s.parentNames.forEach((name, pi) => {
    const emailName = name.toLowerCase().replace(/[^a-z\s]/g, '').trim().replace(/\s+/g, '.');
    acc.push({
      id: `${s.id}-parent-${pi}`,
      name,
      email: `${emailName}@famille-mail.fr`,
      phone: `06 ${String(10 + idx).padStart(2, '0')} ${String(20 + pi).padStart(2, '0')} 33 44`,
      studentIds: [s.id],
      custody: s.custody,
    });
  });
  return acc;
}, []);
