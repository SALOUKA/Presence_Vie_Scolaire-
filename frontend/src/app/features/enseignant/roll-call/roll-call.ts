import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, CreneauDto, RosterEleveDto } from '../../../core/services/api.service';
import { ConnectivityService } from '../../../core/offline/connectivity.service';
import { OfflineStoreService } from '../../../core/offline/offline-store.service';
import { SyncService } from '../../../core/offline/sync.service';
import { Icon } from '../../../shared/ui/icon/icon';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { AttendanceStatus } from '../../../core/models';

interface StatusOption {
  value: AttendanceStatus;
  label: string;
  activeClasses: string;
}

const STATUS_OPTIONS: StatusOption[] = [
  { value: 'present', label: 'Présent', activeClasses: 'bg-status-present text-white border-status-present' },
  { value: 'absent', label: 'Absent', activeClasses: 'bg-status-absent text-white border-status-absent' },
  { value: 'retard', label: 'Retard', activeClasses: 'bg-status-late text-white border-status-late' },
  { value: 'sortie', label: 'Sortie', activeClasses: 'bg-status-exit text-white border-status-exit' },
];

interface CreneauInfo {
  id: string;
  matiere: string;
  heureDebut: string;
  heureFin: string;
  classe: { id: string; nom: string; salle: string | null };
}

