import { TestBed } from '@angular/core/testing';
import type { TaskStatus } from '../models/enums';
import type { FocusSession } from '../models/focus-session';
import type { Project } from '../models/project';
import type { Task } from '../models/task';
import { POMODORO_SECONDS } from '../utils/constants';
import { DEMO_PROJECT_IDS } from '../utils/seed';
import {
  FlowDeskStore,
  isValidIsoDateString,
  validateFlowDeskData,
  type NewProject,
  type ProjectChanges,
  type TaskChanges,
} from './flowdesk-store';
import { StorageService, type FlowDeskData, type LoadResult, type SaveResult } from './storage';

function makeProject(id: string, name = `Project ${id}`): Project {
  return {
    id,
    name,
    description: '',
    technologies: ['Angular'],
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

function makeTask(id: string, projectId: string, status: TaskStatus = 'pending'): Task {
  return { id, title: `Task ${id}`, description: '', priority: 'medium', status, projectId };
}

function makeSession(
  id: string,
  taskId: string,
  projectId: string,
  durationSeconds = POMODORO_SECONDS,
): FocusSession {
  return {
    id,
    taskId,
    projectId,
    startedAt: '2026-01-01T00:00:00.000Z',
    endedAt: '2026-01-01T00:25:00.000Z',
    durationSeconds,
    plannedSeconds: POMODORO_SECONDS,
  };
}

function emptyData(): FlowDeskData {
  return { projects: [], tasks: [], sessions: [] };
}

class FakeStorageService {
  loadResult: LoadResult = { status: 'ok', data: emptyData() };
  nextSaveResult: SaveResult = { status: 'ok' };
  persisted: FlowDeskData | null = null;
  simulated = false;
  saveCalls = 0;

  load(): LoadResult {
    if (this.simulated && this.persisted !== null) {
      return { status: 'ok', data: this.persisted };
    }
    return this.loadResult;
  }

  save(data: FlowDeskData): SaveResult {
    this.saveCalls += 1;
    if (this.nextSaveResult.status === 'ok') {
      this.persisted = data;
    }
    return this.nextSaveResult;
  }
}

function createStore(fake: FakeStorageService): FlowDeskStore {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [FlowDeskStore, { provide: StorageService, useValue: fake }],
  });
  return TestBed.inject(FlowDeskStore);
}

const newProjectInput = {
  name: 'New Project',
  description: 'Created in test',
  technologies: ['TypeScript'],
  createdAt: '2026-02-01T00:00:00.000Z',
};

describe('domain validation helpers', () => {
  it('accepts ISO dates and date-times and rejects impossible calendar dates', () => {
    expect(isValidIsoDateString('2026-01-15')).toBe(true);
    expect(isValidIsoDateString('2026-01-15T10:30:00.000Z')).toBe(true);
    expect(isValidIsoDateString('2026-02-31')).toBe(false);
    expect(isValidIsoDateString('2026-13-01')).toBe(false);
    expect(isValidIsoDateString('not-a-date')).toBe(false);
    expect(isValidIsoDateString('15/01/2026')).toBe(false);
  });

  it('detects duplicate ids and blank identifiers', () => {
    const duplicated: FlowDeskData = {
      projects: [makeProject('p1'), makeProject('p1')],
      tasks: [],
      sessions: [],
    };
    expect(validateFlowDeskData(duplicated)).toBe('duplicate-id');

    const blankId: FlowDeskData = {
      projects: [{ ...makeProject('p1'), id: ' ' }],
      tasks: [],
      sessions: [],
    };
    expect(validateFlowDeskData(blankId)).toBe('empty-id');
  });

  it('rejects invalid runtime enums and nested field types structurally', () => {
    const base: FlowDeskData = {
      projects: [makeProject('p1')],
      tasks: [makeTask('t1', 'p1')],
      sessions: [],
    };
    expect(validateFlowDeskData(base)).toBeNull();

    // Valores inválidos en runtime (solo alcanzables sin tipos): el
    // validador debe detectarlos igual que el cargador (F3-001).
    const invalidStatus = {
      ...base,
      tasks: [{ ...makeTask('t1', 'p1'), status: 'doing' }],
    } as unknown as FlowDeskData;
    expect(validateFlowDeskData(invalidStatus)).toBe('invalid-structure');

    const invalidPriority = {
      ...base,
      tasks: [{ ...makeTask('t1', 'p1'), priority: 'urgent' }],
    } as unknown as FlowDeskData;
    expect(validateFlowDeskData(invalidPriority)).toBe('invalid-structure');

    const invalidTechnologies = {
      ...base,
      projects: [{ ...makeProject('p1'), technologies: [42] }],
    } as unknown as FlowDeskData;
    expect(validateFlowDeskData(invalidTechnologies)).toBe('invalid-structure');

    const invalidDescription = {
      ...base,
      projects: [{ ...makeProject('p1'), description: 42 }],
    } as unknown as FlowDeskData;
    expect(validateFlowDeskData(invalidDescription)).toBe('invalid-structure');

    const invalidCreatedAt = {
      ...base,
      projects: [{ ...makeProject('p1'), createdAt: 20260101 }],
    } as unknown as FlowDeskData;
    expect(validateFlowDeskData(invalidCreatedAt)).toBe('invalid-structure');
  });
});

