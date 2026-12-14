import { Injectable } from '@angular/core';
import type { Priority, TaskStatus } from '../models/enums';
import type { FocusSession } from '../models/focus-session';
import type { Project } from '../models/project';
import type { Task } from '../models/task';
import { STORAGE_KEY, STORAGE_SCHEMA_VERSION } from '../utils/constants';

/** Datos del dominio en su forma persistida (sin el sobre versionado). */
export interface FlowDeskData {
  readonly projects: readonly Project[];
  readonly tasks: readonly Task[];
  readonly sessions: readonly FocusSession[];
}

export type LoadResult =
  | { readonly status: 'ok'; readonly data: FlowDeskData }
  | { readonly status: 'empty' }
  | { readonly status: 'corrupt' }
  | { readonly status: 'incompatible-version'; readonly foundVersion: number }
  | { readonly status: 'unavailable' };

export type SaveResult =
  | { readonly status: 'ok' }
  | { readonly status: 'quota-exceeded' }
  | { readonly status: 'unavailable' };

const TASK_STATUSES: readonly TaskStatus[] = ['pending', 'in-progress', 'completed'];
const PRIORITIES: readonly Priority[] = ['low', 'medium', 'high'];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isTaskStatus(value: unknown): value is TaskStatus {
  return typeof value === 'string' && TASK_STATUSES.includes(value as TaskStatus);
}

function isPriority(value: unknown): value is Priority {
  return typeof value === 'string' && PRIORITIES.includes(value as Priority);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item: unknown) => typeof item === 'string');
}

/**
 * Parsea un valor externo desconocido como Project. Devuelve null si su
 * estructura no coincide (validación estructural, sin invariantes de dominio).
 */
function parseProject(value: unknown): Project | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    typeof value['id'] !== 'string' ||
    typeof value['name'] !== 'string' ||
    typeof value['description'] !== 'string' ||
    !isStringArray(value['technologies']) ||
    typeof value['createdAt'] !== 'string'
  ) {
    return null;
  }
  const deadline: unknown = value['deadline'];
  const githubRepo: unknown = value['githubRepo'];
  if (
    (deadline !== undefined && typeof deadline !== 'string') ||
    (githubRepo !== undefined && typeof githubRepo !== 'string')
  ) {
    return null;
  }
  return {
    id: value['id'],
    name: value['name'],
    description: value['description'],
    technologies: [...value['technologies']],
    createdAt: value['createdAt'],
    ...(deadline !== undefined ? { deadline } : {}),
    ...(githubRepo !== undefined ? { githubRepo } : {}),
  };
}

function parseTask(value: unknown): Task | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    typeof value['id'] !== 'string' ||
    typeof value['title'] !== 'string' ||
    typeof value['description'] !== 'string' ||
    !isPriority(value['priority']) ||
    !isTaskStatus(value['status']) ||
    typeof value['projectId'] !== 'string'
  ) {
    return null;
  }
  return {
    id: value['id'],
    title: value['title'],
    description: value['description'],
    priority: value['priority'],
    status: value['status'],
    projectId: value['projectId'],
  };
}

function parseFocusSession(value: unknown): FocusSession | null {
  if (!isRecord(value)) {
    return null;
  }
  if (
    typeof value['id'] !== 'string' ||
    typeof value['taskId'] !== 'string' ||
    typeof value['projectId'] !== 'string' ||
    typeof value['startedAt'] !== 'string' ||
    typeof value['endedAt'] !== 'string' ||
    typeof value['durationSeconds'] !== 'number' ||
    !Number.isFinite(value['durationSeconds']) ||
    typeof value['plannedSeconds'] !== 'number' ||
    !Number.isFinite(value['plannedSeconds'])
  ) {
    return null;
  }
  return {
    id: value['id'],
    taskId: value['taskId'],
    projectId: value['projectId'],
    startedAt: value['startedAt'],
    endedAt: value['endedAt'],
    durationSeconds: value['durationSeconds'],
    plannedSeconds: value['plannedSeconds'],
  };
}

/**
 * Validación estructural reutilizable de un estado completo desconocido:
 * aplica los mismos parsers que la carga (`load`) a cada entidad. La usa
 * el store como primera barrera antes de persistir, de modo que ningún
 * estado con tipos o enums inválidos en runtime llegue a guardarse.
 */
