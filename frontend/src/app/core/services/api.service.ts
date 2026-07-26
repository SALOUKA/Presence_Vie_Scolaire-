import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../api-config';
import { AttendanceStatus } from '../models';

export type BackendJustificationStatus = 'en_attente' | 'valide' | 'rejete';
export type BackendExitStatus = 'en_attente' | 'valide' | 'refuse';

export interface ClasseDto {
  id: string;
  nom: string;
  niveau: string;
  salle: string | null;
  enseignant: { id: string; nomComplet: string } | null;
  nbEleves: number;
}

export interface PresenceDto {
  id: string;
  date: string;
  statut: AttendanceStatus;
  motif: string | null;
  etatSynchro: 'synchronise' | 'en_attente';
  eleve: { id: string; prenom: string; nom: string; couleurAvatarIndex: number };
  classe: { id: string; nom: string };
  saisiPar: string;
}

export interface ResumeDto {
  totalEleves: number;
  absentsNonJustifies: number;
  retards: number;
  tauxPresence: number;
}

export interface ParentRefDto {
  id: string;
  nomComplet: string;
  email: string;
  telephone: string | null;
  typeGarde: 'unique' | 'partagee';
}

export interface EleveDto {
  id: string;
  prenom: string;
  nom: string;
  dateNaissance: string;
  couleurAvatarIndex: number;
  classe: { id: string; nom: string };
  parents: ParentRefDto[];
}

export interface EleveDetailDto extends EleveDto {
  enseignantPrincipal: string | null;
  salle: string | null;
  tauxPresence: number;
  historique: Array<{ id: string; date: string; statut: AttendanceStatus; motif: string | null }>;
}

export interface JustificatifDto {
  id: string;
  eleveId: string;
  eleveNom: string;
  eleveCouleurAvatarIndex: number;
  classeNom: string;
  type: 'absence' | 'retard';
  date: string;
  motif: string;
  pieceJointeNom: string | null;
  pieceJointeUrl: string | null;
  soumisPar: string;
  statut: BackendJustificationStatus;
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
  demandePar: string;
  statut: BackendExitStatus;
}

export interface ParentAccountDto {
  id: string;
  nomComplet: string;
  email: string;
  telephone: string | null;
  enfants: Array<{ id: string; nomComplet: string; typeGarde: 'unique' | 'partagee' }>;
}

export interface RapportDto {
  tauxPresenceGlobal: number;
  totalAbsences: number;
  totalRetards: number;
  totalSorties: number;
  parClasse: Array<{ classeId: string; classeNom: string; taux: number }>;
}

export interface EtablissementDto {
  id: string;
  nom: string;
  adresse: string | null;
  logoUrl: string | null;
  anneeScolaire: string | null;
  niveaux: string[];
}

export interface AnneeScolaireDto {
  id: string;
  libelle: string;
  dateDebut: string;
  dateFin: string;
  estCourante: boolean;
}

export interface UtilisateurStaffDto {
  id: string;
  nomComplet: string;
  email: string;
  role: 'admin' | 'vie_scolaire' | 'enseignant';
  actif: boolean;
  deuxFacteursActive: boolean;
}

export interface NiveauDto {
  id: string;
  nom: string;
}

export interface CodeInvitationDto {
  code: string;
  dateExpiration: string | null;
  eleve: { id: string; prenom: string; nom: string };
}

export interface CreneauGestionDto {
  id: string;
  matiere: string;
  libelle: string;
  jourSemaine: number;
  heureDebut: string;
  heureFin: string;
  enseignant: { id: string; nomComplet: string };
}

export interface CreneauDto {
  id: string;
  matiere: string;
  libelle: string;
  heureDebut: string;
  heureFin: string;
  classe: { id: string; nom: string; salle: string | null };
  nbEleves: number;
  appelFait: boolean;
}

export interface RosterEleveDto {
  eleveId: string;
  prenom: string;
  nom: string;
  couleurAvatarIndex: number;
  statut: AttendanceStatus | null;
  motif: string | null;
  etatSynchro: 'synchronise' | 'en_attente' | null;
}

export interface HistoriqueClasseDto {
  date: string;
  classeId: string;
  classeNom: string;
  present: number;
  absent: number;
  retard: number;
  sortie: number;
  total: number;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  getClasses() {
    return this.http.get<ClasseDto[]>(`${API_BASE_URL}/classes`);
  }

  getNiveaux() {
    return this.http.get<NiveauDto[]>(`${API_BASE_URL}/classes/niveaux`);
  }

  creerClasse(payload: { nom: string; niveauId: string; salle?: string; enseignantId?: string }) {
    return this.http.post<ClasseDto>(`${API_BASE_URL}/classes`, payload);
  }

  updateClasse(id: string, payload: { nom?: string; niveauId?: string; salle?: string | null; enseignantId?: string | null }) {
    return this.http.patch<ClasseDto>(`${API_BASE_URL}/classes/${id}`, payload);
  }

  getCreneauxClasse(classeId: string) {
    return this.http.get<CreneauGestionDto[]>(`${API_BASE_URL}/creneaux/classe/${classeId}`);
  }

  creerCreneau(payload: {
    classeId: string;
    enseignantId: string;
    matiere: string;
    libelle: string;
    jourSemaine: number;
    heureDebut: string;
    heureFin: string;
  }) {
    return this.http.post<CreneauGestionDto>(`${API_BASE_URL}/creneaux`, payload);
  }

  updateCreneau(
    id: string,
    payload: Partial<{ enseignantId: string; matiere: string; libelle: string; jourSemaine: number; heureDebut: string; heureFin: string }>,
  ) {
    return this.http.patch<CreneauGestionDto>(`${API_BASE_URL}/creneaux/${id}`, payload);
  }

