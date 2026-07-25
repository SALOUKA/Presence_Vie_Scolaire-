import { Injectable, effect, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../services/api.service';
import { ConnectivityService } from './connectivity.service';
import { OfflineStoreService } from './offline-store.service';

export interface ResultatSynchronisation {
  reussies: number;
  conflits: string[];
}

@Injectable({ providedIn: 'root' })
export class SyncService {
  private readonly api = inject(ApiService);
  private readonly store = inject(OfflineStoreService);
  private readonly connectivity = inject(ConnectivityService);

  private readonly _pendingCount = signal(0);
  readonly pendingCount = this._pendingCount.asReadonly();

  private readonly _syncing = signal(false);
  readonly syncing = this._syncing.asReadonly();

  private readonly _lastResult = signal<ResultatSynchronisation | null>(null);
  readonly lastResult = this._lastResult.asReadonly();

  constructor() {
    this.refreshPendingCount();

    // Tente une synchronisation automatique dès le retour de connexion.
    effect(() => {
      if (this.connectivity.isOnline()) {
        this.flush();
      }
    });
  }

  async refreshPendingCount(): Promise<void> {
    const actions = await this.store.getActionsEnAttente();
    this._pendingCount.set(actions.length);
  }

  async pendingCountForClasse(classeId: string): Promise<number> {
    return this.store.getNombreActionsEnAttentePourClasse(classeId);
  }

  async flush(): Promise<ResultatSynchronisation> {
    if (this._syncing()) {
      return { reussies: 0, conflits: [] };
    }
    this._syncing.set(true);

    let reussies = 0;
    const conflits: string[] = [];

    const actions = await this.store.getActionsEnAttente();
    for (const action of actions) {
      try {
        const res = await firstValueFrom(
          this.api.faireAppel({
            eleveId: action.eleveId,
            classeId: action.classeId,
            creneauId: action.creneauId,
            statut: action.statut,
            motif: action.motif,
            horodatageSaisie: action.horodatageSaisie,
          }),
        );
        await this.store.supprimerActionEnAttente(action.id);
        reussies++;
        if (res.conflict && res.conflictReason) {
          conflits.push(res.conflictReason);
        }
      } catch {
        this.connectivity.reportNetworkFailure();
        // On s'arrête ici : la connexion est probablement retombée,
        // les actions restantes resteront en file pour la prochaine tentative.
        break;
      }
    }

    await this.refreshPendingCount();
    const result = { reussies, conflits };
    this._lastResult.set(result);
    this._syncing.set(false);
    return result;
  }
}
