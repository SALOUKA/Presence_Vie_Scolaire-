import { Injectable, signal } from '@angular/core';
import {
  ATTENDANCE_RECORDS,
  CLASSES,
  EXIT_AUTHORIZATIONS,
  JUSTIFICATIONS,
  PARENT_ACCOUNTS,
  STUDENTS,
  TIME_SLOTS,
  TODAY,
} from '../mock-data';
import {
  AttendanceRecord,
  AttendanceStatus,
  ExitAuthorization,
  ExitAuthorizationStatus,
  JustificationRequest,
  JustificationStatus,
  SchoolClass,
  Student,
} from '../models';

@Injectable({ providedIn: 'root' })
export class DataService {
  readonly today = TODAY;

  readonly classes = signal<SchoolClass[]>(CLASSES);
  readonly students = signal<Student[]>(STUDENTS);
  readonly timeSlots = signal(TIME_SLOTS);
  readonly attendance = signal<AttendanceRecord[]>(ATTENDANCE_RECORDS);
  readonly justifications = signal<JustificationRequest[]>(JUSTIFICATIONS);
  readonly exitAuthorizations = signal<ExitAuthorization[]>(EXIT_AUTHORIZATIONS);
  readonly parentAccounts = signal(PARENT_ACCOUNTS);

  studentById(id: string): Student | undefined {
    return this.students().find((s) => s.id === id);
  }

  classById(id: string): SchoolClass | undefined {
    return this.classes().find((c) => c.id === id);
  }

  studentFullName(id: string): string {
    const s = this.studentById(id);
    return s ? `${s.firstName} ${s.lastName}` : 'Élève inconnu';
  }

  studentsInClass(classId: string): Student[] {
    return this.students().filter((s) => s.classId === classId);
  }

  todaysAttendanceForClass(classId: string): AttendanceRecord[] {
    return this.attendance().filter((a) => a.classId === classId && a.date === this.today);
  }

  attendanceFor(studentId: string, classId: string): AttendanceRecord | undefined {
    return this.attendance().find(
      (a) => a.studentId === studentId && a.classId === classId && a.date === this.today,
    );
  }

  setAttendance(studentId: string, classId: string, status: AttendanceStatus, motif: string | undefined, recordedBy: string): void {
    this.attendance.update((list) => {
      const idx = list.findIndex(
        (a) => a.studentId === studentId && a.classId === classId && a.date === this.today,
      );
      const record: AttendanceRecord = {
        id: idx >= 0 ? list[idx].id : `att-live-${studentId}-${classId}`,
        studentId,
        classId,
        date: this.today,
        slotLabel: 'Créneau en cours',
        status,
        motif,
        recordedBy,
        syncState: 'pending',
      };
      if (idx >= 0) {
        const copy = [...list];
        copy[idx] = record;
        return copy;
      }
      return [...list, record];
    });
  }

  markClassSynced(classId: string): void {
    this.attendance.update((list) =>
      list.map((a) => (a.classId === classId && a.date === this.today ? { ...a, syncState: 'synced' } : a)),
    );
  }

  pendingSyncCount(classId: string): number {
    return this.todaysAttendanceForClass(classId).filter((a) => a.syncState === 'pending').length;
  }

  updateJustificationStatus(id: string, status: JustificationStatus, motif?: string): void {
    this.justifications.update((list) =>
      list.map((j) => (j.id === id ? { ...j, status, motif: motif ?? j.motif } : j)),
    );
  }

  updateExitAuthorizationStatus(id: string, status: ExitAuthorizationStatus): void {
    this.exitAuthorizations.update((list) => list.map((e) => (e.id === id ? { ...e, status } : e)));
  }
}
