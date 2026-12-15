import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { FlowDeskStore } from '../../core/services/flowdesk-store';
import { EmptyState } from '../../shared/ui/empty-state';
import { projectProgress } from '../../core/utils/stats';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-project-list-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyState, RouterModule],
  template: `
    <section class="project-list-page">
      <header class="page-header-actions">
        <h2 class="page-subtitle">Gestión de proyectos</h2>
      </header>

      @if (projects().length === 0) {
        <app-empty-state
          title="Sin proyectos"
          description="Crea tu primer proyecto para empezar a organizar tus tareas."
          icon="project"
        />
      } @else {
        <div class="projects-grid">
          @for (project of projects(); track project.id) {
            <article class="project-card">
              <header class="project-card-header">
                <h3 class="project-card-name">{{ project.name }}</h3>
              </header>
              <p class="project-card-description">{{ project.description || 'Sin descripción' }}</p>
              <div class="project-card-meta">
                <div class="project-card-tech">
                  @for (tech of project.technologies.slice(0, 3); track tech) {
                    <span class="tech-tag">{{ tech }}</span>
                  }
                  @if (project.technologies.length > 3) {
                    <span class="tech-tag more">+{{ project.technologies.length - 3 }}</span>
                  }
                </div>
                <div class="project-card-progress">
                  <span class="progress-text">{{ roundedProjectProgress(project.id) }}% completado</span>
                  <div class="mini-progress" role="progressbar" [attr.aria-valuenow]="roundedProjectProgress(project.id)" aria-valuemin="0" aria-valuemax="100" [attr.aria-label]="'Progreso de ' + project.name">
                    <div class="mini-progress-bar" [style.width.%]="roundedProjectProgress(project.id)"></div>
                  </div>
                </div>
              </div>
              <footer class="project-card-actions">
                <a class="btn btn-ghost" [routerLink]="['/projects', project.id, 'kanban']">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <rect x="3" y="3" width="7" height="7" rx="1" />
                    <rect x="14" y="3" width="7" height="7" rx="1" />
                    <rect x="3" y="14" width="7" height="7" rx="1" />
                    <rect x="14" y="14" width="7" height="7" rx="1" />
                  </svg>
                  Abrir tablero
                </a>
                <button type="button" class="btn btn-ghost" disabled>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                  </svg>
                  Editar
                </button>
                <button type="button" class="btn btn-ghost btn-danger" disabled>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                    <polyline points="3 6 5 6 21 6" />
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                  </svg>
                  Eliminar
                </button>
              </footer>
            </article>
          }
        </div>
      }
    </section>
  `,
  styles: [`
    .project-list-page {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .page-header-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: var(--space-3);
    }

    .page-subtitle {
      margin: 0;
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-medium);
      color: var(--color-fg-muted);
    }

    .projects-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
      gap: var(--space-4);
    }

    .project-card {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }
    .project-card:hover {
      border-color: var(--color-border-muted);
      box-shadow: var(--shadow-sm);
    }

    .project-card-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: var(--space-3);
      margin-bottom: var(--space-2);
    }

    .project-card-name {
      margin: 0;
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
      flex: 1;
    }

    .project-card-description {
      margin: 0 0 var(--space-3);
      font-size: var(--font-size-sm);
      color: var(--color-fg-muted);
      line-height: var(--line-height-relaxed);
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .project-card-meta {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
      margin-bottom: var(--space-3);
      flex: 1;
    }

    .project-card-tech {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-1);
    }

    .tech-tag {
      font-size: var(--font-size-xs);
      color: var(--color-fg-muted);
      background: var(--color-border);
      padding: var(--space-1) var(--space-2);
      border-radius: var(--radius-sm);
    }
    .tech-tag.more {
      color: var(--color-accent);
      background: var(--color-accent-muted);
    }

    .project-card-progress {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .progress-text {
      font-size: var(--font-size-xs);
      color: var(--color-fg-subtle);
    }

    .mini-progress {
      height: 4px;
      background: var(--color-border);
      border-radius: var(--radius-full);
      overflow: hidden;
    }

    .mini-progress-bar {
      height: 100%;
      background: var(--color-accent);
      border-radius: var(--radius-full);
      transition: width var(--transition-normal);
    }

    .project-card-actions {
      display: flex;
      gap: var(--space-2);
      padding-top: var(--space-3);
      border-top: 1px solid var(--color-border);
      flex-wrap: wrap;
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
      flex: 1;
      min-width: 0;
    }
    .btn:focus-visible {
      box-shadow: var(--focus-ring);
    }
    .btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
    .btn-primary {
      color: var(--color-bg);
      background: var(--color-accent);
    }
    .btn-primary:hover {
      background: var(--color-accent-hover);
    }
    .btn-ghost {
      color: var(--color-fg);
      background: transparent;
      border: 1px solid var(--color-border);
    }
    .btn-ghost:hover:not(:disabled) {
      background: var(--color-surface-hover);
      border-color: var(--color-border-muted);
    }
    .btn-danger {
      color: var(--color-danger);
      border-color: var(--color-danger);
    }
    .btn-danger:hover:not(:disabled) {
      background: var(--color-danger-muted);
    }

    @media (max-width: 640px) {
      .project-card-actions {
        flex-direction: column;
      }
      .btn {
        flex: none;
        width: 100%;
      }
    }
  `],
})
export class ProjectListPage {
  private store = inject(FlowDeskStore);

  protected projects = computed(() => this.store.projects());

  protected projectProgress = (projectId: string): number => {
    const tasks = this.store.tasks();
    return projectProgress(projectId, tasks);
  };

  protected roundedProjectProgress = (projectId: string): number => {
    return Math.round(this.projectProgress(projectId));
  };
}