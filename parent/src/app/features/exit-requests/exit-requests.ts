import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { ApiService, AutorisationSortieDto, EnfantDto } from '../../core/services/api.service';
import { UPLOADS_BASE_URL } from '../../core/api-config';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { Avatar } from '../../shared/ui/avatar/avatar';
import { Icon } from '../../shared/ui/icon/icon';
import { StatusBadge, StatusVariant } from '../../shared/ui/status-badge/status-badge';

@Component({
  selector: 'app-exit-requests',
  imports: [PageHeader, Avatar, Icon, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Autorisations de sortie" subtitle="Demandes de sortie anticipée pour vos enfants">
      <button
        type="button"
        (click)="openModal()"
        class="flex items-center gap-2 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
      >
        <app-icon name="plus" [size]="16" />
        Nouvelle demande
      </button>
    </app-page-header>

    <div class="space-y-3">
      @for (item of requests(); track item.id; let i = $index) {
        <div class="stagger-item flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:justify-between" [style.animation-delay.ms]="(i < 8 ? i : 8) * 30">
          <div class="flex items-center gap-3">
            <app-avatar [name]="item.eleveNom" [seed]="item.eleveCouleurAvatarIndex" [size]="38" />
            <div>
              <p class="font-semibold text-slate-900">{{ item.eleveNom }}</p>
              <p class="text-xs text-slate-500">{{ formatDate(item.date) }} · {{ formatTime(item.heure) }} — {{ item.motif }}</p>
              <p class="text-xs text-slate-400">Personne venant chercher : {{ item.personneRecuperation }}</p>
              @if (item.pieceJointeNom) {
                <a
                  [href]="fileUrl(item.pieceJointeUrl)"
                  target="_blank"
                  rel="noopener"
                  class="mt-1.5 inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-brand-300 hover:bg-brand-50"
                >
                  <app-icon name="attachment" [size]="13" />
                  {{ item.pieceJointeNom }}
                </a>
              }
            </div>
          </div>
          <app-status-badge [variant]="variantOf(item.statut)" />
        </div>
      } @empty {
        <div class="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-slate-400">
          <app-icon name="exit" [size]="28" class="mx-auto mb-2 opacity-50" />
          Aucune demande de sortie pour le moment.
        </div>
      }
    </div>

    @if (showModal()) {
      <div
        class="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 transition-opacity duration-200 ease-out starting:opacity-0"
        (click)="showModal.set(false)"
      >
        <div
          class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl transition-[opacity,transform] duration-200 ease-out starting:scale-95 starting:opacity-0"
          (click)="$event.stopPropagation()"
        >
          <h3 class="text-lg font-bold text-slate-900">Nouvelle demande de sortie</h3>
          <p class="mt-1 text-sm text-slate-500">Cette demande sera soumise à la validation de la vie scolaire.</p>

          <div class="mt-5 space-y-4">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Enfant</label>
              <select
                [value]="form().eleveId"
                (change)="patchForm('eleveId', $any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
              >
                @for (c of children(); track c.id) {
                  <option [value]="c.id">{{ c.prenom }} {{ c.nom }} — {{ c.classeNom }}</option>
                }
              </select>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="mb-1.5 block text-sm font-medium text-slate-700">Date</label>
                <input
                  type="date"
                  [value]="form().date"
                  (input)="patchForm('date', $any($event.target).value)"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
                />
              </div>
              <div>
                <label class="mb-1.5 block text-sm font-medium text-slate-700">Heure</label>
                <input
                  type="time"
                  [value]="form().heure"
                  (input)="patchForm('heure', $any($event.target).value)"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Motif</label>
              <input
                type="text"
                placeholder="Ex. rendez-vous médical"
                [value]="form().motif"
                (input)="patchForm('motif', $any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Personne venant chercher l'enfant</label>
              <input
                type="text"
                placeholder="Nom et lien avec l'enfant"
                [value]="form().personneRecuperation"
                (input)="patchForm('personneRecuperation', $any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Document justificatif (optionnel)</label>
              <label
                class="flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-slate-300 px-3.5 py-2.5 text-sm text-slate-500 hover:border-brand-300 hover:bg-brand-50/40"
              >
                <app-icon name="attachment" [size]="15" />
                {{ selectedFile()?.name ?? 'Convocation, courrier, certificat…' }}
                <input type="file" class="hidden" accept="image/*,.pdf" (change)="onFileSelected($event)" />
              </label>
            </div>
          </div>

          @if (errorMessage()) {
            <p class="mt-3 rounded-xl bg-status-absent/10 px-3.5 py-2.5 text-sm text-status-absent">{{ errorMessage() }}</p>
          }

          <div class="mt-6 flex justify-end gap-3">
            <button
              type="button"
              (click)="showModal.set(false)"
              class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="button"
              [disabled]="!form().motif.trim() || !form().personneRecuperation.trim() || saving()"
              (click)="submit()"
              class="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <app-icon name="send" [size]="14" />
              {{ saving() ? 'Envoi…' : 'Envoyer la demande' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class ExitRequests {
  private readonly api = inject(ApiService);

  protected readonly children = toSignal(this.api.getEnfants(), { initialValue: [] as EnfantDto[] });
  private readonly items = signal<AutorisationSortieDto[]>([]);
  protected readonly requests = computed(() => [...this.items()].sort((a, b) => (a.date < b.date ? 1 : -1)));

  protected readonly showModal = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly selectedFile = signal<File | null>(null);
  protected readonly form = signal({
    eleveId: '',
    date: new Date().toISOString().slice(0, 10),
    heure: '16:00',
    motif: '',
    personneRecuperation: '',
  });

  constructor() {
    this.reload();
  }

  private reload(): void {
    this.api.getAutorisationsSortie().subscribe((rows) => this.items.set(rows));
  }

  protected variantOf(statut: AutorisationSortieDto['statut']): StatusVariant {
    if (statut === 'valide') return 'validated';
    if (statut === 'refuse') return 'refused';
    return 'pending';
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' }).format(new Date(iso));
  }

  protected formatTime(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(iso));
  }

  protected patchForm(key: 'eleveId' | 'date' | 'heure' | 'motif' | 'personneRecuperation', value: string): void {
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  openModal(): void {
    this.form.set({
      eleveId: this.children()[0]?.id ?? '',
      date: new Date().toISOString().slice(0, 10),
      heure: '16:00',
      motif: '',
      personneRecuperation: '',
    });
    this.selectedFile.set(null);
    this.errorMessage.set(null);
    this.showModal.set(true);
  }

  onFileSelected(event: Event): void {
    const file = (event.target as HTMLInputElement).files?.[0] ?? null;
    this.selectedFile.set(file);
  }

  protected fileUrl(path: string | null): string {
    return path ? `${UPLOADS_BASE_URL}${path}` : '#';
  }

  async submit(): Promise<void> {
    const f = this.form();
    this.saving.set(true);
    this.errorMessage.set(null);
    try {
      await firstValueFrom(this.api.creerAutorisationSortie({ ...f, pieceJointe: this.selectedFile() ?? undefined }));
      this.reload();
      this.showModal.set(false);
    } catch {
      this.errorMessage.set("L'envoi de la demande a échoué.");
    } finally {
      this.saving.set(false);
    }
  }
}
