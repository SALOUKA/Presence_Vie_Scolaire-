import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, CreneauDto } from '../../../core/services/api.service';
import { AuthService } from '../../../core/services/auth.service';
import { ConnectivityService } from '../../../core/offline/connectivity.service';
import { OfflineStoreService } from '../../../core/offline/offline-store.service';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-class-selection',
  imports: [PageHeader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Mes classes du jour" [subtitle]="todayLabel()" />

    @if (!connectivity.isOnline()) {
      <div class="mb-4 flex items-center gap-2 rounded-xl border border-status-late/30 bg-status-late/10 px-4 py-2.5 text-sm font-medium text-amber-700">
        <app-icon name="wifi-off" [size]="16" />
        Mode hors-ligne — planning chargé depuis le cache local. Les appels seront synchronisés au retour du réseau.
      </div>
    }

    <div class="grid gap-4 sm:grid-cols-2 xl:grid-cols-2">
      @for (slot of slots(); track slot.id; let i = $index) {
        <button
          type="button"
          (click)="goToRollCall(slot)"
          class="stagger-item group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 text-left shadow-sm transition-[transform,box-shadow] duration-200 ease-snappy hover:-translate-y-0.5 hover:shadow-md"
          [style.animation-delay.ms]="(i < 8 ? i : 8) * 30"
          [attr.data-testid]="'creneau-' + slot.id"
        >
          <div class="flex items-start justify-between">
            <div class="flex items-center gap-2 text-sm font-semibold text-brand-700">
              <app-icon name="clock" [size]="16" />
              {{ formatTime(slot.heureDebut) }} – {{ formatTime(slot.heureFin) }}
            </div>
            @if (slot.appelFait) {
              <span class="inline-flex items-center gap-1.5 rounded-full bg-status-present/10 px-2.5 py-1 text-xs font-semibold text-status-present">
                <app-icon name="check" [size]="12" /> Appel fait
              </span>
            } @else {
              <span class="inline-flex items-center gap-1.5 rounded-full bg-status-pending/10 px-2.5 py-1 text-xs font-semibold text-status-pending">
                À faire
              </span>
            }
          </div>

          <h3 class="mt-3 text-lg font-bold text-slate-900">{{ slot.classe.nom }}</h3>
          <p class="text-sm text-slate-500">{{ slot.matiere }} · {{ slot.classe.salle }}</p>

          <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
            <span class="text-sm text-slate-500">{{ slot.nbEleves }} élèves</span>
            <span class="flex items-center gap-1 text-sm font-semibold text-brand-600 group-hover:gap-2 transition-all">
              {{ slot.appelFait ? 'Modifier' : "Faire l'appel" }}
              <app-icon name="chevron-right" [size]="16" />
            </span>
          </div>
        </button>
      } @empty {
        <div class="col-span-2 rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-slate-400">
          Aucun créneau prévu aujourd'hui.
        </div>
      }
    </div>
  `,
})
export class ClassSelection {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly store = inject(OfflineStoreService);
  protected readonly connectivity = inject(ConnectivityService);

  protected readonly slots = signal<CreneauDto[]>([]);

  protected readonly todayLabel = computed(() => {
    const d = new Date();
    const label = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(d);
    return `Bonjour ${this.auth.currentUser()?.name?.split(' ')[0] ?? ''} — ${label}`;
  });

  constructor() {
    this.loadPlanning();
  }

  private async loadPlanning(): Promise<void> {
    try {
      const creneaux = await firstValueFrom(this.api.getMonPlanning());
      this.slots.set(creneaux);
      await this.store.cachePlanning(creneaux);
    } catch {
      this.connectivity.reportNetworkFailure();
      const cached = await this.store.getCachedPlanning();
      this.slots.set(cached);
    }
  }

  protected formatTime(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(iso));
  }

  goToRollCall(slot: CreneauDto): void {
    this.router.navigate(['/enseignant/appel', slot.id]);
  }
}
