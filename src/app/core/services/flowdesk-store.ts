import { computed, inject, Injectable, signal, type WritableSignal } from '@angular/core';
import type { TaskStatus } from '../models/enums';
import type { FocusSession } from '../models/focus-session';
import type { Project } from '../models/project';
import type { Task } from '../models/task';
import { POMODORO_SECONDS } from '../utils/constants';
import { createId } from '../utils/ids';
import { createSeedData, DEMO_PROJECT_IDS } from '../utils/seed';
import { dashboardStats as computeDashboardStats, type DashboardStats } from '../utils/stats';
import { hasValidStructure, StorageService, type FlowDeskData, type SaveResult } from './storage';

/** Error de persistencia visible para la interfaz (señal `persistenceError`). */
export type PersistenceError =
  | { readonly kind: 'corrupt' }
  | { readonly kind: 'incompatible-version'; readonly foundVersion: number }
  | { readonly kind: 'unavailable' }
  | { readonly kind: 'quota-exceeded' }
  | { readonly kind: 'invalid-data'; readonly reason: ValidationIssue };

export type ValidationIssue =
  | 'invalid-structure'
  | 'empty-id'
  | 'duplicate-id'
  | 'missing-required-field'
  | 'invalid-date'
  | 'invalid-duration'
  | 'invalid-date-range'
  | 'invalid-reference'
  | 'inconsistent-relationship';

export type EntityKind = 'project' | 'task' | 'session';

export type MutationResult =
  | { readonly status: 'ok' }
  | { readonly status: 'blocked' }
  | { readonly status: 'not-found'; readonly entity: EntityKind }
  | { readonly status: 'invalid'; readonly reason: ValidationIssue }
  | {
      readonly status: 'persistence-failed';
      readonly error: 'quota-exceeded' | 'unavailable';
    };

export type NewProject = Omit<Project, 'id'>;
export type ProjectChanges = Partial<Omit<Project, 'id'>>;
export type NewTask = Omit<Task, 'id'>;
export type TaskChanges = Partial<Omit<Task, 'id' | 'projectId'>>;

export interface NewSession {
  readonly taskId: string;
  readonly startedAt: string;
  readonly endedAt: string;
  readonly durationSeconds: number;
  readonly plannedSeconds?: number;
}

const EMPTY_DATA: FlowDeskData = { projects: [], tasks: [], sessions: [] };

const ISO_DATE_PATTERN =
  /^\d{4}-\d{2}-\d{2}(?:T\d{2}:\d{2}(?::\d{2}(?:\.\d{1,9})?)?(?:Z|[+-]\d{2}:\d{2})?)?$/;
const ISO_DATE_PART_PATTERN = /^(\d{4})-(\d{2})-(\d{2})/;

function isNonBlank(value: string): boolean {
  return value.trim().length > 0;
}

/** Fecha ISO 8601 válida: formato y componentes reales de calendario. */
export function isValidIsoDateString(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) {
    return false;
  }
  const parts = ISO_DATE_PART_PATTERN.exec(value);
  if (parts === null) {
    return false;
  }
  const yearText: string | undefined = parts[1];
  const monthText: string | undefined = parts[2];
  const dayText: string | undefined = parts[3];
  if (yearText === undefined || monthText === undefined || dayText === undefined) {
    return false;
  }
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const utcDate = new Date(Date.UTC(year, month - 1, day));
  return (
    utcDate.getUTCFullYear() === year &&
    utcDate.getUTCMonth() === month - 1 &&
    utcDate.getUTCDate() === day &&
    !Number.isNaN(Date.parse(value))
  );
}

/**
 * Invariantes de dominio sobre un estado completo. Pura: devuelve el primer
 * problema encontrado o null si el estado es válido (ADR-0002 D06).
 *
 * Primera barrera: la validación estructural reutilizada de StorageService
 * (`hasValidStructure`, los mismos parsers de la carga), que garantiza en
 * runtime los tipos de cada campo y de los anidados (`technologies`,
 * `description`, fechas como string) y los enums `status`/`priority`.
 * Después se comprueban las invariantes de dominio (ids, obligatorios,
 * fechas ISO, duraciones e integridad referencial).
 */
