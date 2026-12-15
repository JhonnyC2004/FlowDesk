import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { FlowDeskStore } from '../../core/services/flowdesk-store';
import { EmptyState } from '../../shared/ui/empty-state';
import { PriorityBadge } from '../../shared/ui/priority-badge';

@Component({
  selector: 'app-kanban-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyState, PriorityBadge],
  template: `
    <section class="kanban-page">
      @if (project(); as proj) {
        <header class="kanban-header">
          <div class="kanban-header-info">
            <a class="back-link" routerLink="/projects" aria-label="Volver a proyectos">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <line x1="19" y1="12" x2="5" y2="12" />
                <polyline points="12 19 5 12 12 5" />
              </svg>
              Proyectos
            </a>
            <h2 class="kanban-title">{{ proj.name }}</h2>
          </div>
        </header>

        <div class="kanban-board" role="region" aria-label="Tablero Kanban">
          @for (column of columns(); track column.id) {
            <section class="kanban-column" [attr.aria-labelledby]="'column-' + column.id + '-title'">
              <header class="column-header">
                <h3 id="column-{{ column.id }}-title" class="column-title">{{ column.label }}</h3>
                <span class="column-count">{{ column.tasks.length }}</span>
              </header>
              <div class="column-content" [attr.data-status]="column.id">
                @if (column.tasks.length === 0) {
                  <div class="column-empty" aria-hidden="true">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                      <path d="M9 11l3 3L22 4" />
                      <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
                    </svg>
                    <span>Sin tareas</span>
                  </div>
                } @else {
                  @for (task of column.tasks; track task.id) {
                    <article class="task-card" [attr.data-task-id]="task.id">
                      <header class="task-header">
                        <h4 class="task-title">{{ task.title }}</h4>
                        <app-priority-badge [priority]="task.priority" />
                      </header>
                      <p class="task-description">{{ task.description || 'Sin descripción' }}</p>
                      <footer class="task-footer">
                        <button type="button" class="btn btn-ghost btn-sm" disabled>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                          </svg>
                        </button>
                        <button type="button" class="btn btn-ghost btn-sm btn-danger" disabled>
                          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                            <polyline points="3 6 5 6 21 6" />
                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                          </svg>
                        </button>
                      </footer>
                    </article>
                  }
                }
              </div>
            </section>
          }
        </div>
      } @else {
        <app-empty-state
          title="Proyecto no encontrado"
          description="El proyecto seleccionado no existe o ha sido eliminado."
          icon="inbox"
        />
      }
    </section>
  `,
  styles: [`
    .kanban-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-4);
      min-height: 100%;
    }

    .kanban-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: var(--space-3);
      padding-bottom: var(--space-3);
      border-bottom: 1px solid var(--color-border);
    }

    .kanban-header-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .back-link {
      display: inline-flex;
      align-items: center;
      gap: var(--space-1);
      font-size: var(--font-size-sm);
      color: var(--color-fg-muted);
      text-decoration: none;
      transition: color var(--transition-fast);
    }
    .back-link:hover {
      color: var(--color-accent);
      text-decoration: none;
    }

    .kanban-title {
      margin: 0;
      font-size: var(--font-size-xl);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
    }

    .kanban-board {
      display: flex;
      gap: var(--space-4);
      overflow-x: auto;
      padding-bottom: var(--space-4);
      flex: 1;
      min-height: 500px;
    }

    .kanban-column {
      flex: 1;
      min-width: 280px;
      max-width: 360px;
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      display: flex;
      flex-direction: column;
    }

    .column-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: var(--space-3) var(--space-4);
      border-bottom: 1px solid var(--color-border);
      background: var(--color-surface-elevated);
      border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    }

    .column-title {
      margin: 0;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .column-count {
      font-size: var(--font-size-xs);
      font-weight: var(--font-weight-medium);
      color: var(--color-fg-muted);
      background: var(--color-border);
      padding: var(--space-1) var(--space-2);
      border-radius: var(--radius-full);
    }

    .column-content {
      flex: 1;
      padding: var(--space-3);
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      min-height: 400px;
    }

    .column-empty {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      height: 100%;
      min-height: 200px;
      color: var(--color-fg-subtle);
      gap: var(--space-2);
      opacity: 0.5;
    }
    .column-empty span {
      font-size: var(--font-size-sm);
    }

    .task-card {
      background: var(--color-bg);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-md);
      padding: var(--space-3);
      display: flex;
      flex-direction: column;
      gap: var(--space-2);
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }
    .task-card:hover {
      border-color: var(--color-border-muted);
      box-shadow: var(--shadow-sm);
    }

    .task-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-2);
    }

    .task-title {
      margin: 0;
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-fg);
      flex: 1;
      line-height: var(--line-height-tight);
    }

    .task-description {
      margin: 0;
      font-size: var(--font-size-xs);
      color: var(--color-fg-muted);
      line-height: var(--line-height-normal);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .task-footer {
      display: flex;
      justify-content: flex-end;
      gap: var(--space-1);
      padding-top: var(--space-2);
      border-top: 1px solid var(--color-border);
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: var(--space-2);
      padding: var(--space-2) var(--space-3);
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      border: none;
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: background var(--transition-fast), color var(--transition-fast), box-shadow var(--transition-fast);
      text-decoration: none;
    }
    .btn:focus-visible {
      box-shadow: var(--focus-ring);
    }
    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .btn-sm {
      padding: var(--space-1) var(--space-2);
      font-size: var(--font-size-xs);
    }
    .btn-primary {
      color: var(--color-bg);
      background: var(--color-accent);
    }
    .btn-primary:hover:not(:disabled) {
      background: var(--color-accent-hover);
    }
    .btn-ghost {
      color: var(--color-fg);
      background: transparent;
      border: 1px solid var(--color-border);
      padding: var(--space-1);
    }
    .btn-ghost:hover:not(:disabled) {
      background: var(--color-surface-hover);
    }
    .btn-danger {
      color: var(--color-danger);
      border-color: var(--color-danger);
    }
    .btn-danger:hover:not(:disabled) {
      background: var(--color-danger-muted);
    }

    @media (max-width: 768px) {
      .kanban-board {
        flex-direction: column;
      }
      .kanban-column {
        min-width: 0;
        max-width: none;
      }
    }
  `],
})
export class KanbanPage {
  private store = inject(FlowDeskStore);
  private route = inject(ActivatedRoute);

  protected project = computed(() => {
    const projectId = this.route.snapshot.paramMap.get('projectId');
    if (!projectId) return undefined;
    return this.store.projects().find((p) => p.id === projectId);
  });

  protected columns = computed(() => {
    const project = this.project();
    if (!project) return [];

    const tasks = this.store.tasks().filter((t) => t.projectId === project.id);

    return [
      { id: 'pending', label: 'Pendiente', tasks: tasks.filter((t) => t.status === 'pending') },
      { id: 'in-progress', label: 'En progreso', tasks: tasks.filter((t) => t.status === 'in-progress') },
      { id: 'completed', label: 'Completada', tasks: tasks.filter((t) => t.status === 'completed') },
    ];
  });
}