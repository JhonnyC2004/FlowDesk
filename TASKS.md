# FlowDesk — TASKS.md

Plan de implementación del MVP según `REQUIREMENTS.md` y `docs/ARCHITECTURE.md`.
Camino crítico: Fase 1 → 2 → 3 → 5/6 (≈80 % del día). Fases 7 y 8 en paralelo tras la Fase 3.

## Convenciones

- **Estados:** ☐ pendiente · ◐ en curso · ☑ completada · ⛔ bloqueada.
- Cada tarea incluye descripción, trazado (RF/arquitectura), prioridad, dependencias, archivos y criterios de aceptación/verificación.
- **Aprobación por fases:** las tareas se agrupan por fase para aprobarse e implementarse conjuntamente; no se inicia una fase sin la aprobación de la anterior salvo dependencias ya cumplidas.
- **Tests durante el desarrollo:** cada tarea funcional (Fases 2–8) entrega su propio `*.spec.ts` actualizado en la misma tarea; la Fase 9 solo consolida, complementa y ejecuta la suite completa.
- **Done (provisional, AGENTS.md §9 está truncado y faltan sus §§10–12):** aceptación cumplida + `ng test`/`ng build` ejecutados cuando aplique; nunca declarar validación sin ejecutarla.
- **Gates de autorización:** F1-01 y F1-02 (scaffold e instalar CDK) y toda la sección P2 requieren aprobación expresa. Los mensajes de commit son **sugeridos**; ningún commit se realiza sin autorización.

## Resumen por fases

| Fase | Estimación | Commit sugerido | Aprobación |
|---|---|---|---|
| 1. Inicialización Angular | 0,5–1 h | `feat(setup): scaffold standalone Angular app with CDK` | ☑ |
| 2. Modelos y utilidades | 1–1,5 h | `feat(core): add domain models and pure stats utilities` | ☑ |
| 3. Estado y persistencia | 2,5–3,5 h | `feat(state): add versioned storage and FlowDesk store` | ☑ |
| 4. Layout, routing y diseño | 2–3 h | `feat(layout): add shell, lazy routing and design tokens` | ☐ |
| 5. Gestión de proyectos | 2–2,5 h | `feat(projects): add project CRUD and demo-data removal` | ☐ |
| 6. Tareas y Kanban | 2,5–3,5 h | `feat(kanban): add task forms and drag-and-drop board` | ☐ |
| 7. Dashboard | 1–1,5 h | `feat(dashboard): show productivity metrics and progress` | ☐ |
| 8. Focus Mode | 2–3 h | `feat(focus): add Pomodoro timer and focus sessions` | ☐ |
| 9. Testing y validación integral | 1,5–2 h | `test: consolidate suite and validate MVP acceptance` | ☐ |
| 10. Producción y documentación | 0,5–1 h | `docs(release): production build notes and README` | ☐ |

**Total estimado sin P2:** 15,5–21,5 h de trabajo asistido por IA.

---

## Fase 1 — Inicialización y configuración de Angular

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| F1-01 | Scaffold Angular | Proyecto standalone, TS strict, routing; sin estructura extra generada por la plantilla | ARCH §1 | P0 | — | `package.json`, `angular.json`, `src/` | `ng build` compila el shell vacío | ☑ |
| F1-02 | Instalar Angular CDK | Solo `@angular/cdk` (DragDrop); ninguna otra librería | RF-03, ARCH §1 | P0 | F1-01 | `package.json` | Dependencias limpio: Angular + CDK únicamente | ☑ |
| F1-03 | Estructura de carpetas | `core/{models,services,utils}`, `features/`, `shared/ui/` según arquitectura | ARCH §2 | P0 | F1-01 | `src/app/core/`, `features/`, `shared/` | Árbol conforme a ARCH §2, proyecto compilable | ☑ |

