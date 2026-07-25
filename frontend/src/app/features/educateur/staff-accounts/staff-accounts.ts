import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService, UtilisateurStaffDto } from '../../../core/services/api.service';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Icon } from '../../../shared/ui/icon/icon';

const ROLE_LABELS: Record<UtilisateurStaffDto['role'], string> = {
  admin: 'Administrateur',
  vie_scolaire: 'Vie scolaire',
  enseignant: 'Enseignant',
};

@Component({
  selector: 'app-staff-accounts',
  imports: [PageHeader, Avatar, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Comptes enseignants & vie scolaire" subtitle="Créer et gérer les accès du personnel de l'établissement">
      <button
        type="button"
        (click)="showStaffForm.set(!showStaffForm())"
        class="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
      >
        <app-icon name="plus" [size]="16" />
        Créer un compte enseignant
      </button>
    </app-page-header>

    @if (showStaffForm()) {
      <div class="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div class="grid gap-3 sm:grid-cols-2">
          <input
            type="text"
            placeholder="Nom complet"
            [value]="staffNom()"
            (input)="staffNom.set($any($event.target).value)"
            class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
          />
          <input
            type="email"
            placeholder="Email"
            [value]="staffEmail()"
            (input)="staffEmail.set($any($event.target).value)"
            class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
          />
          <select
            [value]="staffRole()"
            (change)="staffRole.set($any($event.target).value)"
            class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
          >
            <option value="enseignant">Enseignant</option>
            <option value="vie_scolaire">Vie scolaire</option>
          </select>
          <input
            type="password"
            placeholder="Mot de passe provisoire"
            [value]="staffPassword()"
            (input)="staffPassword.set($any($event.target).value)"
            class="rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
          />
        </div>
        @if (staffError()) {
          <p class="mt-2.5 text-sm text-status-absent">{{ staffError() }}</p>
        }
        <div class="mt-3 flex justify-end">
          <button
            type="button"
            (click)="creerStaff()"
            [disabled]="staffSubmitting()"
            class="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {{ staffSubmitting() ? 'Création…' : 'Créer le compte' }}
          </button>
        </div>
      </div>
    }

    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-5 py-3">Utilisateur</th>
            <th class="px-5 py-3">Rôle</th>
            <th class="px-5 py-3">Statut</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (staff of staffList(); track staff.id) {
            <tr class="hover:bg-slate-50">
              <td class="px-5 py-3">
                <div class="flex items-center gap-2.5">
                  <app-avatar [name]="staff.nomComplet" [seed]="staff.nomComplet.length" [size]="30" />
                  <div>
                    <p class="font-medium text-slate-800">{{ staff.nomComplet }}</p>
                    <p class="text-xs text-slate-500">{{ staff.email }}</p>
                  </div>
                </div>
              </td>
              <td class="px-5 py-3 text-slate-600">{{ roleLabel(staff.role) }}</td>
              <td class="px-5 py-3">
                @if (staff.role === 'admin') {
                  <span class="inline-flex items-center gap-1.5 rounded-full bg-status-present/10 px-2.5 py-1 text-xs font-semibold text-status-present">
                    <span class="h-1.5 w-1.5 rounded-full bg-status-present"></span>
                    Actif
                  </span>
                } @else {
                  <button
                    type="button"
                    (click)="toggleStaffActif(staff)"
                    class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold transition-colors"
                    [class]="staff.actif ? 'bg-status-present/10 text-status-present hover:bg-status-absent/10 hover:text-status-absent' : 'bg-status-pending/10 text-status-pending hover:bg-status-present/10 hover:text-status-present'"
                  >
                    <span class="h-1.5 w-1.5 rounded-full" [class]="staff.actif ? 'bg-status-present' : 'bg-status-pending'"></span>
                    {{ staff.actif ? 'Actif' : 'Inactif' }}
                  </button>
                }
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="3" class="px-5 py-10 text-center text-slate-400">Aucun compte pour le moment.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class StaffAccounts {
  private readonly api = inject(ApiService);

  protected readonly staffList = signal<UtilisateurStaffDto[]>([]);

  protected readonly showStaffForm = signal(false);
  protected readonly staffNom = signal('');
  protected readonly staffEmail = signal('');
  protected readonly staffRole = signal<'enseignant' | 'vie_scolaire'>('enseignant');
  protected readonly staffPassword = signal('');
  protected readonly staffSubmitting = signal(false);
  protected readonly staffError = signal<string | null>(null);

  constructor() {
    this.reloadStaff();
  }

  private reloadStaff(): void {
    this.api.getUtilisateursStaff().subscribe((rows) => this.staffList.set(rows));
  }

  protected roleLabel(role: UtilisateurStaffDto['role']): string {
    return ROLE_LABELS[role];
  }

  async creerStaff(): Promise<void> {
    if (!this.staffNom().trim() || !this.staffEmail().trim() || this.staffPassword().length < 6) {
      this.staffError.set('Nom, email et mot de passe (6 caractères min.) sont requis.');
      return;
    }
    this.staffSubmitting.set(true);
    this.staffError.set(null);
    try {
      await firstValueFrom(
        this.api.creerUtilisateurStaff({
          nomComplet: this.staffNom().trim(),
          email: this.staffEmail().trim(),
          role: this.staffRole(),
          password: this.staffPassword(),
        }),
      );
      this.staffNom.set('');
      this.staffEmail.set('');
      this.staffPassword.set('');
      this.showStaffForm.set(false);
      this.reloadStaff();
    } catch (err) {
      const message = (err as { error?: { message?: string } })?.error?.message;
      this.staffError.set(Array.isArray(message) ? message[0] : message ?? 'Une erreur est survenue.');
    } finally {
      this.staffSubmitting.set(false);
    }
  }

  async toggleStaffActif(staff: UtilisateurStaffDto): Promise<void> {
    await firstValueFrom(this.api.updateUtilisateurStaff(staff.id, !staff.actif));
    this.reloadStaff();
  }
}
