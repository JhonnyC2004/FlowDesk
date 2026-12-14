# FlowDesk — Arquitectura Frontend (MVP)

Arquitectura definitiva aprobada para el MVP descrito en `REQUIREMENTS.md`. Objetivo: entregar P0 + P1 en aproximadamente un día de desarrollo asistido, sin sobreingeniería.

## 1. Stack

| Pieza | Decisión | Motivo |
|---|---|---|
| Framework | Angular standalone components + TypeScript strict | Exigido por requisitos; patrón por defecto actual de Angular, sin boilerplate de NgModules. |
| Estado | Signals y `computed` | Nativo de Angular; sin librería de estado. |
| Routing | Angular Router con lazy loading por feature | Nativo; aísla el coste de carga por sección. |
| Formularios | Reactive Forms | Validación de obligatorios sin librerías. |
| Drag & Drop | Angular CDK DragDrop (solo ese paquete) | Kanban táctil/teclado fiable; implementar DnD propio no cabe en un día. |
| Estilos | CSS nativo con design tokens (variables `:root`) | Consistencia responsive sin dependencias (sin Tailwind ni UI kit). |
| Persistencia | LocalStorage, esquema versionado | RF-06; sin backend ni base de datos (§8). |
| HTTP | `HttpClient` solo si se aborda GitHub (P2) | Fuera del núcleo P0/P1. |
| Testing | Runner que genere Angular CLI + utilidades de fake timers | Tests de reglas de negocio sin añadir frameworks. |

Descartado expresamente: NgRx/NgXS, Angular Material completo, cualquier librería de utilidades (fechas, uuid).

## 2. Estructura de carpetas

```
src/
  app/
    app.ts  app.routes.ts  app.config.ts        # shell + rutas raíz
    core/
      models/     project.ts  task.ts  focus-session.ts  enums.ts
      services/   flowdesk-store.ts  storage.ts  focus-timer.ts
      utils/      stats.ts  ids.ts  seed.ts
    features/
      dashboard/  dashboard.page.ts
      projects/   project-list.page.ts  project-form-modal.ts  project-card.ts
      kanban/     kanban.page.ts  kanban-column.ts  task-card.ts  task-form-modal.ts
      focus/      focus.page.ts  timer-display.ts
    shared/ui/    empty-state.ts  confirm-dialog.ts  priority-badge.ts  persistence-error-banner.ts
  styles.css                                    # tokens + base responsive
```

Reglas: `core` no importa features; las features no se importan entre sí; todo el dominio vive en `core`.

## 3. Componentes

- **Smart (pages):** inyectan store/servicios, derivan datos con `computed`, pasan `@Input` y reciben `@Output`. Son `DashboardPage`, `ProjectListPage`, `KanbanPage`, `FocusPage`.
- **Dumb:** solo inputs/outputs, sin servicios de dominio: `ProjectCard`, `TaskCard`, `KanbanColumn`, formularios modal, `EmptyState`, `ConfirmDialog`, `PriorityBadge`.
- Crear/editar proyecto y crear/editar tarea usan **formularios modales reutilizables** (un componente por entidad, modo crear/editar por input). El formulario exige obligatorios, pero las reglas de negocio se validan en el store (ver §6).

## 4. Modelos de dominio

```ts
type TaskStatus = 'pending' | 'in-progress' | 'completed';
type Priority   = 'low' | 'medium' | 'high';

interface Project {
  id: string; name: string; description: string;
  technologies: string[]; createdAt: string; deadline?: string;
  githubRepo?: string;              // solo P2 (RF-07); no usar en P0/P1
  // NOTA: sin campo de estado. Activo/completado se calcula (ver §6).
}

interface Task {
  id: string; title: string; description: string;
  priority: Priority; status: TaskStatus; projectId: string;
}

interface FocusSession {
  id: string; taskId: string; projectId: string;   // projectId: snapshot para borrado en cascada
  startedAt: string; endedAt: string;               // ISO
  durationSeconds: number;                          // tiempo real transcurrido, > 0
  plannedSeconds: number;                           // siempre 1500 (Pomodoro); distingue finalización natural de manual
}
```

IDs con `crypto.randomUUID()` nativo.

## 5. Estado: store único con Signals

`FlowDeskStore` (`providedIn: 'root'`) es el único que muta el dominio:

- Signals escribibles **privados** (`#projects`, `#tasks`, `#sessions`); la UI solo recibe `asReadonly()`.
- Actualizaciones **inmutables**: `map`/`filter`/spread creando arrays y objetos nuevos. Prohibido mutar objetos/arrays existentes.
- Derivados con `computed` y funciones puras en `core/utils/stats.ts`:
  - `projectProgress(projectId)`: completadas/total; `0` si no hay tareas.
  - `isProjectCompleted(projectId)`: `total > 0 && completadas === total`; en caso contrario, activo. Nunca se almacena.
  - `dashboardStats`: proyectos activos, tareas pendientes/completadas, tiempo total de concentración.
- El shell lee un `computed`/signal `persistenceError` del store para mostrar `PersistenceErrorBanner` cuando falle la persistencia.