describe('FlowDeskStore runtime-invalid data (F3-001)', () => {
  it('blocks hydration when loaded data has an invalid status or priority', () => {
    const invalidStatusData = {
      projects: [makeProject('p1')],
      tasks: [{ ...makeTask('t1', 'p1'), status: 'doing' }],
      sessions: [],
    } as unknown as FlowDeskData;
    const fake = new FakeStorageService();
    fake.loadResult = { status: 'ok', data: invalidStatusData };
    const store = createStore(fake);

    expect(store.persistenceError()).toEqual({
      kind: 'invalid-data',
      reason: 'invalid-structure',
    });
    expect(store.tasks()).toHaveLength(0);
    expect(store.addProject(newProjectInput)).toEqual({ status: 'blocked' });
    expect(fake.saveCalls).toBe(0);
  });

  it('does not persist or change state on runtime-invalid mutations', () => {
    const fake = new FakeStorageService();
    fake.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject('p1')],
        tasks: [makeTask('t1', 'p1', 'pending')],
        sessions: [],
      },
    };
    const store = createStore(fake);
    const savesBefore = fake.saveCalls;

    const invalidStatusChanges = { status: 'doing' } as unknown as TaskChanges;
    expect(store.updateTask('t1', invalidStatusChanges)).toEqual({
      status: 'invalid',
      reason: 'invalid-structure',
    });
    expect(store.tasks()[0]?.status).toBe('pending');

    const invalidPriorityTask = {
      title: 'Task',
      description: '',
      priority: 'urgent',
      status: 'pending',
      projectId: 'p1',
    } as unknown as Omit<Task, 'id'>;
    expect(store.addTask(invalidPriorityTask)).toEqual({
      status: 'invalid',
      reason: 'invalid-structure',
    });
    expect(store.tasks()).toHaveLength(1);

    const invalidProject = {
      ...newProjectInput,
      technologies: [42],
    } as unknown as NewProject;
    expect(store.addProject(invalidProject)).toEqual({
      status: 'invalid',
      reason: 'invalid-structure',
    });
    expect(store.projects()).toHaveLength(1);

    const invalidDescriptionChanges = { description: 42 } as unknown as ProjectChanges;
    expect(store.updateProject('p1', invalidDescriptionChanges)).toEqual({
      status: 'invalid',
      reason: 'invalid-structure',
    });
    expect(store.projects()[0]?.description).toBe('');

    expect(fake.saveCalls).toBe(savesBefore);
    expect(fake.persisted).toBeNull();
  });
});

