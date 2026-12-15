import { Component, ChangeDetectionStrategy, inject, computed } from '@angular/core';
import { FlowDeskStore } from '../../core/services/flowdesk-store';
import { EmptyState } from '../../shared/ui/empty-state';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EmptyState],
  template: `
    <section class="dashboard">
      <div class="stats-grid">
        <article class="stat-card">
          <header class="stat-header">
            <span class="stat-label">Proyectos activos</span>
            <span class="stat-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z" />
              </svg>
            </span>
          </header>
          <div class="stat-value">{{ stats().activeProjects }}</div>
          <p class="stat-description">Proyectos activos (con tareas o sin tareas)</p>
        </article>

        <article class="stat-card">
          <header class="stat-header">
            <span class="stat-label">Tareas pendientes</span>
            <span class="stat-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M9 11l3 3L22 4" />
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
              </svg>
            </span>
          </header>
          <div class="stat-value">{{ stats().pendingTasks }}</div>
          <p class="stat-description">Tareas por hacer</p>
        </article>

        <article class="stat-card">
          <header class="stat-header">
            <span class="stat-label">Tareas en progreso</span>
            <span class="stat-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M12 6v6l4 2" />
              </svg>
            </span>
          </header>
          <div class="stat-value">{{ stats().inProgressTasks }}</div>
          <p class="stat-description">Tareas en curso</p>
        </article>

        <article class="stat-card">
          <header class="stat-header">
            <span class="stat-label">Tareas completadas</span>
            <span class="stat-icon" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                <polyline points="22 4 12 14.01 9 11.01" />
              </svg>
            </span>
          </header>
          <div class="stat-value">{{ stats().completedTasks }}</div>
          <p class="stat-description">Tareas finalizadas</p>
        </article>
      </div>

      <section class="projects-progress" aria-labelledby="progress-heading">
        <h2 id="progress-heading" class="section-title">Progreso por proyecto</h2>
        @if (projectsWithProgress().length === 0) {
          <app-empty-state
            title="Sin proyectos"
            description="Crea tu primer proyecto para ver su progreso aquí."
            icon="project"
          />
        } @else {
          <div class="progress-list">
            @for (project of projectsWithProgress(); track project.id) {
              <article class="progress-item">
                <div class="progress-info">
                  <h3 class="progress-name">{{ project.name }}</h3>
                  <div class="progress-meta">
                    <span class="progress-percent">{{ project.progress }}%</span>
                  </div>
                </div>
                <div class="progress-bar-container" role="progressbar" [attr.aria-valuenow]="project.progress" aria-valuemin="0" aria-valuemax="100" [attr.aria-label]="'Progreso de ' + project.name">
                  <div class="progress-bar" [style.width.%]="project.progress"></div>
                </div>
              </article>
            }
          </div>
        }
      </section>

      <section class="focus-summary" aria-labelledby="focus-heading">
        <h2 id="focus-heading" class="section-title">Tiempo de concentración</h2>
        <div class="focus-stats">
          <div class="focus-total">
            <span class="focus-value">{{ formatTime(stats().totalFocusSeconds) }}</span>
            <span class="focus-label">Total acumulado</span>
          </div>
        </div>
      </section>
    </section>
  `,
  styles: [`
    .dashboard {
      display: flex;
      flex-direction: column;
      gap: var(--space-6);
    }

    .stats-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
      gap: var(--space-4);
    }

    .stat-card {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
      transition: border-color var(--transition-fast), box-shadow var(--transition-fast);
    }
    .stat-card:hover {
      border-color: var(--color-border-muted);
      box-shadow: var(--shadow-sm);
    }

    .stat-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: var(--space-2);
    }
    .stat-label {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-fg-muted);
    }
    .stat-icon {
      color: var(--color-accent);
      opacity: 0.8;
    }

    .stat-value {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
      line-height: var(--line-height-tight);
      margin-bottom: var(--space-1);
    }

    .stat-description {
      margin: 0;
      font-size: var(--font-size-xs);
      color: var(--color-fg-subtle);
    }

    .section-title {
      margin: 0 0 var(--space-4);
      font-size: var(--font-size-lg);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
    }

    .progress-list {
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .progress-item {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      padding: var(--space-4);
      display: flex;
      flex-direction: column;
      gap: var(--space-3);
    }

    .progress-info {
      display: flex;
      flex-direction: column;
      gap: var(--space-1);
    }

    .progress-name {
      margin: 0;
      font-size: var(--font-size-base);
      font-weight: var(--font-weight-medium);
      color: var(--color-fg);
    }

    .progress-meta {
      display: flex;
      align-items: center;
      gap: var(--space-2);
      flex-wrap: wrap;
    }

    .progress-percent {
      font-size: var(--font-size-sm);
      font-weight: var(--font-weight-medium);
      color: var(--color-accent);
    }

    .progress-bar-container {
      height: 8px;
      background: var(--color-border);
      border-radius: var(--radius-full);
      overflow: hidden;
    }

    .progress-bar {
      height: 100%;
      background: var(--color-accent);
      border-radius: var(--radius-full);
      transition: width var(--transition-normal);
    }

    .focus-summary {
      background: var(--color-surface);
      border: 1px solid var(--color-border);
      border-radius: var(--radius-lg);
      padding: var(--space-6);
    }

    .focus-stats {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: var(--space-6);
      flex-wrap: wrap;
    }

    .focus-total {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: var(--space-1);
    }

    .focus-value {
      font-size: var(--font-size-2xl);
      font-weight: var(--font-weight-semibold);
      color: var(--color-fg);
      font-family: var(--font-mono);
    }

    .focus-label {
      font-size: var(--font-size-sm);
      color: var(--color-fg-muted);
    }

    @media (max-width: 640px) {
      .focus-stats {
        flex-direction: column;
        align-items: flex-start;
      }
    }
  `],
})
export class DashboardPage {
  private store = inject(FlowDeskStore);

  protected stats = computed(() => this.store.dashboardStats());

  protected projectsWithProgress = computed(() => {
    const projects = this.store.projects();
    const progressMap = this.stats().progressByProject;

    return projects.map((project) => ({
      id: project.id,
      name: project.name,
      progress: Math.round(progressMap[project.id] ?? 0),
    }));
  });

  protected formatTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) {
      return `${hours}h ${minutes}m`;
    }
    return `${minutes}m`;
  }
}