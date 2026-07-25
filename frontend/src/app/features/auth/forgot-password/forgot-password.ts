import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-forgot-password',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <div class="w-full max-w-sm">
        <div class="mb-8 flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white">PVS</div>
          <span class="font-semibold text-slate-900">Présence &amp; Vie Scolaire</span>
        </div>

        <h2 class="text-2xl font-bold tracking-tight text-slate-900">Mot de passe oublié</h2>
        <p class="mt-1.5 text-sm text-slate-500">Saisissez votre email, nous vous enverrons un lien de réinitialisation.</p>

        @if (sent()) {
          <div class="mt-6 rounded-xl bg-status-present/10 px-4 py-3 text-sm text-status-present">
            Si un compte existe pour cet email, un lien de réinitialisation vient de lui être envoyé.
          </div>
        } @else {
          <form class="mt-6 space-y-4" (submit)="onSubmit($event)">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                required
                autocomplete="username"
                [value]="email()"
                (input)="email.set($any($event.target).value)"
                class="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 focus:border-brand-400 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              [disabled]="loading() || !email().trim()"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ loading() ? 'Envoi…' : 'Envoyer le lien' }}
              @if (!loading()) {
                <app-icon name="chevron-right" [size]="16" />
              }
            </button>
          </form>
        }

        <a routerLink="/login" class="mt-6 inline-flex items-center gap-2 text-sm font-medium text-slate-500 hover:text-slate-700">
          <app-icon name="arrow-left" [size]="15" />
          Retour à la connexion
        </a>
      </div>
    </div>
  `,
})
export class ForgotPassword {
  protected readonly email = signal('');
  protected readonly loading = signal(false);
  protected readonly sent = signal(false);

  constructor(private readonly auth: AuthService) {}

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    this.loading.set(true);
    try {
      await this.auth.forgotPassword(this.email().trim());
      this.sent.set(true);
    } finally {
      this.loading.set(false);
    }
  }
}
