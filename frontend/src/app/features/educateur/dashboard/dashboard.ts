import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiService } from '../../../core/services/api.service';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { StatCard } from '../../../shared/ui/stat-card/stat-card';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Icon } from '../../../shared/ui/icon/icon';
import { AttendanceStatus } from '../../../core/models';

@Component({
  selector: 'app-dashboard',
  imports: [PageHeader, StatCard, StatusBadge, Avatar, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Tableau de bord" [subtitle]="todayLabel()" />

    <div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <app-stat-card icon="students" label="Élèves attendus" [value]="resume()?.totalEleves ?? 0" tint="bg-brand-50 text-brand-600" />
      <app-stat-card icon="x" label="Absences non justifiées" [value]="resume()?.absentsNonJustifies ?? 0" tint="bg-status-absent/10 text-status-absent" />
      <app-stat-card icon="clock" label="Retards du jour" [value]="resume()?.retards ?? 0" tint="bg-status-late/10 text-status-late" />
      <app-stat-card icon="check" label="Taux de présence" [value]="(resume()?.tauxPresence ?? 0) + '%'" tint="bg-status-present/10 text-status-present" />
    </div>

    <div class="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div class="flex flex-col gap-3 border-b border-slate-100 p-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 class="text-sm font-semibold text-slate-900">Évènements du jour</h2>
        <div class="flex flex-wrap items-center gap-2">
          <div class="relative">
            <app-icon name="search" [size]="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="Rechercher un élève…"
              [value]="search()"
              (input)="search.set($any($event.target).value)"
              class="rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-sm focus:border-brand-400 focus:outline-none"
            />
          </div>
          <select
            [value]="classFilter()"
            (change)="classFilter.set($any($event.target).value)"
            class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-600 focus:border-brand-400 focus:outline-none"
          >
            <option value="all">Toutes les classes</option>
            @for (c of classes(); track c.id) {
              <option [value]="c.id">{{ c.nom }}</option>
            }
          </select>
          <select
            [value]="statusFilter()"
            (change)="statusFilter.set($any($event.target).value)"
            class="rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm text-slate-600 focus:border-brand-400 focus:outline-none"
          >
            <option value="all">Tous statuts</option>
            <option value="absent">Absent</option>
            <option value="retard">Retard</option>
            <option value="sortie">Sortie</option>
            <option value="present">Présent</option>
          </select>
        </div>
      </div>

      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-5 py-3">Élève</th>
            <th class="px-5 py-3">Classe</th>
            <th class="px-5 py-3">Statut</th>
            <th class="px-5 py-3">Motif</th>
            <th class="px-5 py-3">Saisi par</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (row of filteredRows(); track row.id; let i = $index) {
            <tr class="stagger-item transition-colors duration-150 hover:bg-slate-50" [style.animation-delay.ms]="(i < 8 ? i : 8) * 25">
              <td class="px-5 py-3">
                <div class="flex items-center gap-2.5">
                  <app-avatar [name]="row.studentName" [seed]="row.seed" [size]="30" />
                  <span class="font-medium text-slate-800">{{ row.studentName }}</span>
                </div>
              </td>
              <td class="px-5 py-3 text-slate-600">{{ row.className }}</td>
              <td class="px-5 py-3"><app-status-badge [variant]="row.status" /></td>
              <td class="px-5 py-3 text-slate-500">{{ row.motif ?? '—' }}</td>
              <td class="px-5 py-3 text-slate-500">{{ row.recordedBy }}</td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="px-5 py-10 text-center text-slate-400">Aucun évènement ne correspond à ces filtres.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class Dashboard {
  private readonly api = inject(ApiService);

  protected readonly search = signal('');
  protected readonly classFilter = signal<string>('all');
  protected readonly statusFilter = signal<'all' | AttendanceStatus>('all');

  protected readonly classes = toSignal(this.api.getClasses(), { initialValue: [] });
  protected readonly resume = toSignal(this.api.getPresencesResume());
  private readonly presences = toSignal(this.api.getPresences(), { initialValue: [] });

  protected readonly todayLabel = computed(() =>
    new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date()),
  );

  protected readonly filteredRows = computed(() => {
    const search = this.search().trim().toLowerCase();
    const classFilter = this.classFilter();
    const statusFilter = this.statusFilter();

    return this.presences()
      .filter((p) => (classFilter === 'all' ? true : p.classe.id === classFilter))
      .filter((p) => (statusFilter === 'all' ? true : p.statut === statusFilter))
      .map((p) => ({
        id: p.id,
        studentName: `${p.eleve.prenom} ${p.eleve.nom}`,
        seed: p.eleve.couleurAvatarIndex,
        className: p.classe.nom,
        status: p.statut,
        motif: p.motif ?? undefined,
        recordedBy: p.saisiPar,
      }))
      .filter((row) => (search ? row.studentName.toLowerCase().includes(search) : true));
  });
}