## Fase 2 — Modelos de dominio y utilidades

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| F2-01 | Modelos de dominio | `Project`, `Task`, `FocusSession`; enums `TaskStatus`, `Priority`; Project **sin** campo de estado | RF-01/02/05, ARCH §4 | P0 | F1-03 | `core/models/*.ts` | Tipos estrictos, sin `any`, nombres en inglés | ☑ |
| F2-02 | Constantes e IDs | Clave/versión de storage, `POMODORO_SECONDS=1500`, `createId()` con `crypto.randomUUID()` | RF-05/06, ARCH §4/8/9 | P0 | F2-01 | `core/utils/constants.ts`, `core/utils/ids.ts` (+ spec), `core/models/enums.ts` | Sin constantes mágicas fuera de utilidades | ☑ |
| F2-03 | Utilidades estadísticas puras | `projectProgress`, `isProjectCompleted`, `dashboardStats` | RF-04, ARCH §5 | P0 | F2-01 | `core/utils/stats.ts` (+ spec) | Tests: 0 tareas→0 %; completado solo con ≥1 tarea y todas completadas | ☑ |

> Fases 2 y 3 aprobadas por el Tech Lead (2026-12-14), pendientes
> únicamente de formalizar sus commits.

## Fase 3 — Gestión de estado y persistencia

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| F3-01 | StorageService | Sobre `flowdesk:v1`; load/save con resultados tipados; valida datos externos con `unknown`; corrupto/versión incompatible intactos; cuota tipada | RF-06, ARCH §9 | P0 | F2-02 | `core/services/storage.ts` (+ spec) | Specs: round-trip, ausente→empty, corrupto no sobrescribe, incompat., cuota | ☑ |
| F3-02 | FlowDeskStore | Signals privados + `asReadonly()`; CRUD inmutable proyectos/tareas/sesiones; validaciones; cascadas proyecto (confirmada en UI) y tarea; `deleteDemoData()` elimina **solo** los proyectos semilla y sus cascadas, preservando los datos del usuario; persiste tras mutación; `persistenceError` | RF-01/02/06, ARCH §5/6 | P0 | F3-01, F2-03 | `core/services/flowdesk-store.ts` (+ spec) | Specs: obligatorios, proyecto existente, único estado, cascadas, inmutabilidad, demo borrada con datos de usuario intactos | ☑ |
| F3-03 | Seed demo | 3 proyectos con tareas y sesiones solo si la clave no existe; IDs de proyecto **deterministas** exportados como `DEMO_PROJECT_IDS` para identificar la demo sin tocar el modelo | RF-06, ARCH §9 | P0 | F3-02 | `core/utils/seed.ts` (+ spec) | Primera carga siembra; tras borrar demo y recargar no reaparecen; `DEMO_PROJECT_IDS` identifica solo la demo | ☑ |

## Fase 4 — Layout, routing y sistema de diseño

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| F4-01 | Design tokens y base CSS | Variables `:root`, base responsive/accesible, HTML semántico | RNF §7, ARCH §1 | P1 | F1-03 | `src/styles.css` | Sin valores arbitrarios ni dependencias visuales | ☐ |
| F4-02 | Shell de aplicación | Cabecera/navegación responsive, `<router-outlet>`, `PersistenceErrorBanner` | ARCH §5/10 | P1 | F4-01, F3-02 | `app.ts`, `shared/ui/persistence-error-banner.ts` (+ spec) | Banner visible cuando `persistenceError` está activo | ☐ |
| F4-03 | Routing lazy | `/dashboard`, `/projects`, `/projects/:id/kanban`, `/focus[/:taskId]`; redirects; id inválido→`/projects` | ARCH §10 | P0 | F4-02, F2-01 | `app.routes.ts`, páginas placeholder | Navegación y recarga por URL reconstruyen la vista | ☐ |
| F4-04 | UI compartida | `EmptyState`, `ConfirmDialog`, `PriorityBadge` (dumb, `input()`/`output()`, OnPush) | ARCH §3 | P0 | F4-01 | `shared/ui/*.ts` (+ spec) | Sin servicios de dominio; estados vacío/error/confirmación cubiertos | ☐ |

