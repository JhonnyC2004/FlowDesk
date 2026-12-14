import type { FlowDeskData } from '../services/storage';
import { POMODORO_SECONDS } from './constants';

/** Identificadores deterministas de los tres proyectos demo (F3-03). */
export const DEMO_PROJECT_IDS: readonly [string, string, string] = [
  'demo-project-1',
  'demo-project-2',
  'demo-project-3',
];

/**
 * Datos ficticios de demostración: tres proyectos con tareas y sesiones,
 * con relaciones válidas. Solo debe confirmarse si la clave de persistencia
 * no existe (lo decide el store a partir de LoadResult 'empty').
 */
export function createSeedData(): FlowDeskData {
  const [demoProject1, demoProject2, demoProject3] = DEMO_PROJECT_IDS;
  return {
    projects: [
      {
        id: demoProject1,
        name: 'FlowDesk Website',
        description: 'Sitio web personal para presentar proyectos de desarrollo.',
        technologies: ['Angular', 'TypeScript', 'CSS'],
        createdAt: '2026-01-05T09:00:00.000Z',
      },
      {
        id: demoProject2,
        name: 'Task CLI',
        description: 'Herramienta de consola para gestionar tareas desde la terminal.',
        technologies: ['Node.js', 'TypeScript'],
        createdAt: '2026-01-12T09:00:00.000Z',
      },
      {
        id: demoProject3,
        name: 'Study Tracker',
        description: 'Registro de sesiones de estudio con temporizador Pomodoro.',
        technologies: ['Angular', 'LocalStorage'],
        createdAt: '2026-01-20T09:00:00.000Z',
      },
    ],
    tasks: [
      {
        id: 'demo-task-1',
        title: 'Diseñar la página principal',
        description: 'Boceto de la estructura y secciones del sitio.',
        priority: 'high',
        status: 'completed',
        projectId: demoProject1,
      },
      {
        id: 'demo-task-2',
        title: 'Publicar la primera versión',
        description: 'Desplegar el sitio y revisar los enlaces.',
        priority: 'medium',
        status: 'in-progress',
        projectId: demoProject1,
      },
      {
        id: 'demo-task-3',
        title: 'Implementar comandos de tareas',
        description: 'Crear, listar y completar tareas desde la CLI.',
        priority: 'high',
        status: 'in-progress',
        projectId: demoProject2,
      },
      {
        id: 'demo-task-4',
        title: 'Añadir exportación a JSON',
        description: 'Permitir guardar las tareas en un fichero JSON.',
        priority: 'low',
        status: 'pending',
        projectId: demoProject2,
      },
      {
        id: 'demo-task-5',
        title: 'Registrar sesiones Pomodoro',
        description: 'Asociar cada sesión de concentración a una tarea.',
        priority: 'medium',
        status: 'completed',
        projectId: demoProject3,
      },
    ],
    sessions: [
      {
        id: 'demo-session-1',
        taskId: 'demo-task-1',
        projectId: demoProject1,
        startedAt: '2026-01-06T10:00:00.000Z',
        endedAt: '2026-01-06T10:25:00.000Z',
        durationSeconds: POMODORO_SECONDS,
        plannedSeconds: POMODORO_SECONDS,
      },
      {
        id: 'demo-session-2',
        taskId: 'demo-task-5',
        projectId: demoProject3,
        startedAt: '2026-01-21T16:00:00.000Z',
        endedAt: '2026-01-21T16:25:00.000Z',
        durationSeconds: POMODORO_SECONDS,
        plannedSeconds: POMODORO_SECONDS,
      },
      {
        id: 'demo-session-3',
        taskId: 'demo-task-5',
        projectId: demoProject3,
        startedAt: '2026-01-22T16:00:00.000Z',
        endedAt: '2026-01-22T16:12:00.000Z',
        durationSeconds: 720,
        plannedSeconds: POMODORO_SECONDS,
      },
    ],
  };
}
