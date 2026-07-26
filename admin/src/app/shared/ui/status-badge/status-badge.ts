import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export type StatusVariant =
  | 'present'
  | 'absent'
  | 'retard'
  | 'sortie'
  | 'pending'
  | 'validated'
  | 'rejected'
  | 'refused'
  | 'synced';

interface StatusStyle {
  label: string;
  dot: string;
  classes: string;
}

const STYLES: Record<StatusVariant, StatusStyle> = {
  present: { label: 'Présent', dot: 'bg-status-present', classes: 'bg-status-present/10 text-status-present' },
  absent: { label: 'Absent', dot: 'bg-status-absent', classes: 'bg-status-absent/10 text-status-absent' },
  retard: { label: 'Retard', dot: 'bg-status-late', classes: 'bg-status-late/10 text-status-late' },
  sortie: { label: 'Sortie autorisée', dot: 'bg-status-exit', classes: 'bg-status-exit/10 text-status-exit' },
  pending: { label: 'En attente', dot: 'bg-status-pending', classes: 'bg-status-pending/10 text-status-pending' },
  validated: { label: 'Validé', dot: 'bg-status-present', classes: 'bg-status-present/10 text-status-present' },
  rejected: { label: 'Rejeté', dot: 'bg-status-absent', classes: 'bg-status-absent/10 text-status-absent' },
  refused: { label: 'Refusé', dot: 'bg-status-absent', classes: 'bg-status-absent/10 text-status-absent' },
  synced: { label: 'Synchronisé', dot: 'bg-status-present', classes: 'bg-status-present/10 text-status-present' },
};

@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold {{ style().classes }}">
      <span class="h-1.5 w-1.5 rounded-full {{ style().dot }}"></span>
      {{ label() ?? style().label }}
    </span>
  `,
})
export class StatusBadge {
  readonly variant = input.required<StatusVariant>();
  readonly label = input<string>();

  protected readonly style = computed(() => STYLES[this.variant()]);
}
