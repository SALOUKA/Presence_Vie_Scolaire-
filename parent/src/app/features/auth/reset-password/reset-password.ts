import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { Icon } from '../../../shared/ui/icon/icon';

@Component({
  selector: 'app-reset-password',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex min-h-screen items-center justify-center bg-slate-50 px-6 py-12">
      <div class="w-full max-w-sm">
        <div class="mb-8 flex items-center gap-3">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white">PVS</div>
          <span class="font-semibold text-slate-900">Présence &amp; Vie Scolaire</span>
        </div>

        <h2 class="text-2xl font-bold tracking-tight text-slate-900">Nouveau mot de passe</h2>

        @if (!token()) {
          <p class="mt-4 rounded-xl bg-status-absent/10 px-3.5 py-2.5 text-sm text-status-absent">
            Lien de réinitialisation invalide. Merci de refaire une demande.
          </p>
        } @else if (done()) {
          <div class="mt-6 rounded-xl bg-status-present/10 px-4 py-3 text-sm text-status-present">
            Votre mot de passe a été mis à jour, vous pouvez vous connecter.
          </div>
        } @else {
          <form class="mt-6 space-y-4" (submit)="onSubmit($event)">
            <div>
              <label class="mb-1.5 block text-sm font-medium text-slate-700">Nouveau mot de passe</label>
              <input
                type="password"
                required
                autocomplete="new-password"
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
              [disabled]="loading() || password().length < 6"
              class="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {{ loading() ? 'Enregistrement…' : 'Mettre à jour' }}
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
export class ResetPassword {
  protected readonly token = signal<string | null>(null);
  protected readonly password = signal('');
  protected readonly loading = signal(false);
  protected readonly done = signal(false);
  protected readonly errorMessage = signal<string | null>(null);

  constructor(
    private readonly route: ActivatedRoute,
    private readonly router: Router,
    private readonly auth: AuthService,
  ) {
    this.token.set(this.route.snapshot.queryParamMap.get('token'));
  }

  async onSubmit(event: Event): Promise<void> {
    event.preventDefault();
    const token = this.token();
    if (!token) return;

    this.loading.set(true);
    this.errorMessage.set(null);
    try {
      await this.auth.resetPassword(token, this.password());
      this.done.set(true);
      setTimeout(() => this.router.navigate(['/login']), 2500);
    } catch {
      this.errorMessage.set('Ce lien de réinitialisation est invalide ou a expiré.');
    } finally {
      this.loading.set(false);
    }
  }
}
