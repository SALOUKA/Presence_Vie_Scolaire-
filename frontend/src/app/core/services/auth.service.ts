import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../api-config';
import { CurrentUser } from '../models';

const TOKEN_KEY = 'pvs-token';

interface BackendUser {
  id: string;
  etablissement_id: string;
  role: 'admin' | 'vie_scolaire' | 'enseignant' | 'parent';
  nom_complet: string;
  email: string;
  telephone: string | null;
  fonction: string | null;
  actif: boolean;
  deux_facteurs_active: boolean;
}

interface LoginResponse {
  access_token: string;
  user: BackendUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _currentUser = signal<CurrentUser | null>(null);
  readonly currentUser = this._currentUser.asReadonly();
  readonly isAuthenticated = computed(() => this._currentUser() !== null);

  private readonly initPromise: Promise<void>;

  constructor() {
    this.initPromise = this.restoreSession();
  }

  async ensureReady(): Promise<void> {
    await this.initPromise;
  }

  async login(email: string, password: string): Promise<CurrentUser> {
    const res = await firstValueFrom(
      this.http.post<LoginResponse>(`${API_BASE_URL}/auth/login`, { email, password }),
    );
    sessionStorage.setItem(TOKEN_KEY, res.access_token);
    const user = this.toCurrentUser(res.user);
    this._currentUser.set(user);
    return user;
  }

  async forgotPassword(email: string): Promise<{ message: string }> {
    return firstValueFrom(this.http.post<{ message: string }>(`${API_BASE_URL}/auth/forgot-password`, { email }));
  }

  async resetPassword(token: string, nouveauMotDePasse: string): Promise<{ message: string }> {
    return firstValueFrom(
      this.http.post<{ message: string }>(`${API_BASE_URL}/auth/reset-password`, { token, nouveauMotDePasse }),
    );
  }

  logout(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    this._currentUser.set(null);
  }

  private async restoreSession(): Promise<void> {
    const token = sessionStorage.getItem(TOKEN_KEY);
    if (!token) {
      return;
    }
    try {
      const user = await firstValueFrom(this.http.get<BackendUser>(`${API_BASE_URL}/auth/me`));
      this._currentUser.set(this.toCurrentUser(user));
    } catch {
      sessionStorage.removeItem(TOKEN_KEY);
    }
  }

  private toCurrentUser(u: BackendUser): CurrentUser {
    const role = u.role === 'enseignant' ? 'enseignant' : 'educateur';
    return {
      id: u.id,
      name: u.nom_complet,
      role,
      title: u.fonction ?? (role === 'enseignant' ? 'Enseignant' : 'Vie scolaire'),
    };
  }
}
