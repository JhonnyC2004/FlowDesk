import { TestBed } from '@angular/core/testing';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideRouter } from '@angular/router';
import { routes } from './app.routes';
import { FlowDeskStore } from './core/services/flowdesk-store';
import { KanbanPage } from './features/kanban/kanban.page';
import { Location } from '@angular/common';

describe('Routing guards', () => {
  const existingProject = {
    id: 'p1',
    name: 'Test Project',
    description: 'Description',
    technologies: ['Angular'],
    createdAt: '2026-01-01T00:00:00.000Z',
  };

  const createMockStore = (projects: readonly typeof existingProject[] = [existingProject]) => ({
    persistenceError: () => null,
    projects: () => projects,
    tasks: () => [
      { id: 't1', projectId: 'p1', status: 'completed' },
      { id: 't2', projectId: 'p1', status: 'pending' },
    ],
    dashboardStats: () => ({
      activeProjects: 1,
      completedProjects: 0,
      pendingTasks: 1,
      inProgressTasks: 0,
      completedTasks: 1,
      totalFocusSeconds: 0,
      progressByProject: { p1: 50 },
    }),
  });

  async function setupHarness(initialUrl: string, mockStore: ReturnType<typeof createMockStore>) {
    await TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        { provide: FlowDeskStore, useValue: mockStore },
      ],
    }).compileComponents();

    const harness = await RouterTestingHarness.create(initialUrl);
    harness.detectChanges();
    return harness;
  }

  async function getLocation(harness: RouterTestingHarness): Promise<Location> {
    return harness.fixture.debugElement.injector.get(Location);
  }

  describe('/projects/:projectId redirect to kanban', () => {
    it('redirects to kanban for existing project', async () => {
      const harness = await setupHarness('/projects/p1', createMockStore());
      await harness.navigateByUrl('/projects/p1');
      harness.detectChanges();

      const location = await getLocation(harness);
      expect(location.path()).toBe('/projects/p1/kanban');
    });

    it('redirects to projects list for non-existent project', async () => {
      const harness = await setupHarness('/projects/missing', createMockStore([existingProject]));
      await harness.navigateByUrl('/projects/missing');
      harness.detectChanges();

      const location = await getLocation(harness);
      expect(location.path()).toBe('/projects');
    });
  });

  describe('/projects/:projectId/kanban access', () => {
    it('renders kanban page for existing project', async () => {
      const harness = await setupHarness('/projects/p1/kanban', createMockStore());
      await harness.navigateByUrl('/projects/p1/kanban');
      harness.detectChanges();

      const location = await getLocation(harness);
      expect(location.path()).toBe('/projects/p1/kanban');
    });

    it('redirects to projects list for non-existent project', async () => {
      const harness = await setupHarness('/projects/missing/kanban', createMockStore([existingProject]));
      await harness.navigateByUrl('/projects/missing/kanban');
      harness.detectChanges();

      const location = await getLocation(harness);
      expect(location.path()).toBe('/projects');
    });
  });

  describe('Consecutive navigations with different project IDs', () => {
    it('navigates correctly between different project kanban boards', async () => {
      const mockStore = createMockStore([existingProject, { ...existingProject, id: 'p2', name: 'Project 2' }]);
      const harness = await setupHarness('/projects/p1/kanban', mockStore);
      await harness.navigateByUrl('/projects/p1/kanban');
      harness.detectChanges();

      let location = await getLocation(harness);
      expect(location.path()).toBe('/projects/p1/kanban');

      await harness.navigateByUrl('/projects/p2/kanban');
      harness.detectChanges();

      location = await getLocation(harness);
      expect(location.path()).toBe('/projects/p2/kanban');

      await harness.navigateByUrl('/projects/p1/kanban');
      harness.detectChanges();

      location = await getLocation(harness);
      expect(location.path()).toBe('/projects/p1/kanban');
    });

    it('handles navigation from valid to invalid project ID', async () => {
      const harness = await setupHarness('/projects/p1/kanban', createMockStore([existingProject]));
      await harness.navigateByUrl('/projects/p1/kanban');
      harness.detectChanges();

      let location = await getLocation(harness);
      expect(location.path()).toBe('/projects/p1/kanban');

      await harness.navigateByUrl('/projects/invalid/kanban');
      harness.detectChanges();

      location = await getLocation(harness);
      expect(location.path()).toBe('/projects');
    });
  });
});