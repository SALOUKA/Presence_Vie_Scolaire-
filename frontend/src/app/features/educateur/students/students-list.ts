import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService, ClasseDto, EleveDto } from '../../../core/services/api.service';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-students-list',
  imports: [RouterLink, PageHeader, Avatar, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Élèves" subtitle="Gestion des fiches élèves et de leurs classes">
      <label
        class="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
      >
        <app-icon name="download" [size]="16" />
        {{ importing() ? 'Import…' : 'Importer (Excel/CSV)' }}
        <input type="file" class="hidden" accept=".csv,.txt" [disabled]="importing()" (change)="onImportFile($event)" />
      </label>
      <button
        type="button"
        (click)="openAddModal()"
        class="flex items-center gap-2 rounded-xl bg-brand-600 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
      >
        <app-icon name="plus" [size]="16" />
        Ajouter un élève
      </button>
    </app-page-header>

    @if (importResult(); as result) {
      <div
        class="mb-4 rounded-xl px-4 py-3 text-sm"
        [class]="result.erreurs.length ? 'bg-status-late/10 text-status-late' : 'bg-status-present/10 text-status-present'"
      >
        <p class="font-medium">{{ result.crees }} élève(s) importé(s).</p>
        @if (result.erreurs.length) {
          <ul class="mt-1.5 list-inside list-disc space-y-0.5">
            @for (erreur of result.erreurs; track erreur) {
              <li>{{ erreur }}</li>
            }
          </ul>
        }
      </div>
    }

    <div class="mb-4 flex flex-wrap items-center gap-2">
      <div class="relative">
        <app-icon name="search" [size]="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          placeholder="Rechercher un élève…"
          [value]="search()"
          (input)="search.set($any($event.target).value)"
          class="rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm focus:border-brand-400 focus:outline-none"
        />
      </div>
      <select
        [value]="classFilter()"
        (change)="classFilter.set($any($event.target).value)"
        class="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-600 focus:border-brand-400 focus:outline-none"
      >
        <option value="all">Toutes les classes</option>
        @for (c of classes(); track c.id) {
          <option [value]="c.id">{{ c.nom }}</option>
        }
      </select>
      <span class="ml-auto text-sm text-slate-500">{{ filteredStudents().length }} élève(s)</span>
    </div>

    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-5 py-3">Élève</th>
            <th class="px-5 py-3">Classe</th>
            <th class="px-5 py-3">Date de naissance</th>
            <th class="px-5 py-3">Parents / tuteurs</th>
            <th class="px-5 py-3"></th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (student of filteredStudents(); track student.id; let i = $index) {
            <tr class="stagger-item transition-colors duration-150 hover:bg-slate-50" [style.animation-delay.ms]="(i < 8 ? i : 8) * 25">
              <td class="px-5 py-3">
                <div class="flex items-center gap-2.5">
                  <app-avatar [name]="student.prenom + ' ' + student.nom" [seed]="student.couleurAvatarIndex" [size]="32" />
                  <span class="font-medium text-slate-800">{{ student.prenom }} {{ student.nom }}</span>
                </div>
              </td>
              <td class="px-5 py-3 text-slate-600">{{ student.classe.nom }}</td>
              <td class="px-5 py-3 text-slate-500">{{ formatDate(student.dateNaissance) }}</td>
              <td class="px-5 py-3 text-slate-500">{{ student.parents.map((p) => p.nomComplet).join(', ') || '—' }}</td>
              <td class="px-5 py-3 text-right">
                <a
                  [routerLink]="['/educateur/eleves', student.id]"
                  class="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
                >
                  Voir la fiche
                  <app-icon name="chevron-right" [size]="14" />
                </a>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="px-5 py-10 text-center text-slate-400">
                {{ loading() ? 'Chargement…' : 'Aucun élève ne correspond à cette recherche.' }}
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>

    @if (showAddModal()) {
      <div
        class="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-4 transition-opacity duration-200 ease-out starting:opacity-0"
        (click)="showAddModal.set(false)"
      >
        <div
          class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl transition-[opacity,transform] duration-200 ease-out starting:scale-95 starting:opacity-0"
          (click)="$event.stopPropagation()"
        >
          <h3 class="text-lg font-bold text-slate-900">Ajouter un élève</h3>
          <p class="mt-1 text-sm text-slate-500">Créer une nouvelle fiche élève et l'affecter à une classe.</p>

          <div class="mt-5 space-y-4">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="mb-1.5 block text-sm font-medium text-slate-700">Prénom</label>
                <input
                  type="text"
                  [value]="form().prenom"
                  (input)="patchForm('prenom', $any($event.target).value)"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
                />
              </div>
              <div>
                <label class="mb-1.5 block text-sm font-medium text-slate-700">Nom</label>
                <input
                  type="text"
                  [value]="form().nom"
                  (input)="patchForm('nom', $any($event.target).value)"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Classe</label>
              <select
                [value]="form().classeId"
                (change)="patchForm('classeId', $any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
              >
                @for (c of classes(); track c.id) {
                  <option [value]="c.id">{{ c.nom }}</option>
                }
              </select>
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Date de naissance</label>
              <input
                type="date"
                [value]="form().dateNaissance"
                (input)="patchForm('dateNaissance', $any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Parent / tuteur</label>
              <input
                type="text"
                placeholder="Prénom et nom du parent"
                [value]="form().parentNom"
                (input)="patchForm('parentNom', $any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none"
              />
            </div>
          </div>

          @if (errorMessage()) {
            <p class="mt-3 rounded-xl bg-status-absent/10 px-3.5 py-2.5 text-sm text-status-absent">{{ errorMessage() }}</p>
          }

          <div class="mt-6 flex justify-end gap-3">
            <button
              type="button"
              (click)="showAddModal.set(false)"
              class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
            >
              Annuler
            </button>
            <button
              type="button"
              (click)="addStudent()"
              [disabled]="!form().prenom || !form().nom || saving()"
              class="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {{ saving() ? 'Création…' : 'Créer la fiche' }}
            </button>
          </div>
        </div>
      </div>
    }
  `,
})
export class StudentsList {
  private readonly api = inject(ApiService);

  protected readonly search = signal('');
  protected readonly classFilter = signal<string>('all');
  protected readonly showAddModal = signal(false);
  protected readonly saving = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly importing = signal(false);
  protected readonly importResult = signal<{ crees: number; erreurs: string[] } | null>(null);

  protected readonly classes = toSignal(this.api.getClasses(), { initialValue: [] as ClasseDto[] });
  protected readonly students = signal<EleveDto[]>([]);

  protected readonly form = signal({
    prenom: '',
    nom: '',
    classeId: '',
    dateNaissance: '2013-01-01',
    parentNom: '',
  });

  protected readonly loading = signal(true);

  constructor() {
    this.reload();
  }

  private reload(): void {
    this.loading.set(true);
    this.api.getEleves().subscribe((eleves) => {
      this.students.set(eleves);
      this.loading.set(false);
    });
  }

  protected readonly filteredStudents = computed(() => {
    const search = this.search().trim().toLowerCase();
    const classFilter = this.classFilter();
    return this.students()
      .filter((s) => (classFilter === 'all' ? true : s.classe.id === classFilter))
      .filter((s) => (search ? `${s.prenom} ${s.nom}`.toLowerCase().includes(search) : true))
      .sort((a, b) => a.nom.localeCompare(b.nom));
  });

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  }

  protected patchForm(key: 'prenom' | 'nom' | 'classeId' | 'dateNaissance' | 'parentNom', value: string): void {
    this.form.update((f) => ({ ...f, [key]: value }));
  }

  openAddModal(): void {
    this.form.set({ prenom: '', nom: '', classeId: this.classes()[0]?.id ?? '', dateNaissance: '2013-01-01', parentNom: '' });
    this.errorMessage.set(null);
    this.showAddModal.set(true);
  }

  async addStudent(): Promise<void> {
    const f = this.form();
    this.saving.set(true);
    this.errorMessage.set(null);
    try {
      await firstValueFrom(
        this.api.creerEleve({
          prenom: f.prenom,
          nom: f.nom,
          classeId: f.classeId,
          dateNaissance: f.dateNaissance,
          parentNom: f.parentNom || undefined,
        }),
      );
      this.reload();
      this.showAddModal.set(false);
    } catch {
      this.errorMessage.set("La création de la fiche a échoué. Vérifiez les champs et réessayez.");
    } finally {
      this.saving.set(false);
    }
  }

  async onImportFile(event: Event): Promise<void> {
    const file = (event.target as HTMLInputElement).files?.[0];
    if (!file) return;

    this.importing.set(true);
    this.importResult.set(null);
    try {
      const result = await firstValueFrom(this.api.importerEleves(file));
      this.importResult.set(result);
      this.reload();
    } finally {
      this.importing.set(false);
      (event.target as HTMLInputElement).value = '';
    }
  }
}