@Component({
  selector: 'app-roll-call',
  imports: [RouterLink, Icon, Avatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (slot(); as s) {
      <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div class="flex items-center gap-3">
          <a
            routerLink="/enseignant"
            class="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100"
          >
            <app-icon name="arrow-left" [size]="18" />
          </a>
          <div>
            <h1 class="text-xl font-bold tracking-tight text-slate-900">
              Appel — {{ s.classe.nom }}
            </h1>
            <p class="text-sm text-slate-500">{{ s.matiere }} · {{ formatTime(s.heureDebut) }} – {{ formatTime(s.heureFin) }} · {{ s.classe.salle }}</p>
          </div>
        </div>

        <div class="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-sm" data-testid="sync-status">
          @if (!connectivity.isOnline()) {
            <app-icon name="wifi-off" [size]="17" class="text-status-late" />
            <span class="text-sm font-medium text-slate-700">
              Hors ligne{{ pendingCount() > 0 ? ' · ' + pendingCount() + ' en attente' : '' }}
            </span>
          } @else if (pendingCount() > 0) {
            <app-icon name="wifi-off" [size]="17" class="text-status-late" />
            <span class="text-sm font-medium text-slate-700">{{ pendingCount() }} en attente de synchronisation</span>
            <button
              type="button"
              (click)="sync()"
              class="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-brand-700"
            >
              {{ syncing() ? 'Synchronisation…' : 'Synchroniser' }}
            </button>
          } @else {
            <app-icon name="wifi" [size]="17" class="text-status-present" />
            <span class="text-sm font-medium text-status-present">Synchronisé</span>
          }
        </div>
      </div>

      @if (conflictMessage(); as msg) {
        <div class="mb-4 flex items-start justify-between gap-3 rounded-xl border border-status-late/30 bg-status-late/10 px-4 py-2.5 text-sm text-amber-800">
          <span>{{ msg }}</span>
          <button type="button" (click)="conflictMessage.set(null)" class="shrink-0 text-amber-600 hover:text-amber-800">
            <app-icon name="x" [size]="15" />
          </button>
        </div>
      }

      <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div class="grid grid-cols-[1fr_auto] items-center gap-4 border-b border-slate-100 bg-slate-50 px-5 py-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <span>Élève</span>
          <span>Statut</span>
        </div>

        <ul class="divide-y divide-slate-100">
          @for (student of roster(); track student.eleveId; let i = $index) {
            <li
              class="stagger-item flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              [style.animation-delay.ms]="(i < 8 ? i : 8) * 25"
              [attr.data-testid]="'eleve-row-' + student.eleveId"
            >
              <div class="flex items-center gap-3">
                <app-avatar [name]="student.prenom + ' ' + student.nom" [seed]="student.couleurAvatarIndex" [size]="38" />
                <div>
                  <p class="text-sm font-semibold text-slate-900">{{ student.prenom }} {{ student.nom }}</p>
                  @if (student.motif) {
                    <p class="text-xs text-slate-500">{{ student.motif }}</p>
                  }
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2">
                @for (opt of statusOptions; track opt.value) {
                  <button
                    type="button"
                    (click)="setStatus(student, opt.value)"
                    class="rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors"
                    [class]="student.statut === opt.value ? opt.activeClasses : 'border-slate-200 text-slate-500 hover:bg-slate-50'"
                    [attr.data-testid]="'statut-' + opt.value + '-' + student.eleveId"
                    [attr.data-active]="student.statut === opt.value"
                  >
                    {{ opt.label }}
                  </button>
                }
              </div>
            </li>
          }
        </ul>
      </div>

      @if (showMotifStudentId(); as studentId) {
        <div class="mt-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <label class="mb-1.5 block text-sm font-medium text-slate-700">
            Motif rapide pour {{ studentName(studentId) }}
          </label>
          <div class="flex gap-2">
            <input
              type="text"
              [value]="motifDraft()"
              (input)="motifDraft.set($any($event.target).value)"
              placeholder="Ex. retard de bus, absence signalée par les parents…"
              class="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
            />
            <button
              type="button"
              (click)="saveMotif(studentId)"
              class="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
            >
              Enregistrer
            </button>
            <button
              type="button"
              (click)="showMotifStudentId.set(null)"
              class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Fermer
            </button>
          </div>
        </div>
      }
    } @else {
      <p class="text-sm text-slate-500">Créneau introuvable.</p>
    }
  `,
})
export class RollCall {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);
  private readonly store = inject(OfflineStoreService);
  private readonly syncService = inject(SyncService);
  protected readonly connectivity = inject(ConnectivityService);

  protected readonly statusOptions = STATUS_OPTIONS;
  protected readonly syncing = this.syncService.syncing;
  protected readonly showMotifStudentId = signal<string | null>(null);
  protected readonly motifDraft = signal('');
  protected readonly conflictMessage = signal<string | null>(null);

  protected readonly slot = signal<CreneauInfo | null>(null);
  protected readonly roster = signal<RosterEleveDto[]>([]);
  protected readonly pendingCount = signal(0);

  constructor() {
    effect(() => {
      // Se relance à chaque changement de la file d'attente globale, ou quand le créneau est connu.
      this.syncService.pendingCount();
      const classeId = this.slot()?.classe.id;
      if (classeId) {
        this.refreshPendingCount(classeId);
      }
    });

    const slotId = this.route.snapshot.paramMap.get('slotId') ?? '';
    this.loadSlot(slotId);
  }

  private async refreshPendingCount(classeId: string): Promise<void> {
    const n = await this.syncService.pendingCountForClasse(classeId);
    this.pendingCount.set(n);
  }

  private async loadSlot(slotId: string): Promise<void> {
    try {
      const creneau = await firstValueFrom(this.api.getCreneau(slotId));
      this.slot.set(creneau);
      await this.loadRoster(creneau.classe.id, true);
    } catch {
      this.connectivity.reportNetworkFailure();
      const cached = await this.store.getCachedCreneau(slotId);
      if (cached) {
        this.slot.set(cached as CreneauDto);
        await this.loadRoster(cached.classe.id, false);
      }
    }
  }

  private async loadRoster(classeId: string, tryNetwork: boolean): Promise<void> {
    if (tryNetwork) {
      try {
        const roster = await firstValueFrom(this.api.getRosterClasse(classeId));
        this.roster.set(roster);
        await this.store.cacheRoster(classeId, roster);
        return;
      } catch {
        this.connectivity.reportNetworkFailure();
      }
    }
    const cached = await this.store.getCachedRoster(classeId);
    this.roster.set(cached);
  }

  protected formatTime(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(iso));
  }

  protected studentName(eleveId: string): string {
    const s = this.roster().find((r) => r.eleveId === eleveId);
    return s ? `${s.prenom} ${s.nom}` : '';
  }

  async setStatus(student: RosterEleveDto, status: AttendanceStatus): Promise<void> {
    const classeId = this.slot()?.classe.id;
    if (!classeId) return;

    // Mise à jour optimiste : l'enseignant voit le résultat immédiatement même sans réseau ;
    // la saisie réelle est confirmée ou mise en file juste après.
    this.roster.update((list) => list.map((r) => (r.eleveId === student.eleveId ? { ...r, statut: status } : r)));
    await this.store.cacheRoster(classeId, this.roster());

    await this.envoyerAppel({
      eleveId: student.eleveId,
      classeId,
      creneauId: this.slot()?.id,
      statut: status,
      motif: student.motif ?? undefined,
      horodatageSaisie: new Date().toISOString(),
    });

    if (status !== 'present') {
      this.showMotifStudentId.set(student.eleveId);
      this.motifDraft.set(student.motif ?? '');
    } else {
      this.showMotifStudentId.set(null);
    }
  }

  async saveMotif(eleveId: string): Promise<void> {
    const classeId = this.slot()?.classe.id;
    const student = this.roster().find((r) => r.eleveId === eleveId);
    if (!classeId || !student) return;

    this.roster.update((list) => list.map((r) => (r.eleveId === eleveId ? { ...r, motif: this.motifDraft() } : r)));
    await this.store.cacheRoster(classeId, this.roster());

    await this.envoyerAppel({
      eleveId,
      classeId,
      creneauId: this.slot()?.id,
      statut: student.statut ?? 'present',
      motif: this.motifDraft(),
      horodatageSaisie: new Date().toISOString(),
    });
    this.showMotifStudentId.set(null);
  }

  private async envoyerAppel(payload: {
    eleveId: string;
    classeId: string;
    creneauId?: string;
    statut: AttendanceStatus;
    motif?: string;
    horodatageSaisie: string;
  }): Promise<void> {
    if (this.connectivity.isOnline()) {
      try {
        const res = await firstValueFrom(this.api.faireAppel(payload));
        if (res.conflict && res.conflictReason) {
          this.conflictMessage.set(res.conflictReason);
        }
        // Recharge depuis le serveur : source de vérité, notamment en cas de conflit résolu côté back.
        await this.loadRoster(payload.classeId, true);
        return;
      } catch {
        this.connectivity.reportNetworkFailure();
      }
    }
    await this.store.ajouterActionEnAttente(payload);
    await this.syncService.refreshPendingCount();
    await this.refreshPendingCount(payload.classeId);
  }

  async sync(): Promise<void> {
    const classeId = this.slot()?.classe.id;
    if (!classeId) return;
    const result = await this.syncService.flush();
    await this.loadRoster(classeId, true);
    await this.refreshPendingCount(classeId);
    if (result.conflits.length > 0) {
      this.conflictMessage.set(result.conflits[result.conflits.length - 1]);
    }
  }
}
