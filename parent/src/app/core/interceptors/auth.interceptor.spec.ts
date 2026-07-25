import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { authInterceptor } from './auth.interceptor';

const TOKEN_KEY = 'pvs-parent-token';

describe('authInterceptor', () => {
  let httpMock: HttpTestingController;
  let http: HttpClient;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
    });
    httpMock = TestBed.inject(HttpTestingController);
    http = TestBed.inject(HttpClient);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it("ajoute l'en-tête Authorization quand un token est présent", () => {
    localStorage.setItem(TOKEN_KEY, 'jwt-abc');

    http.get('/api/parent/enfants').subscribe();

    const req = httpMock.expectOne('/api/parent/enfants');
    expect(req.request.headers.get('Authorization')).toBe('Bearer jwt-abc');
    req.flush({});
  });

  it("n'ajoute pas d'en-tête Authorization quand aucun token n'est présent", () => {
    http.get('/api/parent/enfants').subscribe();

    const req = httpMock.expectOne('/api/parent/enfants');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });
});
