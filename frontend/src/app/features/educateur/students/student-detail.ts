import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService, EleveDetailDto } from '../../../core/services/api.service';
import { Avatar } from '../../../shared/ui/avatar/avatar';
import { Icon } from '../../../shared/ui/icon/icon';
import { StatusBadge } from '../../../shared/ui/status-badge/status-badge';

@Component({
  selector: 'app-student-detail',
  imports: [RouterLink, Avatar, Icon, StatusBadge],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (student(); as s) {
      <a routerLink="/educateur/eleves" class="mb-5 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-700">
        <app-icon name="arrow-left" [size]="16" />
        Retour aux élèves
      </a>

      <div class="grid gap-6 lg:grid-cols-3">
        <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1">
          <div class="flex flex-col items-center text-center">
            <app-avatar [name]="s.prenom + ' ' + s.nom" [seed]="s.couleurAvatarIndex" [size]="72" />
            <h2 class="mt-4 text-lg font-bold text-slate-900">{{ s.prenom }} {{ s.nom }}</h2>
            <p class="text-sm text-slate-500">{{ s.classe.nom }} · {{ s.salle }}</p>
          </div>

          <dl class="mt-6 space-y-3 border-t border-slate-100 pt-4 text-sm">
            <div class="flex justify-between">
              <dt class="text-slate-500">Date de naissance</dt>
              <dd class="font-medium text-slate-800">{{ formatDate(s.dateNaissance) }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-slate-500">Enseignant principal</dt>
              <dd class="font-medium text-slate-800">{{ s.enseignantPrincipal ?? '—' }}</dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-slate-500">Taux de présence</dt>
              <dd class="font-medium text-status-present">{{ s.tauxPresence }}%</dd>
            </div>
          </dl>

          <div class="mt-6 border-t border-slate-100 pt-4">
            <h3 class="mb-3 text-sm font-semibold text-slate-900">Parents / tuteurs</h3>
            <ul class="space-y-3">
              @for (parent of s.parents; track parent.id) {
                <li class="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2.5">
                  <span class="text-sm font-medium text-slate-700">{{ parent.nomComplet }}</span>
                  <div class="flex gap-1.5">
                    <a
                      [href]="'mailto:' + parent.email"
                      class="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-200 hover:text-slate-700"
                    >
                      <app-icon name="mail" [size]="14" />
                    </a>
                    <span class="flex h-7 w-7 items-center justify-center rounded-lg text-slate-400">
                      <app-icon name="phone" [size]="14" />
                    </span>
                  </div>
                </li>
              } @empty {
                <li class="text-sm text-slate-400">Aucun contact renseigné.</li>
              }
            </ul>
          </div>
        </div>

        <div class="space-y-6 lg:col-span-2">
          <div class="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div class="border-b border-slate-100 px-5 py-3.5">
              <h3 class="text-sm font-semibold text-slate-900">Historique de présence</h3>
            </div>
            <table class="w-full text-left text-sm">
              <thead class="bg-slate-50 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th class="px-5 py-2.5">Date</th>
                  <th class="px-5 py-2.5">Statut</th>
                  <th class="px-5 py-2.5">Motif</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100">
                @for (record of s.historique; track record.id) {
                  <tr>
                    <td class="px-5 py-3 font-medium text-slate-700">{{ formatDate(record.date) }}</td>
                    <td class="px-5 py-3"><app-status-badge [variant]="record.statut" /></td>
                    <td class="px-5 py-3 text-slate-500">{{ record.motif ?? '—' }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="3" class="px-5 py-8 text-center text-slate-400">Aucun enregistrement.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </div>
    } @else {
      <p class="text-sm text-slate-500">Élève introuvable.</p>
    }
  `,
})
export class StudentDetail {
  private readonly route = inject(ActivatedRoute);
  private readonly api = inject(ApiService);

  protected readonly student = signal<EleveDetailDto | null>(null);

  constructor() {
    const id = this.route.snapshot.paramMap.get('id') ?? '';
    this.api.getEleve(id).subscribe((eleve) => this.student.set(eleve));
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  }
}
