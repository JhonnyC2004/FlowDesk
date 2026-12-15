# FlowDesk — Auditoría activa

## Información general

- Incremento: F4 — Layout, routing y sistema de diseño.
- Fecha: 2026-12-14.
- Tipo: Auditoría independiente inicial.
- Estado: **REQUIERE CORRECCIONES**.
- Línea base: `ec2693b` (HEAD; F2 y F3 ya commiteados).
- F4 está implementado en el árbol de trabajo sin commit; `TASKS.md` aún
  lo marca como pendiente («☐»).
- Referencias: `AGENTS.md`, `REQUIREMENTS.md`, `TASKS.md`,
  `docs/ARCHITECTURE.md`, ADR-0001/0002 y `docs/reviews/F4-plan.md`.
- Limitación: no existe en el repositorio un registro escrito de las
  decisiones definitivas del Tech Lead sobre F4; se audita contra las
  fuentes de verdad, el plan y los hallazgos preliminares TL-F4.

## Alcance

- Shell (`app.ts`, `app.html`, `app.css`), rutas (`app.routes.ts`),
  tokens y base CSS (`styles.css`), `angular.json`.
- Páginas de feature: dashboard, projects, kanban y focus.
- Componentes compartidos: `PersistenceErrorBanner`, `EmptyState`,
  `ConfirmDialog`, `PriorityBadge`.
- 46 pruebas nuevas y regresiones de las 69 anteriores.
- Estado de Git, dependencias y `core/`.
- Cambio autorizado de `Project.technologies` a `readonly string[]`
  (verificado sin regresiones en la suite completa).

Solo se modificó una prueba independiente (`app.spec.ts`) y este informe.

## Criterios de aceptación

Los de `TASKS.md` F4-01..04 (tokens sin valores arbitrarios, banner
visible con error activo, navegación/recarga por URL, UI compartida dumb
con `input()`/`output()` y OnPush, sin servicios de dominio), el DoD del
plan §8 (responsive, accesibilidad, build de producción) y las
decisiones de arquitectura (§3–§10 de `ARCHITECTURE.md`).

## Resultados de validación

