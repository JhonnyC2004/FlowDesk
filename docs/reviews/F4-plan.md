# FlowDesk — Plan técnico F4

> **Objetivo:** definir el trabajo de layout, navegación y sistema visual de FlowDesk
> antes de implementarlo. Esta propuesta no sustituye `TASKS.md` ni
> `docs/ARCHITECTURE.md`.

## Resumen ejecutivo

F4 prepara la estructura visual y de navegación que utilizarán las funcionalidades
posteriores:

- Establecer tokens de diseño y estilos base.
- Construir el shell de la aplicación con navegación y aviso de persistencia.
- Configurar rutas lazy y páginas placeholder.
- Crear componentes UI compartidos para estados vacíos, confirmaciones, prioridades
  y errores de persistencia.
- Verificar comportamiento responsive, accesibilidad y navegación directa por URL.

**Fuera del alcance:** modificar `core/`, implementar CRUD, Kanban funcional o el
temporizador. No se proponen dependencias nuevas.

## Cómo usar este plan

1. Revisar primero las discrepancias de la sección 10 con el Tech Lead.
2. Confirmar el alcance y las decisiones pendientes antes de iniciar cambios.
3. Implementar los subincrementos de la sección 7 en orden; validar cada uno antes
   de continuar.
4. Usar los criterios de aceptación de la sección 8 para comprobar el resultado.

---

## 1. Archivos afectados

La columna **Tipo** indica la intención del plan; antes de editar, comprobar el estado
real de cada archivo en el repositorio.

| Archivo | Cambio previsto | Descripción |
|---|---|---|
| `src/styles.css` | Nuevo contenido | Design tokens (`:root`), reset, tipografía y utilidades base |
| `src/app/app.ts` | Modificar | Shell: header, sidebar, `PersistenceErrorBanner` y `<router-outlet>` |
| `src/app/app.html` | Reemplazar | Template del shell, sin placeholder de Angular |
| `src/app/app.css` | Nuevo contenido | Layout del shell, sidebar responsive y header |
| `src/app/app.routes.ts` | Reemplazar | Rutas lazy según ARCH §10 |
| `src/app/app.config.ts` | Verificar | Proveedores de router (indicados como correctos en este plan) |
| `src/app/shared/ui/persistence-error-banner.ts` | Nuevo | Componente presentacional para errores de persistencia |
| `src/app/shared/ui/persistence-error-banner.spec.ts` | Nuevo | Pruebas del banner |
| `src/app/shared/ui/empty-state.ts` | Nuevo | Componente para estados vacíos |
| `src/app/shared/ui/empty-state.spec.ts` | Nuevo | Pruebas del componente |
| `src/app/shared/ui/confirm-dialog.ts` | Nuevo | Componente para confirmaciones modales |
| `src/app/shared/ui/confirm-dialog.spec.ts` | Nuevo | Pruebas del componente |
| `src/app/shared/ui/priority-badge.ts` | Nuevo | Componente para indicadores de prioridad |
| `src/app/shared/ui/priority-badge.spec.ts` | Nuevo | Pruebas del componente |
| `src/app/features/dashboard/dashboard.page.ts` | Nuevo | Página placeholder; componente smart que inyecta el store |
| `src/app/features/projects/project-list.page.ts` | Nuevo | Página placeholder |
| `src/app/features/kanban/kanban.page.ts` | Nuevo | Página placeholder |
| `src/app/features/focus/focus.page.ts` | Nuevo | Página placeholder |

**Fuera de la lista de cambios:** `src/app/core/` (F2/F3 cerrados), `src/main.ts` e
`src/index.html`.

## 2. Estructura del layout (App Shell)

El shell contiene:

```text
app-root (app.ts)
├── header (top bar)
│   ├── logo / app name
│   ├── navigation principal (Dashboard | Proyectos | Focus)
│   └── user/menu (futuro)
├── PersistenceErrorBanner (fixed top, below header, solo si error)
├── main content area
│   ├── sidebar (desktop: siempre visible; mobile: drawer/overlay)
│   │   ├── nav items (Dashboard, Proyectos, Focus)
│   │   └── acciones globales (ej. eliminar datos demo - F5)
│   └── <router-outlet> (área de features)
└── (footer opcional, no en MVP)
```

