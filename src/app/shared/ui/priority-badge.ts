import { Component, ChangeDetectionStrategy, input, computed } from '@angular/core';
import type { Priority } from '../../core/models/enums';

const VALID_PRIORITIES: readonly Priority[] = ['low', 'medium', 'high'];

function normalizePriority(value: Priority): Priority {
  return VALID_PRIORITIES.includes(value) ? value : 'low';
}

@Component({
  selector: 'app-priority-badge',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="badge" [class]="badgeClass()" [attr.aria-label]="'Prioridad: ' + label()">
      {{ label() }}
    </span>
  `,
  styles: [`
    .badge {
      display: inline-flex;
      align-items: center;
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      line-height: 1;
      padding: var(--space-1) var(--space-2);
      border-radius: var(--radius-full);
      white-space: nowrap;
    }
    .badge.low {
      background: var(--color-border);
      color: var(--color-fg-muted);
      border: 1px solid var(--color-border);
    }
    .badge.medium {
      background: var(--color-warning-muted);
      color: var(--color-warning);
      border: 1px solid var(--color-warning);
    }
    .badge.high {
      background: var(--color-danger);
      color: var(--color-bg);
      border: 1px solid var(--color-danger);
    }
  `],
})
export class PriorityBadge {
  priority = input.required<Priority>();

  protected normalizedPriority = computed(() => normalizePriority(this.priority()));
  protected badgeClass = computed(() => `badge ${this.normalizedPriority()}`);
  protected label = computed(() => {
    switch (this.normalizedPriority()) {
      case 'low': return 'Baja';
      case 'medium': return 'Media';
      case 'high': return 'Alta';
    }
  });
}