## 6. Reglas de negocio centralizadas

Toda regla se valida en el store o en utils puros — nunca duplicada en componentes:

- Nombre de proyecto y título de tarea obligatorios; tarea siempre con proyecto existente y exactamente un estado.
- Borrar proyecto (con confirmación): elimina proyecto + tareas + sesiones **en cascada y con una sola persistencia**.
- Borrar tarea: elimina también sus sesiones.
- Sesiones solo con `durationSeconds > 0`.

## 7. Dependencias entre servicios (sin ciclos)

Grafo **unidireccional**:

```
FocusTimerService ──► FlowDeskStore ──► StorageService
```

- El store **no** depende del timer.
- El timer observa el store (`computed`/`effect` sobre tareas/proyectos) y se cancela si su tarea asociada deja de existir (corrección: cancelación por observación, no por llamada del store).
- Al completar/finalizar, el timer crea la sesión **a través del store** (`addSession`), que valida y persiste.

## 8. Temporizador de concentración (RF-05)

- Pomodoro fijo de 25 min (`plannedSeconds = 1500`). Acciones: iniciar, pausar, reanudar, finalizar, reiniciar.
- Tiempo calculado por **timestamps**: segmentos activo/pausa acumulados desde `Date.now()`; el intervalo solo refresca la pantalla. Inmune al throttling de pestaña en segundo plano.
- Sesión registrada al llegar a 25:00 o al finalizar manualmente con duración real > 0. **Reiniciar descarta** la sesión en curso (sin registro).
- Un solo timer activo (singleton del servicio). Solo tareas existentes pueden iniciarlo.

## 9. Persistencia (RF-06) — `StorageService`

- Sobre único: clave `flowdesk:v1`, valor `{ version: 1, projects, tasks, sessions }`. Guardado completo tras cada mutación del store.
- Resultados tipados (sin excepciones tragadas): carga `ok | empty | corrupt | incompatible-version`; guardado `ok | unavailable | quota-exceeded`.
- **JSON corrupto o versión incompatible:** no se sobrescribe la clave; se conserva intacta, el store arranca vacío en memoria y se informa al usuario (`persistenceError`). La siguiente escritura explícita del usuario es la que reemplaza el contenido.
- **Cuota/error de escritura:** se conserva el estado en memoria, se informa al usuario y no se revierte el cambio en pantalla.
- **Datos demo:** solo si la clave **no existe** se siembra (`seed.ts`: 3 proyectos con tareas y sesiones). Si existe (aunque esté vacía), no se resiembra. Los proyectos demo se eliminan como cualquier proyecto (con confirmación y cascada).

## 10. Routing

| Ruta | Destino |
|---|---|
| `''` | redirect → `/dashboard` |
| `/dashboard` | `DashboardPage` |
| `/projects` | `ProjectListPage` (formulario modal) |
| `/projects/:projectId` | redirect → `/projects/:projectId/kanban`; si el proyecto no existe, redirect a `/projects` |
| `/projects/:projectId/kanban` | `KanbanPage` (formulario modal de tarea) |
| `/focus`, `/focus/:taskId` | `FocusPage` |

Rutas lazy por feature. Sin guards de autenticación (§8). El `projectId`/`taskId` viaja en la URL: una recarga reconstruye la vista desde el store persistido.

## 11. Testing

Prioridad RF: reglas de negocio principales, sin E2E en el MVP.

1. **Utils puros** (`stats.ts`): progreso (incl. proyecto sin tareas = 0 %), activo/completado (§5), contadores del dashboard.
2. **Store:** validaciones (obligatorios, proyecto existente, único estado), cascadas (proyecto y tarea), sesiones con duración positiva, inmutabilidad de arrays/objetos.
3. **Storage:** round-trip, clave ausente (empty), JSON corrupto (no sobrescribe), versión incompatible, error de cuota simulado.
4. **Timer:** transiciones con fake timers; sesión al completar 25:00 y al finalizar manual; reiniciar no registra; cancelación al desaparecer la tarea.
5. **Componentes mínimos:** formulario modal inválido no emite; el drop del Kanban emite el nuevo estado; borrar exige confirmación.
6. Checklist manual de aceptación contra §10 de `REQUIREMENTS.md`.

## 12. Riesgos aceptados y límites (fuera de alcance, §9)

- LocalStorage: cuota ~5 MB y sin sincronización; multi-pestaña = último guardado gana.
- Sin backend, auth, multiusuario ni notificaciones.
- GitHub (RF-07) y AWS/despliegue avanzado: **P2 opcional**, aislados tras `HttpClient` + un servicio propio si se aprueban; no deben comprometer P0/P1.

## 13. Orden de implementación sugerido

1. Scaffold Angular + tokens CSS + shell/rutas.
2. Modelos, `StorageService`, store (proyectos/tareas/sesiones), seed demo.
3. Projects (lista + modal + confirmación) y Kanban (modal de tarea, drag & drop, selector de estado alternativo).
4. Dashboard y Focus (timer por timestamps).
5. Tests de §11 y checklist de aceptación.
6. P2 solo con tiempo restante y aprobación expresa.
