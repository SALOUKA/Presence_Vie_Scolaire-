import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-login',
  imports: [Icon, RouterLink],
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
          <h1 class="text-4xl font-bold leading-tight tracking-tight">Suivez la scolarité de vos enfants, en temps réel</h1>
          <p class="mt-4 text-brand-100">
            Présence, retards, sorties et justificatifs : toutes les informations concernant vos
            enfants, réunies dans un seul espace simple et accessible.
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

        <p class="relative text-xs text-brand-200">© 2026 Présence &amp; Vie Scolaire — Espace Parent</p>
      </div>

      <div class="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <div class="w-full max-w-sm">
          <div class="mb-8 flex items-center gap-3 lg:hidden">
            <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white">
              PVS
            </div>
            <span class="font-semibold text-slate-900">Présence &amp; Vie Scolaire</span>
          </div>

          <h2 class="text-2xl font-bold tracking-tight text-slate-900">Espace Parent</h2>
          <p class="mt-1.5 text-sm text-slate-500">Connectez-vous pour suivre vos enfants.</p>

          <div class="mt-6 inline-flex rounded-xl border border-slate-200 bg-white p-1">
            <button
              type="button"
              (click)="tab.set('credentials')"
              class="rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors"
              [class]="tab() === 'credentials' ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-50'"
            >
              Identifiants
            </button>
            <button
              type="button"
              (click)="tab.set('code')"
              class="rounded-lg px-4 py-1.5 text-sm font-semibold transition-colors"
              [class]="tab() === 'code' ? 'bg-brand-600 text-white' : 'text-slate-500 hover:bg-slate-50'"
            >
              Code d'invitation
            </button>
          </div>

          @if (tab() === 'credentials') {
            <form class="mt-6 space-y-4" (submit)="onSubmitLogin($event)">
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
          } @else {
            <form class="mt-6 space-y-4" (submit)="onSubmitCode($event)">
              <p class="text-sm text-slate-500">
                Saisissez le code d'invitation transmis par la vie scolaire de l'établissement pour
                créer votre compte et le lier à votre enfant.
              </p>
              <div>
                <label class="mb-1.5 block text-sm font-medium text-slate-700">Code d'invitation</label>
                <div class="relative">
                  <app-icon name="key" [size]="16" class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    [value]="code()"
                    (input)="code.set($any($event.target).value)"
                    placeholder="COLLEGE-DEMO-XXXX"
                    class="w-full rounded-xl border border-slate-200 py-2.5 pl-9 pr-3.5 text-sm text-slate-700 focus:border-brand-400 focus:outline-none"
                  />
                </div>
              </div>
              <div>
                <label class="mb-1.5 block text-sm font-medium text-slate-700">Nom complet</label>
                <input
                  type="text"
                  [value]="nomComplet()"
                  (input)="nomComplet.set($any($event.target).value)"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 focus:border-brand-400 focus:outline-none"
                />
              </div>
              <div>
                <label class="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
                <input
                  type="email"
                  [value]="email()"
                  (input)="email.set($any($event.target).value)"
                  class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 focus:border-brand-400 focus:outline-none"
                />
              </div>
              <div>
                <label class="mb-1.5 block text-sm font-medium text-slate-700">Mot de passe</label>
                <input
                  type="password"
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
                {{ loading() ? 'Création…' : 'Créer mon compte' }}
                @if (!loading()) {
                  <app-icon name="chevron-right" [size]="16" />
                }
              </button>
            </form>
          }

          <p class="mt-6 text-center text-xs text-slate-400">
            Compte de démonstration : sophie.girard&#64;famille-mail.fr — mot de passe : demodemo
          </p>
        </div>
      </div>
    </div>
  `,
})
export class Login {
  protected readonly tab = signal<'credentials' | 'code'>('credentials');
  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly code = signal('');
  protected readonly nomComplet = signal('');
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  protected readonly features = [
    'Statut du jour de chaque enfant en un coup d’œil',
    'Notifications immédiates en cas d’absence ou de retard',
    'Demande de sortie et justification d’absence en ligne',
  ];

  constructor(
    private readonly auth: AuthService,
    private readonly router: Router,
  ) {}

  async onSubmitLogin(event: Event): Promise<void> {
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

  async onSubmitCode(event: Event): Promise<void> {
    event.preventDefault();
    this.errorMessage.set(null);
    this.loading.set(true);
    try {
      await this.auth.registerWithCode(this.code(), this.nomComplet(), this.email(), this.password());
      await this.router.navigate(['/app']);
    } catch (e: any) {
      this.errorMessage.set(e?.error?.message ?? "La création du compte a échoué.");
    } finally {
      this.loading.set(false);
    }
  }
}