describe('FlowDeskStore initialization', () => {
  it('hydrates a valid loaded state', () => {
    const fake = new FakeStorageService();
    fake.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject('p1')],
        tasks: [makeTask('t1', 'p1')],
        sessions: [makeSession('s1', 't1', 'p1')],
      },
    };
    const store = createStore(fake);
    expect(store.projects().map((project) => project.id)).toEqual(['p1']);
    expect(store.tasks()).toHaveLength(1);
    expect(store.sessions()).toHaveLength(1);
    expect(store.persistenceError()).toBeNull();
  });

  it('seeds demo data only when storage is empty and confirms it after saving', () => {
    const fake = new FakeStorageService();
    fake.loadResult = { status: 'empty' };
    const store = createStore(fake);
    expect(store.projects().map((project) => project.id)).toEqual([...DEMO_PROJECT_IDS]);
    expect(fake.saveCalls).toBe(1);
    expect(fake.persisted?.projects).toHaveLength(3);
    expect(store.persistenceError()).toBeNull();
  });

  it('reports a failed seed without blocking later mutations', () => {
    const fake = new FakeStorageService();
    fake.loadResult = { status: 'empty' };
    fake.nextSaveResult = { status: 'quota-exceeded' };
    const store = createStore(fake);
    expect(store.projects()).toHaveLength(0);
    expect(store.persistenceError()).toEqual({ kind: 'quota-exceeded' });

    fake.nextSaveResult = { status: 'ok' };
    expect(store.addProject(newProjectInput)).toEqual({ status: 'ok' });
    expect(store.projects()).toHaveLength(1);
    expect(store.persistenceError()).toBeNull();
  });

  it.each([
    ['corrupt', { status: 'corrupt' } as LoadResult, { kind: 'corrupt' }],
    [
      'incompatible-version',
      { status: 'incompatible-version', foundVersion: 99 } as LoadResult,
      { kind: 'incompatible-version', foundVersion: 99 },
    ],
    ['unavailable', { status: 'unavailable' } as LoadResult, { kind: 'unavailable' }],
  ])('blocks mutations without overwriting when load is %s', (_label, loadResult, expectedError) => {
    const fake = new FakeStorageService();
    fake.loadResult = loadResult;
    const store = createStore(fake);

    expect(store.persistenceError()).toEqual(expectedError);
    expect(store.projects()).toHaveLength(0);
    expect(store.addProject(newProjectInput)).toEqual({ status: 'blocked' });
    expect(store.deleteDemoData()).toEqual({ status: 'blocked' });
    expect(fake.saveCalls).toBe(0);
    expect(fake.persisted).toBeNull();
  });

  it('blocks hydration when referential invariants are broken', () => {
    const fake = new FakeStorageService();
    fake.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject('p1')],
        tasks: [makeTask('t1', 'missing')],
        sessions: [],
      },
    };
    const store = createStore(fake);
    expect(store.persistenceError()).toEqual({ kind: 'invalid-data', reason: 'invalid-reference' });
    expect(store.tasks()).toHaveLength(0);
    expect(store.addProject(newProjectInput)).toEqual({ status: 'blocked' });
    expect(fake.saveCalls).toBe(0);
  });

  it('blocks hydration on inconsistent session relations and invalid durations', () => {
    const inconsistent = new FakeStorageService();
    inconsistent.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject('p1'), makeProject('p2')],
        tasks: [makeTask('t1', 'p1')],
        sessions: [makeSession('s1', 't1', 'p2')],
      },
    };
    expect(createStore(inconsistent).persistenceError()).toEqual({
      kind: 'invalid-data',
      reason: 'inconsistent-relationship',
    });

    const zeroDuration = new FakeStorageService();
    zeroDuration.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject('p1')],
        tasks: [makeTask('t1', 'p1')],
        sessions: [makeSession('s1', 't1', 'p1', 0)],
      },
    };
    expect(createStore(zeroDuration).persistenceError()).toEqual({
      kind: 'invalid-data',
      reason: 'invalid-duration',
    });
  });

  it('copies external references on hydration', () => {
    const data: FlowDeskData = {
      projects: [makeProject('p1')],
      tasks: [],
      sessions: [],
    };
    const fake = new FakeStorageService();
    fake.loadResult = { status: 'ok', data };
    const store = createStore(fake);

    const externalProject = data.projects[0];
    if (externalProject !== undefined) {
      (externalProject.technologies as unknown as string[]).push('Hacked');
      externalProject.name = 'Mutated outside';
    }
    expect(store.projects()[0]?.technologies).toEqual(['Angular']);
    expect(store.projects()[0]?.name).toBe('Project p1');
  });
});

