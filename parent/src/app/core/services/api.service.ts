import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../api-config';
import { AttendanceStatus, NotificationType } from '../models';

export type BackendExitStatus = 'en_attente' | 'valide' | 'refuse';
export type BackendJustificationStatus = 'en_attente' | 'valide' | 'rejete';

export interface EnfantDto {
  id: string;
  prenom: string;
  nom: string;
  dateNaissance: string;
  couleurAvatarIndex: number;
  classeNom: string;
  niveau: string;
  salle: string | null;
  enseignantPrincipal: string | null;
  statutDuJour: AttendanceStatus | null;
  motifDuJour: string | null;
  tauxPresence: number;
}

export interface EnfantDetailDto extends Omit<EnfantDto, 'niveau'> {
  justificatifDuJour: {
    id: string;
    motif: string;
    statut: BackendJustificationStatus;
    pieceJointeNom: string | null;
    pieceJointeUrl: string | null;
  } | null;
  historique: Array<{ id: string; date: string; statut: AttendanceStatus; motif: string | null }>;
}

export interface AutorisationSortieDto {
  id: string;
  eleveId: string;
  eleveNom: string;
  eleveCouleurAvatarIndex: number;
  date: string;
  heure: string;
  motif: string;
  personneRecuperation: string;
  pieceJointeNom: string | null;
  pieceJointeUrl: string | null;
  statut: BackendExitStatus;
}

export interface NotificationDto {
  id: string;
  eleveId: string | null;
  eleveNom: string | null;
  type: NotificationType;
  message: string;
  date: string;
  lu: boolean;
}

export interface PreferencesDto {
  email_active: boolean;
  push_active: boolean;
  sms_active: boolean;
  frequence: 'temps_reel' | 'resume_quotidien';
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  getEnfants() {
    return this.http.get<EnfantDto[]>(`${API_BASE_URL}/parent/enfants`);
  }

  getEnfant(id: string) {
    return this.http.get<EnfantDetailDto>(`${API_BASE_URL}/parent/enfants/${id}`);
  }

  creerJustificatif(payload: { eleveId: string; date: string; motif: string; pieceJointe?: File }) {
    const form = new FormData();
    form.set('eleveId', payload.eleveId);
    form.set('date', payload.date);
    form.set('motif', payload.motif);
    if (payload.pieceJointe) {
      form.set('pieceJointe', payload.pieceJointe);
    }
    return this.http.post(`${API_BASE_URL}/parent/justificatifs`, form);
  }

  getAutorisationsSortie() {
    return this.http.get<AutorisationSortieDto[]>(`${API_BASE_URL}/parent/autorisations-sortie`);
  }

  creerAutorisationSortie(payload: {
    eleveId: string;
    date: string;
    heure: string;
    motif: string;
    personneRecuperation: string;
    pieceJointe?: File;
  }) {
    const form = new FormData();
    form.set('eleveId', payload.eleveId);
    form.set('date', payload.date);
    form.set('heure', payload.heure);
    form.set('motif', payload.motif);
    form.set('personneRecuperation', payload.personneRecuperation);
    if (payload.pieceJointe) {
      form.set('pieceJointe', payload.pieceJointe);
    }
    return this.http.post(`${API_BASE_URL}/parent/autorisations-sortie`, form);
  }

  getNotifications() {
    return this.http.get<NotificationDto[]>(`${API_BASE_URL}/parent/notifications`);
  }

  marquerNotificationLue(id: string) {
    return this.http.patch(`${API_BASE_URL}/parent/notifications/${id}`, {});
  }

  toutMarquerLu() {
    return this.http.post(`${API_BASE_URL}/parent/notifications/tout-lire`, {});
  }

  getPreferences() {
    return this.http.get<PreferencesDto>(`${API_BASE_URL}/parent/preferences-notification`);
  }

  updatePreferences(payload: { emailActive?: boolean; pushActive?: boolean; smsActive?: boolean }) {
    return this.http.patch<PreferencesDto>(`${API_BASE_URL}/parent/preferences-notification`, payload);
  }
}
