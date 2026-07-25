import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ConnectivityService {
  private readonly _isOnline = signal(navigator.onLine);
  readonly isOnline = this._isOnline.asReadonly();

  constructor() {
    window.addEventListener('online', () => this._isOnline.set(true));
    window.addEventListener('offline', () => this._isOnline.set(false));
  }

  /** A appeler quand une requête réseau échoue, pour basculer immédiatement
   * l'indicateur même si le navigateur n'a pas (encore) émis 'offline'. */
  reportNetworkFailure(): void {
    if (!navigator.onLine) {
      this._isOnline.set(false);
    }
  }
}
