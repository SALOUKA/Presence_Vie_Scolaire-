import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiService, HistoriqueClasseDto } from '../../../core/services/api.service';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-class-history',
  imports: [PageHeader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Historique de mes classes" subtitle="Appels des jours précédents pour vos classes" />

    <div class="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <table class="w-full text-left text-sm">
        <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
          <tr>
            <th class="px-5 py-3">Date</th>
            <th class="px-5 py-3">Classe</th>
            <th class="px-5 py-3">Présents</th>
            <th class="px-5 py-3">Absents</th>
            <th class="px-5 py-3">Retards</th>
            <th class="px-5 py-3">Sorties</th>
            <th class="px-5 py-3">Taux de présence</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          @for (row of rows(); track row.date + row.classeId) {
            <tr class="hover:bg-slate-50">
              <td class="whitespace-nowrap px-5 py-3.5 font-medium text-slate-800">{{ formatDate(row.date) }}</td>
              <td class="px-5 py-3.5 text-slate-600">{{ row.classeNom }}</td>
              <td class="px-5 py-3.5 text-status-present">{{ row.present }}</td>
              <td class="px-5 py-3.5 text-status-absent">{{ row.absent }}</td>
              <td class="px-5 py-3.5 text-status-late">{{ row.retard }}</td>
              <td class="px-5 py-3.5 text-status-exit">{{ row.sortie }}</td>
              <td class="px-5 py-3.5">
                <div class="flex items-center gap-2">
                  <div class="h-1.5 w-24 overflow-hidden rounded-full bg-slate-100">
                    <div class="h-full rounded-full bg-status-present" [style.width.%]="rate(row)"></div>
                  </div>
                  <span class="text-xs font-semibold text-slate-500">{{ rate(row) }}%</span>
                </div>
              </td>
            </tr>
          } @empty {
            <tr>
              <td colspan="7" class="px-5 py-10 text-center text-slate-400">
                <app-icon name="clock" [size]="28" class="mx-auto mb-2 opacity-50" />
                Aucun historique disponible pour le moment.
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class ClassHistory {
  private readonly api = inject(ApiService);

  protected readonly rows = toSignal(this.api.getMonHistorique(), { initialValue: [] as HistoriqueClasseDto[] });

  protected rate(row: HistoriqueClasseDto): number {
    return row.total ? Math.round((row.present / row.total) * 100) : 0;
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' }).format(new Date(iso));
  }
}