describe('FlowDeskStore projects', () => {
  it('adds a project, persists it and copies its technologies array', () => {
    const fake = new FakeStorageService();
    const store = createStore(fake);
    const technologies = ['TypeScript', 'Angular'];

    expect(store.addProject({ ...newProjectInput, technologies })).toEqual({ status: 'ok' });
    technologies.push('Mutated');

    expect(store.projects()).toHaveLength(1);
    expect(store.projects()[0]?.technologies).toEqual(['TypeScript', 'Angular']);
    expect(fake.persisted?.projects[0]?.technologies).toEqual(['TypeScript', 'Angular']);
    expect(fake.saveCalls).toBe(1);
  });

  it('rejects a project with a blank name without changing state or saving', () => {
    const fake = new FakeStorageService();
    const store = createStore(fake);
    expect(store.addProject({ ...newProjectInput, name: '   ' })).toEqual({
      status: 'invalid',
      reason: 'missing-required-field',
    });
    expect(store.projects()).toHaveLength(0);
    expect(fake.saveCalls).toBe(0);
  });

  it('updates a project immutably and reports not-found for unknown ids', () => {
    const fake = new FakeStorageService();
    fake.loadResult = { status: 'ok', data: { ...emptyData(), projects: [makeProject('p1')] } };
    const store = createStore(fake);
    const before = store.projects();

    expect(store.updateProject('p1', { name: 'Renamed' })).toEqual({ status: 'ok' });
    expect(store.projects()[0]?.name).toBe('Renamed');
    expect(before[0]?.name).toBe('Project p1');

    expect(store.updateProject('missing', { name: 'Nope' })).toEqual({
      status: 'not-found',
      entity: 'project',
    });
    expect(store.updateProject('p1', { name: '' })).toEqual({
      status: 'invalid',
      reason: 'missing-required-field',
    });
    expect(store.projects()[0]?.name).toBe('Renamed');
  });

  it('copies technologies when updating a project', () => {
    const fake = new FakeStorageService();
    fake.loadResult = { status: 'ok', data: { ...emptyData(), projects: [makeProject('p1')] } };
    const store = createStore(fake);
    const technologies = ['TypeScript'];

    expect(store.updateProject('p1', { technologies })).toEqual({ status: 'ok' });
    technologies.push('Mutated');

    expect(store.projects()[0]?.technologies).toEqual(['TypeScript']);
    expect(fake.persisted?.projects[0]?.technologies).toEqual(['TypeScript']);
  });

  it('deletes a project with its tasks and sessions in a single save', () => {
    const fake = new FakeStorageService();
    fake.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject('p1'), makeProject('p2')],
        tasks: [makeTask('t1', 'p1'), makeTask('t2', 'p2')],
        sessions: [makeSession('s1', 't1', 'p1'), makeSession('s2', 't2', 'p2')],
      },
    };
    const store = createStore(fake);
    const savesBefore = fake.saveCalls;

    expect(store.deleteProject('p1')).toEqual({ status: 'ok' });
    expect(fake.saveCalls - savesBefore).toBe(1);
    expect(store.projects().map((project) => project.id)).toEqual(['p2']);
    expect(store.tasks().map((task) => task.id)).toEqual(['t2']);
    expect(store.sessions().map((session) => session.id)).toEqual(['s2']);

    expect(store.deleteProject('p1')).toEqual({ status: 'not-found', entity: 'project' });
  });
});

describe('FlowDeskStore tasks', () => {
  function storeWithProject(): { fake: FakeStorageService; store: FlowDeskStore } {
    const fake = new FakeStorageService();
    fake.loadResult = { status: 'ok', data: { ...emptyData(), projects: [makeProject('p1')] } };
    return { fake, store: createStore(fake) };
  }

  it('adds tasks only to existing projects and requires a title', () => {
    const { fake, store } = storeWithProject();
    expect(
      store.addTask({
        title: 'Real task',
        description: '',
        priority: 'low',
        status: 'pending',
        projectId: 'p1',
      }),
    ).toEqual({ status: 'ok' });
    expect(
      store.addTask({
        title: 'Orphan',
        description: '',
        priority: 'low',
        status: 'pending',
        projectId: 'missing',
      }),
    ).toEqual({ status: 'invalid', reason: 'invalid-reference' });
    expect(
      store.addTask({
        title: ' ',
        description: '',
        priority: 'low',
        status: 'pending',
        projectId: 'p1',
      }),
    ).toEqual({ status: 'invalid', reason: 'missing-required-field' });
    expect(store.tasks()).toHaveLength(1);
    expect(fake.saveCalls).toBe(1);
  });

  it('moves tasks by status and never reassigns their project', () => {
    const { store } = storeWithProject();
    store.addTask({
      title: 'Task',
      description: '',
      priority: 'medium',
      status: 'pending',
      projectId: 'p1',
    });
    const taskId = store.tasks()[0]?.id ?? '';

    expect(store.moveTask(taskId, 'completed')).toEqual({ status: 'ok' });
    expect(store.tasks()[0]?.status).toBe('completed');

    const sneakyChanges = { status: 'pending', projectId: 'p-other' } as unknown as TaskChanges;
    expect(store.updateTask(taskId, sneakyChanges)).toEqual({ status: 'ok' });
    expect(store.tasks()[0]?.projectId).toBe('p1');
    expect(store.tasks()[0]?.status).toBe('pending');

    expect(store.moveTask('missing', 'completed')).toEqual({
      status: 'not-found',
      entity: 'task',
    });
  });

  it('deletes a task together with its sessions', () => {
    const fake = new FakeStorageService();
    fake.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject('p1')],
        tasks: [makeTask('t1', 'p1'), makeTask('t2', 'p1')],
        sessions: [makeSession('s1', 't1', 'p1'), makeSession('s2', 't2', 'p1')],
      },
    };
    const store = createStore(fake);
    expect(store.deleteTask('t1')).toEqual({ status: 'ok' });
    expect(store.tasks().map((task) => task.id)).toEqual(['t2']);
    expect(store.sessions().map((session) => session.id)).toEqual(['s2']);
    expect(store.deleteTask('t1')).toEqual({ status: 'not-found', entity: 'task' });
  });
});

