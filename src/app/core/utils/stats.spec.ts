import type { TaskStatus } from '../models/enums';
import type { FocusSession } from '../models/focus-session';
import type { Project } from '../models/project';
import type { Task } from '../models/task';
import { POMODORO_SECONDS } from './constants';
import { dashboardStats, isProjectCompleted, projectProgress } from './stats';

function makeProject(id: string): Project {
  return {
    id,
    name: `Project ${id}`,
    description: '',
    technologies: [],
    createdAt: '2026-01-01T00:00:00.000Z',
  };
}

function makeTask(id: string, projectId: string, status: TaskStatus): Task {
  return {
    id,
    title: `Task ${id}`,
    description: '',
    priority: 'medium',
    status,
    projectId,
  };
}

function makeSession(id: string, taskId: string, projectId: string, durationSeconds: number): FocusSession {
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

describe('projectProgress', () => {
  it('returns 0 when the project has no tasks', () => {
    expect(projectProgress('p1', [])).toBe(0);
    expect(projectProgress('p1', [makeTask('t1', 'p2', 'completed')])).toBe(0);
  });

  it('returns a fractional percentage without rounding', () => {
    const tasks = [
      makeTask('t1', 'p1', 'completed'),
      makeTask('t2', 'p1', 'pending'),
      makeTask('t3', 'p1', 'in-progress'),
    ];
    const progress = projectProgress('p1', tasks);
    expect(progress).toBeCloseTo(100 / 3);
    expect(progress).not.toBe(33);
  });

  it('returns 100 when all tasks are completed and 50 for half', () => {
    expect(
      projectProgress('p1', [makeTask('t1', 'p1', 'completed'), makeTask('t2', 'p1', 'completed')]),
    ).toBe(100);
    expect(
      projectProgress('p1', [makeTask('t1', 'p1', 'completed'), makeTask('t2', 'p1', 'pending')]),
    ).toBe(50);
  });
});

describe('isProjectCompleted', () => {
  it('is false for a project with no tasks', () => {
    expect(isProjectCompleted('p1', [])).toBe(false);
  });

  it('is false when no task is completed', () => {
    expect(
      isProjectCompleted('p1', [
        makeTask('t1', 'p1', 'pending'),
        makeTask('t2', 'p1', 'in-progress'),
      ]),
    ).toBe(false);
  });

  it('is true only when there is at least one task and all are completed', () => {
    expect(isProjectCompleted('p1', [makeTask('t1', 'p1', 'completed')])).toBe(true);
    expect(
      isProjectCompleted('p1', [
        makeTask('t1', 'p1', 'completed'),
        makeTask('t2', 'p1', 'in-progress'),
      ]),
    ).toBe(false);
    expect(
      isProjectCompleted('p1', [
        makeTask('t1', 'p1', 'completed'),
        makeTask('t2', 'p2', 'pending'),
      ]),
    ).toBe(true);
  });
});

describe('dashboardStats', () => {
  it('counts pending, in-progress and completed tasks separately', () => {
    const projects = [makeProject('p1')];
    const tasks = [
      makeTask('t1', 'p1', 'pending'),
      makeTask('t2', 'p1', 'pending'),
      makeTask('t3', 'p1', 'in-progress'),
      makeTask('t4', 'p1', 'completed'),
    ];
    const stats = dashboardStats(projects, tasks, []);
    expect(stats.pendingTasks).toBe(2);
    expect(stats.inProgressTasks).toBe(1);
    expect(stats.completedTasks).toBe(1);
  });

  it('derives active and completed projects from tasks', () => {
    const projects = [makeProject('p1'), makeProject('p2'), makeProject('p3')];
    const tasks = [
      makeTask('t1', 'p1', 'completed'),
      makeTask('t2', 'p2', 'completed'),
      makeTask('t3', 'p2', 'pending'),
    ];
    const stats = dashboardStats(projects, tasks, []);
    // p1 completed; p2 mixed (active); p3 no tasks (active).
    expect(stats.completedProjects).toBe(1);
    expect(stats.activeProjects).toBe(2);
  });

  it('includes the individual progress of every project', () => {
    const projects = [makeProject('p1'), makeProject('p2'), makeProject('p3'), makeProject('p4')];
    const tasks = [
      // p1: no tasks -> 0.
      // p2: tasks but none completed -> 0.
      makeTask('t1', 'p2', 'pending'),
      makeTask('t2', 'p2', 'in-progress'),
      // p3: partially completed -> 50.
      makeTask('t3', 'p3', 'completed'),
      makeTask('t4', 'p3', 'pending'),
      // p4: all completed -> 100.
      makeTask('t5', 'p4', 'completed'),
      makeTask('t6', 'p4', 'completed'),
      // Orphan task: must not create an entry for a non-existent project.
      makeTask('t7', 'missing', 'completed'),
    ];
    const stats = dashboardStats(projects, tasks, []);
    expect(stats.progressByProject).toEqual({ p1: 0, p2: 0, p3: 50, p4: 100 });
  });

  it('returns a fresh progressByProject object on each call', () => {
    const projects = [makeProject('p1')];
    const tasks = [makeTask('t1', 'p1', 'completed')];
    expect(dashboardStats(projects, tasks, []).progressByProject).not.toBe(
      dashboardStats(projects, tasks, []).progressByProject,
    );
  });

  it('excludes orphan tasks whose project does not exist', () => {
    const projects = [makeProject('p1')];
    const tasks = [
      makeTask('t1', 'p1', 'pending'),
      makeTask('t2', 'missing', 'pending'),
      makeTask('t3', 'missing', 'in-progress'),
      makeTask('t4', 'missing', 'completed'),
    ];
    const stats = dashboardStats(projects, tasks, []);
    expect(stats.pendingTasks).toBe(1);
    expect(stats.inProgressTasks).toBe(0);
    expect(stats.completedTasks).toBe(0);
  });

  it('does not let orphan tasks affect project completion or progress', () => {
    const projects = [makeProject('p1')];
    const tasks = [
      makeTask('t1', 'p1', 'completed'),
      makeTask('t2', 'missing', 'pending'),
    ];
    const stats = dashboardStats(projects, tasks, []);
    expect(stats.completedProjects).toBe(1);
    expect(stats.activeProjects).toBe(0);
    expect(stats.progressByProject).toEqual({ p1: 100 });
  });

  it('excludes orphan sessions whose task does not exist', () => {
    const projects = [makeProject('p1')];
    const tasks = [makeTask('t1', 'p1', 'completed')];
    const sessions = [
      makeSession('s1', 't1', 'p1', 1500),
      makeSession('s2', 'missing', 'p1', 600),
    ];
    expect(dashboardStats(projects, tasks, sessions).totalFocusSeconds).toBe(1500);
  });

  it('excludes sessions whose project does not exist or whose relation is inconsistent', () => {
    const projects = [makeProject('p1'), makeProject('p2')];
    const tasks = [
      makeTask('t1', 'p1', 'completed'),
      makeTask('t2', 'p2', 'completed'),
      makeTask('t3', 'missing', 'pending'),
    ];
    const sessions = [
      makeSession('s1', 't1', 'p1', 1500),
      // Inconsistent: t1 belongs to p1, not p2.
      makeSession('s2', 't1', 'p2', 600),
      // Project does not exist.
      makeSession('s3', 't2', 'missing', 600),
      // Task is orphan (its project does not exist).
      makeSession('s4', 't3', 'missing', 600),
    ];
    expect(dashboardStats(projects, tasks, sessions).totalFocusSeconds).toBe(1500);
  });

  it('sums durationSeconds of valid sessions only', () => {
    const projects = [makeProject('p1')];
    const tasks = [makeTask('t1', 'p1', 'in-progress')];
    const sessions = [makeSession('s1', 't1', 'p1', 300), makeSession('s2', 't1', 'p1', 900)];
    expect(dashboardStats(projects, tasks, sessions).totalFocusSeconds).toBe(1200);
  });

  it('returns zeros for empty collections', () => {
    expect(dashboardStats([], [], [])).toEqual({
      activeProjects: 0,
      completedProjects: 0,
      pendingTasks: 0,
      inProgressTasks: 0,
      completedTasks: 0,
      totalFocusSeconds: 0,
      progressByProject: {},
    });
  });

  it('does not mutate its inputs', () => {
    const projects = [makeProject('p1'), makeProject('p2')];
    const tasks = [
      makeTask('t1', 'p1', 'completed'),
      makeTask('t2', 'p1', 'in-progress'),
      makeTask('t3', 'missing', 'pending'),
    ];
    const sessions = [makeSession('s1', 't1', 'p1', 1500), makeSession('s2', 't1', 'p2', 600)];

    const snapshot = JSON.stringify({ projects, tasks, sessions });

    // Freezing turns any mutation attempt into a TypeError in strict mode.
    for (const project of projects) {
      Object.freeze(project);
    }
    for (const task of tasks) {
      Object.freeze(task);
    }
    for (const session of sessions) {
      Object.freeze(session);
    }
    Object.freeze(projects);
    Object.freeze(tasks);
    Object.freeze(sessions);

    projectProgress('p1', tasks);
    isProjectCompleted('p1', tasks);
    dashboardStats(projects, tasks, sessions);

    expect(JSON.stringify({ projects, tasks, sessions })).toBe(snapshot);
  });
});
