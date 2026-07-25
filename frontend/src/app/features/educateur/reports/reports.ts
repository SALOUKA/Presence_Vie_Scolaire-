import { ChangeDetectionStrategy, Component, afterNextRender, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../../core/services/api.service';
import { PageHeader } from '../../../shared/ui/page-header/page-header';
import { StatCard } from '../../../shared/ui/stat-card/stat-card';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-reports',
  imports: [PageHeader, StatCard, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Rapports et statistiques" subtitle="Assiduité de l'établissement sur les 7 derniers jours">
      <button
        type="button"
        [disabled]="exportingPdf()"
        (click)="exportPdf()"
        class="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <app-icon name="download" [size]="16" />
        {{ exportingPdf() ? 'Génération…' : 'Exporter (PDF)' }}
      </button>
      <button
        type="button"
        [disabled]="exportingExcel()"
        (click)="exportExcel()"
        class="flex items-center gap-2 rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <app-icon name="download" [size]="16" />
        {{ exportingExcel() ? 'Génération…' : 'Exporter (Excel)' }}
      </button>
    </app-page-header>

    <div class="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <app-stat-card icon="check" label="Taux de présence" [value]="(rapport()?.tauxPresenceGlobal ?? 0) + '%'" tint="bg-status-present/10 text-status-present" />
      <app-stat-card icon="x" label="Absences (période)" [value]="rapport()?.totalAbsences ?? 0" tint="bg-status-absent/10 text-status-absent" />
      <app-stat-card icon="clock" label="Retards (période)" [value]="rapport()?.totalRetards ?? 0" tint="bg-status-late/10 text-status-late" />
      <app-stat-card icon="exit" label="Sorties autorisées" [value]="rapport()?.totalSorties ?? 0" tint="bg-status-exit/10 text-status-exit" />
    </div>

    <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <h2 class="mb-5 text-sm font-semibold text-slate-900">Taux de présence par classe</h2>
      <div class="space-y-4">
        @for (row of rapport()?.parClasse ?? []; track row.classeId; let i = $index) {
          <div class="stagger-item" [style.animation-delay.ms]="(i < 8 ? i : 8) * 40">
            <div class="mb-1.5 flex items-center justify-between text-sm">
              <span class="font-medium text-slate-700">{{ row.classeNom }}</span>
              <span class="font-semibold text-slate-500">{{ row.taux }}%</span>
            </div>
            <div class="h-2.5 overflow-hidden rounded-full bg-slate-100">
              <div
                class="h-full rounded-full bg-brand-500 transition-[width] duration-700 ease-snappy"
                [style.width.%]="revealed() ? row.taux : 0"
              ></div>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class Reports {
  private readonly api = inject(ApiService);

  protected readonly revealed = signal(false);
  protected readonly rapport = toSignal(this.api.getRapport(7));
  protected readonly exportingPdf = signal(false);
  protected readonly exportingExcel = signal(false);

  constructor() {
    afterNextRender(() => {
      requestAnimationFrame(() => this.revealed.set(true));
    });
  }

  private downloadBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  async exportPdf(): Promise<void> {
    this.exportingPdf.set(true);
    try {
      const blob = await firstValueFrom(this.api.exportRapportPdf(7));
      this.downloadBlob(blob, 'rapport-presence-7j.pdf');
    } finally {
      this.exportingPdf.set(false);
    }
  }

  async exportExcel(): Promise<void> {
    this.exportingExcel.set(true);
    try {
      const blob = await firstValueFrom(this.api.exportRapportExcel(7));
      this.downloadBlob(blob, 'rapport-presence-7j.xlsx');
    } finally {
      this.exportingExcel.set(false);
    }
  }
}