export function hasValidStructure(data: unknown): boolean {
  if (!isRecord(data)) {
    return false;
  }
  const projects: unknown = data['projects'];
  const tasks: unknown = data['tasks'];
  const sessions: unknown = data['sessions'];
  if (!Array.isArray(projects) || !Array.isArray(tasks) || !Array.isArray(sessions)) {
    return false;
  }
  return (
    projects.every((item: unknown) => parseProject(item) !== null) &&
    tasks.every((item: unknown) => parseTask(item) !== null) &&
    sessions.every((item: unknown) => parseFocusSession(item) !== null)
  );
}

/** Devuelve true cuando el error procede de una cuota de almacenamiento agotada. */
function isQuotaExceeded(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const { name, code } = error as { readonly name?: unknown; readonly code?: unknown };
  return (
    name === 'QuotaExceededError' ||
    name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
    code === 22 ||
    code === 1014
  );
}

/**
 * Único punto de acceso a LocalStorage. Valida la estructura de los datos
 * externos con `unknown`; los datos corruptos o incompatibles nunca se
 * sobrescriben desde aquí: el bloqueo corresponde al store (ADR-0002 D04/D05).
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  load(): LoadResult {
    const storage = this.getStorage();
    if (storage === null) {
      return { status: 'unavailable' };
    }

    let raw: string | null;
    try {
      raw = storage.getItem(STORAGE_KEY);
    } catch {
      return { status: 'unavailable' };
    }

    if (raw === null) {
      return { status: 'empty' };
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(raw) as unknown;
    } catch {
      return { status: 'corrupt' };
    }

    if (!isRecord(parsed)) {
      return { status: 'corrupt' };
    }

    const version: unknown = parsed['version'];
    if (typeof version !== 'number' || !Number.isFinite(version)) {
      return { status: 'corrupt' };
    }
    if (version !== STORAGE_SCHEMA_VERSION) {
      return { status: 'incompatible-version', foundVersion: version };
    }

    const rawProjects: unknown = parsed['projects'];
    const rawTasks: unknown = parsed['tasks'];
    const rawSessions: unknown = parsed['sessions'];
    if (!Array.isArray(rawProjects) || !Array.isArray(rawTasks) || !Array.isArray(rawSessions)) {
      return { status: 'corrupt' };
    }

    const projects: Project[] = [];
    for (const item of rawProjects as unknown[]) {
      const project = parseProject(item);
      if (project === null) {
        return { status: 'corrupt' };
      }
      projects.push(project);
    }

    const tasks: Task[] = [];
    for (const item of rawTasks as unknown[]) {
      const task = parseTask(item);
      if (task === null) {
        return { status: 'corrupt' };
      }
      tasks.push(task);
    }

    const sessions: FocusSession[] = [];
    for (const item of rawSessions as unknown[]) {
      const session = parseFocusSession(item);
      if (session === null) {
        return { status: 'corrupt' };
      }
      sessions.push(session);
    }

    return { status: 'ok', data: { projects, tasks, sessions } };
  }

  save(data: FlowDeskData): SaveResult {
    const storage = this.getStorage();
    if (storage === null) {
      return { status: 'unavailable' };
    }

    try {
      const envelope = {
        version: STORAGE_SCHEMA_VERSION,
        projects: data.projects,
        tasks: data.tasks,
        sessions: data.sessions,
      };
      storage.setItem(STORAGE_KEY, JSON.stringify(envelope));
    } catch (error) {
      return isQuotaExceeded(error) ? { status: 'quota-exceeded' } : { status: 'unavailable' };
    }

    return { status: 'ok' };
  }

  private getStorage(): Storage | null {
    try {
      const candidate: unknown = globalThis.localStorage;
      if (
        typeof candidate === 'object' &&
        candidate !== null &&
        'getItem' in candidate &&
        'setItem' in candidate &&
        typeof candidate.getItem === 'function' &&
        typeof candidate.setItem === 'function'
      ) {
        return candidate as Storage;
      }
      return null;
    } catch {
      return null;
    }
  }
}
