import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { AuthService } from './auth.service';
import { API_BASE_URL } from '../api-config';

const TOKEN_KEY = 'pvs-parent-token';

describe('AuthService', () => {
  let httpMock: HttpTestingController;
  let service: AuthService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    service = TestBed.inject(AuthService);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("n'est pas authentifié tant qu'aucune session n'est restaurée ou connectée", async () => {
    // Aucun token en localStorage au démarrage : restoreSession() ne doit appeler aucune requête.
    await service.ensureReady();
    httpMock.expectNone(`${API_BASE_URL}/auth/me`);
    expect(service.isAuthenticated()).toBe(false);
  });

  it('login() stocke le token, met à jour le profil et expose isAuthenticated', async () => {
    await service.ensureReady();
    const loginPromise = service.login('yasmine.benali@famille-mail.fr', 'demodemo');

    const req = httpMock.expectOne(`${API_BASE_URL}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'yasmine.benali@famille-mail.fr', password: 'demodemo' });
    req.flush({
      access_token: 'jwt-token-123',
      user: { id: 'u1', role: 'parent', nom_complet: 'Yasmine Benali', email: 'yasmine.benali@famille-mail.fr', telephone: '0600000000' },
    });

    const profile = await loginPromise;

    expect(profile).toEqual({ id: 'u1', name: 'Yasmine Benali', email: 'yasmine.benali@famille-mail.fr', phone: '0600000000' });
    expect(service.isAuthenticated()).toBe(true);
    expect(localStorage.getItem(TOKEN_KEY)).toBe('jwt-token-123');
  });

  it('logout() supprime le token et réinitialise le profil', async () => {
    await service.ensureReady();
    const loginPromise = service.login('a@b.fr', 'x');
    httpMock.expectOne(`${API_BASE_URL}/auth/login`).flush({
      access_token: 'jwt-token-abc',
      user: { id: 'u1', role: 'parent', nom_complet: 'A B', email: 'a@b.fr', telephone: null },
    });
    await loginPromise;

    service.logout();

    expect(service.isAuthenticated()).toBe(false);
    expect(service.profile()).toBeNull();
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });

  it('restaure la session automatiquement si un token existe déjà en localStorage', async () => {
    localStorage.setItem(TOKEN_KEY, 'token-existant');

    // Reconstruit un service frais pour déclencher restoreSession() dans son constructeur.
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    const freshService = TestBed.inject(AuthService);

    const readyPromise = freshService.ensureReady();
    httpMock.expectOne(`${API_BASE_URL}/auth/me`).flush({
      id: 'u2', role: 'parent', nom_complet: 'Karim Belhadj', email: 'karim@mail.fr', telephone: '0611111111',
    });
    await readyPromise;

    expect(freshService.isAuthenticated()).toBe(true);
    expect(freshService.profile()?.name).toBe('Karim Belhadj');
  });

  it('efface le token si la restauration de session échoue (token expiré/invalide)', async () => {
    localStorage.setItem(TOKEN_KEY, 'token-expire');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    const freshService = TestBed.inject(AuthService);

    const readyPromise = freshService.ensureReady();
    httpMock.expectOne(`${API_BASE_URL}/auth/me`).flush({ message: 'Unauthorized' }, { status: 401, statusText: 'Unauthorized' });
    await readyPromise;

    expect(freshService.isAuthenticated()).toBe(false);
    expect(localStorage.getItem(TOKEN_KEY)).toBeNull();
  });
});