### Breakpoints

- Desktop (≥1024px): Sidebar fija (260px), content margin-left: 260px
- Tablet (768–1023px): Sidebar colapsable a iconos (72px) o drawer
- Mobile (<768px): Sidebar como drawer (overlay), toggle via hamburger en header

Usar HTML semántico (`<header>`, `<nav>`, `<aside>`, `<main>` y `<section>`) y roles
ARIA donde correspondan.

## 3. Design tokens (`src/styles.css`)

Definir tokens globales para los colores, tipografía, espaciado, elevación y layout.
Los componentes deberán consumir estos tokens en lugar de repetir valores visuales.

```css
:root {
  /* Color - Tema oscuro principal (inspirado Linear/GitHub/VS Code) */
  --color-bg: #0d1117;
  --color-bg-elevated: #161b22;
  --color-bg-hover: #1f2428;
  --color-border: #30363d;
  --color-border-muted: #21262d;
  
  --color-fg: #e6edf3;
  --color-fg-muted: #8b949e;
  --color-fg-subtle: #6e7681;
  
  --color-accent: #5c9cff;        /* Índigo/azul principal */
  --color-accent-hover: #79b0ff;
  --color-accent-muted: rgba(92, 156, 255, 0.15);
  
  --color-success: #3fb950;
  --color-warning: #d29922;
  --color-danger: #f85149;
  
  /* Focus ring */
  --focus-ring: 0 0 0 2px var(--color-accent);
  
  /* Tipografía - System font stack */
  --font-sans: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Noto Sans', Helvetica, Arial, sans-serif;
  --font-mono: 'SF Mono', 'Fira Code', 'Fira Mono', Menlo, Consolas, monospace;
  
  --font-size-xs: 0.75rem;    /* 12px */
  --font-size-sm: 0.875rem;   /* 14px */
  --font-size-base: 1rem;     /* 16px */
  --font-size-lg: 1.125rem;   /* 18px */
  --font-size-xl: 1.25rem;    /* 20px */
  --font-size-2xl: 1.5rem;    /* 24px */
  
  --font-weight-normal: 400;
  --font-weight-medium: 500;
  --font-weight-semibold: 600;
  
  --line-height-tight: 1.25;
  --line-height-normal: 1.5;
  --line-height-relaxed: 1.625;
  
  /* Espaciado (base 4px) */
  --space-1: 0.25rem;   /* 4px */
  --space-2: 0.5rem;    /* 8px */
  --space-3: 0.75rem;   /* 12px */
  --space-4: 1rem;      /* 16px */
  --space-5: 1.25rem;   /* 20px */
  --space-6: 1.5rem;    /* 24px */
  --space-8: 2rem;      /* 32px */
  --space-10: 2.5rem;   /* 40px */
  --space-12: 3rem;     /* 48px */
  
  /* Border radius */
  --radius-sm: 4px;
  --radius-md: 6px;
  --radius-lg: 8px;
  --radius-xl: 12px;
  --radius-full: 9999px;
  
  /* Shadows */
  --shadow-sm: 0 1px 2px rgba(0, 0, 0, 0.3);
  --shadow-md: 0 4px 8px rgba(0, 0, 0, 0.4);
  --shadow-lg: 0 8px 24px rgba(0, 0, 0, 0.5);
  
  /* Transitions */
  --transition-fast: 120ms ease;
  --transition-normal: 200ms ease;
  
  /* Layout */
  --sidebar-width: 260px;
  --sidebar-collapsed-width: 72px;
  --header-height: 56px;
  --banner-height: 40px;
  
  /* Z-index */
  --z-dropdown: 100;
  --z-modal: 200;
  --z-toast: 300;
  --z-banner: 400;
}

/* Reset mínimo + base */
*, *::before, *::after { box-sizing: border-box; }
html { font-size: 16px; -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
body { 
  margin: 0; 
  min-height: 100vh; 
  font-family: var(--font-sans); 
  font-size: var(--font-size-base); 
  line-height: var(--line-height-normal); 
  color: var(--color-fg); 
  background: var(--color-bg); 
}
a { color: var(--color-accent); text-decoration: none; }
a:hover { text-decoration: underline; }
button { font-family: inherit; font-size: inherit; line-height: inherit; }
input, select, textarea { font-family: inherit; font-size: inherit; line-height: inherit; }
img { max-width: 100%; display: block; }
:focus-visible { outline: none; box-shadow: var(--focus-ring); border-radius: var(--radius-sm); }

/* Utilidades de layout */
.flex { display: flex; }
.flex-col { flex-direction: column; }
.items-center { align-items: center; }
.justify-between { justify-content: space-between; }
.gap-1 { gap: var(--space-1); }
.gap-2 { gap: var(--space-2); }
.gap-3 { gap: var(--space-3); }
.gap-4 { gap: var(--space-4); }
.p-2 { padding: var(--space-2); }
.p-3 { padding: var(--space-3); }
.p-4 { padding: var(--space-4); }
.p-6 { padding: var(--space-6); }
.w-full { width: 100%; }
.h-full { height: 100%; }
.min-h-screen { min-height: 100vh; }
.overflow-hidden { overflow: hidden; }
.relative { position: relative; }
.fixed { position: fixed; }
.inset-0 { inset: 0; }
.z-banner { z-index: var(--z-banner); }
```

