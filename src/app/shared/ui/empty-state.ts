import { Component, ChangeDetectionStrategy, input, output, computed } from '@angular/core';

@Component({
  selector: 'app-empty-state',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="empty-state" role="status" aria-live="polite">
      @if (icon() !== 'default') {
        <div class="empty-icon" aria-hidden="true">
          <svg [attr.viewBox]="iconViewBox()" width="64" height="64" fill="none" stroke="currentColor" stroke-width="1.5">
            @switch (icon()) {
              @case ('inbox') {
                <path d="M20 13V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v7m16 0v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-5m16 0h-2.586a1 1 0 0 0-.707.293l-2.414 2.414a1 1 0 0 1-.707.293h-3.172a1 1 0 0 1-.707-.293l-2.414-2.414A1 1 0 0 0 6.586 13H4" />
              }
              @case ('tasks') {
                <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
              }
              @case ('project') {
                <path d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
              }
              @case ('focus') {
                <path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              }
              @case ('timer') {
                <circle cx="12" cy="12" r="10" />
              }
              @default {
                <path d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              }
            }
          </svg>
        </div>
      }
      <h2 class="empty-title">{{ title() }}</h2>
      <p class="empty-description">{{ description() }}</p>
      @if (actionLabel()) {
        <button type="button" class="empty-action" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      }
    </section>
  `,
  styles: [`
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      text-align: center;
      padding: var(--space-10) var(--space-6);
      min-height: 300px;
    }
    .empty-icon {
      color: var(--color-fg-subtle);
      margin-bottom: var(--space-4);
      opacity: 0.6;
    }
    .empty-title {
      margin: 0 0 var(--space-2);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
    }
    .empty-description {
      margin: 0 0 var(--space-6);
      font-size: var(--font-size-base);
      color: var(--color-fg-muted);
      max-width: 400px;
      line-height: var(--line-height-relaxed);
    }
    .empty-action {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      padding: var(--space-2) var(--space-4);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-bg);
      background: var(--color-accent);
      border: none;
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: background var(--transition-fast), box-shadow var(--transition-fast);
    }
    .empty-action:hover {
      background: var(--color-accent-hover);
    }
    .empty-action:focus-visible {
      box-shadow: var(--focus-ring);
    }
  `],
})
export class EmptyState {
  title = input.required<string>();
  description = input.required<string>();
  actionLabel = input<string | undefined>();
  icon = input<'inbox' | 'tasks' | 'project' | 'focus' | 'timer' | 'default'>('default');

  action = output<void>();

  protected iconViewBox = computed(() => {
    const icons: Record<string, string> = {
      inbox: '0 0 24 24',
      tasks: '0 0 24 24',
      project: '0 0 24 24',
      focus: '0 0 24 24',
      timer: '0 0 24 24',
      default: '0 0 24 24',
    };
    return icons[this.icon()];
  });
}