import { Injectable } from '@angular/core';
import { DBSchema, IDBPDatabase, openDB } from 'idb';
import { AttendanceStatus } from '../models';
import { CreneauDto, RosterEleveDto } from '../services/api.service';

export interface ActionEnAttente {
  id: string;
  eleveId: string;
  classeId: string;
  creneauId?: string;
  statut: AttendanceStatus;
  motif?: string;
  horodatageSaisie: string;
}

interface OfflineSchema extends DBSchema {
  planning: {
    key: string;
    value: CreneauDto;
  };
  roster: {
    key: string;
    value: { classeId: string; eleves: RosterEleveDto[] };
  };
  actionsEnAttente: {
    key: string;
    value: ActionEnAttente;
  };
}

const DB_NAME = 'pvs-offline';
const DB_VERSION = 1;

@Injectable({ providedIn: 'root' })
export class OfflineStoreService {
  private dbPromise: Promise<IDBPDatabase<OfflineSchema>>;

  constructor() {
    this.dbPromise = openDB<OfflineSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('planning')) {
          db.createObjectStore('planning', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('roster')) {
          db.createObjectStore('roster', { keyPath: 'classeId' });
        }
        if (!db.objectStoreNames.contains('actionsEnAttente')) {
          db.createObjectStore('actionsEnAttente', { keyPath: 'id' });
        }
      },
    });
  }

  async cachePlanning(creneaux: CreneauDto[]): Promise<void> {
    const db = await this.dbPromise;
    const tx = db.transaction('planning', 'readwrite');
    await tx.store.clear();
    for (const c of creneaux) {
      await tx.store.put(c);
    }
    await tx.done;
  }

  async getCachedPlanning(): Promise<CreneauDto[]> {
    const db = await this.dbPromise;
    return db.getAll('planning');
  }

  async getCachedCreneau(id: string): Promise<CreneauDto | undefined> {
    const db = await this.dbPromise;
    return db.get('planning', id);
  }

  async cacheRoster(classeId: string, eleves: RosterEleveDto[]): Promise<void> {
    const db = await this.dbPromise;
    await db.put('roster', { classeId, eleves });
  }

  async getCachedRoster(classeId: string): Promise<RosterEleveDto[]> {
    const db = await this.dbPromise;
    const entry = await db.get('roster', classeId);
    return entry?.eleves ?? [];
  }

  async ajouterActionEnAttente(action: Omit<ActionEnAttente, 'id'>): Promise<void> {
    const db = await this.dbPromise;
    const id = `${action.eleveId}-${action.classeId}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    await db.put('actionsEnAttente', { ...action, id });
  }

  async getActionsEnAttente(): Promise<ActionEnAttente[]> {
    const db = await this.dbPromise;
    const all = await db.getAll('actionsEnAttente');
    return all.sort((a, b) => (a.horodatageSaisie < b.horodatageSaisie ? -1 : 1));
  }

  async getNombreActionsEnAttentePourClasse(classeId: string): Promise<number> {
    const actions = await this.getActionsEnAttente();
    return actions.filter((a) => a.classeId === classeId).length;
  }

  async supprimerActionEnAttente(id: string): Promise<void> {
    const db = await this.dbPromise;
    await db.delete('actionsEnAttente', id);
  }
}
