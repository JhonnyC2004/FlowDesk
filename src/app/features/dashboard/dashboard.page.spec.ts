import { TestBed } from '@angular/core/testing';
import { DashboardPage } from './dashboard.page';
import { FlowDeskStore } from '../../core/services/flowdesk-store';
import { provideRouter } from '@angular/router';

describe('DashboardPage', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DashboardPage],
      providers: [
        provideRouter([]),
        {
          provide: FlowDeskStore,
          useValue: {
            dashboardStats: () => ({
              activeProjects: 2,
              completedProjects: 1,
              pendingTasks: 3,
              inProgressTasks: 2,
              completedTasks: 5,
              totalFocusSeconds: 3600,
              progressByProject: { 'p1': 50, 'p2': 100 },
            }),
            projects: () => [
              { id: 'p1', name: 'Project 1', description: '', technologies: [], createdAt: '' },
              { id: 'p2', name: 'Project 2', description: '', technologies: [], createdAt: '' },
            ],
            tasks: () => [],
          },
        },
      ],
    }).compileComponents();
  });

  it('creates the component', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    expect(fixture.componentInstance).toBeTruthy();
  });

  it('renders stat cards with values', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.querySelector('.stat-value')?.textContent).toContain('2');
    expect(compiled.textContent).toContain('Proyectos activos');
  });

  it('renders project progress section', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Progreso por proyecto');
    expect(compiled.textContent).toContain('Project 1');
    expect(compiled.textContent).toContain('Project 2');
  });

  it('does not render priority badges for projects', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    // Priority badges should not be present (projects don't have priority)
    expect(compiled.textContent).not.toContain('Media');
    expect(compiled.textContent).not.toContain('Alta');
  });

  it('does not show completed tasks as focus sessions', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    // The "Sesiones completadas" label should not exist
    expect(compiled.textContent).not.toContain('Sesiones completadas');
  });

  it('shows total focus time from store', () => {
    const fixture = TestBed.createComponent(DashboardPage);
    fixture.detectChanges();
    const compiled = fixture.nativeElement;
    expect(compiled.textContent).toContain('Total acumulado');
    expect(compiled.textContent).toContain('1h'); // 3600 seconds = 1h 0m
  });
});