| Comando | Exit | Resultado real |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.spec.json` | 0 | Sin errores |
| `npx ng test --watch=false` (antes) | 0 | 15 archivos, **115 exitosas, 0 fallidas** |
| `npx ng test --watch=false` (después) | 0 | 15 archivos, **116 exitosas, 0 fallidas** |
| `npx ng build` | **1** | **ERROR: Chunk optimization failed. Cannot find native binding…** |
| `npx ng build --configuration development` | 0 | Build dev correcto con chunks lazy (dashboard, projects, kanban, focus) |
| `git diff --check` | 0 | Sin errores; avisos informativos CRLF en 6 archivos |
| `git status --short --untracked-files=all` | 0 | 24 entradas: 7 archivos modificados + 17 sin seguimiento; nada en staging |
| `git log --oneline -5` | 0 | `ec2693b`, `5061bc7`, `30ce0d2` |

Diagnóstico del build (TL-F4-01): el binario nativo de `rolldown`
existe y se resuelve, pero `require('@rolldown/binding-win32-x64-msvc')`
falla con `ERR_DLOPEN_FAILED` («Una directiva de Control de aplicaciones
bloqueó este archivo»). Es una limitación del entorno Windows, no del
código de F4; la build de desarrollo (sin optimización de chunks)
termina correctamente.

## Hallazgos confirmados

### F4-001 — El build de producción falla (TL-F4-01 confirmado)

- Severidad: **MAYOR** (bloquea la aceptación; no atribuible a F4).
- Evidencia: `npx ng build` → exit 1, «Chunk optimization failed:
  Cannot find native binding…»; carga directa del binding →
  `ERR_DLOPEN_FAILED` por Control de aplicaciones; build de desarrollo
  → exit 0.
- Impacto: no puede generarse el artefacto de producción ni verificarse
  el criterio «build de producción» en este entorno.
- Corrección: acción del Tech Lead/entorno (permitir el binario o
  reinstalar en un entorno sin bloqueo). No requiere cambio de código.

### F4-002 — Redirección de `/projects/:projectId` incorrecta e incompleta (TL-F4-02 confirmado)

- Severidad: **MAYOR**.
- Archivos: `project-list.page.ts:284-291`, `kanban.page.ts:319-323`.
- Esperado (ARCH §10): `/projects/:projectId` redirige a su kanban y,
  si el proyecto no existe, a `/projects`.
- Observado: redirección mediante `effect()`; no comprueba la
  existencia del proyecto; el `effect` no tiene dependencias reactivas
  (`route.snapshot`), por lo que solo actúa en la primera navegación
  (el componente se reutiliza entre ids). En `/projects/:id/kanban` con
  id inexistente se muestra `EmptyState` con una acción sin efecto en
  lugar de redirigir.
- Impacto: URLs inválidas no se corrigen y la navegación entre proyectos
  queda inconsistente.
- Corrección: redirect declarativo/guard con validación contra el
  store, y cubrir el caso de id inválido en ambas rutas.

### F4-003 — `ConfirmDialog` no se cierra con Escape

- Severidad: **MAYOR** (accesibilidad de un modal).
- Archivo: `confirm-dialog.ts:160-197`.
- Esperado (plan §6/§8): `Esc` cancela el diálogo y se emite
  `cancelled`.
- Observado: no hay manejador de teclado; `Escape` no hace nada. El
  focus trap de CDK y la restauración de foco sí están implementados.
- Impacto: el modal no puede cerrarse solo con teclado.
- Corrección: añadir `(keydown.escape)`/`HostListener` que emita
  `cancelled` y añadir la prueba correspondiente.

### F4-004 — Drawer móvil sin gestión de teclado ni estado oculto

- Severidad: **MENOR**.
- Archivo: `app.html:76-141`, `app.ts`.
- Observado: `Esc` no cierra el drawer; cuando está cerrado sigue en el
  DOM sin `aria-hidden`/`inert`, con enlaces enfocables fuera de
  pantalla; no hay focus trap al abrirse.
- Impacto: navegación por teclado y lectores de pantalla pueden entrar
  en contenido oculto.
- Corrección: ocultar/inertizar el drawer cerrado, cerrar con `Esc` y
  gestionar el foco.

### F4-005 — Estado responsive no reactivo

- Severidad: **MENOR**.
- Archivo: `app.ts:30-43`, `69-72`; `app.css:227-263`.
- Observado: `isDesktop`/`isTablet`/`isMobile` son `computed` sin
  dependencias de señales, por lo que se evalúan una sola vez y nunca
  se recalculan; el listener de `resize` actualiza `sidebarOpen` con el
  mismo valor (no notifica). En tablet, `[class.collapsed]="isTablet()"`
  queda siempre activo y el toggle no expande el drawer; el selector
  `.main-content:has(+ .sidebar…)` nunca coincide por el orden del DOM.
  `isMobile` no se usa.
- Impacto: el layout JS no responde al redimensionado (pendiente de
  verificación visual).
- Corrección: usar señales de breakpoint actualizadas en `resize` (o
  solo CSS) y eliminar el estado muerto.

### F4-006 — Acciones ficticias del banner (TL-F4-03 confirmado)

- Severidad: **MENOR**.
- Archivos: `app.html:71-74`, `persistence-error-banner.ts:26-35`.
- Observado: el banner expone `dismiss`/`retry`, pero el shell no los
  enlaza y el store no ofrece API para descartar ni reintentar. Los
  botones «Descartar»/«Reintentar» no tienen efecto.
- Corrección: cablear acciones reales o no mostrar los botones hasta
  implementarlas.

### F4-007 — `FocusPage` implementa el temporizador de F8 fuera de alcance (TL-F4-04 confirmado)

- Severidad: **MAYOR**.
- Archivo: `focus.page.ts:7`, `394-508`.
- Observado: lógica completa de temporizador con `setInterval`
  (línea 457), constante local `POMODORO_SECONDS = 1500` duplicando la
  de `core/utils/constants.ts`, y registro de sesión solo mediante
  `console.log` (líneas 484 y 497), sin integrarse con el store.
- Impacto: invade F8, duplica reglas y deja lógica sin pruebas; el
  registro de sesiones es ficticio.
- Corrección: reducir la página a placeholder de F4 o completar el
  temporizador en F8 reutilizando el servicio y las constantes del core.

### F4-008 — Acciones visibles sin efecto en las páginas

- Severidad: **MENOR**.
- Archivos: `dashboard.page.ts:310-312`, `project-list.page.ts:293-310`,
  `kanban.page.ts:338-352`, `focus.page.ts:510-512`.
- Observado: las acciones de `EmptyState` llaman a `navigateToProjects()`
  vacío; los botones de crear/editar/eliminar proyecto o tarea solo
  hacen `console.log`. Algunos son placeholders esperables, pero los
  botones visibles no hacen nada.
- Corrección: navegar con `routerLink` donde ya sea trivial y
  deshabilitar u ocultar lo no implementado.

### F4-009 — Regla de progreso duplicada en el componente

- Severidad: **MENOR**.
- Archivo: `project-list.page.ts:276-282`.
- Observado: se recalcula el progreso a partir de tareas dentro del
  componente, duplicando `projectProgress` de `core/utils/stats.ts`
  (ARCH §6 prohíbe duplicar reglas en componentes).
- Corrección: reutilizar la utilidad pura (el redondeo para presentación
  sí corresponde a la UI).

### F4-010 — Datos incorrectos o ficticios en el dashboard

- Severidad: **MENOR**.
- Archivo: `dashboard.page.ts:24`, `108`, `288-299`.
- Observado: «Sesiones completadas» muestra
  `stats().completedTasks` (tareas, no sesiones); todas las tarjetas de
  proyecto muestran prioridad fija «Media»; la descripción «Proyectos
  con tareas pendientes» no coincide con `activeProjects` (incluye
  proyectos sin tareas).
- Corrección: usar métricas reales del store o retirar los datos
  ficticios.

### F4-011 — Contraste insuficiente en textos pequeños

- Severidad: **MENOR** (accesibilidad).
- Evidencia (cálculo WCAG): `--color-fg-subtle` (#71767b) sobre
  `--color-surface` (#181a20) = **3,79:1** (usado en textos de 12px:
  `dashboard.page.ts`, `.progress-text`); `--color-danger` sobre
  `--color-danger-muted` al 15 % = **3,98:1** (`PriorityBadge` «Alta»).
  El mínimo AA para texto normal es 4,5:1.
- Corrección: oscurecer fondos o aclarar el texto de esas combinaciones.

### F4-012 — Estado de Git y documentación inconsistentes (TL-F4-06 confirmado)

- Severidad: **MENOR**.
- Observado: el informe del Desarrollador de «git status limpio» es
  incorrecto: hay 7 archivos rastreados modificados y 17 sin
  seguimiento, nada en staging y HEAD sigue en `ec2693b`. Además,
  `angular.json` solo cambia por un id de analítica de la CLI, y
  `TASKS.md`/`docs/PROGRESS.md` no reflejan F4 «En revisión».
- Corrección: reportar el estado real y revertir el cambio de
  analítica si no se desea.

## Verificación de los hallazgos preliminares TL-F4

| ID | Resultado |
|---|---|
| TL-F4-01 | **CONFIRMADO** (F4-001); causa de entorno. |
| TL-F4-02 | **CONFIRMADO** (F4-002). |
| TL-F4-03 | **CONFIRMADO** (F4-006). |
| TL-F4-04 | **CONFIRMADO** (F4-007). |
| TL-F4-05 | **NO CONFIRMADO como defecto**: el store se usa funcionalmente en las cuatro páginas; lo objetable es que excedan el rol de placeholder (relacionado con F4-007). |
| TL-F4-06 | **CONFIRMADO** (F4-012). |
| TL-F4-07 | **LIMITACIÓN**: no es posible verificar visualmente responsive ni contraste percibido; el contraste se calculó analíticamente (F4-011). |

## Aspectos verificados sin defecto

- Rutas lazy con `loadComponent` para las cuatro features y wildcard a
  dashboard (`app.routes.ts`).
- `aria-current="page"` correcto en ambas navegaciones
  (`app.html:39`, `92`).
- `ConfirmDialog`: `role="dialog"`, `aria-modal`, `aria-labelledby`,
  focus trap CDK, foco inicial en cancelar y restauración al cerrar.
- Componentes compartidos con `input()`/`output()`, OnPush y sin
  servicios de dominio (el banner solo importa el tipo
  `PersistenceError`).
- Sin modificaciones en `core/` (git status no muestra ninguno).
- Sin dependencias nuevas (`package.json` y `package-lock.json` sin
  cambios).
- Sin regresiones en F2/F3: las 67 pruebas del núcleo (storage,
  store, stats, ids, constants, seed) se conservan y están en verde; el
  cambio `readonly string[]` de `technologies` compila y pasa.
- HTML semántico (`header`, `nav`, `aside`, `main`) y foco visible con
  `:focus-visible`. El orden de tabulación completo no se ha verificado
  manualmente y el drawer cerrado deja enlaces enfocables (F4-004).

## Calidad de las 46 pruebas nuevas

Cubren razonablemente los componentes compartidos (prioridad, empty
state, diálogo, banner) con aserciones de DOM, clases, mensajes y
emisiones. Son más débiles en las páginas (creación, textos) y no
cubren: `Esc`, focus trap/restauración, drawer, comportamiento
responsive, redirección de rutas, `aria-current` ni el cableado real
del banner en el shell. `confirm-dialog.spec.ts` importa
`fakeAsync`/`tick` sin usarlos. `app.spec.ts` sustituye la antigua prueba
del placeholder «Hello, flowdesk» por pruebas del shell (justificado
por el reemplazo de la plantilla). No se detectan pruebas que oculten
defectos.

## Pruebas añadidas o modificadas

- `app.spec.ts`: nueva prueba independiente que verifica que el shell
  muestra el banner cuando el store informa un error (criterio F4-02 no
  cubierto en integración). Total tras el cambio: **116 exitosas, 0
  fallidas**.
- No se debilitó ni eliminó ninguna prueba existente del núcleo.

## Riesgos residuales

- Build de producción no verificable hasta resolver el bloqueo del
  binario nativo en el entorno.
- Comportamiento visual/responsive y contraste percibido sin verificar
  manualmente (TL-F4-07).
- Las páginas de features implementan funcionalidad parcial de F5–F8;
  requerirá reconciliación al abordar esas fases.
- Acciones placeholder visibles para el usuario hasta F5–F8.
- Sin registro escrito de las decisiones definitivas del Tech Lead.

## Veredicto final

**REQUIERE CORRECCIONES.**

El typecheck (app y spec) y las 116 pruebas pasan, y no hay regresiones
de F2/F3, pero existen hallazgos MAYORES confirmados (F4-002, F4-003,
F4-007) y el build de producción falla (F4-001, causa de entorno). Se
requieren correcciones del Desarrollador y una acción del Tech Lead
sobre el entorno antes de aprobar F4.

La aprobación definitiva y el cierre corresponden al Tech Lead.

## Actualización del Tech Lead

### F4-001 — Diagnóstico del Tech Lead

Causa raíz confirmada:
Smart App Control de Windows bloquea la carga del
binario nativo de Rolldown 1.3.1.

Evidencias:
- ERR_DLOPEN_FAILED al cargar el módulo directamente.
- Eventos Code Integrity 3118, 3077 y 3033.
- Get-AuthenticodeSignature: NotSigned.
- El binario existe en node_modules.
- El build de desarrollo finaliza correctamente.

Decisión:
- No desactivar las protecciones de Windows.
- No modificar arbitrariamente las dependencias.
- Validar el build de producción mediante CI en Linux.

Estado:
Pendiente de validación exitosa en GitHub Actions.

---

# Reauditoría final de F4 (2026-12-14)

## Alcance

Verificación de las correcciones de los bloques A y B (F4-002 a F4-013),
posibles regresiones, cambios en `core/` y dependencias. No se repite la
auditoría inicial.

Limitaciones:

- `docs/PLAN_CURRENT.md` no existe en el repositorio (solicitado en la
  instrucción).
- No hay acceso a GitHub Actions desde este entorno; no se puede
  declarar el build de producción como exitoso sin evidencia de CI.

## Resultados de validación (reauditoría)

| Comando | Exit | Resultado real |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.spec.json` | 0 | Sin errores |
| `npx ng test --watch=false` | 0 | 15 archivos, **125 pruebas exitosas, 0 fallidas** (verificado independientemente) |
| `npx ng build --configuration development` | 0 | Build de desarrollo correcto; salida `dist/flowdesk` |
| `npx ng build` | 1 | Falla por el bloqueo de Smart App Control sobre Rolldown (F4-001, causa de entorno ya confirmada) |
| `git diff --check` | 0 | Sin errores; avisos informativos CRLF |
| `git diff ec2693b --stat` | 0 | 9 archivos rastreados: README, angular.json, REVIEW_CURRENT, app.css/html/routes/spec/ts y styles.css |
| `git status --short --untracked-files=all` | 0 | F4 sin commit: 9 modificados + 17 sin seguimiento (incluye `.github/workflows/ci.yml`) |
| `git log --oneline -5` | 0 | `ec2693b`, `5061bc7`, `30ce0d2` (HEAD = línea base) |