export function validateFlowDeskData(data: FlowDeskData): ValidationIssue | null {
  if (!hasValidStructure(data)) {
    return 'invalid-structure';
  }
  const projectIds = new Set<string>();
  for (const project of data.projects) {
    if (!isNonBlank(project.id)) {
      return 'empty-id';
    }
    if (projectIds.has(project.id)) {
      return 'duplicate-id';
    }
    projectIds.add(project.id);
    if (!isNonBlank(project.name)) {
      return 'missing-required-field';
    }
    if (!isValidIsoDateString(project.createdAt)) {
      return 'invalid-date';
    }
    if (project.deadline !== undefined && !isValidIsoDateString(project.deadline)) {
      return 'invalid-date';
    }
  }

  const taskById = new Map<string, Task>();
  for (const task of data.tasks) {
    if (!isNonBlank(task.id)) {
      return 'empty-id';
    }
    if (taskById.has(task.id)) {
      return 'duplicate-id';
    }
    taskById.set(task.id, task);
    if (!isNonBlank(task.title)) {
      return 'missing-required-field';
    }
    if (!projectIds.has(task.projectId)) {
      return 'invalid-reference';
    }
  }

  const sessionIds = new Set<string>();
  for (const session of data.sessions) {
    if (!isNonBlank(session.id)) {
      return 'empty-id';
    }
    if (sessionIds.has(session.id)) {
      return 'duplicate-id';
    }
    sessionIds.add(session.id);
    const task = taskById.get(session.taskId);
    if (task === undefined) {
      return 'invalid-reference';
    }
    if (session.projectId !== task.projectId) {
      return 'inconsistent-relationship';
    }
    if (!isValidIsoDateString(session.startedAt) || !isValidIsoDateString(session.endedAt)) {
      return 'invalid-date';
    }
    if (
      !Number.isFinite(session.durationSeconds) ||
      session.durationSeconds <= 0 ||
      !Number.isFinite(session.plannedSeconds) ||
      session.plannedSeconds <= 0
    ) {
      return 'invalid-duration';
    }
    if (Date.parse(session.endedAt) < Date.parse(session.startedAt)) {
      return 'invalid-date-range';
    }
  }

  return null;
}

function copyProject(project: Project): Project {
  return { ...project, technologies: [...project.technologies] };
}

function copyFlowDeskData(data: FlowDeskData): FlowDeskData {
  return {
    projects: data.projects.map(copyProject),
    tasks: data.tasks.map((task) => ({ ...task })),
    sessions: data.sessions.map((session) => ({ ...session })),
  };
}

function toPersistenceError(saveResult: Exclude<SaveResult, { readonly status: 'ok' }>): PersistenceError {
  return saveResult.status === 'quota-exceeded'
    ? { kind: 'quota-exceeded' }
    : { kind: 'unavailable' };
}

/**
 * Único store del dominio (ADR-0002). Una sola señal escribible privada con
 * el estado completo; toda mutación sigue el patrón: comprobar bloqueo →
 * candidato → validar invariantes → persistir → confirmar. Si el guardado
 * falla, el estado anterior se conserva y el error queda en `persistenceError`
 * sin bloquear permanentemente. Con datos corruptos, incompatibles o
 * inaccesibles al cargar, el store queda bloqueado y nunca los sobrescribe.
 */
@Injectable({ providedIn: 'root' })
export class FlowDeskStore {
  readonly #storage = inject(StorageService);
  readonly #dataSignal: WritableSignal<FlowDeskData> = signal(EMPTY_DATA);
  readonly #persistenceErrorSignal = signal<PersistenceError | null>(null);
  #blocked = false;

