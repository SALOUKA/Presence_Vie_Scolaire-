import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { Icon, IconName } from '../icon/icon';

@Component({
  selector: 'app-stat-card',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="flex items-center gap-4 rounded-2xl border border-slate-200/70 bg-white p-5 shadow-sm">
      <div class="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl {{ tint() }}">
        <app-icon [name]="icon()" [size]="22" />
      </div>
      <div class="min-w-0">
        <p class="text-2xl font-bold tracking-tight text-slate-900">{{ value() }}</p>
        <p class="truncate text-sm text-slate-500">{{ label() }}</p>
      </div>
    </div>
  `,
})
export class StatCard {
  readonly icon = input.required<IconName>();
  readonly label = input.required<string>();
  readonly value = input.required<string | number>();
  readonly tint = input<string>('bg-brand-50 text-brand-600');
}
