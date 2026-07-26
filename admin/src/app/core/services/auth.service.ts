import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../api-config';
import { SuperAdminProfile } from '../models';

const TOKEN_KEY = 'pvs-admin-token';

interface BackendSuperAdmin {
  id: string;
  nom_complet: string;
  email: string;
  actif: boolean;
}

interface LoginResponse {
  access_token: string;
  superAdmin: BackendSuperAdmin;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _profile = signal<SuperAdminProfile | null>(null);
  readonly profile = this._profile.asReadonly();
  readonly isAuthenticated = computed(() => this._profile() !== null);

  private readonly initPromise: Promise<void>;

  constructor() {
    this.initPromise = this.restoreSession();
  }

  async ensureReady(): Promise<void> {
    await this.initPromise;
  }

  async login(email: string, password: string): Promise<SuperAdminProfile> {
    const res = await firstValueFrom(
      this.http.post<LoginResponse>(`${API_BASE_URL}/admin-auth/login`, { email, password }),
    );
    sessionStorage.setItem(TOKEN_KEY, res.access_token);
    const profile = this.toProfile(res.superAdmin);
    this._profile.set(profile);
    return profile;
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    this._profile.set(null);
  }

  private async restoreSession(): Promise<void> {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
      return;
    }
    try {
      const superAdmin = await firstValueFrom(this.http.get<BackendSuperAdmin>(`${API_BASE_URL}/admin-auth/me`));
      this._profile.set(this.toProfile(superAdmin));
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  }

  private toProfile(u: BackendSuperAdmin): SuperAdminProfile {
    return { id: u.id, name: u.nom_complet, email: u.email };
  }
}
