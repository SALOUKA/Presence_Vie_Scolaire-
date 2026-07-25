import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ConnectivityService } from '../../core/offline/connectivity.service';
import { SyncService } from '../../core/offline/sync.service';
import { Icon, IconName } from '../../shared/ui/icon/icon';
import { Avatar } from '../../shared/ui/avatar/avatar';

interface NavItem {
  label: string;
  path: string;
  icon: IconName;
  exact?: boolean;
}

const ENSEIGNANT_NAV: NavItem[] = [
  { label: 'Mes classes', path: '/enseignant', icon: 'classes', exact: true },
  { label: 'Historique', path: '/enseignant/historique', icon: 'clock' },
];

const EDUCATEUR_NAV: NavItem[] = [
  { label: 'Tableau de bord', path: '/educateur', icon: 'dashboard', exact: true },
  { label: 'Élèves', path: '/educateur/eleves', icon: 'students' },
  { label: 'Classes', path: '/educateur/classes', icon: 'classes' },
  { label: 'Comptes parents', path: '/educateur/comptes-parents', icon: 'parents' },
  { label: 'Comptes enseignants', path: '/educateur/comptes-enseignants', icon: 'shield' },
  { label: 'Justificatifs', path: '/educateur/justificatifs', icon: 'justifications' },
  { label: 'Autorisations de sortie', path: '/educateur/autorisations-sortie', icon: 'exit' },
  { label: 'Rapports', path: '/educateur/rapports', icon: 'reports' },
  { label: 'Paramètres', path: '/educateur/parametres', icon: 'settings' },
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Avatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex h-screen overflow-hidden bg-slate-50">
      <!-- Sidebar -->
      <aside
        class="fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0"
        [class.-translate-x-full]="!mobileOpen()"
      >
        <div class="flex items-center gap-3 px-6 py-6">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white">
            PVS
          </div>
          <div class="leading-tight">
            <p class="text-sm font-bold text-slate-900">Présence &amp; Vie Scolaire</p>
            <p class="text-xs text-slate-500">Espace École</p>
          </div>
        </div>

        <nav class="flex-1 space-y-1 overflow-y-auto px-4 py-2">
          @for (item of navItems(); track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-brand-50 text-brand-700"
              [routerLinkActiveOptions]="{ exact: !!item.exact }"
              class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
              (click)="mobileOpen.set(false)"
            >
              <app-icon [name]="item.icon" [size]="19" />
              {{ item.label }}
            </a>
          }
        </nav>

        <div class="border-t border-slate-100 p-4">
          <div class="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <app-avatar [name]="user()?.name ?? ''" [size]="38" />
            <div class="min-w-0 flex-1 leading-tight">
              <p class="truncate text-sm font-semibold text-slate-900">{{ user()?.name }}</p>
              <p class="truncate text-xs text-slate-500">{{ user()?.title }}</p>
            </div>
            <button
              type="button"
              (click)="logout()"
              title="Se déconnecter"
              class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-slate-200 hover:text-slate-700"
            >
              <app-icon name="logout" [size]="17" />
            </button>
          </div>
        </div>
      </aside>

      @if (mobileOpen()) {
        <div class="fixed inset-0 z-20 bg-slate-900/30 lg:hidden" (click)="mobileOpen.set(false)"></div>
      }

      <!-- Main -->
      <div class="flex min-w-0 flex-1 flex-col">
        <header class="flex items-center gap-4 border-b border-slate-200 bg-white px-4 py-3 sm:px-8">
          <button
            type="button"
            class="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 lg:hidden"
            (click)="mobileOpen.set(true)"
          >
            <app-icon name="menu" />
          </button>
          <div class="flex-1"></div>
          @if (!connectivity.isOnline()) {
            <span class="hidden items-center gap-1.5 rounded-full bg-status-late/10 px-3 py-1.5 text-xs font-semibold text-status-late sm:flex">
              <app-icon name="wifi-off" [size]="14" /> Hors ligne
            </span>
          } @else if (sync.pendingCount() > 0) {
            <span class="hidden items-center gap-1.5 rounded-full bg-status-pending/10 px-3 py-1.5 text-xs font-semibold text-status-pending sm:flex">
              <app-icon name="wifi" [size]="14" /> {{ sync.pendingCount() }} en attente
            </span>
          }
          <button
            type="button"
            class="relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <app-icon name="bell" [size]="19" />
            <span class="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-status-absent"></span>
          </button>
          <div class="hidden items-center gap-2.5 sm:flex">
            <app-avatar [name]="user()?.name ?? ''" [size]="32" />
            <div class="leading-tight">
              <p class="text-sm font-semibold text-slate-900">{{ user()?.name }}</p>
              <p class="text-xs text-slate-500">{{ roleLabel() }}</p>
            </div>
          </div>
        </header>

        <main class="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
})
export class Shell {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly connectivity = inject(ConnectivityService);
  protected readonly sync = inject(SyncService);

  protected readonly mobileOpen = signal(false);
  protected readonly user = this.auth.currentUser;

  protected readonly navItems = computed(() =>
    this.user()?.role === 'enseignant' ? ENSEIGNANT_NAV : EDUCATEUR_NAV,
  );

  protected readonly roleLabel = computed(() =>
    this.user()?.role === 'enseignant' ? 'Enseignant' : 'Vie scolaire',
  );

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
