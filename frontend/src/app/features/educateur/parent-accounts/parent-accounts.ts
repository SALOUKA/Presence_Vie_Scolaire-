import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiService, CodeInvitationDto, EleveDto, ParentAccountDto } from '../../../core/services/api.service';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-parent-accounts',
  imports: [PageHeader, Avatar, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Comptes parents" subtitle="Comptes des parents et tuteurs légaux, associés aux élèves">
      <button
        type="button"
        (click)="openInviteModal()"
        class="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
      >
        <app-icon name="plus" [size]="16" />
        Créer un compte
      </button>
    </app-page-header>

    <div class="mb-4">
      <div class="relative w-72 max-w-full">
        <app-icon name="search" [size]="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Rechercher un parent ou un élève…"
          [value]="search()"
          (input)="search.set($any($event.target).value)"
          class="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm focus:border-brand-400 focus:outline-none"
        />
      </div>
    </div>

    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-5 py-3">Parent / tuteur</th>
            <th class="px-5 py-3">Contact</th>
            <th class="px-5 py-3">Enfant(s) et droits</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (parent of filteredParents(); track parent.id; let i = $index) {
            <tr class="stagger-item transition-colors duration-150 hover:bg-slate-50" [style.animation-delay.ms]="(i < 8 ? i : 8) * 25">
              <td class="px-5 py-3">
                <div class="flex items-center gap-2.5">
                  <app-avatar [name]="parent.nomComplet" [seed]="parent.nomComplet.length" [size]="30" />
                  <span class="font-medium text-slate-800">{{ parent.nomComplet }}</span>
                </div>
              </td>
              <td class="px-5 py-3 text-slate-500">
                <p>{{ parent.email }}</p>
                <p class="text-xs">{{ parent.telephone ?? '—' }}</p>
              </td>
              <td class="px-5 py-3">
                <div class="flex flex-wrap gap-1.5">
                  @for (enfant of parent.enfants; track enfant.id) {
                    <span
                      class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold"
                      [class]="enfant.typeGarde === 'unique' ? 'bg-brand-50 text-brand-700' : 'bg-status-late/10 text-status-late'"
                    >
                      {{ enfant.nomComplet }}
                      <span class="opacity-70">· {{ enfant.typeGarde === 'unique' ? 'titulaire unique' : 'garde partagée' }}</span>
                    </span>
                  }
                </div>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="3" class="px-5 py-10 text-center text-slate-400">Aucun compte ne correspond à cette recherche.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    @if (showInviteModal()) {
      <div class="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/30 p-4" (click)="closeInviteModal()">
        <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" (click)="$event.stopPropagation()">
          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-lg font-bold text-slate-900">Créer un compte parent</h2>
            <button type="button" (click)="closeInviteModal()" class="text-slate-400 hover:text-slate-600">
              <app-icon name="x" [size]="18" />
            </button>
          </div>

          @if (generatedCode(); as invitation) {
            <p class="mb-3 text-sm text-slate-600">
              Transmettez ce code à un parent de <strong>{{ invitation.eleve.prenom }} {{ invitation.eleve.nom }}</strong> :
              il pourra créer son compte dans l'app Parent, onglet « Code d'invitation ».
            </p>
            <div class="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50 px-4 py-3">
              <span class="font-mono text-2xl font-bold tracking-widest text-brand-700">{{ invitation.code }}</span>
              <button
                type="button"
                (click)="copyCode(invitation.code)"
                class="rounded-lg border border-brand-300 bg-white px-3 py-1.5 text-xs font-semibold text-brand-700 hover:bg-brand-100"
              >
                {{ copied() ? 'Copié !' : 'Copier' }}
              </button>
            </div>
            @if (invitation.dateExpiration) {
              <p class="mt-2 text-xs text-slate-400">Valide jusqu'au {{ formatDate(invitation.dateExpiration) }}.</p>
            }
            <div class="mt-5 flex justify-end">
              <button
                type="button"
                (click)="closeInviteModal()"
                class="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Terminé
              </button>
            </div>
          } @else {
            <div class="relative mb-3">
              <app-icon name="search" [size]="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Rechercher un élève…"
                [value]="eleveSearch()"
                (input)="eleveSearch.set($any($event.target).value)"
                class="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm focus:border-brand-400 focus:outline-none"
              />
            </div>

            <ul class="max-h-72 space-y-1 overflow-y-auto">
              @for (eleve of filteredEleves(); track eleve.id) {
                <li>
                  <button
                    type="button"
                    (click)="genererCode(eleve.id)"
                    [disabled]="generating()"
                    class="flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                  >
                    <span class="flex items-center gap-2.5">
                      <app-avatar [name]="eleve.prenom + ' ' + eleve.nom" [seed]="eleve.couleurAvatarIndex" [size]="28" />
                      <span>
                        <span class="block font-medium text-slate-800">{{ eleve.prenom }} {{ eleve.nom }}</span>
                        <span class="block text-xs text-slate-500">{{ eleve.classe.nom }}</span>
                      </span>
                    </span>
                    @if (eleve.parents.length === 0) {
                      <span class="rounded-full bg-status-late/10 px-2 py-0.5 text-xs font-semibold text-status-late">Sans parent</span>
                    }
                  </button>
                </li>
              } @empty {
                <li class="px-3 py-6 text-center text-sm text-slate-400">Aucun élève ne correspond.</li>
              }
            </ul>

            @if (errorMessage()) {
              <p class="mt-3 rounded-xl bg-status-absent/10 px-3.5 py-2.5 text-sm text-status-absent">{{ errorMessage() }}</p>
            }
          }
        </div>
      </div>
    }
  `,
})
export class ParentAccounts {
  private readonly api = inject(ApiService);

  protected readonly search = signal('');
  protected readonly parents = toSignal(this.api.getParents(), { initialValue: [] as ParentAccountDto[] });

  protected readonly filteredParents = computed(() => {
    const search = this.search().trim().toLowerCase();
    if (!search) return this.parents();
    return this.parents().filter((p) => {
      if (p.nomComplet.toLowerCase().includes(search)) return true;
      return p.enfants.some((e) => e.nomComplet.toLowerCase().includes(search));
    });
  });

  protected readonly showInviteModal = signal(false);
  protected readonly eleves = signal<EleveDto[]>([]);
  protected readonly eleveSearch = signal('');
  protected readonly generating = signal(false);
  protected readonly generatedCode = signal<CodeInvitationDto | null>(null);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly copied = signal(false);

  protected readonly filteredEleves = computed(() => {
    const search = this.eleveSearch().trim().toLowerCase();
    if (!search) return this.eleves();
    return this.eleves().filter((e) => `${e.prenom} ${e.nom}`.toLowerCase().includes(search));
  });

  openInviteModal(): void {
    this.eleveSearch.set('');
    this.generatedCode.set(null);
    this.errorMessage.set(null);
    this.copied.set(false);
    this.showInviteModal.set(true);
    this.api.getEleves().subscribe((eleves) => this.eleves.set(eleves));
  }

  closeInviteModal(): void {
    this.showInviteModal.set(false);
  }

  genererCode(eleveId: string): void {
    this.generating.set(true);
    this.errorMessage.set(null);
    this.api.creerCodeInvitation(eleveId).subscribe({
      next: (invitation) => {
        this.generatedCode.set(invitation);
        this.generating.set(false);
      },
      error: (err) => {
        const message = err?.error?.message;
        this.errorMessage.set(Array.isArray(message) ? message[0] : message ?? 'Une erreur est survenue.');
        this.generating.set(false);
      },
    });
  }

  copyCode(code: string): void {
    navigator.clipboard?.writeText(code);
    this.copied.set(true);
    setTimeout(() => this.copied.set(false), 2000);
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  }
}