**Principio:** usar nombres semánticos (por ejemplo, `--color-accent`) y añadir solo
las utilidades necesarias para el shell; no crear un sistema exhaustivo de clases.

## 4. Configuración de rutas (`src/app/app.routes.ts`)

Las rutas propuestas cargan cada feature de forma lazy:

```ts
import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  
  {
    path: 'dashboard',
    loadComponent: () => import('./features/dashboard/dashboard.page').then(m => m.DashboardPage),
  },
  
  {
    path: 'projects',
    loadComponent: () => import('./features/projects/project-list.page').then(m => m.ProjectListPage),
  },
  
  {
    path: 'projects/:projectId',
    loadComponent: () => import('./features/projects/project-list.page').then(m => m.ProjectListPage),
    // Guard/redirect logic se maneja en el componente o resolver
  },
  
  {
    path: 'projects/:projectId/kanban',
    loadComponent: () => import('./features/kanban/kanban.page').then(m => m.KanbanPage),
  },
  
  {
    path: 'focus',
    loadComponent: () => import('./features/focus/focus.page').then(m => m.FocusPage),
  },
  
  {
    path: 'focus/:taskId',
    loadComponent: () => import('./features/focus/focus.page').then(m => m.FocusPage),
  },
  
  { path: '**', redirectTo: 'dashboard' },
];
```

Notas:
- Lazy loading por feature (ARCH §1).
- Redirect /projects/:projectId → /projects/:projectId/kanban se implementa en ProjectListPage via ngOnInit/canActivate simple o en el template (botón "Abrir tablero"). Para F4, página placeholder maneja params.
- No guards de auth (ARCH §8).
## 5. Contratos de componentes compartidos (`shared/ui/`)

Todos son componentes presentacionales (*dumb*): `OnPush`, entradas y salidas
explícitas, y sin inyectar servicios de dominio.

### 5.1 `PersistenceErrorBanner`

```ts
// Inputs
@Input() error: PersistenceError | null;  // desde FlowDeskStore.persistenceError()
@Input() dismissible = true;

// Outputs
@Output() dismiss = new EventEmitter<void>();
@Output() retry = new EventEmitter<void>();  // para reintentar guardado si aplica

// Template: banner fixed-top (bajo header), role="alert", aria-live="assertive"
// Muestra: error.message + botón "Descartar" (dismiss) + "Reintentar" (retry)
```

### 5.2 `EmptyState`

```ts
// Inputs
@Input() title: string;
@Input() description: string;
@Input() actionLabel?: string;  // opcional: botón de acción primaria
@Input() icon?: string;         // nombre de icono SVG inline o none

// Outputs
@Output() action = new EventEmitter<void>();  // click en botón acción

// Template: centrado vertical/horizontal, ilustración + texto + botón opcional
```

### 5.3 `ConfirmDialog`

