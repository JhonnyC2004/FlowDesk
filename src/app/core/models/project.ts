// El estado activo/completado de un proyecto se deriva de sus tareas (ver stats.ts); nunca se almacena en el modelo.
export interface Project {
  id: string;
  name: string;
  description: string;
  technologies: readonly string[];
  createdAt: string;
  deadline?: string;
  githubRepo?: string; // Reservado para P2 (RF-07); no usar en P0/P1.
}