describe('FlowDeskStore sessions', () => {
  function storeWithTask(): FlowDeskStore {
    const fake = new FakeStorageService();
    fake.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject('p1')],
        tasks: [makeTask('t1', 'p1', 'in-progress')],
        sessions: [],
      },
    };
    return createStore(fake);
  }

  it('registers sessions deriving projectId and plannedSeconds from the task', () => {
    const store = storeWithTask();
    expect(
      store.addSession({
        taskId: 't1',
        startedAt: '2026-01-01T10:00:00.000Z',
        endedAt: '2026-01-01T10:25:00.000Z',
        durationSeconds: 1500,
      }),
    ).toEqual({ status: 'ok' });
    const session = store.sessions()[0];
    expect(session?.projectId).toBe('p1');
    expect(session?.plannedSeconds).toBe(POMODORO_SECONDS);
    expect(session?.id).toBeTruthy();
  });

  it('rejects sessions with unknown tasks, non-positive durations or invalid ranges', () => {
    const store = storeWithTask();
    const base = {
      startedAt: '2026-01-01T10:00:00.000Z',
      endedAt: '2026-01-01T10:25:00.000Z',
      durationSeconds: 1500,
    };
    expect(store.addSession({ ...base, taskId: 'missing' })).toEqual({
      status: 'invalid',
      reason: 'invalid-reference',
    });
    expect(store.addSession({ ...base, taskId: 't1', durationSeconds: 0 })).toEqual({
      status: 'invalid',
      reason: 'invalid-duration',
    });
    // NaN no es un número finito representable: lo rechaza la barrera
    // estructural reutilizada de StorageService antes que la invariante.
    expect(store.addSession({ ...base, taskId: 't1', durationSeconds: Number.NaN })).toEqual({
      status: 'invalid',
      reason: 'invalid-structure',
    });
    expect(
      store.addSession({
        ...base,
        taskId: 't1',
        startedAt: '2026-01-01T11:00:00.000Z',
        endedAt: '2026-01-01T10:00:00.000Z',
      }),
    ).toEqual({ status: 'invalid', reason: 'invalid-date-range' });
    expect(store.sessions()).toHaveLength(0);
  });

  it('deletes sessions and reports unknown ids', () => {
    const store = storeWithTask();
    store.addSession({
      taskId: 't1',
      startedAt: '2026-01-01T10:00:00.000Z',
      endedAt: '2026-01-01T10:05:00.000Z',
      durationSeconds: 300,
    });
    const sessionId = store.sessions()[0]?.id ?? '';
    expect(store.deleteSession(sessionId)).toEqual({ status: 'ok' });
    expect(store.sessions()).toHaveLength(0);
    expect(store.deleteSession(sessionId)).toEqual({ status: 'not-found', entity: 'session' });
  });
});

