import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService, AutorisationSortieDto } from '../../../core/services/api.service';
import { UPLOADS_BASE_URL } from '../../../core/api-config';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Icon } from '../../../shared/ui/icon/icon';
import { StatusBadge, StatusVariant } from '../../../shared/ui/status-badge/status-badge';

@Component({
  selector: 'app-exit-authorizations',
  imports: [PageHeader, Avatar, Icon, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Autorisations de sortie" subtitle="Demandes de sortie anticipée des élèves" />

    <div class="mb-5 inline-flex rounded-xl border border-slate-200 bg-white p-1">
      <button
        type="button"
        (click)="tab.set('pending')"
        class="rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors"
        [class]="tab() === 'pending' ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-50'"
      >
        En attente ({{ pending().length }})
      </button>
      <button
        type="button"
        (click)="tab.set('treated')"
        class="rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors"
        [class]="tab() === 'treated' ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-50'"
      >
        Traitées ({{ treated().length }})
      </button>
    </div>

    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-5 py-3">Élève</th>
            <th class="px-5 py-3">Date / heure</th>
            <th class="px-5 py-3">Motif</th>
            <th class="px-5 py-3">Personne venant chercher</th>
            <th class="px-5 py-3">{{ tab() === 'pending' ? 'Actions' : 'Statut' }}</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (item of visibleItems(); track item.id; let i = $index) {
            <tr class="stagger-item transition-colors duration-150 hover:bg-slate-50" [style.animation-delay.ms]="(i < 8 ? i : 8) * 25">
              <td class="px-5 py-3">
                <div class="flex items-center gap-2.5">
                  <app-avatar [name]="item.eleveNom" [seed]="item.eleveCouleurAvatarIndex" [size]="30" />
                  <span class="font-medium text-slate-800">{{ item.eleveNom }}</span>
                </div>
              </td>
              <td class="px-5 py-3 text-slate-600">{{ formatDate(item.date) }} · {{ formatTime(item.heure) }}</td>
              <td class="px-5 py-3 text-slate-500">
                {{ item.motif }}
                @if (item.pieceJointeNom) {
                  <a
                    [href]="fileUrl(item.pieceJointeUrl)"
                    target="_blank"
                    rel="noopener"
                    class="mt-1 flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-600 hover:border-brand-300 hover:bg-brand-50"
                  >
                    <app-icon name="attachment" [size]="12" />
                    {{ item.pieceJointeNom }}
                  </a>
                }
              </td>
              <td class="px-5 py-3 text-slate-500">{{ item.personneRecuperation }}</td>
              <td class="px-5 py-3">
                @if (item.statut === 'en_attente') {
                  <div class="flex gap-2">
                    <button
                      type="button"
                      (click)="validate(item.id)"
                      class="inline-flex items-center gap-1 rounded-lg bg-status-present px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <app-icon name="check" [size]="12" /> Valider
                    </button>
                    <button
                      type="button"
                      (click)="refuse(item.id)"
                      class="inline-flex items-center gap-1 rounded-lg bg-status-absent px-3 py-1.5 text-xs font-semibold text-white hover:opacity-90"
                    >
                      <app-icon name="x" [size]="12" /> Refuser
                    </button>
                  </div>
                } @else {
                  <app-status-badge [variant]="variantOf(item.statut)" />
                }
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="px-5 py-10 text-center text-slate-400">Aucune demande dans cette liste.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class ExitAuthorizations {
  private readonly api = inject(ApiService);

  protected readonly tab = signal<'pending' | 'treated'>('pending');
  private readonly items = signal<AutorisationSortieDto[]>([]);

  protected readonly pending = computed(() => this.items().filter((e) => e.statut === 'en_attente'));
  protected readonly treated = computed(() => this.items().filter((e) => e.statut !== 'en_attente'));
  protected readonly visibleItems = computed(() => (this.tab() === 'pending' ? this.pending() : this.treated()));

  constructor() {
    this.reload();
  }

  private reload(): void {
    this.api.getAutorisationsSortie().subscribe((rows) => this.items.set(rows));
  }

  protected variantOf(statut: AutorisationSortieDto['statut']): StatusVariant {
    return statut === 'valide' ? 'validated' : 'refused';
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(new Date(iso));
  }

  protected formatTime(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(iso));
  }

  protected fileUrl(path: string | null): string {
    return path ? `${UPLOADS_BASE_URL}${path}` : '#';
  }

  async validate(id: string): Promise<void> {
    await firstValueFrom(this.api.updateAutorisationSortie(id, 'valide'));
    this.reload();
  }

  async refuse(id: string): Promise<void> {
    await firstValueFrom(this.api.updateAutorisationSortie(id, 'refuse'));
    this.reload();
  }
}
