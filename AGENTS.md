# FlowDesk

Aplicación web de productividad para desarrolladores, orientada a la gestión de proyectos, tareas, Kanban y sesiones de concentración.

Prioridades: correctitud, mantenibilidad, simplicidad, seguridad y experiencia de usuario.

## Fuentes de verdad

- `REQUIREMENTS.md`: requisitos y reglas de negocio.
- `docs/ARCHITECTURE.md`: arquitectura técnica vigente.
- `TASKS.md`: incrementos, dependencias y estados.
- `docs/adr/`: decisiones técnicas aprobadas.
- `docs/PROGRESS.md`: bitácora de continuidad.
- `docs/REVIEW_CURRENT.md`: auditoría activa.
- `docs/reviews/`: historial de auditorías cerradas.

Ante contradicciones o ambigüedades, informar al Tech Lead antes de implementar.

## Stack y estructura

- Angular standalone, TypeScript strict, Signals, Angular Router, Reactive Forms, Angular CDK, CSS nativo, LocalStorage y Vitest.
- `src/app/core/`: modelos, servicios, estado y utilidades.
- `src/app/features/`: funcionalidades organizadas por dominio.
- `src/app/shared/`: componentes reutilizables.
- `core` no depende de `features`; las funcionalidades no se importan directamente entre sí.

## Comandos de verificación

- Desarrollo: `npm start`
- Instalación reproducible: `npm ci`
- Typecheck: `npx tsc --noEmit -p tsconfig.app.json`
- Typecheck de tests: `npx tsc --noEmit -p tsconfig.spec.json`
- Testing: `npx ng test --watch=false`
- Build: `npx ng build`
- Revisión Git: `git status --short`, `git diff`, `git diff --check`

## Roles

- Arquitecto: diseña, planifica y revisa decisiones técnicas. No modifica código.
- Constructor: implementa el incremento autorizado y sus pruebas.
- Tester/Auditor: revisa código de forma independiente, añade pruebas y registra hallazgos. No modifica código de producción.
- Tech Lead humano: aprueba planes, cambios arquitectónicos, riesgos y cierre de incrementos.

## Reglas no negociables

- Un incremento activo a la vez. No adelantar tareas ni ampliar el alcance.
- No instalar dependencias ni cambiar arquitectura sin autorización.
- TypeScript estricto, sin `any`, identificadores en inglés y actualizaciones inmutables.
- Encapsular LocalStorage y validar datos externos en tiempo de ejecución.
- Mantener las reglas de negocio independientes de la presentación.
- No introducir secretos, operaciones destructivas ni sobrescribir cambios del usuario.
- No modificar pruebas para ocultar defectos.
- No declarar verificaciones exitosas que no se hayan ejecutado.
- No realizar commits, push ni modificaciones del historial sin autorización humana.

## Protocolo de trabajo

1. Leer las fuentes de verdad y el código relevante.
2. Arquitecto: preparar el plan del incremento.
3. Tech Lead: aprobar el alcance.
4. Constructor: implementar, validar y marcar el incremento En revisión.
5. Tester/Auditor: inspeccionar cambios, incluidos archivos sin seguimiento, ejecutar pruebas y registrar hallazgos.
6. Constructor: corregir hallazgos autorizados.
7. Tester/Auditor: reauditar hasta emitir un veredicto aprobado.
8. Tech Lead: autorizar el cierre y commit

## Convenciones de idioma

- Las instrucciones, planes, documentación técnica e informes
  de auditoría deben redactarse en español.
- Los identificadores del código deben escribirse en inglés.
- Los mensajes de commit deben escribirse en inglés y seguir
  Conventional Commits.
- La interfaz de usuario debe estar en español.
- Los agentes deben comunicarse con el Tech Lead en español.
- Las propiedades de configuración y los comandos deben
  conservar su sintaxis original.

  - `docs/PLAN_CURRENT.md`: plan vigente y decisiones
  aprobadas por el Tech Lead para el incremento activo.
  Su lectura es obligatoria antes de implementar o auditar.