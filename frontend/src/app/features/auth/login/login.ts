import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { Icon } from '../../../shared/ui/icon/icon';
import { Role } from '../../../core/models';

@Component({
  selector: 'app-login',
  imports: [Icon, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen bg-slate-50">
      <!-- Brand panel -->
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
          <h1 class="text-4xl font-bold leading-tight tracking-tight">
            L'espace numérique de votre établissement
          </h1>
          <p class="mt-4 text-brand-100">
            Appel en classe, validation des justificatifs et suivi des sorties, réunis dans une
            seule interface pensée pour les équipes pédagogiques et la vie scolaire.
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

        <p class="relative text-xs text-brand-200">© 2026 Présence &amp; Vie Scolaire — Espace École</p>
      </div>

      <!-- Login panel -->
      <div class="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <div class="w-full max-w-sm">
          <div class="mb-8 flex items-center gap-3 lg:hidden">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white">
              PVS
            </div>
            <span class="font-semibold text-slate-900">Présence &amp; Vie Scolaire</span>
          </div>

          <h2 class="text-2xl font-bold tracking-tight text-slate-900">Espace École</h2>
          <p class="mt-1.5 text-sm text-slate-500">Connectez-vous à votre espace.</p>

          <div class="mt-6 space-y-3">
            <button
              type="button"
              (click)="fillDemo('enseignant')"
              class="flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors"
              [class.border-brand-500]="selectedRole() === 'enseignant'"
              [class.bg-brand-50]="selectedRole() === 'enseignant'"
              [class.border-slate-200]="selectedRole() !== 'enseignant'"
            >
              <span
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                [class.bg-brand-600]="selectedRole() === 'enseignant'"
                [class.text-white]="selectedRole() === 'enseignant'"
                [class.bg-slate-100]="selectedRole() !== 'enseignant'"
                [class.text-slate-500]="selectedRole() !== 'enseignant'"
              >
                <app-icon name="classes" [size]="20" />
              </span>
              <span>
                <span class="block text-sm font-semibold text-slate-900">Enseignant</span>
                <span class="mt-0.5 block text-xs text-slate-500">Appel de classe, mode hors-ligne, historique</span>
              </span>
            </button>

            <button
              type="button"
              (click)="fillDemo('educateur')"
              class="flex w-full items-start gap-3 rounded-2xl border p-4 text-left transition-colors"
              [class.border-brand-500]="selectedRole() === 'educateur'"
              [class.bg-brand-50]="selectedRole() === 'educateur'"
              [class.border-slate-200]="selectedRole() !== 'educateur'"
            >
              <span
                class="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
                [class.bg-brand-600]="selectedRole() === 'educateur'"
                [class.text-white]="selectedRole() === 'educateur'"
                [class.bg-slate-100]="selectedRole() !== 'educateur'"
                [class.text-slate-500]="selectedRole() !== 'educateur'"
              >
                <app-icon name="shield" [size]="20" />
              </span>
              <span>
                <span class="block text-sm font-semibold text-slate-900">Vie scolaire — Éducateur</span>
                <span class="mt-0.5 block text-xs text-slate-500">Justificatifs, sorties, élèves, rapports</span>
              </span>
            </button>
          </div>

          <form class="mt-6 space-y-4" (submit)="onSubmit($event)">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Identifiant</label>
              <input
                type="email"
                autocomplete="username"
                [value]="email()"
                (input)="email.set($any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 focus:border-brand-400 focus:outline-none"
              />
            </div>
            <div>
              <div class="mb-1.5 flex items-center justify-between">
                <label class="block text-sm font-medium text-slate-700">Mot de passe</label>
                <a routerLink="/mot-de-passe-oublie" class="text-xs font-medium text-brand-600 hover:text-brand-700">Mot de passe oublié ?</a>
              </div>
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
            Compte de démonstration — mot de passe : demodemo
          </p>
        </div>
      </div>
    </div>
  `,
})
export class Login {
  protected readonly selectedRole = signal<Role | null>(null);
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly features = [
    'Appel de classe utilisable hors connexion',
    'Synchronisation automatique dès le retour du réseau',
    'Validation centralisée des motifs et justificatifs',
  ];

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  fillDemo(role: Role): void {
    this.selectedRole.set(role);
    this.email.set(role === 'enseignant' ? 's.dubois@college-demo.fr' : 'k.ferreira@college-demo.fr');
    this.password.set('demodemo');
  }

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set(null);
    this.loading.set(true);
    try {
      const user = await this.auth.login(this.email(), this.password());
      await this.router.navigate([user.role === 'enseignant' ? '/enseignant' : '/educateur']);
    } catch {
      this.errorMessage.set('Identifiant ou mot de passe incorrect.');
    } finally {
      this.loading.set(false);
    }
  }
}
