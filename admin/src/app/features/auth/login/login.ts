import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-login',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen bg-slate-50">
      <div class="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-brand-900 p-12 text-white lg:flex">
        <div class="absolute -right-24 -top-24 h-96 w-96 rounded-full bg-white/5"></div>
        <div class="absolute -bottom-32 -left-10 h-80 w-80 rounded-full bg-white/5"></div>

        <div class="relative flex items-center gap-3">
          <div class="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-sm font-bold backdrop-blur">
            PVS
          </div>
          <span class="font-semibold tracking-tight">Présence &amp; Vie Scolaire</span>
        </div>

        <div class="relative max-w-md">
          <h1 class="text-4xl font-bold leading-tight tracking-tight">Administration de la plateforme</h1>
          <p class="mt-4 text-brand-100">
            Créez et gérez les établissements qui utilisent Présence &amp; Vie Scolaire, et
            provisionnez leur premier compte responsable.
          </p>

          <ul class="mt-8 space-y-4">
            @for (feature of features; track feature) {
              <li class="flex items-start gap-3">
                <span class="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15">
                  <app-icon name="check" [size]="14" />
                </span>
                <span class="text-sm text-brand-50">{{ feature }}</span>
              </li>
            }
          </ul>
        </div>

        <p class="relative text-xs text-brand-200">© 2026 Présence &amp; Vie Scolaire — Administration</p>
      </div>

      <div class="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <div class="w-full max-w-sm">
          <div class="mb-8 flex items-center gap-3 lg:hidden">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white">
              PVS
            </div>
            <span class="font-semibold text-slate-900">Présence &amp; Vie Scolaire</span>
          </div>

          <h2 class="text-2xl font-bold tracking-tight text-slate-900">Administration</h2>
          <p class="mt-1.5 text-sm text-slate-500">Réservé aux comptes super-administrateurs.</p>

          <form class="mt-6 space-y-4" (submit)="onSubmit($event)">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                autocomplete="username"
                [value]="email()"
                (input)="email.set($any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 focus:border-brand-400 focus:outline-none"
              />
            </div>
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Mot de passe</label>
              <input
                type="password"
                autocomplete="current-password"
                [value]="password()"
                (input)="password.set($any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 focus:border-brand-400 focus:outline-none"
              />
            </div>

            @if (errorMessage()) {
              <p class="rounded-xl bg-status-absent/10 px-3.5 py-2.5 text-sm text-status-absent">{{ errorMessage() }}</p>
            }

            <button
              type="submit"
              [disabled]="loading()"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ loading() ? 'Connexion…' : 'Se connecter' }}
              @if (!loading()) {
                <app-icon name="chevron-right" [size]="16" />
              }
            </button>
          </form>

          <p class="mt-6 text-center text-xs text-slate-400">
            Compte de démonstration : superadmin&#64;presence-vie-scolaire.fr — mot de passe : demodemo
          </p>
        </div>
      </div>
    </div>
  `,
})
export class Login {
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly features = [
    'Créer une nouvelle école (établissement, année scolaire, niveaux)',
    'Provisionner le premier compte responsable de chaque école',
    'Vue d’ensemble de toutes les écoles de la plateforme',
  ];

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set(null);
    this.loading.set(true);
    try {
      await this.auth.login(this.email(), this.password());
      await this.router.navigate(['/app']);
    } catch {
      this.errorMessage.set('Identifiant ou mot de passe incorrect.');
    } finally {
      this.loading.set(false);
    }
  }
}
