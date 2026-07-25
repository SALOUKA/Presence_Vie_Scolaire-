import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { ApiService, EnfantDto } from '../../core/services/api.service';
import { AuthService } from '../../core/services/auth.service';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { Avatar } from '../../shared/ui/avatar/avatar';
import { Icon } from '../../shared/ui/icon/icon';

@Component({
  selector: 'app-profile',
  imports: [RouterLink, PageHeader, Avatar, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Mon profil" subtitle="Informations de contact et enfants rattachés" />

    @if (savedMessage()) {
      <div class="mb-5 flex items-center gap-2 rounded-xl bg-status-present/10 px-4 py-3 text-sm font-medium text-status-present">
        <app-icon name="check" [size]="16" />
        Modifications enregistrées.
      </div>
    }

    <div class="grid gap-6 lg:grid-cols-3">
      <div class="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
        <div class="mb-5 flex items-center gap-4">
          <app-avatar [name]="auth.profile()?.name ?? ''" [size]="64" />
          <div>
            <p class="text-lg font-bold text-slate-900">{{ auth.profile()?.name }}</p>
            <p class="text-sm text-slate-500">Parent / tuteur légal</p>
          </div>
        </div>

        <div class="space-y-4">
          <div>
            <label class="mb-1.5 block text-sm font-medium text-slate-700">Nom complet</label>
            <input
              type="text"
              [value]="auth.profile()?.name"
              class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
            />
          </div>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                [value]="auth.profile()?.email"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Téléphone</label>
              <input
                type="tel"
                [value]="auth.profile()?.phone"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-brand-400 focus:outline-none"
              />
            </div>
          </div>
        </div>

        <div class="mt-6 flex justify-end">
          <button
            type="button"
            (click)="save()"
            class="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
          >
            Enregistrer
          </button>
        </div>

        <div class="mt-8 border-t border-slate-100 pt-6">
          <h3 class="mb-4 text-sm font-semibold text-slate-900">Mot de passe</h3>
          <div class="grid grid-cols-2 gap-4">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Nouveau mot de passe</label>
              <div class="relative">
                <app-icon name="lock" [size]="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  placeholder="••••••••"
                  class="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm focus:border-brand-400 focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Confirmation</label>
              <div class="relative">
                <app-icon name="lock" [size]="15" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="password"
                  placeholder="••••••••"
                  class="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm focus:border-brand-400 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="space-y-6 lg:col-span-1">
        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 class="mb-4 text-sm font-semibold text-slate-900">Enfants rattachés</h3>
          <ul class="space-y-3">
            @for (child of children(); track child.id) {
              <li>
                <a
                  [routerLink]="['/app/enfant', child.id]"
                  class="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-2.5 transition-colors hover:bg-brand-50"
                >
                  <app-avatar [name]="child.prenom + ' ' + child.nom" [seed]="child.couleurAvatarIndex" [size]="34" />
                  <div class="min-w-0 flex-1">
                    <p class="truncate text-sm font-semibold text-slate-800">{{ child.prenom }} {{ child.nom }}</p>
                    <p class="text-xs text-slate-500">{{ child.classeNom }}</p>
                  </div>
                  <app-icon name="chevron-right" [size]="15" class="text-slate-400" />
                </a>
              </li>
            }
          </ul>
        </div>

        <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 class="mb-2 flex items-center gap-2 text-sm font-semibold text-slate-900">
            <app-icon name="shield" [size]="16" class="text-brand-600" />
            Confidentialité
          </h3>
          <p class="text-xs leading-relaxed text-slate-500">
            Conformément au RGPD, vous pouvez à tout moment consulter, corriger ou demander la
            suppression des données concernant vos enfants auprès de l'établissement.
          </p>
        </div>
      </div>
    </div>
  `,
})
export class Profile {
  private readonly api = inject(ApiService);
  protected readonly auth = inject(AuthService);
  protected readonly children = toSignal(this.api.getEnfants(), { initialValue: [] as EnfantDto[] });
  protected readonly savedMessage = signal(false);

  save(): void {
    this.savedMessage.set(true);
    setTimeout(() => this.savedMessage.set(false), 2500);
  }
}
