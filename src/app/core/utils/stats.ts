import type { TaskStatus } from '../models/enums';
import type { FocusSession } from '../models/focus-session';
import type { Project } from '../models/project';
import type { Task } from '../models/task';

export interface DashboardStats {
  activeProjects: number;
  completedProjects: number;
  pendingTasks: number;
  inProgressTasks: number;
  completedTasks: number;
  totalFocusSeconds: number;
  progressByProject: Readonly<Record<string, number>>;
}

function tasksForProject(projectId: string, tasks: readonly Task[]): readonly Task[] {
  return tasks.filter((task) => task.projectId === projectId);
}

function countTasksWithStatus(tasks: readonly Task[], status: TaskStatus): number {
  return tasks.reduce((count, task) => (task.status === status ? count + 1 : count), 0);
}

export function projectProgress(projectId: string, tasks: readonly Task[]): number {
  const projectTasks = tasksForProject(projectId, tasks);
  if (projectTasks.length === 0) {
    return 0;
  }
  return (countTasksWithStatus(projectTasks, 'completed') / projectTasks.length) * 100;
}

export function isProjectCompleted(projectId: string, tasks: readonly Task[]): boolean {
  const projectTasks = tasksForProject(projectId, tasks);
  return (
    projectTasks.length > 0 &&
    countTasksWithStatus(projectTasks, 'completed') === projectTasks.length
  );
}

export function dashboardStats(
  projects: readonly Project[],
  tasks: readonly Task[],
  sessions: readonly FocusSession[],
): DashboardStats {
  const projectIds = new Set(projects.map((project) => project.id));
  const validTasks = tasks.filter((task) => projectIds.has(task.projectId));
  const taskById = new Map(validTasks.map((task) => [task.id, task] as const));

  const validSessions = sessions.filter((session) => {
    const task = taskById.get(session.taskId);
    return task !== undefined && task.projectId === session.projectId;
  });

  const completedProjects = projects.reduce(
    (count, project) => (isProjectCompleted(project.id, validTasks) ? count + 1 : count),
    0,
  );

  const progressByProject = Object.fromEntries(
    projects.map((project) => [project.id, projectProgress(project.id, validTasks)] as const),
  );

  return {
    activeProjects: projects.length - completedProjects,
    completedProjects,
    pendingTasks: countTasksWithStatus(validTasks, 'pending'),
    inProgressTasks: countTasksWithStatus(validTasks, 'in-progress'),
    completedTasks: countTasksWithStatus(validTasks, 'completed'),
    totalFocusSeconds: validSessions.reduce(
      (total, session) => total + session.durationSeconds,
      0,
    ),
    progressByProject,
  };
}
