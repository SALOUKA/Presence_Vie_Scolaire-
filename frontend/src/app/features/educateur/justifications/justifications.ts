import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService, JustificatifDto } from '../../../core/services/api.service';
import { UPLOADS_BASE_URL } from '../../../core/api-config';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Icon } from '../../../shared/ui/icon/icon';
import { StatusBadge, StatusVariant } from '../../../shared/ui/status-badge/status-badge';

@Component({
  selector: 'app-justifications',
  imports: [PageHeader, Avatar, Icon, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Justificatifs" subtitle="Validation des motifs d'absence et de retard" />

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
        Traités ({{ treated().length }})
      </button>
    </div>

    <div class="space-y-3">
      @for (item of visibleItems(); track item.id; let i = $index) {
        <div class="stagger-item rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" [style.animation-delay.ms]="(i < 8 ? i : 8) * 30">
          <div class="flex flex-wrap items-start justify-between gap-4">
            <div class="flex items-center gap-3">
              <app-avatar [name]="item.eleveNom" [seed]="item.eleveCouleurAvatarIndex" [size]="40" />
              <div>
                <p class="font-semibold text-slate-900">{{ item.eleveNom }}</p>
                <p class="text-xs text-slate-500">{{ item.classeNom }} · {{ formatDate(item.date) }}</p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <span class="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                {{ item.type === 'absence' ? 'Absence' : 'Retard' }}
              </span>
              @if (item.statut !== 'en_attente') {
                <app-status-badge [variant]="variantOf(item.statut)" />
              }
            </div>
          </div>

          <div class="mt-4 rounded-xl bg-slate-50 p-3.5">
            <p class="text-sm text-slate-700">{{ item.motif }}</p>
            <p class="mt-1 text-xs text-slate-400">Transmis par {{ item.soumisPar }}</p>
            @if (item.pieceJointeNom) {
              <a
                [href]="fileUrl(item.pieceJointeUrl)"
                target="_blank"
                rel="noopener"
                class="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-brand-300 hover:bg-brand-50"
              >
                <app-icon name="attachment" [size]="13" />
                {{ item.pieceJointeNom }}
              </a>
            }
          </div>

          @if (item.statut === 'en_attente') {
            <div class="mt-4 flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="Ajuster le motif si nécessaire…"
                [value]="draftMotif(item.id) ?? item.motif"
                (input)="setDraft(item.id, $any($event.target).value)"
                class="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm focus:border-brand-400 focus:outline-none"
              />
              <button
                type="button"
                (click)="validate(item.id)"
                class="inline-flex items-center gap-1.5 rounded-lg bg-status-present px-3.5 py-1.5 text-sm font-semibold text-white hover:opacity-90"
              >
                <app-icon name="check" [size]="14" /> Valider
              </button>
              <button
                type="button"
                (click)="reject(item.id)"
                class="inline-flex items-center gap-1.5 rounded-lg bg-status-absent px-3.5 py-1.5 text-sm font-semibold text-white hover:opacity-90"
              >
                <app-icon name="x" [size]="14" /> Rejeter
              </button>
            </div>
          }
        </div>
      } @empty {
        <div class="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-slate-400">
          <app-icon name="justifications" [size]="28" class="mx-auto mb-2 opacity-50" />
          Aucun justificatif dans cette liste.
        </div>
      }
    </div>
  `,
})
export class Justifications {
  private readonly api = inject(ApiService);

  protected readonly tab = signal<'pending' | 'treated'>('pending');
  private readonly drafts = signal<Record<string, string>>({});
  private readonly justificatifs = signal<JustificatifDto[]>([]);

  protected readonly pending = computed(() => this.justificatifs().filter((j) => j.statut === 'en_attente'));
  protected readonly treated = computed(() => this.justificatifs().filter((j) => j.statut !== 'en_attente'));

  protected readonly visibleItems = computed(() => (this.tab() === 'pending' ? this.pending() : this.treated()));

  constructor() {
    this.reload();
  }

  private reload(): void {
    this.api.getJustificatifs().subscribe((rows) => this.justificatifs.set(rows));
  }

  protected variantOf(statut: JustificatifDto['statut']): StatusVariant {
    return statut === 'valide' ? 'validated' : 'rejected';
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(new Date(iso));
  }

  protected fileUrl(path: string | null): string {
    return path ? `${UPLOADS_BASE_URL}${path}` : '#';
  }

  protected draftMotif(id: string): string | undefined {
    return this.drafts()[id];
  }

  setDraft(id: string, value: string): void {
    this.drafts.update((d) => ({ ...d, [id]: value }));
  }

  async validate(id: string): Promise<void> {
    await firstValueFrom(this.api.updateJustificatif(id, 'valide', this.draftMotif(id)));
    this.reload();
  }

  async reject(id: string): Promise<void> {
    await firstValueFrom(this.api.updateJustificatif(id, 'rejete', this.draftMotif(id)));
    this.reload();
  }
}