  readonly projects = computed((): readonly Project[] => this.#dataSignal().projects);
  readonly tasks = computed((): readonly Task[] => this.#dataSignal().tasks);
  readonly sessions = computed((): readonly FocusSession[] => this.#dataSignal().sessions);
  readonly persistenceError = this.#persistenceErrorSignal.asReadonly();
  readonly dashboardStats = computed(
    (): DashboardStats =>
      computeDashboardStats(
        this.#dataSignal().projects,
        this.#dataSignal().tasks,
        this.#dataSignal().sessions,
      ),
  );

  constructor() {
    this.initialize();
  }

  addProject(input: NewProject): MutationResult {
    const blockedResult = this.blockedResult();
    if (blockedResult !== null) {
      return blockedResult;
    }
    const project: Project = {
      id: createId(),
      name: input.name,
      description: input.description,
      technologies: [...input.technologies],
      createdAt: input.createdAt,
      ...(input.deadline !== undefined ? { deadline: input.deadline } : {}),
      ...(input.githubRepo !== undefined ? { githubRepo: input.githubRepo } : {}),
    };
    const current = this.#dataSignal();
    return this.commit({ ...current, projects: [...current.projects, project] });
  }

  updateProject(projectId: string, changes: ProjectChanges): MutationResult {
    const blockedResult = this.blockedResult();
    if (blockedResult !== null) {
      return blockedResult;
    }
    const current = this.#dataSignal();
    const existing = current.projects.find((project) => project.id === projectId);
    if (existing === undefined) {
      return { status: 'not-found', entity: 'project' };
    }
    const updated: Project = {
      ...existing,
      technologies: [...existing.technologies],
    };
    if ('name' in changes && changes.name !== undefined) {
      updated.name = changes.name;
    }
    if ('description' in changes && changes.description !== undefined) {
      updated.description = changes.description;
    }
    if ('technologies' in changes && changes.technologies !== undefined) {
      updated.technologies = [...changes.technologies];
    }
    if ('createdAt' in changes && changes.createdAt !== undefined) {
      updated.createdAt = changes.createdAt;
    }
    if ('deadline' in changes) {
      if (changes.deadline === undefined) {
        delete updated.deadline;
      } else {
        updated.deadline = changes.deadline;
      }
    }
    if ('githubRepo' in changes) {
      if (changes.githubRepo === undefined) {
        delete updated.githubRepo;
      } else {
        updated.githubRepo = changes.githubRepo;
      }
    }
    return this.commit({
      ...current,
      projects: current.projects.map((project) =>
        project.id === projectId ? updated : copyProject(project),
      ),
    });
  }

  deleteProject(projectId: string): MutationResult {
    const blockedResult = this.blockedResult();
    if (blockedResult !== null) {
      return blockedResult;
    }
    const current = this.#dataSignal();
    if (!current.projects.some((project) => project.id === projectId)) {
      return { status: 'not-found', entity: 'project' };
    }
    const removedTaskIds = new Set(
      current.tasks
        .filter((task) => task.projectId === projectId)
        .map((task) => task.id),
    );
    return this.commit({
      projects: current.projects.filter((project) => project.id !== projectId),
      tasks: current.tasks.filter((task) => task.projectId !== projectId),
      sessions: current.sessions.filter(
        (session) => session.projectId !== projectId && !removedTaskIds.has(session.taskId),
      ),
    });
  }

  addTask(input: NewTask): MutationResult {
    const blockedResult = this.blockedResult();
    if (blockedResult !== null) {
      return blockedResult;
    }
    const task: Task = {
      id: createId(),
      title: input.title,
      description: input.description,
      priority: input.priority,
      status: input.status,
      projectId: input.projectId,
    };
    const current = this.#dataSignal();
    return this.commit({ ...current, tasks: [...current.tasks, task] });
  }

  updateTask(taskId: string, changes: TaskChanges): MutationResult {
    const blockedResult = this.blockedResult();
    if (blockedResult !== null) {
      return blockedResult;
    }
    const current = this.#dataSignal();
    const existing = current.tasks.find((task) => task.id === taskId);
    if (existing === undefined) {
      return { status: 'not-found', entity: 'task' };
    }
    // projectId nunca se reaplica: una tarea no cambia de proyecto (ADR D07).
    const updated: Task = { ...existing };
    if ('title' in changes && changes.title !== undefined) {
      updated.title = changes.title;
    }
    if ('description' in changes && changes.description !== undefined) {
      updated.description = changes.description;
    }
    if ('priority' in changes && changes.priority !== undefined) {
      updated.priority = changes.priority;
    }
    if ('status' in changes && changes.status !== undefined) {
      updated.status = changes.status;
    }
    return this.commit({
      ...current,
      tasks: current.tasks.map((task) => (task.id === taskId ? updated : { ...task })),
    });
  }

  moveTask(taskId: string, status: TaskStatus): MutationResult {
    return this.updateTask(taskId, { status });
  }

  deleteTask(taskId: string): MutationResult {
    const blockedResult = this.blockedResult();
    if (blockedResult !== null) {
      return blockedResult;
    }
    const current = this.#dataSignal();
    if (!current.tasks.some((task) => task.id === taskId)) {
      return { status: 'not-found', entity: 'task' };
    }
    return this.commit({
      ...current,
      tasks: current.tasks.filter((task) => task.id !== taskId),
      sessions: current.sessions.filter((session) => session.taskId !== taskId),
    });
  }

  addSession(input: NewSession): MutationResult {
    const blockedResult = this.blockedResult();
    if (blockedResult !== null) {
      return blockedResult;
    }
    const current = this.#dataSignal();
    const task = current.tasks.find((candidate) => candidate.id === input.taskId);
    if (task === undefined) {
      return { status: 'invalid', reason: 'invalid-reference' };
    }
    const session: FocusSession = {
      id: createId(),
      taskId: task.id,
      projectId: task.projectId,
      startedAt: input.startedAt,
      endedAt: input.endedAt,
      durationSeconds: input.durationSeconds,
      plannedSeconds: input.plannedSeconds ?? POMODORO_SECONDS,
    };
    return this.commit({ ...current, sessions: [...current.sessions, session] });
  }

  deleteSession(sessionId: string): MutationResult {
    const blockedResult = this.blockedResult();
    if (blockedResult !== null) {
      return blockedResult;
    }
    const current = this.#dataSignal();
    if (!current.sessions.some((session) => session.id === sessionId)) {
      return { status: 'not-found', entity: 'session' };
    }
    return this.commit({
      ...current,
      sessions: current.sessions.filter((session) => session.id !== sessionId),
    });
  }

  /** Elimina solo los proyectos demo y sus cascadas; los datos del usuario se conservan. */
  deleteDemoData(): MutationResult {
    const blockedResult = this.blockedResult();
    if (blockedResult !== null) {
      return blockedResult;
    }
    const current = this.#dataSignal();
    const demoProjectIds = new Set(DEMO_PROJECT_IDS);
    const hasDemoData = current.projects.some((project) => demoProjectIds.has(project.id));
    if (!hasDemoData) {
      return { status: 'ok' };
    }
    const removedTaskIds = new Set(
      current.tasks
        .filter((task) => demoProjectIds.has(task.projectId))
        .map((task) => task.id),
    );
    return this.commit({
      projects: current.projects.filter((project) => !demoProjectIds.has(project.id)),
      tasks: current.tasks.filter((task) => !demoProjectIds.has(task.projectId)),
      sessions: current.sessions.filter(
        (session) =>
          !demoProjectIds.has(session.projectId) && !removedTaskIds.has(session.taskId),
      ),
    });
  }

  private initialize(): void {
    const loadResult = this.#storage.load();
    switch (loadResult.status) {
      case 'ok': {
        const issue = validateFlowDeskData(loadResult.data);
        if (issue !== null) {
          this.block({ kind: 'invalid-data', reason: issue });
          return;
        }
        this.#dataSignal.set(copyFlowDeskData(loadResult.data));
        return;
      }
      case 'empty':
        this.seedInitialData();
        return;
      case 'corrupt':
        this.block({ kind: 'corrupt' });
        return;
      case 'incompatible-version':
        this.block({
          kind: 'incompatible-version',
          foundVersion: loadResult.foundVersion,
        });
        return;
      case 'unavailable':
        this.block({ kind: 'unavailable' });
        return;
    }
  }

  private seedInitialData(): void {
    const seedData = createSeedData();
    const seedIssue = validateFlowDeskData(seedData);
    if (seedIssue !== null) {
      this.block({ kind: 'invalid-data', reason: seedIssue });
      return;
    }
    const saveResult = this.#storage.save(seedData);
    if (saveResult.status === 'ok') {
      this.#dataSignal.set(copyFlowDeskData(seedData));
      this.#persistenceErrorSignal.set(null);
      return;
    }
    // La siembra falló: se informa sin bloquear; el estado queda vacío y la
    // primera mutación posterior podrá persistir los datos del usuario.
    this.#persistenceErrorSignal.set(toPersistenceError(saveResult));
  }

  private block(error: PersistenceError): void {
    this.#blocked = true;
    this.#persistenceErrorSignal.set(error);
  }

  private blockedResult(): MutationResult | null {
    return this.#blocked ? { status: 'blocked' } : null;
  }

  private commit(candidate: FlowDeskData): MutationResult {
    const blockedResult = this.blockedResult();
    if (blockedResult !== null) {
      return blockedResult;
    }
    const issue = validateFlowDeskData(candidate);
    if (issue !== null) {
      return { status: 'invalid', reason: issue };
    }
    const saveResult = this.#storage.save(candidate);
    if (saveResult.status !== 'ok') {
      this.#persistenceErrorSignal.set(toPersistenceError(saveResult));
      return { status: 'persistence-failed', error: saveResult.status };
    }
    this.#dataSignal.set(candidate);
    this.#persistenceErrorSignal.set(null);
    return { status: 'ok' };
  }
}

