import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { RouterLink } from '@angular/router';
import {
  ApiService,
  ClasseDto,
  CreneauGestionDto,
  EleveDto,
  NiveauDto,
  UtilisateurStaffDto,
} from '../../../core/services/api.service';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Icon } from '../../../shared/ui/icon/icon';

const JOURS = [
  { value: 1, label: 'Lundi' },
  { value: 2, label: 'Mardi' },
  { value: 3, label: 'Mercredi' },
  { value: 4, label: 'Jeudi' },
  { value: 5, label: 'Vendredi' },
  { value: 6, label: 'Samedi' },
  { value: 7, label: 'Dimanche' },
];

interface CreneauForm {
  matiere: string;
  libelle: string;
  jourSemaine: number;
  heureDebut: string;
  heureFin: string;
  enseignantId: string;
}

function emptyCreneauForm(): CreneauForm {
  return { matiere: '', libelle: '', jourSemaine: 1, heureDebut: '08:00', heureFin: '09:00', enseignantId: '' };
}

@Component({
  selector: 'app-classes-list',
  imports: [RouterLink, PageHeader, Avatar, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Classes" subtitle="Effectifs, enseignants et affectation des salles">
      <button
        type="button"
        (click)="openCreateModal()"
        class="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
      >
        <app-icon name="plus" [size]="16" />
        Nouvelle classe
      </button>
    </app-page-header>

    <div class="grid items-start gap-4 sm:grid-cols-2">
      @for (cls of classes(); track cls.id; let i = $index) {
        <div class="stagger-item rounded-2xl border border-slate-200 bg-white shadow-sm" [style.animation-delay.ms]="(i < 8 ? i : 8) * 30">
          <div class="flex items-start gap-2 p-5">
            <button type="button" class="min-w-0 flex-1 text-left" (click)="toggle(cls.id)">
              <h3 class="text-lg font-bold text-slate-900">{{ cls.nom }}</h3>
              <p class="mt-0.5 text-sm text-slate-500">{{ cls.niveau }} · {{ cls.salle }}</p>
              <p class="mt-2 text-sm text-slate-600">
                <span class="font-semibold text-slate-800">{{ cls.enseignant?.nomComplet ?? '—' }}</span> · {{ cls.nbEleves }} élèves
              </p>
            </button>
            <button
              type="button"
              title="Modifier la classe"
              (click)="openEditModal(cls)"
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <app-icon name="edit" [size]="16" />
            </button>
            <button type="button" (click)="toggle(cls.id)" class="flex h-8 w-8 shrink-0 items-center justify-center text-slate-400">
              <app-icon name="chevron-down" [size]="18" class="transition-transform" [class.rotate-180]="expanded() === cls.id" />
            </button>
          </div>

          @if (expanded() === cls.id) {
            <div class="border-t border-slate-100 p-5 pt-4">
              <ul class="flex flex-wrap gap-2">
                @for (student of studentsByClass()[cls.id] ?? []; track student.id) {
                  <li>
                    <a
                      [routerLink]="['/educateur/eleves', student.id]"
                      class="flex items-center gap-2 rounded-full border border-slate-200 py-1 pl-1 pr-3 text-xs font-medium text-slate-600 hover:border-brand-300 hover:bg-brand-50"
                    >
                      <app-avatar [name]="student.prenom + ' ' + student.nom" [seed]="student.couleurAvatarIndex" [size]="22" />
                      {{ student.prenom }} {{ student.nom }}
                    </a>
                  </li>
                } @empty {
                  <li class="text-xs text-slate-400">Chargement…</li>
                }
              </ul>

              <div class="mt-5 border-t border-slate-100 pt-4">
                <div class="mb-2 flex items-center justify-between">
                  <h4 class="text-xs font-semibold uppercase tracking-wide text-slate-500">Créneaux</h4>
                  <button
                    type="button"
                    (click)="openCreneauForm(cls.id)"
                    class="flex items-center gap-1.5 text-xs font-semibold text-brand-600 hover:text-brand-700"
                  >
                    <app-icon name="plus" [size]="13" /> Ajouter
                  </button>
                </div>

                <ul class="space-y-1.5">
                  @for (creneau of creneauxByClass()[cls.id] ?? []; track creneau.id) {
                    <li class="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-xs">
                      <span class="text-slate-600">
                        <span class="font-semibold text-slate-800">{{ jourLabel(creneau.jourSemaine) }}</span>
                        {{ formatHeure(creneau.heureDebut) }}–{{ formatHeure(creneau.heureFin) }} · {{ creneau.matiere }} · {{ creneau.enseignant.nomComplet }}
                      </span>
                      <span class="flex shrink-0 items-center gap-1">
                        <button type="button" (click)="openCreneauForm(cls.id, creneau)" class="rounded p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700">
                          <app-icon name="edit" [size]="13" />
                        </button>
                        <button type="button" (click)="supprimerCreneau(cls.id, creneau.id)" class="rounded p-1 text-slate-400 hover:bg-status-absent/10 hover:text-status-absent">
                          <app-icon name="trash" [size]="13" />
                        </button>
                      </span>
                    </li>
                  } @empty {
                    <li class="text-xs text-slate-400">Aucun créneau pour cette classe.</li>
                  }
                </ul>

                @if (creneauFormClasseId() === cls.id) {
                  <div class="mt-3 space-y-2.5 rounded-xl border border-slate-200 p-3">
                    <div class="grid grid-cols-2 gap-2.5">
                      <input
                        type="text"
                        placeholder="Matière"
                        [value]="creneauForm().matiere"
                        (input)="patchCreneauForm({ matiere: $any($event.target).value })"
                        class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-brand-400 focus:outline-none"
                      />
                      <input
                        type="text"
                        placeholder="Libellé (ex. Créneau 1)"
                        [value]="creneauForm().libelle"
                        (input)="patchCreneauForm({ libelle: $any($event.target).value })"
                        class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-brand-400 focus:outline-none"
                      />
                    </div>
                    <div class="grid grid-cols-3 gap-2.5">
                      <select
                        [value]="creneauForm().jourSemaine"
                        (change)="patchCreneauForm({ jourSemaine: +$any($event.target).value })"
                        class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-brand-400 focus:outline-none"
                      >
                        @for (jour of jours; track jour.value) {
                          <option [value]="jour.value">{{ jour.label }}</option>
                        }
                      </select>
                      <input
                        type="time"
                        [value]="creneauForm().heureDebut"
                        (input)="patchCreneauForm({ heureDebut: $any($event.target).value })"
                        class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-brand-400 focus:outline-none"
                      />
                      <input
                        type="time"
                        [value]="creneauForm().heureFin"
                        (input)="patchCreneauForm({ heureFin: $any($event.target).value })"
                        class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-brand-400 focus:outline-none"
                      />
                    </div>
                    <select
                      [value]="creneauForm().enseignantId"
                      (change)="patchCreneauForm({ enseignantId: $any($event.target).value })"
                      class="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs focus:border-brand-400 focus:outline-none"
                    >
                      <option value="" disabled>Choisir un enseignant…</option>
                      @for (enseignant of enseignants(); track enseignant.id) {
                        <option [value]="enseignant.id">{{ enseignant.nomComplet }}</option>
                      }
                    </select>

                    @if (creneauErrorMessage()) {
                      <p class="rounded-lg bg-status-absent/10 px-2.5 py-1.5 text-xs text-status-absent">{{ creneauErrorMessage() }}</p>
                    }

                    <div class="flex justify-end gap-2 pt-1">
                      <button type="button" (click)="closeCreneauForm()" class="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                        Annuler
                      </button>
                      <button
                        type="button"
                        (click)="submitCreneauForm(cls.id)"
                        [disabled]="creneauSubmitting()"
                        class="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {{ creneauSubmitting() ? 'Enregistrement…' : editingCreneauId() ? 'Enregistrer' : 'Ajouter' }}
                      </button>
                    </div>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      } @empty {
        <div class="col-span-2 rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-slate-400">
          Aucune classe pour le moment.
        </div>
      }
    </div>

    @if (showCreateModal()) {
      <div class="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/30 p-4" (click)="closeCreateModal()">
        <div class="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl" (click)="$event.stopPropagation()">
          <div class="mb-4 flex items-center justify-between">
            <h2 class="text-lg font-bold text-slate-900">{{ editingClasseId() ? 'Modifier la classe' : 'Nouvelle classe' }}</h2>
            <button type="button" (click)="closeCreateModal()" class="text-slate-400 hover:text-slate-600">
              <app-icon name="x" [size]="18" />
            </button>
          </div>

          <form class="space-y-4" (submit)="submitCreate($event)">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Nom de la classe</label>
              <input
                type="text"
                required
                placeholder="Ex. 6ème C"
                [value]="nom()"
                (input)="nom.set($any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Niveau</label>
              <select
                required
                [value]="niveauId()"
                (change)="niveauId.set($any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
              >
                <option value="" disabled>Choisir un niveau…</option>
                @for (niveau of niveaux(); track niveau.id) {
                  <option [value]="niveau.id">{{ niveau.nom }}</option>
                }
              </select>
            </div>

            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Salle (optionnel)</label>
              <input
                type="text"
                placeholder="Ex. Salle 14"
                [value]="salle()"
                (input)="salle.set($any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
              />
            </div>

            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Enseignant principal (optionnel)</label>
              <select
                [value]="enseignantId()"
                (change)="enseignantId.set($any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
              >
                <option value="">Aucun pour le moment</option>
                @for (enseignant of enseignants(); track enseignant.id) {
                  <option [value]="enseignant.id">{{ enseignant.nomComplet }}</option>
                }
              </select>
            </div>

            @if (errorMessage()) {
              <p class="rounded-xl bg-status-absent/10 px-3.5 py-2.5 text-sm text-status-absent">{{ errorMessage() }}</p>
            }

            <div class="flex justify-end gap-2 pt-2">
              <button
                type="button"
                (click)="closeCreateModal()"
                class="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
              >
                Annuler
              </button>
              <button
                type="submit"
                [disabled]="submitting() || !nom().trim() || !niveauId()"
                class="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {{ submitting() ? 'Enregistrement…' : editingClasseId() ? 'Enregistrer' : 'Créer la classe' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    }
  `,
})
export class ClassesList {
  private readonly api = inject(ApiService);

  protected readonly jours = JOURS;

  protected readonly classes = signal<ClasseDto[]>([]);
  protected readonly expanded = signal<string | null>(null);
  protected readonly studentsByClass = signal<Record<string, EleveDto[] | undefined>>({});
  protected readonly creneauxByClass = signal<Record<string, CreneauGestionDto[] | undefined>>({});

  protected readonly showCreateModal = signal(false);
  protected readonly editingClasseId = signal<string | null>(null);
  protected readonly niveaux = signal<NiveauDto[]>([]);
  protected readonly enseignants = signal<UtilisateurStaffDto[]>([]);
  protected readonly nom = signal('');
  protected readonly niveauId = signal('');
  protected readonly salle = signal('');
  protected readonly enseignantId = signal('');
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly creneauFormClasseId = signal<string | null>(null);
  protected readonly editingCreneauId = signal<string | null>(null);
  protected readonly creneauForm = signal<CreneauForm>(emptyCreneauForm());
  protected readonly creneauSubmitting = signal(false);
  protected readonly creneauErrorMessage = signal<string | null>(null);

  constructor() {
    this.loadClasses();
    this.api.getUtilisateursStaff().subscribe((staff) => this.enseignants.set(staff.filter((u) => u.role === 'enseignant')));
  }

  private loadClasses(): void {
    this.api.getClasses().subscribe((classes) => this.classes.set(classes));
  }

  jourLabel(value: number): string {
    return JOURS.find((j) => j.value === value)?.label ?? '';
  }

  formatHeure(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'UTC' }).format(new Date(iso));
  }

  toggle(classeId: string): void {
    this.expanded.update((current) => (current === classeId ? null : classeId));
    if (!this.studentsByClass()[classeId]) {
      this.api.getEleves({ classeId }).subscribe((eleves) => {
        this.studentsByClass.update((map) => ({ ...map, [classeId]: eleves }));
      });
    }
    if (!this.creneauxByClass()[classeId]) {
      this.loadCreneaux(classeId);
    }
  }

  private loadCreneaux(classeId: string): void {
    this.api.getCreneauxClasse(classeId).subscribe((creneaux) => {
      this.creneauxByClass.update((map) => ({ ...map, [classeId]: creneaux }));
    });
  }

  openCreateModal(): void {
    this.editingClasseId.set(null);
    this.nom.set('');
    this.niveauId.set('');
    this.salle.set('');
    this.enseignantId.set('');
    this.errorMessage.set(null);
    this.showCreateModal.set(true);
    this.api.getNiveaux().subscribe((niveaux) => this.niveaux.set(niveaux));
  }

  openEditModal(cls: ClasseDto): void {
    this.editingClasseId.set(cls.id);
    this.nom.set(cls.nom);
    this.salle.set(cls.salle ?? '');
    this.enseignantId.set(cls.enseignant?.id ?? '');
    this.errorMessage.set(null);
    this.showCreateModal.set(true);
    this.api.getNiveaux().subscribe((niveaux) => {
      this.niveaux.set(niveaux);
      this.niveauId.set(niveaux.find((n) => n.nom === cls.niveau)?.id ?? '');
    });
  }

  closeCreateModal(): void {
    this.showCreateModal.set(false);
  }

  async submitCreate(event: Event): Promise<void> {
    event.preventDefault();
    if (!this.nom().trim() || !this.niveauId()) return;

    this.submitting.set(true);
    this.errorMessage.set(null);
    const payload = {
      nom: this.nom().trim(),
      niveauId: this.niveauId(),
      salle: this.salle().trim() || undefined,
      enseignantId: this.enseignantId() || undefined,
    };
    try {
      const editingId = this.editingClasseId();
      if (editingId) {
        await firstValueFrom(this.api.updateClasse(editingId, { ...payload, enseignantId: this.enseignantId() || null }));
      } else {
        await firstValueFrom(this.api.creerClasse(payload));
      }
      this.loadClasses();
      this.showCreateModal.set(false);
    } catch (err) {
      const message = (err as { error?: { message?: string } })?.error?.message;
      this.errorMessage.set(Array.isArray(message) ? message[0] : message ?? 'Une erreur est survenue.');
    } finally {
      this.submitting.set(false);
    }
  }

  openCreneauForm(classeId: string, creneau?: CreneauGestionDto): void {
    this.creneauFormClasseId.set(classeId);
    this.creneauErrorMessage.set(null);
    if (creneau) {
      this.editingCreneauId.set(creneau.id);
      this.creneauForm.set({
        matiere: creneau.matiere,
        libelle: creneau.libelle,
        jourSemaine: creneau.jourSemaine,
        heureDebut: creneau.heureDebut,
        heureFin: creneau.heureFin,
        enseignantId: creneau.enseignant.id,
      });
    } else {
      this.editingCreneauId.set(null);
      this.creneauForm.set(emptyCreneauForm());
    }
  }

  closeCreneauForm(): void {
    this.creneauFormClasseId.set(null);
    this.editingCreneauId.set(null);
  }

  patchCreneauForm(partial: Partial<CreneauForm>): void {
    this.creneauForm.update((form) => ({ ...form, ...partial }));
  }

  async submitCreneauForm(classeId: string): Promise<void> {
    const form = this.creneauForm();
    if (!form.matiere.trim() || !form.libelle.trim() || !form.enseignantId) {
      this.creneauErrorMessage.set('Merci de renseigner la matière, le libellé et l’enseignant.');
      return;
    }

    this.creneauSubmitting.set(true);
    this.creneauErrorMessage.set(null);
    try {
      const editingId = this.editingCreneauId();
      if (editingId) {
        await firstValueFrom(this.api.updateCreneau(editingId, form));
      } else {
        await firstValueFrom(this.api.creerCreneau({ classeId, ...form }));
      }
      this.loadCreneaux(classeId);
      this.closeCreneauForm();
    } catch (err) {
      const message = (err as { error?: { message?: string } })?.error?.message;
      this.creneauErrorMessage.set(Array.isArray(message) ? message[0] : message ?? 'Une erreur est survenue.');
    } finally {
      this.creneauSubmitting.set(false);
    }
  }

  async supprimerCreneau(classeId: string, creneauId: string): Promise<void> {
    await firstValueFrom(this.api.supprimerCreneau(creneauId));
    this.loadCreneaux(classeId);
  }
}