## Estado individual de los hallazgos

| ID | Estado | Evidencia |
|---|---|---|
| F4-001 | **PENDIENTE** | Causa confirmada por el Tech Lead (Smart App Control + Rolldown 1.3.1). Build dev OK; CI autorizado pero sin evidencia de ejecución accesible. Solicitar confirmación al Tech Lead. |
| F4-002 | **PENDIENTE** | `app.routes.ts:7-25` lee `router.url` dentro de `canActivate`, que durante la navegación aún contiene la URL anterior. Sondeo con `RouterTestingHarness`: `/projects/p1` permanece en `/projects/p1` y `/projects/missing` en `/projects/missing` (sin redirección). El `effect` de `kanban.page.ts:334-342` no corrige la causa. |
| F4-003 | **CORREGIDO** | `confirm-dialog.ts:193-200` con `HostListener` de Escape y emisión única; pruebas `confirm-dialog.spec.ts:89-112`. |
| F4-004 | **PENDIENTE (parcial)** | `app.html:38` añade `aria-hidden` y `60` `tabindex` a los enlaces, pero el `(keydown.escape)` está en el backdrop (`app.html:97`), que no es enfocable ni contiene al foco: Escape no cierra el drawer. El enlace de marca (`41`) sigue enfocable oculto y no hay gestión de foco al abrir. |
| F4-005 | **PENDIENTE** | `app.ts:26-27` usa `BreakpointObserver.isMatched()`, que devuelve un `boolean` evaluado una vez (`@angular/cdk/types/layout.d.ts:38`), no una señal reactiva. El estado JS no responde al redimensionado (el layout CSS sí). |
| F4-006 | **CORREGIDO** | Se eliminaron `dismiss`/`retry`/`dismissible` (`persistence-error-banner.ts`) y el cableado ficticio; prueba `persistence-error-banner.spec.ts:79-86` verifica la ausencia de botones. |
| F4-007 | **CORREGIDO** | `focus.page.ts` ya no contiene `setInterval` ni lógica de temporizador; controles deshabilitados. |
| F4-008 | **CORREGIDO** | Botones de edición/eliminación deshabilitados y acciones vacías retiradas; «Abrir tablero» es un enlace real (`project-list.page.ts:49`). |
| F4-009 | **CORREGIDO con regresión** | `project-list.page.ts:4,270-273` reutiliza `projectProgress` del núcleo. Pero se eliminó el redondeo y la plantilla muestra el valor fraccionario (`42-44`): p. ej. 1/3 → `33.33333333333333%`. Ver F4-014. |
| F4-010 | **CORREGIDO** | Sin prioridad ficticia ni tarjeta de «sesiones»; descripciones ajustadas y progreso desde `progressByProject` (`dashboard.page.ts:25,274-284`). Restos menores de código muerto (F4-015). |
| F4-011 | **PARCIAL** | `fg-subtle` (#888888) ahora da 4,91:1 sobre surface y 5,33:1 sobre bg. El `PriorityBadge` «Alta» mantiene `danger` sobre `danger-muted` al 15 %: **3,98:1**, por debajo de 4,5:1 AA (`priority-badge.ts:40-44`, usado en kanban y focus). |
| F4-012 | **PARCIAL** | `angular.json` conserva el id de analítica de la CLI; `TASKS.md` mantiene F4 en «☐» y `docs/PROGRESS.md` no refleja «En revisión». El árbol sucio es esperado mientras F4 no se commitee. |
| F4-013 | **CORREGIDO** | Se eliminó la navegación duplicada del header; el sidebar es la única navegación principal (`app.html:1-24,31-90`). |

## Nuevos defectos

- **F4-014 (MENOR)** — Porcentaje de progreso sin redondear en
  `project-list.page.ts:42-44`. ADR-0001 D05 establece que el redondeo
  corresponde a la interfaz; se muestra la fracción completa en texto y
  `aria-valuenow`. Corrección: redondear en la plantilla.
- **F4-015 (MENOR)** — Restos de calidad: `import { signal }` al final de
  `focus.page.ts:382`; variable `tasks` sin uso (`dashboard.page.ts:276`)
  e import `Router` sin uso (`dashboard.page.ts:4`); tipo
  `NavigationItem` sin uso y `effect` innecesario (`app.ts:36-38,77`);
  número mágico `[style.margin-top.px]="56"` (`app.html:101`); la
  etiqueta del hamburger no cambia al abrir (`app.html:7`).

## Regresiones, core y dependencias

- `core/` sin modificaciones (`git status` no muestra ningún archivo de
  `core/`).
- Sin dependencias nuevas: `package.json` y `package-lock.json` sin
  cambios; `@angular/cdk/layout` ya forma parte de CDK.
- Sin regresiones en la suite: **125/125** pruebas en verde. Las pruebas
  anteriores se conservan salvo las del banner `dismiss`/`retry`, que se
  sustituyeron justificadamente al retirar esa funcionalidad ficticia.
- Cambios fuera del alcance estricto de F4: reescritura de `README.md`
  (documentación útil, alineada con F4-001) y el id de analítica en
  `angular.json`.

## Riesgos residuales

- Build de producción solo verificable en CI; sin evidencia accesible en
  este entorno.
- El guard de rutas no redirige (F4-002) y el drawer no responde a
  Escape (F4-004).
- Estado responsive JS no reactivo (F4-005).
- Contraste del badge de prioridad alta por debajo de AA (F4-011).
- Verificación visual manual pendiente (TL-F4-07).

## Veredicto final de la reauditoría

**REQUIERE CORRECCIONES.**

Corregidos y verificados: F4-003, F4-006, F4-007, F4-008, F4-010 y
F4-013. Siguen pendientes F4-002 (MAYOR), F4-001 (entorno/CI) y los
MENORES F4-004, F4-005, F4-011 y F4-012, además de los nuevos F4-014 y
F4-015. Typecheck y 125 pruebas pasan y no hay regresiones ni cambios en
`core/` o dependencias.

La aprobación definitiva y el cierre corresponden al Tech Lead.

---

# Reauditoría contra el plan vigente F4 (2026-12-14)

## Plan aplicado

El Tech Lead entregó el plan vigente de F4, que sustituye las
propuestas preliminares del Arquitecto. `docs/PLAN_CURRENT.md` no
existe como archivo en el repositorio, aunque `AGENTS.md` lo
referencia; el plan se recibió en la conversación del Tech Lead.

## Verificación de las decisiones aprobadas

| Decisión | Estado | Evidencia |
|---|---|---|
| Sidebar como única navegación principal | CUMPLE | `app.html:1-25` sin nav en el header; navegación solo en `31-92` |
| Header contextual sin navegación duplicada | CUMPLE | `app.html:23` |
| Sidebar desktop 224px / tablet 64px | CUMPLE | `styles.css:75-76` |
| Drawer móvil accesible mediante teclado | **NO CUMPLE** | Escape global y retorno de foco (`app.ts:89-95`), pero el build no compila (F4-016) y `inert` deja el sidebar inerte siempre (F4-017) |
| Diseño oscuro, sobrio y compacto | CUMPLE | Tokens de `styles.css` (pendiente verificación visual) |
| CSS nativo con tokens semánticos | CUMPLE | `styles.css` |
| Componentes standalone, OnPush, `input()`/`output()` | CUMPLE | `shared/ui/*.ts` |
| Routing lazy con validación de proyectos existentes | CUMPLE en código; **NO VERIFICABLE** | `app.routes.ts:7-40`; la suite no compila (F4-016) |
| Banner informativo sin acciones ficticias | CUMPLE | `persistence-error-banner.ts` |
| Páginas preliminares sin funcionalidades prematuras | CUMPLE | `focus.page.ts` sin temporizador |
| Métricas derivadas exclusivamente del dominio | CUMPLE | `dashboard.page.ts:270-281` |
| Contraste WCAG AA | CUMPLE | Badge Alta: 5,02:1; `fg-subtle`: 4,91:1; resto ≥ 4,5:1 |
| Sin cambios en `core/` ni nuevas dependencias | CUMPLE | `git status`/`git diff` sin entradas de `core/` ni `package*.json` |

## Resultados de validación (reauditoría)

| Comando | Exit | Resultado real |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.spec.json` | **2** | 10 errores TS2339: `Property 'provide' does not exist on type 'Injector'` en `app.routes.spec.ts` (líneas 45, 58, 69, 82, 94, 107, 115, 123, 134, 142) |
| `npx ng test --watch=false` | **1** | Falla la compilación: TS2345 en `app.ts:89` (`$event` es `Event`, se espera `KeyboardEvent`). No se ejecuta ninguna prueba |
| `npx ng build --configuration development` | **1** | Mismo error TS2345 en `app.ts:89` |
| `npx ng build` (producción) | **1** | Bloqueo de Smart App Control sobre Rolldown (F4-001, ya confirmado) |
| `git diff --check` | 2 → 0 | Marcaba un salto de línea final en este informe (artefacto del auditor); corregido en esta actualización |
| `git status --short --untracked-files=all` | 0 | F4 sin commit: 10 archivos rastreados modificados y 18 sin seguimiento |
| `git log --oneline -5` | 0 | `ec2693b`, `5061bc7`, `30ce0d2` (HEAD = línea base) |

El Desarrollador reportó 125 pruebas exitosas: **no es reproducible**
en el estado actual. La última ejecución verde verificada por el
auditor fue de 125 pruebas antes de las últimas correcciones; ahora la
suite no compila y no se ejecuta ninguna.

## Estado de los hallazgos previos

| ID | Estado | Evidencia |
|---|---|---|
| F4-001 | **PENDIENTE** | Causa confirmada por el Tech Lead. CI autorizado sin evidencia de ejecución accesible. Solicitar confirmación. |
| F4-002 | **CORREGIDO en código, NO VERIFICABLE** | Guard con `route.paramMap` y `UrlTree` (`app.routes.ts:7-40`), más guard de existencia en kanban (`64`). La nueva `app.routes.spec.ts` no compila (F4-016) |
| F4-003 | **PENDIENTE** | Escape con emisión única (`confirm-dialog.ts:193-200`; pruebas `89-112`), pero el `HostListener` rompe la compilación (F4-016) |
| F4-004 | **PENDIENTE** | Escape global y foco al hamburger (`app.ts:89-95`), `aria-hidden`/`tabindex` (`app.html:39-43,62`); persiste el defecto `inert` (F4-017) y el build no compila |
| F4-005 | **CORREGIDO con observación** | Breakpoints reactivos con `toSignal(BreakpointObserver.observe(...))` (`app.ts:30-38`). Los umbrales del CDK no coinciden con los CSS (F4-018) |
| F4-006 | CORREGIDO | Banner sin botones ficticios; prueba `persistence-error-banner.spec.ts:79-86` |
| F4-007 | CORREGIDO | Sin temporizador en `focus.page.ts` |
| F4-008 | CORREGIDO | Botones deshabilitados; «Abrir tablero» es enlace real |
| F4-009 | CORREGIDO | Reutiliza `projectProgress` del núcleo (`project-list.page.ts:4,270-273`) |
| F4-010 | CORREGIDO | Sin prioridad ficticia ni métrica de sesiones incorrecta |
| F4-011 | CORREGIDO | Badge Alta `bg` sobre `danger`: 5,02:1; `fg-subtle` 4,91:1 |
| F4-012 | **PENDIENTE** | `angular.json` conserva el id de analítica de la CLI; `TASKS.md` mantiene F4 en «☐»; `PLAN_CURRENT.md` no existe como archivo |
| F4-013 | CORREGIDO | Sidebar única navegación |
| F4-014 | CORREGIDO | `roundedProjectProgress` usado en la plantilla (`project-list.page.ts:42-44,275-277`) |
| F4-015 | CORREGIDO | Import final eliminado, código muerto retirado, `headerHeight` nombrado, `aria-label` dinámico |

## Nuevos hallazgos

### F4-016 — El incremento no compila

- Severidad: **CRÍTICO**.
- Archivos: `src/app/app.ts:89`, `src/app/app.routes.spec.ts`.
- Esperado: typechecks, build de desarrollo y suite de pruebas en verde.
- Observado:
  - `ng build --configuration development` y `ng test` fallan por
    `TS2345`: el `$event` de `@HostListener('document:keydown.escape')`
    es `Event` y el parámetro exige `KeyboardEvent`.
  - `tsc -p tsconfig.spec.json` falla con 10 errores TS2339 por
    `Injector.provide` en `app.routes.spec.ts`.
  - El compilador Angular también rechaza `harness.location` y el
    segundo argumento de `navigateByUrl` en ese spec.
- Impacto: no se puede servir la aplicación, ejecutar pruebas ni
  validar la verificación visual. Bloquea la aceptación de F4.
- Corrección recomendada: tipar el evento como `Event` y estrechar con
  `event instanceof KeyboardEvent`; reescribir `app.routes.spec.ts` con
  proveedores de `TestBed`, `Router.url`/`Location` en lugar de
  `harness.location` y el tipo de componente en `navigateByUrl`.

### F4-017 — Sidebar inerte siempre por `[attr.inert]` booleano

- Severidad: **CRÍTICO**.
- Archivo: `src/app/app.html:40`.
- Esperado: el sidebar cerrado en móvil queda oculto/inert; abierto y
  en desktop/tablet es interactivo.
- Observado: `[attr.inert]="isHandset() && !sidebarOpen()"` se renderiza
  como `inert="false"` cuando la condición es falsa. Angular solo
  elimina el atributo con `null`/`undefined` (`setElementAttribute` de
  `@angular/core`: `if (value == null) removeAttribute(...) else
  setAttribute(...)`), y `inert` es un atributo booleano HTML: su mera
  presencia lo activa. Por tanto el sidebar está inerte siempre,
  incluido en desktop y en móvil abierto, y sus enlaces no responden.
- Impacto: la única navegación principal deja de ser utilizable.
- Corrección recomendada: usar el binding de propiedad
  `[inert]="isHandset() && !sidebarOpen()"` o
  `[attr.inert]="cond ? '' : null"`.

### F4-018 — Breakpoints JS del CDK distintos de los CSS

- Severidad: **MENOR**.
- Archivos: `src/app/app.ts:30-38`, `src/app/app.css`.
- Observado: `Breakpoints.Handset`/`Tablet` del CDK usan
  `599.98/839.98/959.98/1279.98px` con orientación
  (`@angular/cdk/fesm2022/layout.mjs:49-50`), mientras el CSS usa
  768px y 1024px. En anchos intermedios (p. ej. 700px en vertical) el
  CSS muestra el drawer móvil pero `isHandset` es `false`: no habrá
  backdrop, `aria-hidden` ni bloqueo del foco.
- Corrección: definir breakpoints propios coherentes con las media
  queries CSS.

## Regresiones, core y dependencias

- `core/` sin modificaciones ni entradas en `git status`.
- Sin dependencias nuevas: `package.json` y `package-lock.json` no
  aparecen en `git status`/`git diff`.
- Regresión grave en compilación (F4-016); el resto de pruebas
  anteriores se conserva en los archivos, pero no se ejecuta.
- `AGENTS.md` ahora referencia `docs/PLAN_CURRENT.md`, que no existe en
  el repositorio.

## Riesgos residuales

- Build de producción solo verificable en CI; sin evidencia accesible.
- Verificación visual manual pendiente.
- Breakpoints JS/CSS desalineados (F4-018).
- `angular.json` con el id de analítica de la CLI.

## Veredicto final de la reauditoría

**REQUIERE CORRECCIONES.**

Avances verificados: F4-005 (reactividad), F4-009, F4-011, F4-013,
F4-014 y F4-015. Persisten F4-001 (entorno/CI) y F4-012, y hay dos
hallazgos CRÍTICOS nuevos: F4-016 (la aplicación no compila y las
pruebas no se ejecutan) y F4-017 (sidebar inerte siempre). F4-002,
F4-003 y F4-004 no pueden darse por corregidos hasta que el árbol
compile y se ejecute la suite.

La aprobación definitiva y el cierre corresponden al Tech Lead.

---

# Verificación focalizada de F4 (2026-12-14)

## Alcance

Fuente de hallazgos: este documento. Se verifican F4-002, F4-004,
F4-005, F4-011, F4-014, F4-015, F4-016, F4-017 y F4-018, sin repetir la
auditoría completa. F4-001 sigue pendiente de CI y F4-012 lo gestiona
el Tech Lead.

## Resultados de validación

| Comando | Exit | Resultado real |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.spec.json` | 0 | Sin errores |
| `npx ng test --watch=false` | 0 | 16 archivos, **131 exitosas, 0 fallidas** (reporte del Desarrollador confirmado). Tras la prueba del auditor: **132/132** |
| `npx ng build --configuration development` | 0 | Build de desarrollo correcto; salida `dist/flowdesk` |
| `git diff --check` | 0 | Sin errores; avisos informativos CRLF |
| `git status` / `git log` | 0 | F4 sin commit; HEAD `ec2693b` (línea base) |

## Estado de los hallazgos

| ID | Estado | Evidencia |
|---|---|---|
| F4-002 | **CORREGIDO** | Guards con `route.paramMap` y `UrlTree` (`app.routes.ts:7-40`) y guard de existencia en kanban (`64`). Las seis pruebas de `RouterTestingHarness` (`app.routes.spec.ts:53-130`) verifican las URLs finales con `Location.path()`: `/projects/p1`→`/projects/p1/kanban`; `/projects/missing`→`/projects`; kanban válido permanece; kanban inválido→`/projects`; navegación consecutiva p1→p2→p1; válido→inválido. Suite en verde |
| F4-004 | **PARCIAL** | Escape global con retorno de foco al hamburger (`app.ts:89-95`; prueba añadida), `aria-hidden` y `tabindex` (`app.html:39-43,62`) y backdrop clicable. No puede cerrarse mientras persista F4-017 |
| F4-005 | **CORREGIDO** | Breakpoints reactivos con `toSignal(BreakpointObserver.observe(...))` (`app.ts:30-38`). La desalineación de umbrales queda en F4-018 |
| F4-011 | **CORREGIDO** | Badge «Alta»: `bg` sobre `danger` = **5,02:1**; `fg-subtle` sobre surface = **4,91:1** (AA) |
| F4-014 | **CORREGIDO** | `roundedProjectProgress` en texto, `aria-valuenow` y anchura (`project-list.page.ts:42-44,275`) |
| F4-015 | **CORREGIDO** | Sin import final, código muerto ni `effect` innecesario; `headerHeight` nombrado; `aria-label` dinámico |
| F4-016 | **CORREGIDO** | Typechecks 0, 131/131 pruebas y build dev 0. Ya no aparecen TS2345 (`app.ts:89`) ni TS2339 (`app.routes.spec.ts`) |
| F4-017 | **CONFIRMADO (CRÍTICO)** | Evidencia manual del Tech Lead: los enlaces del sidebar no responden en escritorio. Sonda DOM temporal (retirada; suite 132/132): con el sidebar **cerrado y abierto**, `aside.hasAttribute('inert') = true`, `inertValue = "false"` y 4 enlaces. Angular solo elimina el atributo con `null`/`undefined`, y al ser un atributo booleano HTML el subárbol está inerte siempre. Corrección: `[inert]="cond"` (propiedad) o `[attr.inert]="cond ? '' : null"` |
| F4-018 | **PENDIENTE** | `app.ts:30-38` usa `Breakpoints.Handset/Tablet` del CDK (`layout.mjs:49-50`: 599.98/839.98/959.98/1279.98 px con orientación) frente a las media queries CSS de 768/1024 px (`app.css:197,219,252`) |
| F4-001 | **BLOQUEO EXTERNO** | Build de producción no verificable en este entorno; pendiente de CI en GitHub Actions. No se declara exitoso |
| F4-012 | **GESTIONADO POR EL TECH LEAD** | Fuera del veredicto técnico por indicación del Tech Lead |

## Regresiones, core y dependencias

- Sin regresiones: 131/131 pruebas en verde (132/132 con la añadida).
- `core/` sin modificaciones (`git status` no muestra entradas de
  `core/`).
- Sin dependencias nuevas (`package.json`/`package-lock.json` sin
  cambios).

## Pruebas añadidas

- `app.spec.ts`: «closes the sidebar with Escape and returns focus to
  the hamburger». Verifica el cierre del drawer y la restauración del
  foco (simula el viewport móvil donde el hamburger es enfocable porque
  jsdom aplica el CSS de escritorio). Resultado: **132/132**.

## Riesgos residuales

- F4-017: la navegación principal queda inerte en navegadores con
  soporte de `inert` (Chrome 102+, Firefox 112+, Safari 15.5+).
  Confirmado manualmente en escritorio y en el DOM (atributo presente
  en ambos estados).
- F4-018: discrepancia JS/CSS en anchos intermedios.
- F4-001: solo verificable en CI.
- Verificación visual manual pendiente.

## Veredicto técnico

**REQUIERE CORRECCIONES.**

Corregidos y verificados: F4-002, F4-005, F4-011, F4-014, F4-015 y
F4-016. Queda abierto un defecto de código: F4-017 (sidebar inerte
siempre, confirmado manualmente y en el DOM), que impide cerrar F4-004;
F4-018 es un MENOR pendiente.
F4-001 es un bloqueo externo de entorno y F4-012 lo gestiona el Tech
Lead. No existen regresiones ni cambios en `core/` o dependencias.

---

# Verificación de cierre de F4 (2026-12-14)

## Alcance

Únicamente F4-017, F4-004 y F4-018 sobre el DOM renderizado. Sin
repetir la auditoría general.

## Resultados de validación

| Comando | Exit | Resultado real |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.spec.json` | 0 | Sin errores |
| `npx ng test --watch=false` | 0 | 16 archivos, **157 exitosas, 0 fallidas** (156 del Desarrollador + 1 añadida por el auditor) |
| `npx ng build --configuration development` | 0 | Build de desarrollo correcto; salida `dist/flowdesk` |
| `git diff --check` | 0 | Sin errores; avisos informativos CRLF |
| `git status --short --untracked-files=all` | 0 | Sin entradas en `core/` ni en `package*.json` |

## Estado de los hallazgos

| ID | Estado | Evidencia |
|---|---|---|
| F4-017 | **CORREGIDO** | `app.html:40`: `[attr.inert]="isHandset() && !sidebarOpen() ? '' : null"`. Verificado en DOM por pruebas en verde: móvil cerrado → atributo presente; móvil abierto → ausente; escritorio → ausente; nunca `inert="false"`. La evidencia manual previa (enlaces sin respuesta) queda resuelta en código |
| F4-004 | **CORREGIDO** | Escape global con retorno de foco al hamburger (`app.ts:93-100`), `aria-hidden` y `tabindex` coherentes, backdrop solo en móvil abierto y clic en el fondo cierra el drawer (prueba añadida). Sin regresiones |
| F4-018 | **CORREGIDO** | `MOBILE_QUERY = '(max-width: 767px)'` y `TABLET_QUERY = '(min-width: 768px) and (max-width: 1023px)'` (`app.ts:10-12`) coinciden exactamente con las media queries de `app.css` (escritorio ≥1024, tablet 768-1023, móvil <768). Escritorio es el caso por defecto en ambos |

## Pruebas añadidas

- `app.spec.ts`: «closes the sidebar when the backdrop is clicked».
  Retiré mi prueba de Escape anterior al quedar duplicada por la del
  Desarrollador. Total: **157/157**.

## Bloqueos externos (no técnicos)

- F4-001: pendiente de CI en GitHub Actions; no se declara exitoso.
- F4-012: gestionado por el Tech Lead.

## Veredicto técnico

**APROBADO** sobre el código: F4-017, F4-004 y F4-018 están corregidos y
verificados en el DOM; typechecks, build de desarrollo y 157 pruebas
pasan; sin regresiones ni cambios en `core/` o dependencias.

La aprobación definitiva del incremento sigue pendiente de la validación
de producción en CI y de la decisión del Tech Lead.
