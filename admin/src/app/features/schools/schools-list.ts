import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService, CreerEtablissementResultDto, EtablissementDto } from '../../core/services/api.service';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { Icon } from '../../shared/ui/icon/icon';

const ROLE_LABELS: Record<'admin' | 'vie_scolaire', string> = {
  admin: 'Administrateur',
  vie_scolaire: 'Vie scolaire',
};

interface SchoolForm {
  nom: string;
  adresse: string;
  anneeScolaireLibelle: string;
  anneeScolaireDateDebut: string;
  anneeScolaireDateFin: string;
  niveaux: string;
  adminNomComplet: string;
  adminEmail: string;
  adminRole: 'admin' | 'vie_scolaire';
  adminPassword: string;
}

function emptyForm(): SchoolForm {
  const today = new Date();
  const anneeDebut = `${today.getFullYear()}-09-01`;
  const anneeFin = `${today.getFullYear() + 1}-07-05`;
  return {
    nom: '',
    adresse: '',
    anneeScolaireLibelle: `${today.getFullYear()}-${today.getFullYear() + 1}`,
    anneeScolaireDateDebut: anneeDebut,
    anneeScolaireDateFin: anneeFin,
    niveaux: '6ème, 5ème, 4ème, 3ème',
    adminNomComplet: '',
    adminEmail: '',
    adminRole: 'vie_scolaire',
    adminPassword: '',
  };
}

