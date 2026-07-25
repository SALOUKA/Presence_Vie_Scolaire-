export type Role = 'enseignant' | 'educateur';

export interface CurrentUser {
  id: string;
  name: string;
  role: Role;
  title: string;
}

export interface ParentRef {
  id: string;
  name: string;
}

export interface Student {
  id: string;
  firstName: string;
  lastName: string;
  classId: string;
  birthDate: string;
  parents: ParentRef[];
  colorSeed: number;
}

export interface SchoolClass {
  id: string;
  name: string;
  level: string;
  room: string;
  teacherName: string;
  studentIds: string[];
}

export interface TimeSlot {
  id: string;
  classId: string;
  label: string;
  start: string;
  end: string;
  subject: string;
}

export type AttendanceStatus = 'present' | 'absent' | 'retard' | 'sortie';

export interface AttendanceRecord {
  id: string;
  studentId: string;
  classId: string;
  date: string;
  slotLabel: string;
  status: AttendanceStatus;
  motif?: string;
  recordedBy: string;
  syncState: 'synced' | 'pending';
}

export type JustificationStatus = 'pending' | 'validated' | 'rejected';

export interface JustificationRequest {
  id: string;
  studentId: string;
  date: string;
  type: 'absence' | 'retard';
  motif: string;
  submittedBy: string;
  attachmentName?: string;
  status: JustificationStatus;
}

export type ExitAuthorizationStatus = 'pending' | 'validated' | 'refused';

export interface ExitAuthorization {
  id: string;
  studentId: string;
  date: string;
  time: string;
  motif: string;
  pickupPerson: string;
  requestedBy: string;
  status: ExitAuthorizationStatus;
}

export interface ParentAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  studentIds: string[];
  custody: 'unique' | 'partagee';
}
