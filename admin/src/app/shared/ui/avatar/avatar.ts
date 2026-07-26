import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

const PALETTE = [
  'bg-rose-100 text-rose-700',
  'bg-amber-100 text-amber-700',
  'bg-emerald-100 text-emerald-700',
  'bg-sky-100 text-sky-700',
  'bg-violet-100 text-violet-700',
  'bg-fuchsia-100 text-fuchsia-700',
  'bg-teal-100 text-teal-700',
  'bg-orange-100 text-orange-700',
];

@Component({
  selector: 'app-avatar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flex shrink-0 items-center justify-center rounded-full font-semibold {{ colorClass() }}"
      [style.width.px]="size()"
      [style.height.px]="size()"
      [style.fontSize.px]="size() / 2.4"
    >
      {{ initials() }}
    </div>
  `,
})
export class Avatar {
  readonly name = input.required<string>();
  readonly seed = input<number>(0);
  readonly size = input<number>(36);

  protected readonly initials = computed(() =>
    this.name()
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join(''),
  );

  protected readonly colorClass = computed(() => PALETTE[this.seed() % PALETTE.length]);
}
