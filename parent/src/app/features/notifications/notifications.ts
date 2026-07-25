import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService, NotificationDto, PreferencesDto } from '../../core/services/api.service';
import { PageHeader } from '../../shared/ui/page-header/page-header';
import { Icon, IconName } from '../../shared/ui/icon/icon';
import { NotificationType } from '../../core/models';

const TYPE_ICON: Record<NotificationType, IconName> = {
  absence: 'x',
  retard: 'clock',
  sortie: 'exit',
  info: 'bell',
};

const TYPE_TINT: Record<NotificationType, string> = {
  absence: 'bg-status-absent/10 text-status-absent',
  retard: 'bg-status-late/10 text-status-late',
  sortie: 'bg-status-exit/10 text-status-exit',
  info: 'bg-brand-50 text-brand-600',
};

@Component({
  selector: 'app-notifications',
  imports: [PageHeader, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-page-header title="Notifications" subtitle="Alertes concernant vos enfants">
      @if (unreadCount() > 0) {
        <button
          type="button"
          (click)="marquerToutLu()"
          class="rounded-xl border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"
        >
          Tout marquer comme lu
        </button>
      }
    </app-page-header>

    <div class="grid gap-6 lg:grid-cols-3">
      <div class="space-y-3 lg:col-span-2">
        @for (n of items(); track n.id; let i = $index) {
          <button
            type="button"
            (click)="marquerLue(n.id)"
            class="stagger-item flex w-full items-start gap-3 rounded-2xl border p-4 text-left shadow-sm transition-colors"
            [class]="n.lu ? 'border-slate-200 bg-white' : 'border-brand-200 bg-brand-50/40'"
            [style.animation-delay.ms]="(i < 8 ? i : 8) * 30"
          >
            <span class="flex h-9 w-9 shrink-0 items-center justify-center rounded-full {{ tint(n.type) }}">
              <app-icon [name]="icon(n.type)" [size]="16" />
            </span>
            <div class="min-w-0 flex-1">
              <p class="text-sm text-slate-800">{{ n.message }}</p>
              <p class="mt-1 text-xs text-slate-400">{{ formatDate(n.date) }}</p>
            </div>
            @if (!n.lu) {
              <span class="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500"></span>
            }
          </button>
        } @empty {
          <div class="rounded-2xl border border-dashed border-slate-200 bg-white p-10 text-center text-slate-400">
            Aucune notification pour le moment.
          </div>
        }
      </div>

      <div class="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-1">
        <h3 class="mb-4 text-sm font-semibold text-slate-900">Préférences</h3>
        <div class="space-y-4">
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-slate-800">Email</p>
              <p class="text-xs text-slate-500">Canal obligatoire</p>
            </div>
            <button
              type="button"
              disabled
              class="relative h-6 w-11 shrink-0 cursor-not-allowed rounded-full bg-brand-600 opacity-70"
            >
              <span class="absolute top-0.5 h-5 w-5 translate-x-5 rounded-full bg-white"></span>
            </button>
          </div>
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-slate-800">Notification push</p>
              <p class="text-xs text-slate-500">Application mobile</p>
            </div>
            <button
              type="button"
              (click)="togglePref('pushActive')"
              class="relative h-6 w-11 shrink-0 rounded-full transition-colors"
              [class]="preferences()?.push_active ? 'bg-brand-600' : 'bg-slate-300'"
            >
              <span
                class="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                [class]="preferences()?.push_active ? 'translate-x-5' : 'translate-x-0.5'"
              ></span>
            </button>
          </div>
          <div class="flex items-center justify-between">
            <div>
              <p class="text-sm font-medium text-slate-800">SMS</p>
              <p class="text-xs text-slate-500">Option payante</p>
            </div>
            <button
              type="button"
              (click)="togglePref('smsActive')"
              class="relative h-6 w-11 shrink-0 rounded-full transition-colors"
              [class]="preferences()?.sms_active ? 'bg-brand-600' : 'bg-slate-300'"
            >
              <span
                class="absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform"
                [class]="preferences()?.sms_active ? 'translate-x-5' : 'translate-x-0.5'"
              ></span>
            </button>
          </div>
        </div>

        <div class="mt-5 border-t border-slate-100 pt-4">
          <label class="mb-1.5 block text-sm font-medium text-slate-700">Fréquence</label>
          <select class="w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm focus:border-brand-400 focus:outline-none">
            <option>Temps réel</option>
            <option>Résumé quotidien</option>
          </select>
        </div>
      </div>
    </div>
  `,
})
export class Notifications {
  private readonly api = inject(ApiService);

  private readonly notifications = signal<NotificationDto[]>([]);
  protected readonly preferences = signal<PreferencesDto | null>(null);

  protected readonly items = computed(() => [...this.notifications()].sort((a, b) => (a.date < b.date ? 1 : -1)));
  protected readonly unreadCount = computed(() => this.notifications().filter((n) => !n.lu).length);

  constructor() {
    this.api.getNotifications().subscribe((rows) => this.notifications.set(rows));
    this.api.getPreferences().subscribe((prefs) => this.preferences.set(prefs));
  }

  protected icon(type: NotificationType): IconName {
    return TYPE_ICON[type];
  }

  protected tint(type: NotificationType): string {
    return TYPE_TINT[type];
  }

  protected formatDate(iso: string): string {
    return new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(iso));
  }

  async marquerLue(id: string): Promise<void> {
    await firstValueFrom(this.api.marquerNotificationLue(id));
    this.notifications.update((list) => list.map((n) => (n.id === id ? { ...n, lu: true } : n)));
  }

  async marquerToutLu(): Promise<void> {
    await firstValueFrom(this.api.toutMarquerLu());
    this.notifications.update((list) => list.map((n) => ({ ...n, lu: true })));
  }

  async togglePref(key: 'pushActive' | 'smsActive'): Promise<void> {
    const current = this.preferences();
    if (!current) return;
    const field = key === 'pushActive' ? 'push_active' : 'sms_active';
    const updated = await firstValueFrom(this.api.updatePreferences({ [key]: !current[field] }));
    this.preferences.set(updated);
  }
}
