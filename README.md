# FlowDesk

Aplicación web de productividad para organizar proyectos, gestionar tareas y
acompañar sesiones de concentración. Está dirigida a desarrolladores independientes
y estudiantes de ingeniería.

> **Estado:** proyecto en desarrollo. El alcance del MVP está definido, pero algunas
> funcionalidades y flujos de usuario todavía están incompletos. No se considera una
> versión final.

## Funcionalidades previstas

- Gestión de proyectos y tareas.
- Tablero Kanban con tareas agrupadas por estado.
- Dashboard con métricas de productividad y progreso.
- Temporizador de concentración Pomodoro.
- Persistencia local en el navegador mediante `LocalStorage`.
- Datos de demostración para la primera inicialización.

La integración con GitHub es opcional y no forma parte del núcleo del MVP.

## Tecnologías

- Angular standalone y TypeScript estricto.
- Angular Signals y Angular Router.
- Angular CDK para interacciones del tablero.
- CSS nativo con variables de diseño.
- `LocalStorage` para persistencia local.
- Vitest para pruebas unitarias.

## Requisitos previos

Versiones declaradas: Node.js `24.22.2` en CI y npm `11.19.1` en
`package.json`.

## Instalación y ejecución

Desde la raíz del proyecto:

```bash
npm ci
npm start
```

Abre [http://localhost:4200](http://localhost:4200) en el navegador. El servidor de
desarrollo recarga la aplicación cuando cambian los archivos fuente.

## Verificación

```bash
# Typecheck de la aplicación
npx tsc --noEmit -p tsconfig.app.json

# Typecheck de las pruebas
npx tsc --noEmit -p tsconfig.spec.json

# Pruebas unitarias
npx ng test --watch=false

# Build de producción
npx ng build
```

El build de producción está pendiente de validación en GitHub Actions. En Windows,
Smart App Control puede bloquear el binario nativo de Rolldown; no desactives las
protecciones del sistema ni cambies dependencias para eludir ese bloqueo. La
validación prevista es ejecutar el build en CI sobre Linux.

## Estructura del proyecto

```text
src/app/
  core/       Modelos, servicios, estado y utilidades del dominio
  features/   Páginas y funcionalidades organizadas por dominio
  shared/     Componentes de interfaz reutilizables
```

El dominio se mantiene en `core`; las funcionalidades no deben depender directamente
unas de otras.

## Documentación

- [Requisitos del producto](./REQUIREMENTS.md)
- [Arquitectura frontend](./docs/ARCHITECTURE.md)
- [Plan de tareas](./TASKS.md)
- [Estado del desarrollo](./docs/PROGRESS.md)