```ts
// Inputs
@Input() open = false;
@Input() title: string;
@Input() message: string;
@Input() confirmLabel = 'Confirmar';
@Input() cancelLabel = 'Cancelar';
@Input() variant: 'danger' | 'primary' = 'danger';  // color del botón confirmar

// Outputs
@Output() confirmed = new EventEmitter<void>();
@Output() cancelled = new EventEmitter<void>();

// Template: modal con backdrop, focus trap, ESC para cancelar, role="dialog" aria-modal="true"
// Al cerrar: emite cancelled/confirmed; padre setea open = false
```

### 5.4 `PriorityBadge`

```ts
// Inputs
@Input() priority: Priority;  // 'low' | 'medium' | 'high'

// Sin outputs
// Template: span/badge con color semántico:
//   low: --color-fg-muted / --color-border
//   medium: --color-warning / --color-warning muted
//   high: --color-danger / --color-danger muted
// Texto en español: 'Baja', 'Media', 'Alta'
```

## 6. Estrategia responsive y accesibilidad

### Responsive
| Componente | Desktop (≥1024px) | Tablet (768–1023px) | Mobile (<768px) |
|---|---|---|---|
| Sidebar | Fija, 260 px | Colapsable, 72 px (solo iconos) | Drawer overlay con botón hamburger |
| Header | Siempre visible | Siempre visible | Siempre visible, con hamburger y título |
| Content | Margen izquierdo de 260 px | Margen izquierdo de 72 px | Ancho completo |
| Banner | Ancho completo bajo el header | Ancho completo | Ancho completo |
| Modales | Centrados, máximo 480 px | Centrados, máximo 90 vw | Pantalla completa, estilo bottom sheet |

Aplicar media queries en `app.css` y `styles.css`. El drawer usa
`transform: translateX(-100%)` y una transición.

### Accesibilidad

- HTML semántico y roles adecuados: `header`, `nav`, `aside` y `main`.
- Navegación con teclado:
  - `Tab` / `Shift+Tab`: orden lógico.
  - `Enter` / `Space`: activa botones y enlaces.
  - `Esc`: cierra modales y drawers.
- Todos los elementos interactivos muestran foco visible (`:focus-visible`).
- Roles y estados ARIA:
  - `PersistenceErrorBanner`: `role="alert"` y `aria-live="assertive"`.
  - `ConfirmDialog`: `role="dialog"`, `aria-modal="true"` y `aria-labelledby`.
  - Drawer cerrado: `aria-hidden`; backdrop inerte.
- Contraste: Tokens verificados ≥4.5:1 (fg/bg), ≥3:1 (bordes/estados)
- Idioma UI: Español (etiquetas, mensajes, aria-labels)

## 7. Orden de implementación (subincrementos verificables)

Cada subincremento debe compilar y pasar sus pruebas antes de iniciar el siguiente.

| Paso | Entregable | Archivos | Verificación |
|---|---|---|---|
| F4-01 | Design tokens y CSS base | `src/styles.css` | Build correcto; tokens disponibles; pruebas si existen tests de tokens |
| F4-02a | `PriorityBadge` | `priority-badge.ts`, `.spec.ts`, `.css` | Las tres prioridades muestran texto y estilo esperado |
| F4-02b | `EmptyState` | `empty-state.ts`, `.spec.ts`, `.css` | Título, descripción y acción opcional; la acción emite el evento |
| F4-02c | `ConfirmDialog` | `confirm-dialog.ts`, `.spec.ts`, `.css` | Apertura/cierre, eventos, focus trap y tecla `Esc` |
| F4-02d | `PersistenceErrorBanner` | `persistence-error-banner.ts`, `.spec.ts`, `.css` | Mensaje, eventos de descartar/reintentar y `aria-live` |
| F4-03 | Shell de aplicación | `app.ts`, `app.html`, `app.css` | Header, sidebar, outlet, banner y breakpoints responsive |
| F4-04 | Rutas lazy y placeholders | `app.routes.ts` y páginas de features | Navegación manual y recarga directa en `/projects/abc/kanban`; redirect de `''` a `/dashboard` |

## 8. Criterios de aceptación y pruebas

### Criterios de aceptación (Definition of Done de F4)