  supprimerCreneau(id: string) {
    return this.http.delete<{ ok: boolean }>(`${API_BASE_URL}/creneaux/${id}`);
  }

  getEleves(params?: { classeId?: string; recherche?: string }) {
    return this.http.get<EleveDto[]>(`${API_BASE_URL}/eleves`, { params: { ...params } as any });
  }

  getEleve(id: string) {
    return this.http.get<EleveDetailDto>(`${API_BASE_URL}/eleves/${id}`);
  }

  creerEleve(payload: { prenom: string; nom: string; classeId: string; dateNaissance: string }) {
    return this.http.post<EleveDetailDto>(`${API_BASE_URL}/eleves`, payload);
  }

  importerEleves(fichier: File) {
    const form = new FormData();
    form.set('fichier', fichier);
    return this.http.post<{ crees: number; erreurs: string[] }>(`${API_BASE_URL}/eleves/import`, form);
  }

  creerCodeInvitation(eleveId: string) {
    return this.http.post<CodeInvitationDto>(`${API_BASE_URL}/eleves/${eleveId}/code-invitation`, {});
  }

  getPresences(params?: { date?: string; classeId?: string; statut?: AttendanceStatus }) {
    return this.http.get<PresenceDto[]>(`${API_BASE_URL}/presences`, { params: { ...params } as any });
  }

  getPresencesResume(date?: string) {
    return this.http.get<ResumeDto>(`${API_BASE_URL}/presences/resume`, { params: date ? { date } : {} });
  }

  getJustificatifs() {
    return this.http.get<JustificatifDto[]>(`${API_BASE_URL}/justificatifs`);
  }

  updateJustificatif(id: string, statut: 'valide' | 'rejete', motif?: string) {
    return this.http.patch<JustificatifDto>(`${API_BASE_URL}/justificatifs/${id}`, { statut, motif });
  }

  getAutorisationsSortie() {
    return this.http.get<AutorisationSortieDto[]>(`${API_BASE_URL}/autorisations-sortie`);
  }

  updateAutorisationSortie(id: string, statut: 'valide' | 'refuse') {
    return this.http.patch<AutorisationSortieDto>(`${API_BASE_URL}/autorisations-sortie/${id}`, { statut });
  }

  getParents() {
    return this.http.get<ParentAccountDto[]>(`${API_BASE_URL}/parents`);
  }

  getRapport(jours = 7) {
    return this.http.get<RapportDto>(`${API_BASE_URL}/rapports`, { params: { jours } });
  }

  exportRapportPdf(jours = 7) {
    return this.http.get(`${API_BASE_URL}/rapports/export/pdf`, { params: { jours }, responseType: 'blob' });
  }

  exportRapportExcel(jours = 7) {
    return this.http.get(`${API_BASE_URL}/rapports/export/excel`, { params: { jours }, responseType: 'blob' });
  }

  getEtablissement() {
    return this.http.get<EtablissementDto>(`${API_BASE_URL}/etablissement`);
  }

  updateEtablissement(payload: { nom?: string; adresse?: string }) {
    return this.http.patch<EtablissementDto>(`${API_BASE_URL}/etablissement`, payload);
  }

  getUtilisateursStaff() {
    return this.http.get<UtilisateurStaffDto[]>(`${API_BASE_URL}/etablissement/utilisateurs`);
  }

  creerUtilisateurStaff(payload: { nomComplet: string; email: string; role: 'enseignant' | 'vie_scolaire'; fonction?: string; password: string }) {
    return this.http.post<UtilisateurStaffDto>(`${API_BASE_URL}/etablissement/utilisateurs`, payload);
  }

  updateUtilisateurStaff(id: string, actif: boolean) {
    return this.http.patch<UtilisateurStaffDto>(`${API_BASE_URL}/etablissement/utilisateurs/${id}`, { actif });
  }

  uploadLogo(fichier: File) {
    const form = new FormData();
    form.set('logo', fichier);
    return this.http.post<{ logoUrl: string }>(`${API_BASE_URL}/etablissement/logo`, form);
  }

  getAnneesScolaires() {
    return this.http.get<AnneeScolaireDto[]>(`${API_BASE_URL}/annees-scolaires`);
  }

  creerAnneeScolaire(payload: { libelle: string; dateDebut: string; dateFin: string }) {
    return this.http.post<AnneeScolaireDto>(`${API_BASE_URL}/annees-scolaires`, payload);
  }

  activerAnneeScolaire(id: string) {
    return this.http.patch<{ ok: boolean }>(`${API_BASE_URL}/annees-scolaires/${id}/activer`, {});
  }

  getMonPlanning() {
    return this.http.get<CreneauDto[]>(`${API_BASE_URL}/creneaux/mon-planning`);
  }

  getCreneau(id: string) {
    return this.http.get<Omit<CreneauDto, 'nbEleves'>>(`${API_BASE_URL}/creneaux/${id}`);
  }

  getRosterClasse(classeId: string) {
    return this.http.get<RosterEleveDto[]>(`${API_BASE_URL}/presences/classe/${classeId}`);
  }

  faireAppel(payload: {
    eleveId: string;
    classeId: string;
    creneauId?: string;
    statut: AttendanceStatus;
    motif?: string;
    horodatageSaisie?: string;
  }) {
    return this.http.post<{ id: string; conflict: boolean; conflictReason?: string }>(
      `${API_BASE_URL}/presences/appel`,
      payload,
    );
  }

  synchroniserClasse(classeId: string) {
    return this.http.post(`${API_BASE_URL}/presences/synchroniser`, { classeId });
  }

  getMonHistorique() {
    return this.http.get<HistoriqueClasseDto[]>(`${API_BASE_URL}/presences/mon-historique`);
  }
}