describe('FlowDeskStore persistence failures', () => {
  it('keeps the previous state when saving fails and does not block permanently', () => {
    const fake = new FakeStorageService();
    const store = createStore(fake);

    fake.nextSaveResult = { status: 'quota-exceeded' };
    expect(store.addProject(newProjectInput)).toEqual({
      status: 'persistence-failed',
      error: 'quota-exceeded',
    });
    expect(store.projects()).toHaveLength(0);
    expect(store.persistenceError()).toEqual({ kind: 'quota-exceeded' });

    fake.nextSaveResult = { status: 'ok' };
    expect(store.addProject(newProjectInput)).toEqual({ status: 'ok' });
    expect(store.projects()).toHaveLength(1);
    expect(store.persistenceError()).toBeNull();
  });

  it('keeps the previous state when a cascading delete cannot be persisted', () => {
    const fake = new FakeStorageService();
    fake.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject('p1')],
        tasks: [makeTask('t1', 'p1')],
        sessions: [makeSession('s1', 't1', 'p1')],
      },
    };
    const store = createStore(fake);

    fake.nextSaveResult = { status: 'quota-exceeded' };
    expect(store.deleteProject('p1')).toEqual({
      status: 'persistence-failed',
      error: 'quota-exceeded',
    });
    expect(store.projects()).toHaveLength(1);
    expect(store.tasks()).toHaveLength(1);
    expect(store.sessions()).toHaveLength(1);
    expect(store.persistenceError()).toEqual({ kind: 'quota-exceeded' });
  });

  it('keeps the previous state when an update cannot be persisted and allows a retry', () => {
    const fake = new FakeStorageService();
    fake.loadResult = { status: 'ok', data: { ...emptyData(), projects: [makeProject('p1')] } };
    const store = createStore(fake);

    fake.nextSaveResult = { status: 'unavailable' };
    expect(store.updateProject('p1', { name: 'Renamed' })).toEqual({
      status: 'persistence-failed',
      error: 'unavailable',
    });
    expect(store.projects()[0]?.name).toBe('Project p1');

    fake.nextSaveResult = { status: 'ok' };
    expect(store.updateProject('p1', { name: 'Renamed' })).toEqual({ status: 'ok' });
    expect(store.projects()[0]?.name).toBe('Renamed');
    expect(store.persistenceError()).toBeNull();
  });
});

describe('FlowDeskStore derived state', () => {
  it('recomputes dashboard statistics reactively from mutations', () => {
    const fake = new FakeStorageService();
    fake.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject('p1')],
        tasks: [makeTask('t1', 'p1', 'completed'), makeTask('t2', 'p1', 'pending')],
        sessions: [makeSession('s1', 't1', 'p1', 600)],
      },
    };
    const store = createStore(fake);

    let stats = store.dashboardStats();
    expect(stats.activeProjects).toBe(1);
    expect(stats.completedTasks).toBe(1);
    expect(stats.pendingTasks).toBe(1);
    expect(stats.totalFocusSeconds).toBe(600);
    expect(stats.progressByProject).toEqual({ p1: 50 });

    expect(store.moveTask('t2', 'completed')).toEqual({ status: 'ok' });
    stats = store.dashboardStats();
    expect(stats.completedProjects).toBe(1);
    expect(stats.activeProjects).toBe(0);
    expect(stats.progressByProject).toEqual({ p1: 100 });
  });
});

describe('FlowDeskStore demo data', () => {
  it('deletes only demo data and preserves user data', () => {
    const demoProjectId = DEMO_PROJECT_IDS[0] ?? 'demo-project-1';
    const fake = new FakeStorageService();
    fake.loadResult = {
      status: 'ok',
      data: {
        projects: [makeProject(demoProjectId, 'Demo'), makeProject('user-1', 'Mine')],
        tasks: [makeTask('demo-task', demoProjectId), makeTask('user-task', 'user-1')],
        sessions: [
          makeSession('demo-session', 'demo-task', demoProjectId),
          makeSession('user-session', 'user-task', 'user-1'),
        ],
      },
    };
    const store = createStore(fake);
    const savesBefore = fake.saveCalls;

    expect(store.deleteDemoData()).toEqual({ status: 'ok' });
    expect(fake.saveCalls - savesBefore).toBe(1);
    expect(store.projects().map((project) => project.id)).toEqual(['user-1']);
    expect(store.tasks().map((task) => task.id)).toEqual(['user-task']);
    expect(store.sessions().map((session) => session.id)).toEqual(['user-session']);
  });

  it('is a no-op without saving when there is no demo data', () => {
    const fake = new FakeStorageService();
    fake.loadResult = { status: 'ok', data: { ...emptyData(), projects: [makeProject('p1')] } };
    const store = createStore(fake);
    expect(store.deleteDemoData()).toEqual({ status: 'ok' });
    expect(fake.saveCalls).toBe(0);
    expect(store.projects()).toHaveLength(1);
  });

  it('does not reseed after demo data is deleted and the store is recreated', () => {
    const fake = new FakeStorageService();
    fake.loadResult = { status: 'empty' };
    fake.simulated = true;
    const first = createStore(fake);
    expect(first.projects()).toHaveLength(3);

    expect(first.deleteDemoData()).toEqual({ status: 'ok' });
    expect(first.projects()).toHaveLength(0);

    const savesBefore = fake.saveCalls;
    const second = createStore(fake);
    expect(second.projects()).toHaveLength(0);
    expect(fake.saveCalls).toBe(savesBefore);
  });
});
