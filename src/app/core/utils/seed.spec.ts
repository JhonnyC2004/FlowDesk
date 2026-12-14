import { POMODORO_SECONDS } from './constants';
import { DEMO_PROJECT_IDS, createSeedData } from './seed';

describe('createSeedData', () => {
  it('creates exactly three demo projects with the deterministic ids', () => {
    const data = createSeedData();
    expect(data.projects).toHaveLength(3);
    expect(data.projects.map((project) => project.id)).toEqual([...DEMO_PROJECT_IDS]);
  });

  it('creates tasks and sessions with valid referential integrity', () => {
    const data = createSeedData();
    const projectIds = new Set(data.projects.map((project) => project.id));
    const taskById = new Map(data.tasks.map((task) => [task.id, task] as const));

    expect(data.tasks.length).toBeGreaterThan(0);
    for (const task of data.tasks) {
      expect(projectIds.has(task.projectId)).toBe(true);
      expect(task.title.trim().length).toBeGreaterThan(0);
    }

    expect(data.sessions.length).toBeGreaterThan(0);
    for (const session of data.sessions) {
      const task = taskById.get(session.taskId);
      expect(task).toBeDefined();
      expect(session.projectId).toBe(task?.projectId);
      expect(session.durationSeconds).toBeGreaterThan(0);
      expect(session.plannedSeconds).toBe(POMODORO_SECONDS);
    }
  });

  it('uses unique ids across every collection', () => {
    const data = createSeedData();
    const ids = [
      ...data.projects.map((project) => project.id),
      ...data.tasks.map((task) => task.id),
      ...data.sessions.map((session) => session.id),
    ];
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('returns fresh objects on each call', () => {
    const first = createSeedData();
    const second = createSeedData();
    expect(first).toEqual(second);
    expect(first.projects).not.toBe(second.projects);
    expect(first.projects[0]?.technologies).not.toBe(second.projects[0]?.technologies);
  });
});
