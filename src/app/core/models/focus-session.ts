export interface FocusSession {
  id: string;
  taskId: string;
  projectId: string; // Snapshot del proyecto para el borrado en cascada.
  startedAt: string;
  endedAt: string;
  durationSeconds: number;
  plannedSeconds: number; // Siempre POMODORO_SECONDS; distingue finalización natural de manual.
}
