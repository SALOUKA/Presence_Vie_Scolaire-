export interface ParentProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
}

export interface Child {
  id: string;
  firstName: string;
  lastName: string;
  className: string;
  level: string;
  room: string;
  teacherName: string;
  birthDate: string;
  colorSeed: number;
}

export type AttendanceStatus = 'present' | 'absent' | 'retard' | 'sortie';

export interface AttendanceRecord {
  id: string;
  childId: string;
  date: string;
  status: AttendanceStatus;
  motif?: string;
  recordedBy: string;
}

export type ExitRequestStatus = 'pending' | 'validated' | 'refused';

export interface ExitRequest {
  id: string;
  childId: string;
  date: string;
  time: string;
  motif: string;
  pickupPerson: string;
  status: ExitRequestStatus;
}

export type JustificationStatus = 'pending' | 'validated' | 'rejected';

export interface AbsenceJustification {
  id: string;
  childId: string;
  date: string;
  motif: string;
  attachmentName?: string;
  status: JustificationStatus;
}

export type NotificationType = 'absence' | 'retard' | 'sortie' | 'info';

export interface NotificationItem {
  id: string;
  childId: string | null;
  type: NotificationType;
  message: string;
  date: string;
  read: boolean;
}

export interface NotificationPreferences {
  email: boolean;
  push: boolean;
  sms: boolean;
}
