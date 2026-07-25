import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../api-config';
import { ParentProfile } from '../models';

const TOKEN_KEY = 'pvs-parent-token';

interface BackendUser {
  id: string;
  role: string;
  nom_complet: string;
  email: string;
  telephone: string | null;
}

interface LoginResponse {
  access_token: string;
  user: BackendUser;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);

  private readonly _profile = signal<ParentProfile | null>(null);
  readonly profile = this._profile.asReadonly();
  readonly isAuthenticated = computed(() => this._profile() !== null);

  private readonly initPromise: Promise<void>;

  constructor() {
    this.initPromise = this.restoreSession();
  }

  async ensureReady(): Promise<void> {
    await this.initPromise;
  }

  async login(email: string, password: string): Promise<ParentProfile> {
    const res = await firstValueFrom(
      this.http.post<LoginResponse>(`${API_BASE_URL}/auth/login`, { email, password }),
    );
    localStorage.setItem(TOKEN_KEY, res.access_token);
    const profile = this.toProfile(res.user);
    this._profile.set(profile);
    return profile;
  }

  async registerWithCode(code: string, nomComplet: string, email: string, password: string): Promise<ParentProfile> {
    const res = await firstValueFrom(
      this.http.post<LoginResponse>(`${API_BASE_URL}/auth/register-with-code`, {
        code,
        nomComplet,
        email,
        password,
      }),
    );
    localStorage.setItem(TOKEN_KEY, res.access_token);
    const profile = this.toProfile(res.user);
    this._profile.set(profile);
    return profile;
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
    localStorage.removeItem(TOKEN_KEY);
    this._profile.set(null);
  }

  private async restoreSession(): Promise<void> {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) {
      return;
    }
    try {
      const user = await firstValueFrom(this.http.get<BackendUser>(`${API_BASE_URL}/auth/me`));
      this._profile.set(this.toProfile(user));
    } catch {
      localStorage.removeItem(TOKEN_KEY);
    }
  }

  private toProfile(u: BackendUser): ParentProfile {
    return { id: u.id, name: u.nom_complet, email: u.email, phone: u.telephone ?? '' };
  }
}
