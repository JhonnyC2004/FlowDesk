import { Component, ChangeDetectionStrategy, inject, computed, signal } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FlowDeskStore } from '../../core/services/flowdesk-store';
import { EmptyState } from '../../shared/ui/empty-state';
import { PriorityBadge } from '../../shared/ui/priority-badge';

@Component({
  selector: 'app-focus-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyState, PriorityBadge],
  template: `
    <section class="focus-page">
      <header class="focus-header">
        <h2 class="focus-title">Modo Foco</h2>
        <p class="focus-subtitle">Sesión Pomodoro de 25 minutos</p>
      </header>

      @if (selectedTask(); as task) {
        <div class="focus-main">
          <div class="timer-section">
            <div class="timer-display" role="timer" aria-live="off" aria-label="Temporizador Pomodoro">
              <span class="timer-value">25:00</span>
              <span class="timer-label">Pomodoro</span>
            </div>

            <div class="timer-controls">
              <button type="button" class="btn btn-primary btn-lg" disabled>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                  <polygon points="5 3 19 12 5 21 5 3" />
                </svg>
                Iniciar
              </button>
              <button type="button" class="btn btn-ghost btn-lg" disabled>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                  <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                  <path d="M3 3v5h5" />
                </svg>
                Reiniciar
              </button>
            </div>
          </div>

          <div class="task-section">
            <div class="task-card">
              <header class="task-card-header">
                <h3 class="task-card-title">{{ task.title }}</h3>
                <app-priority-badge [priority]="task.priority" />
              </header>
              <p class="task-card-description">{{ task.description || 'Sin descripción' }}</p>
            </div>
          </div>
        </div>
      } @else {
        <div class="focus-selector">
          <h3 class="selector-title">Selecciona una tarea</h3>
          @if (availableTasks().length === 0) {
            <app-empty-state
              title="Sin tareas disponibles"
              description="Crea una tarea en un proyecto para poder iniciar una sesión de foco."
              icon="tasks"
            />
          } @else {
            <div class="task-selector">
              @for (task of availableTasks(); track task.id) {
                <button
                  type="button"
                  class="task-option"
                  [class.selected]="selectedTaskId() === task.id"
                  (click)="selectTask(task.id)"
                >
                  <div class="task-option-info">
                    <h4 class="task-option-title">{{ task.title }}</h4>
                    <p class="task-option-project">{{ getProjectName(task.projectId) }}</p>
                  </div>
                  <app-priority-badge [priority]="task.priority" />
                  @if (selectedTaskId() === task.id) {
                    <svg class="task-option-check" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  }
                </button>
              }
            </div>
          }
        </div>
      }
    </section>
  `,
  styles: [`
    .focus-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
      max-width: 640px;
      margin: 0 auto;
    }

    .focus-header {
      text-align: center;
      padding: var(--space-4) 0;
      border-bottom: 1px solid var(--color-border);
    }

    .focus-title {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
    }

    .focus-subtitle {
      margin: 0;
      font-size: var(--font-size-base);
      color: var(--color-fg-muted);
    }

    .focus-main {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .timer-section {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: var(--space-6);
    }

    .timer-display {
      position: relative;
      width: 280px;
      height: 280px;
      border-radius: 50%;
      background: radial-gradient(circle at center, var(--color-surface-elevated) 0%, var(--color-surface) 70%, var(--color-bg) 100%);
      border: 4px solid var(--color-border);
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      box-shadow: var(--shadow-lg);
    }
    .timer-display::before {
      content: '';
      position: absolute;
      inset: -4px;
      border-radius: 50%;
      border: 4px solid transparent;
      border-top-color: var(--color-accent);
      border-right-color: var(--color-accent);
      animation: spin 20s linear infinite;
      opacity: 0.3;
    }
    @media (prefers-reduced-motion: reduce) {
      .timer-display::before {
        animation: none;
      }
    }
    @keyframes spin {
      to { transform: rotate(360deg); }
    }

    .timer-value {
      font-size: clamp(3rem, 10vw, 5rem);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
      font-family: var(--font-mono);
      line-height: 1;
      letter-spacing: -0.02em;
    }

    .timer-label {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-fg-muted);
      text-transform: uppercase;
      letter-spacing: 0.1em;
    }

    .timer-controls {
      display: flex;
      gap: var(--space-3);
      flex-wrap: wrap;
      justify-content: center;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      padding: var(--space-2) var(--space-4);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      border: none;
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: background var(--transition-fast), color var(--transition-fast), box-shadow var(--transition-fast);
    }
    .btn:focus-visible {
      box-shadow: var(--focus-ring);
    }
    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .btn-lg {
      padding: var(--space-3) var(--space-6);
      font-size: var(--font-size-base);
    }
    .btn-primary {
      color: var(--color-bg);
      background: var(--color-accent);
    }
    .btn-primary:hover:not(:disabled) {
      background: var(--color-accent-hover);
    }
    .btn-secondary {
      color: var(--color-bg);
      background: var(--color-warning);
    }
    .btn-secondary:hover:not(:disabled) {
      background: #d97706;
    }
    .btn-ghost {
      color: var(--color-fg);
      background: transparent;
      border: 1px solid var(--color-border);
    }
    .btn-ghost:hover:not(:disabled) {
      background: var(--color-surface-hover);
    }

    .task-section {
      border-top: 1px solid var(--color-border);
      padding-top: var(--space-4);
    }

    .task-card {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
    }

    .task-card-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-3);
      margin-bottom: var(--space-2);
    }

    .task-card-title {
      margin: 0;
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
    }

    .task-card-description {
      margin: 0 0 var(--space-3);
      font-size: var(--font-size-sm);
      color: var(--color-fg-muted);
      line-height: var(--line-height-relaxed);
    }

    .focus-selector {
      border-top: 1px solid var(--color-border);
      padding-top: var(--space-6);
    }

    .selector-title {
      margin: 0 0 var(--space-4);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
    }

    .task-selector {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .task-option {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-3);
      padding: var(--space-4);
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      cursor: pointer;
      text-align: left;
      transition: border-color var(--transition-fast), background var(--transition-fast);
    }
    .task-option:hover {
      border-color: var(--color-accent);
      background: var(--color-accent-muted);
    }
    .task-option.selected {
      border-color: var(--color-accent);
      background: var(--color-accent-muted);
    }
    .task-option:focus-visible {
      box-shadow: var(--focus-ring);
    }

    .task-option-info {
      flex: 1;
      min-width: 0;
    }

    .task-option-title {
      margin: 0 0 var(--space-1);
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-medium);
      color: var(--color-fg);
    }

    .task-option-project {
      margin: 0;
      font-size: var(--font-size-sm);
      color: var(--color-fg-muted);
    }

    .task-option-check {
      color: var(--color-accent);
      flex-shrink: 0;
    }

    @media (max-width: 480px) {
      .timer-display {
        width: 240px;
        height: 240px;
      }
      .timer-controls {
        flex-direction: column;
        width: 100%;
      }
      .btn-lg {
        width: 100%;
      }
    }
  `],
})
export class FocusPage {
  private store = inject(FlowDeskStore);
  private route = inject(ActivatedRoute);

  protected selectedTaskId = signal<string | null>(null);

  protected selectedTask = computed(() => {
    const taskId = this.selectedTaskId();
    if (!taskId) return undefined;
    return this.store.tasks().find((t) => t.id === taskId);
  });

  protected availableTasks = computed(() => this.store.tasks().filter((t) => t.status !== 'completed'));

  constructor() {
    const taskId = this.route.snapshot.paramMap.get('taskId');
    if (taskId) {
      this.selectedTaskId.set(taskId);
    }
  }

  protected getProjectName(projectId: string): string {
    const project = this.store.projects().find((p) => p.id === projectId);
    return project?.name || 'Proyecto desconocido';
  }

  protected selectTask(taskId: string): void {
    this.selectedTaskId.set(taskId);
  }
}