## Fase 5 — Gestión de proyectos

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| F5-01 | Lista de proyectos | `ProjectCard` + `ProjectListPage` con progreso y empty state | RF-01, ARCH §3 | P0 | F3-02, F4-04 | `features/projects/*.ts` (+ spec) | Lista refleja el store; vacío sin proyectos | ☐ |
| F5-02 | Formulario modal de proyecto | Reactive Forms, crear/editar reutilizable (nombre obligatorio) | RF-01, ARCH §3 | P0 | F5-01 | `features/projects/project-form-modal.ts` (+ spec) | Nombre vacío bloquea envío; guarda y persiste | ☐ |
| F5-03 | Editar/eliminar proyecto | Edición vía modal; borrado con `ConfirmDialog` y cascada del store | RF-01, §6 reglas, ARCH §6 | P0 | F5-02 | `features/projects/*.ts` (+ spec) | Sin confirmación no borra; tareas/sesiones eliminadas | ☐ |
| F5-04 | Eliminar datos demo desde la interfaz | Botón «Eliminar datos de demostración» visible solo si existen proyectos `DEMO_PROJECT_IDS`; `ConfirmDialog` con alcance explícito; llama `store.deleteDemoData()` | RF-06, ARCH §9 | P0 | F5-03, F3-03 | `features/projects/project-list.page.ts` (+ spec) | Tras confirmar: demo y sus cascadas desaparecen, proyectos/tareas/sesiones del usuario intactos; botón oculto sin demo; recarga no resiembra | ☐ |

## Fase 6 — Gestión de tareas y tablero Kanban

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| F6-01 | Formulario modal de tarea | Reactive Forms crear/editar: título obligatorio, prioridad, **selector de estado** (alternativa accesible) | RF-02, ARCH §3 | P0 | F5-01, F4-04 | `features/kanban/task-form-modal.ts` (+ spec) | Título vacío bloquea; estado editable sin drag | ☐ |
| F6-02 | Columnas y tarjetas Kanban | `KanbanColumn` + `TaskCard` agrupados por estado, `@for`/`track` estable | RF-03, ARCH §3 | P0 | F6-01 | `features/kanban/*.ts` (+ spec) | Columnas pending/in-progress/completed correctas | ☐ |
| F6-03 | Drag & drop entre columnas | CDK DragDrop → `store.moveTask`; persistido. **Sin reordenación intra-columna** (el modelo no define posición) | RF-03, ARCH §1 | P0 | F6-02, F1-02 | `features/kanban/kanban.page.ts` (+ spec) | Soltar cambia el estado y sobrevive a la recarga | ☐ |
| F6-04 | Eliminar tarea | Borrado con confirmación; sesiones asociadas eliminadas por el store | §6 reglas, ARCH §6 | P0 | F6-01 | `features/kanban/*.ts` (+ spec) | Sesiones de la tarea desaparecen tras borrar | ☐ |

## Fase 7 — Dashboard de productividad

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| F7-01 | Página de dashboard | Proyectos activos, tareas pendientes/completadas, progreso por proyecto, tiempo total de concentración; empty states | RF-04, ARCH §5 | P1 | F2-03, F4-04, F3-02 | `features/dashboard/dashboard.page.ts` (+ spec) | Cifras coinciden con los datos reales del store | ☐ |

## Fase 8 — Focus Mode

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| F8-01 | FocusTimerService | Timestamps por segmentos (inmune a throttling); singleton; observa el store y se cancela si la tarea desaparece; registra vía `store.addSession` | RF-05, ARCH §7/8 | P1 | F3-02, F2-02 | `core/services/focus-timer.ts` (+ spec) | Un solo timer; pausa/reanudación correctas; cancelación al borrar tarea/proyecto | ☐ |
| F8-02 | Página Focus | Selector de tarea o `:taskId`; controles iniciar/pausar/reanudar/finalizar/reiniciar; display accesible | RF-05, ARCH §8 | P1 | F8-01, F4-03 | `features/focus/*.ts` (+ spec) | Sesión al completar 25:00 o finalizar manual >0; reiniciar descarta sin registrar | ☐ |

