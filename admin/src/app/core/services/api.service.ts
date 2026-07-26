import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { API_BASE_URL } from '../api-config';

export interface EtablissementDto {
  id: string;
  nom: string;
  adresse: string | null;
  anneeScolaire: string | null;
  nbNiveaux: number;
  nbPersonnel: number;
  dateCreation: string;
}

export interface CreerEtablissementResultDto {
  id: string;
  nom: string;
  premierCompte: { nomComplet: string; email: string; role: 'admin' | 'vie_scolaire' };
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  getEtablissements() {
    return this.http.get<EtablissementDto[]>(`${API_BASE_URL}/admin/etablissements`);
  }

  creerEtablissement(payload: {
    nom: string;
    adresse?: string;
    anneeScolaireLibelle: string;
    anneeScolaireDateDebut: string;
    anneeScolaireDateFin: string;
    niveaux: string[];
    adminNomComplet: string;
    adminEmail: string;
    adminRole: 'admin' | 'vie_scolaire';
    adminPassword: string;
  }) {
    return this.http.post<CreerEtablissementResultDto>(`${API_BASE_URL}/admin/etablissements`, payload);
  }
}
