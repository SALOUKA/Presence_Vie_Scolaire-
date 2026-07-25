import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { ApiService, EnfantDto } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { Avatar } from '../../shared/ui/avatar/avatar';
import { Icon } from '../../shared/ui/icon/icon';
import { StatusBadge } from '../../shared/ui/status-badge/status-badge';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, PageHeader, Avatar, Icon, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Mes enfants" [subtitle]="todayLabel()" />

    <div class="grid gap-5 sm:grid-cols-2">
      @for (child of children(); track child.id; let i = $index) {
        <a
          [routerLink]="['/app/enfant', child.id]"
          class="stagger-item group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-[transform,box-shadow] duration-200 ease-snappy hover:-translate-y-0.5 hover:shadow-md"
          [style.animation-delay.ms]="i * 40"
        >
          <div class="flex items-start justify-between">
            <div class="flex items-center gap-3">
              <app-avatar [name]="child.prenom + ' ' + child.nom" [seed]="child.couleurAvatarIndex" [size]="48" />
              <div>
                <h3 class="text-lg font-bold text-slate-900">{{ child.prenom }} {{ child.nom }}</h3>
                <p class="text-sm text-slate-500">{{ child.classeNom }} · {{ child.enseignantPrincipal }}</p>
              </div>
            </div>
            <app-status-badge [variant]="child.statutDuJour ?? 'present'" />
          </div>

          @if (child.motifDuJour) {
            <p class="mt-3 rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600">{{ child.motifDuJour }}</p>
          }

          <div class="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
            <span class="text-sm text-slate-500">Présence : {{ child.tauxPresence }}%</span>
            <span class="flex items-center gap-1 text-sm font-semibold text-brand-600 transition-all group-hover:gap-2">
              Voir le détail
              <app-icon name="chevron-right" [size]="16" />
            </span>
          </div>
        </a>
      } @empty {
        <div class="col-span-2 rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-slate-400">
          Aucun enfant rattaché à votre compte.
        </div>
      }
    </div>
  `,
})
export class Dashboard {
  private readonly api = inject(ApiService);
  private readonly auth = inject(AuthService);

  protected readonly children = toSignal(this.api.getEnfants(), { initialValue: [] as EnfantDto[] });

  protected readonly todayLabel = computed(() => {
    const label = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date());
    const firstName = this.auth.profile()?.name?.split(' ')[0] ?? '';
    return `Bonjour ${firstName} — ${label}`;
  });
}