## Fase 9 — Consolidación de tests y validación integral

Los tests unitarios se escriben en cada tarea funcional (Fases 2–8). Esta fase **no** los aplaza: consolida la suite, complementa huecos y valida el MVP completo.

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| F9-01 | Consolidación de la suite | Revisar specs de dominio/servicios/componentes entregados por Fases 2–8; complementar casos faltantes (stats, store, storage, timer con fake timers); sin E2E | RNF §7, ARCH §11, AGENTS §8 | P1 | **Todas las funcionalidades P0/P1 de las Fases 1–8 implementadas** | `**/*.spec.ts` | `ng test` completo en verde; tests sobre comportamiento observable | ☐ |
| F9-02 | Complementos de componentes | Casos no cubiertos por tarea: modal inválido no emite, drop emite nuevo estado, borrado/datos demo exigen confirmación | ARCH §11 | P1 | F9-01 | `features/**/*.spec.ts` | Specs complementarios en verde | ☐ |
| F9-03 | Validación integral | Checklist manual contra criterios de aceptación del MVP (flujos, recarga, demo borrada desde UI preservando datos del usuario, corrupto/cuota con banner) | REQUIREMENTS §10 | P1 | F9-02 | — (documentar resultado en esta tabla) | Checklist sin errores críticos; build OK | ☐ |

## Fase 10 — Compilación de producción y documentación

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| F10-01 | Build de producción | Compilación `--configuration production` sin errores | REQUIREMENTS §10 | P1 | F9-03 | artefacto de build | Build OK | ☐ |
| F10-02 | README.md | Instalación, ejecución, tests, esquema de datos, límites aceptados | REQUIREMENTS §10, AGENTS §2 | P1 | F10-01 | `README.md` | Instrucciones suficientes para ejecutar desde cero | ☐ |
| F10-03 | Cierre del MVP | Marcar estados, reporte final (cambios, validaciones ejecutadas, riesgos) y esperar instrucciones | AGENTS §7 Fase 5 | P1 | F10-02 | `TASKS.md` | Reporte entregado; ninguna tarea P2 iniciada | ☐ |

---

## Sección separada — P2 opcional (bloqueado)

Requiere P0 + P1 verificados **y** tu autorización expresa (`AGENTS.md:100`, `REQUIREMENTS.md:170`). No forma parte del plan principal ni del entregable de 1 día.

| ID | Tarea | Descripción | Trazado | Pri | Dep. | Archivos | Aceptación / Verificación | Estado |
|---|---|---|---|---|---|---|---|---|
| P2-01 | GithubService | `HttpClient` contra API pública de GitHub; sin token/secretos en código | RF-07, ARCH §1/12 | P2 | F10-03 | `core/services/github.ts` | Consulta repo público; errores de red tratados | ⛔ bloqueada |
| P2-02 | Vincular repo a proyecto | Guardar `githubRepo` y mostrar info básica en el detalle | RF-07, ARCH §4 | P2 | P2-01 | `features/projects/*.ts` | Repo público visible; sin repo→estado vacío | ⛔ bloqueada |
| P2-03 | Gráficas avanzadas | Visualizaciones extra del dashboard | REQUIREMENTS §11 | P2 | F7-01 | `features/dashboard/*.ts` | Datos reales, sin librería no autorizada | ⛔ bloqueada |
| P2-04 | Despliegue AWS | Documentar/configurar despliegue; sin credenciales en el repo | REQUIREMENTS §11 | P2 | F10-01 | docs/config. | Build desplegable; secretos fuera del código | ⛔ bloqueada |
