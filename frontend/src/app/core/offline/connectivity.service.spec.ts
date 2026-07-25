import { describe, it, expect, beforeEach } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { ConnectivityService } from './connectivity.service';

describe('ConnectivityService', () => {
  let service: ConnectivityService;

  beforeEach(() => {
    Object.defineProperty(navigator, 'onLine', { value: true, configurable: true, writable: true });
    TestBed.configureTestingModule({});
    service = TestBed.inject(ConnectivityService);
  });

  it("s'initialise sur l'état actuel de navigator.onLine", () => {
    expect(service.isOnline()).toBe(true);
  });

  it("passe à false quand le navigateur émet l'évènement 'offline'", () => {
    window.dispatchEvent(new Event('offline'));
    expect(service.isOnline()).toBe(false);
  });

  it("repasse à true quand le navigateur émet l'évènement 'online'", () => {
    window.dispatchEvent(new Event('offline'));
    expect(service.isOnline()).toBe(false);

    window.dispatchEvent(new Event('online'));
    expect(service.isOnline()).toBe(true);
  });

  describe('reportNetworkFailure', () => {
    it('bascule à false si navigator.onLine ment (toujours true) mais une requête a réellement échoué', () => {
      Object.defineProperty(navigator, 'onLine', { value: false, configurable: true, writable: true });
      service.reportNetworkFailure();
      expect(service.isOnline()).toBe(false);
    });

    it('ne fait rien si navigator.onLine est réellement true (pas de faux négatif)', () => {
      Object.defineProperty(navigator, 'onLine', { value: true, configurable: true, writable: true });
      service.reportNetworkFailure();
      expect(service.isOnline()).toBe(true);
    });
  });
});