| Criterio | Cómo se verifica |
|---|---|
| Design tokens | `styles.css` define los tokens de la sección 3; los componentes no repiten valores visuales |
| Shell | En `ng serve` se ven header, sidebar y outlet; el banner aparece cuando el store informa un error |
| Navegación | Los enlaces cambian URL y cargan la página correspondiente; funciona recargar `/projects/123/kanban` |
| Responsive | Al cambiar el viewport, sidebar y contenido responden a los breakpoints sin overflow horizontal |
| Accesibilidad | Orden de tabulación lógico; `Esc` cierra dialog/drawer; banner con `role="alert"` y foco visible |
| UI compartida | Compilan los cuatro componentes; pruebas pasan; no inyectan `FlowDeskStore` ni `StorageService` |
| TypeScript estricto | `npx tsc --noEmit -p tsconfig.app.json` termina con código 0, incluido `noUncheckedIndexedAccess` |
| Build de producción | `ng build --configuration production` termina con código 0 |

### Pruebas unitarias por componente

| Componente | Casos mínimos |
|---|---|
| `PriorityBadge` | Tres prioridades: texto y estilo esperados; entrada inválida usa valor predeterminado |
| `EmptyState` | Título y descripción; botón opcional visible y emite `action` |
| `ConfirmDialog` | Abierto muestra modal y enfoca cancelar; confirmar, cancelar, `Esc` y backdrop emiten el evento correspondiente; variante `danger` aplica estilo |
| `PersistenceErrorBanner` | Sin error no renderiza; con error muestra mensaje y botones; descartar/reintentar emiten; existe `role="alert"` |
| Shell | Header, navegación, sidebar y outlet presentes; banner condicional y clases responsive |
| Routing | Navegar a `/dashboard` carga `DashboardPage`; `projectId` está disponible en `KanbanPage` |

## 9. Riesgos y decisiones que requieren aprobación

Las siguientes opciones son recomendaciones, no decisiones aprobadas:

| ID | Decisión | Contexto | Recomendación |
|---|---|---|---|
| D-F4-01 | Drawer mobile: overlay fijo o desplazar el contenido | Overlay simplifica el z-index; desplazar contenido cambia el layout | Overlay fijo con `inset: 0`, backdrop y `z-modal` |
| D-F4-02 | Iconografía: SVG inline, Angular Material o librería | No se quieren dependencias adicionales | SVG inline en templates o en componentes compartidos de iconos |
| D-F4-03 | Focus trap: nativo o CDK | CDK ya está instalado (F1-02) y ofrece `CdkTrapFocus` | Usar `CdkTrapFocus` |
| D-F4-04 | Inyectar store en placeholders | ARCH §3 define las páginas como smart; F4 aún usa placeholders | Inyectar el store para verificar DI y compilación |
| D-F4-05 | Redirect de `/projects/:projectId` | Guard requiere resolver; componente es más simple | Usar `ProjectListPage.ngOnInit()` y `router.navigate([...])` si existe `projectId` |

## 10. Revisión antes de implementar

### Discrepancias que requieren confirmación

No resolver estos puntos por inferencia. Confirmarlos con el Tech Lead y, una vez
acordados, actualizar este plan y las fuentes de verdad que correspondan.

1. **Orden e identificación de tareas:** `TASKS.md` define F4-02 como shell, F4-03
   como routing y F4-04 como UI compartida. Este plan asigna F4-02 a componentes
   compartidos, F4-03 al shell y F4-04 al routing.
2. **API de componentes Angular:** este plan usa `@Input` / `@Output`, mientras
   `docs/ARCHITECTURE.md` especifica `input()` / `output()`.
3. **Ruta de proyecto:** la arquitectura define redirect de
   `/projects/:projectId` a `/projects/:projectId/kanban` y vuelta a `/projects`
   cuando el proyecto no existe. Este plan deja el redirect a elección de la página,
   guard o botón, y no especifica el caso de ID inválido.
4. **Estado documental:** `docs/PROGRESS.md` indica que F4 está pendiente de
   planificación; este documento concluye que está listo para aprobación.
5. **Archivos ya presentes:** varias rutas listadas como nuevas en este plan aparecen
   en la estructura actual del proyecto. Verificar qué existe antes de tratarlo como
   trabajo pendiente.

### Estado

**Borrador para revisión del Tech Lead.** No iniciar la implementación hasta confirmar
las discrepancias anteriores y aprobar el alcance.