@Component({
  selector: 'app-schools-list',
  imports: [PageHeader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Écoles" subtitle="Établissements provisionnés sur la plateforme">
      <button
        type="button"
        (click)="openCreateModal()"
        class="flex items-center gap-2 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
      >
        <app-icon name="plus" [size]="16" />
        Nouvelle école
      </button>
    </app-page-header>

    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-5 py-3">Établissement</th>
            <th class="px-5 py-3">Année scolaire</th>
            <th class="px-5 py-3">Niveaux</th>
            <th class="px-5 py-3">Personnel</th>
            <th class="px-5 py-3">Créée le</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (etab of schools(); track etab.id; let i = $index) {
            <tr class="stagger-item transition-colors duration-150 hover:bg-slate-50" [style.animation-delay.ms]="(i < 8 ? i : 8) * 25">
              <td class="px-5 py-3">
                <p class="font-medium text-slate-800">{{ etab.nom }}</p>
                <p class="text-xs text-slate-500">{{ etab.adresse ?? '—' }}</p>
              </td>
              <td class="px-5 py-3 text-slate-600">{{ etab.anneeScolaire ?? '—' }}</td>
              <td class="px-5 py-3 text-slate-600">{{ etab.nbNiveaux }}</td>
              <td class="px-5 py-3 text-slate-600">{{ etab.nbPersonnel }}</td>
              <td class="px-5 py-3 text-slate-500">{{ formatDate(etab.dateCreation) }}</td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="px-5 py-10 text-center text-slate-400">
                {{ loading() ? 'Chargement…' : 'Aucune école pour le moment.' }}
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    @if (showCreateModal()) {
      <div
        class="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 transition-opacity duration-200 ease-out starting:opacity-0"
        (click)="closeCreateModal()"
      >
        <div
          class="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl transition-[opacity,transform] duration-200 ease-out starting:scale-95 starting:opacity-0"
          (click)="$event.stopPropagation()"
        >
          @if (createdResult(); as result) {
            <div class="flex h-11 w-11 items-center justify-center rounded-2xl bg-status-present/10 text-status-present">
              <app-icon name="check" [size]="22" />
            </div>
            <h3 class="mt-3 text-lg font-bold text-slate-900">École créée</h3>
            <p class="mt-1 text-sm text-slate-500">
              <strong>{{ result.nom }}</strong> a été créée avec succès. Premier compte responsable :
            </p>
            <div class="mt-3 rounded-xl bg-slate-50 p-3.5 text-sm">
              <p><span class="text-slate-500">Nom :</span> {{ result.premierCompte.nomComplet }}</p>
              <p><span class="text-slate-500">Email :</span> {{ result.premierCompte.email }}</p>
              <p><span class="text-slate-500">Rôle :</span> {{ roleLabel(result.premierCompte.role) }}</p>
            </div>
            <p class="mt-3 text-xs text-slate-400">
              Transmettez ces identifiants (et le mot de passe choisi) à la personne responsable de cette école.
            </p>
            <div class="mt-6 flex justify-end">
              <button
                type="button"
                (click)="closeCreateModal()"
                class="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Terminé
              </button>
            </div>
          } @else {
            <div class="mb-4 flex items-center justify-between">
              <h3 class="text-lg font-bold text-slate-900">Nouvelle école</h3>
              <button type="button" (click)="closeCreateModal()" class="text-slate-400 hover:text-slate-600">
                <app-icon name="x" [size]="18" />
              </button>
            </div>

            <div class="max-h-[70vh] space-y-4 overflow-y-auto pr-1">
              <div>
                <h4 class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Établissement</h4>
                <div class="space-y-3">
                  <input
                    type="text"
                    placeholder="Nom de l'établissement"
                    [value]="form().nom"
                    (input)="patch({ nom: $any($event.target).value })"
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                  />
                  <input
                    type="text"
                    placeholder="Adresse (optionnel)"
                    [value]="form().adresse"
                    (input)="patch({ adresse: $any($event.target).value })"
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <h4 class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Année scolaire</h4>
                <div class="grid grid-cols-3 gap-3">
                  <input
                    type="text"
                    placeholder="Libellé (ex. 2026-2027)"
                    [value]="form().anneeScolaireLibelle"
                    (input)="patch({ anneeScolaireLibelle: $any($event.target).value })"
                    class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                  />
                  <input
                    type="date"
                    [value]="form().anneeScolaireDateDebut"
                    (input)="patch({ anneeScolaireDateDebut: $any($event.target).value })"
                    class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                  />
                  <input
                    type="date"
                    [value]="form().anneeScolaireDateFin"
                    (input)="patch({ anneeScolaireDateFin: $any($event.target).value })"
                    class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <h4 class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Niveaux</h4>
                <input
                  type="text"
                  placeholder="Séparés par des virgules (ex. 6ème, 5ème, 4ème, 3ème)"
                  [value]="form().niveaux"
                  (input)="patch({ niveaux: $any($event.target).value })"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                />
              </div>

              <div>
                <h4 class="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Premier compte responsable</h4>
                <div class="space-y-3">
                  <input
                    type="text"
                    placeholder="Nom complet"
                    [value]="form().adminNomComplet"
                    (input)="patch({ adminNomComplet: $any($event.target).value })"
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                  />
                  <div class="grid grid-cols-2 gap-3">
                    <input
                      type="email"
                      placeholder="Email"
                      [value]="form().adminEmail"
                      (input)="patch({ adminEmail: $any($event.target).value })"
                      class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                    />
                    <select
                      [value]="form().adminRole"
                      (change)="patch({ adminRole: $any($event.target).value })"
                      class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                    >
                      <option value="vie_scolaire">Vie scolaire</option>
                      <option value="admin">Administrateur</option>
                    </select>
                  </div>
                  <input
                    type="password"
                    placeholder="Mot de passe provisoire"
                    [value]="form().adminPassword"
                    (input)="patch({ adminPassword: $any($event.target).value })"
                    class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
                  />
                </div>
              </div>

              @if (errorMessage()) {
                <p class="rounded-xl bg-status-absent/10 px-3.5 py-2.5 text-sm text-status-absent">{{ errorMessage() }}</p>
              }
            </div>

            <div class="mt-5 flex justify-end gap-3">
              <button
                type="button"
                (click)="closeCreateModal()"
                class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="button"
                [disabled]="submitting() || !canSubmit()"
                (click)="submit()"
                class="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {{ submitting() ? 'Création…' : "Créer l'école" }}
              </button>
            </div>
          }
        </div>
      </div>
    }
  `,
})
export class SchoolsList {
  private readonly api = inject(ApiService);

  protected readonly schools = signal<EtablissementDto[]>([]);
  protected readonly loading = signal(true);

  protected readonly showCreateModal = signal(false);
  protected readonly form = signal<SchoolForm>(emptyForm());
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly createdResult = signal<CreerEtablissementResultDto | null>(null);

  constructor() {
    this.reload();
  }

  private reload(): void {
    this.loading.set(true);
    this.api.getEtablissements().subscribe((rows) => {
      this.schools.set(rows);
      this.loading.set(false);
    });
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  }

  protected roleLabel(role: 'admin' | 'vie_scolaire'): string {
    return ROLE_LABELS[role];
  }

  protected canSubmit(): boolean {
    const f = this.form();
    return !!(
      f.nom.trim() &&
      f.anneeScolaireLibelle.trim() &&
      f.anneeScolaireDateDebut &&
      f.anneeScolaireDateFin &&
      f.niveaux.trim() &&
      f.adminNomComplet.trim() &&
      f.adminEmail.trim() &&
      f.adminPassword.length >= 6
    );
  }

  patch(partial: Partial<SchoolForm>): void {
    this.form.update((f) => ({ ...f, ...partial }));
  }

  openCreateModal(): void {
    this.form.set(emptyForm());
    this.errorMessage.set(null);
    this.createdResult.set(null);
    this.showCreateModal.set(true);
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
    if (this.createdResult()) {
      this.reload();
    }
  }

  async submit(): Promise<void> {
    if (!this.canSubmit()) return;
    const f = this.form();
    const niveaux = f.niveaux
      .split(',')
      .map((n) => n.trim())
      .filter(Boolean);

    this.submitting.set(true);
    this.errorMessage.set(null);
    try {
      const result = await firstValueFrom(
        this.api.creerEtablissement({
          nom: f.nom.trim(),
          adresse: f.adresse.trim() || undefined,
          anneeScolaireLibelle: f.anneeScolaireLibelle.trim(),
          anneeScolaireDateDebut: f.anneeScolaireDateDebut,
          anneeScolaireDateFin: f.anneeScolaireDateFin,
          niveaux,
          adminNomComplet: f.adminNomComplet.trim(),
          adminEmail: f.adminEmail.trim(),
          adminRole: f.adminRole,
          adminPassword: f.adminPassword,
        }),
      );
      this.createdResult.set(result);
    } catch (err) {
      const message = (err as { error?: { message?: string } })?.error?.message;
      this.errorMessage.set(Array.isArray(message) ? message[0] : message ?? 'Une erreur est survenue.');
    } finally {
      this.submitting.set(false);
    }
  }
}
