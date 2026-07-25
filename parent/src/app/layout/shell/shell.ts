import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ApiService, NotificationDto } from '../../core/services/api.service';
import { Icon, IconName } from '../../shared/ui/icon/icon';
import { Avatar } from '../../shared/ui/avatar/avatar';

interface NavItem {
  label: string;
  path: string;
  icon: IconName;
  exact?: boolean;
}

const NAV: NavItem[] = [
  { label: 'Tableau de bord', path: '/app', icon: 'dashboard', exact: true },
  { label: 'Autorisations de sortie', path: '/app/autorisations-sortie', icon: 'exit' },
  { label: 'Notifications', path: '/app/notifications', icon: 'bell' },
  { label: 'Profil', path: '/app/profil', icon: 'user' },
];

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Avatar],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex h-screen overflow-hidden bg-slate-50">
      <aside
        class="fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-snappy lg:static lg:translate-x-0"
        [class.-translate-x-full]="!mobileOpen()"
      >
        <div class="flex items-center gap-3 px-6 py-6">
          <div class="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-600 text-sm font-bold text-white">
            PVS
          </div>
          <div class="leading-tight">
            <p class="text-sm font-bold text-slate-900">Présence &amp; Vie Scolaire</p>
            <p class="text-xs text-slate-500">Espace Parent</p>
          </div>
        </div>

        <nav class="flex-1 space-y-1 overflow-y-auto px-4 py-2">
          @for (item of nav; track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="bg-brand-50 text-brand-700"
              [routerLinkActiveOptions]="{ exact: !!item.exact }"
              class="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-slate-100"
              (click)="mobileOpen.set(false)"
            >
              <app-icon [name]="item.icon" [size]="19" />
              <span class="flex-1">{{ item.label }}</span>
              @if (item.icon === 'bell' && unreadCount() > 0) {
                <span class="flex h-5 min-w-5 items-center justify-center rounded-full bg-status-absent px-1 text-[11px] font-bold text-white">
                  {{ unreadCount() }}
                </span>
              }
            </a>
          }
        </nav>

        <div class="border-t border-slate-100 p-4">
          <div class="flex items-center gap-3 rounded-xl bg-slate-50 p-3">
            <app-avatar [name]="profile()?.name ?? ''" [size]="38" />
            <div class="min-w-0 flex-1 leading-tight">
              <p class="truncate text-sm font-semibold text-slate-900">{{ profile()?.name }}</p>
              <p class="truncate text-xs text-slate-500">Parent / tuteur</p>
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
          <a
            routerLink="/app/notifications"
            class="relative flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
          >
            <app-icon name="bell" [size]="19" />
            @if (unreadCount() > 0) {
              <span class="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-status-absent"></span>
            }
          </a>
          <div class="hidden items-center gap-2.5 sm:flex">
            <app-avatar [name]="profile()?.name ?? ''" [size]="32" />
            <div class="leading-tight">
              <p class="text-sm font-semibold text-slate-900">{{ profile()?.name }}</p>
              <p class="text-xs text-slate-500">Parent / tuteur</p>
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
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);

  protected readonly nav = NAV;
  protected readonly mobileOpen = signal(false);
  protected readonly profile = this.auth.profile;
  private readonly notifications = toSignal(this.api.getNotifications(), { initialValue: [] as NotificationDto[] });
  protected readonly unreadCount = computed(() => this.notifications().filter((n) => !n.lu).length);

  logout(): void {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
