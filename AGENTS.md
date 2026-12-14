# AGENTS.md — FlowDesk

## 1. Project Context

FlowDesk es una aplicación web de productividad para desarrolladores independientes y estudiantes de ingeniería de software.

El proyecto utiliza Angular y TypeScript como tecnologías principales.

La prioridad es entregar un MVP funcional, mantenible, responsive y visualmente consistente, evitando la sobreingeniería.

## 2. Source of Truth

Antes de planificar o implementar una tarea, consultar los documentos relevantes:

- `REQUIREMENTS.md`: requisitos, alcance y reglas de negocio.
- `docs/ARCHITECTURE.md`: arquitectura y decisiones técnicas aprobadas.
- `TASKS.md`: tareas, prioridades y progreso de implementación.
- `README.md`: información general y comandos del proyecto, cuando esté disponible.

Consultar también el código existente relacionado con la tarea.

No asumir requisitos que no estén documentados.

Si existe una contradicción entre los documentos, el código o las instrucciones recibidas, comunicarla antes de tomar una decisión que afecte al producto.

## 3. Technology Stack

Respetar el stack tecnológico aprobado:

- Angular con Standalone Components.
- TypeScript en modo estricto.
- Angular Signals y Computed.
- Angular Router.
- Reactive Forms.
- Angular CDK DragDrop.
- CSS nativo con design tokens.
- LocalStorage.
- Herramientas de testing proporcionadas por Angular CLI.

No introducir frameworks, librerías o servicios adicionales sin autorización.

## 4. Architectural Guidelines

- Organizar el código por funcionalidades.
- Respetar la separación entre `core`, `shared` y `features`.
- Mantener las reglas de negocio centralizadas en el store y las utilidades de dominio.
- Utilizar servicios para gestionar el estado, la persistencia y el temporizador.
- Mantener los componentes de presentación desacoplados de la lógica de negocio.
- Exponer los Signals modificables mediante interfaces de solo lectura.
- Realizar actualizaciones inmutables del estado.
- Utilizar Computed para valores derivados.
- Evitar dependencias circulares.
- Evitar duplicar estado o lógica de negocio.
- Mantener LocalStorage encapsulado en StorageService.
- No introducir capas arquitectónicas que no aporten valor al MVP.

## 5. Coding Standards

### TypeScript

- Utilizar tipado estricto.
- Evitar `any`.
- Utilizar `unknown` cuando se trabaje con datos externos no validados.
- Definir interfaces y tipos explícitos para los modelos de dominio.
- Preferir funciones pequeñas y con responsabilidades claras.
- Utilizar nombres descriptivos en inglés.
- Evitar constantes mágicas.
- No utilizar comentarios para justificar código innecesariamente complejo.
- Documentar decisiones o comportamientos que no sean evidentes.

### Angular

- Utilizar Standalone Components.
- Preferir `inject()` para la inyección de dependencias.
- Utilizar Signals para el estado reactivo local y compartido.
- Utilizar `computed()` para valores derivados.
- Preferir `input()` y `output()` en componentes nuevos.
- Utilizar `@if`, `@for` y `@switch` para el control de flujo.
- Utilizar identificadores estables en las expresiones `track`.
- Utilizar Reactive Forms para formularios.
- Utilizar ChangeDetectionStrategy.OnPush cuando corresponda.
- Gestionar correctamente el ciclo de vida de suscripciones y temporizadores.
- Utilizar RxJS cuando aporte valor, sin duplicar el estado gestionado por Signals.

### HTML y CSS

- Utilizar HTML semántico.
- Mantener consistencia visual mediante design tokens.
- Diseñar interfaces responsive.
- Incluir estados de error, vacío y confirmación cuando corresponda.
- Mantener accesibilidad básica mediante etiquetas, navegación por teclado y contraste adecuado.
- Evitar estilos duplicados y valores arbitrarios.
- No utilizar dependencias visuales adicionales sin autorización.

## 6. Guardrails

El agente no debe:

- Ampliar el alcance del MVP sin autorización.
- Implementar funcionalidades P2 antes de completar P0 y P1.
- Modificar archivos no relacionados con la tarea.
- Cambiar decisiones arquitectónicas aprobadas sin autorización.
- Instalar nuevas dependencias sin aprobación.
- Introducir un backend, autenticación o bases de datos externas.
- Almacenar credenciales, tokens o secretos en el código.
- Eliminar archivos o datos del usuario sin autorización.
- Sobrescribir silenciosamente datos persistidos corruptos.
- Desactivar pruebas o validaciones para ocultar errores.
- Utilizar datos simulados como sustituto de funcionalidades reales sin comunicarlo.
- Ejecutar comandos destructivos.
- Realizar commits, push o modificaciones del historial de Git sin autorización.
- Revertir cambios existentes del usuario.

Si una tarea requiere alguna de estas acciones, detenerse y solicitar aprobación.

## 7. Development Workflow

### Phase 1 — Understand

- Leer la tarea solicitada.
- Consultar la documentación relevante.
- Inspeccionar los archivos existentes.
- Identificar requisitos, dependencias y restricciones.

### Phase 2 — Plan

- Proponer los cambios necesarios.
- Identificar los archivos que serán creados o modificados.
- Identificar riesgos y casos límite.
- Definir criterios de aceptación y validación.

Las tareas nuevas, los cambios arquitectónicos y las modificaciones de alto impacto requieren aprobación antes de implementarse.

Las correcciones menores directamente relacionadas con una tarea aprobada pueden realizarse sin solicitar una nueva aprobación.

### Phase 3 — Implement

- Implementar únicamente el alcance aprobado.
- Realizar cambios pequeños y coherentes.
- Reutilizar componentes y servicios existentes.
- Mantener el proyecto en un estado compilable.
- Evitar refactorizaciones no relacionadas con la tarea.

### Phase 4 — Validate

- Revisar los cambios realizados.
- Ejecutar las pruebas relevantes.
- Verificar la compilación.
- Comprobar los criterios de aceptación.
- Corregir errores relacionados con la implementación.

No declarar una validación exitosa si no se ha ejecutado.

### Phase 5 — Report

- Resumir los cambios implementados.
- Informar los resultados de las validaciones.
- Identificar riesgos, errores o limitaciones pendientes.
- Actualizar el estado de la tarea en TASKS.md cuando corresponda.
- Esperar nuevas instrucciones antes de comenzar otra tarea.

## 8. Testing Guidelines

Priorizar pruebas unitarias sobre:

- Reglas de negocio.
- Creación y eliminación de proyectos.
- Validación de tareas.
- Cambios de estado.
- Cálculo de progreso.
- Eliminación en cascada.
- Persistencia y recuperación de datos.
- Transiciones del temporizador.
- Registro de sesiones de concentración.

Las pruebas deben verificar comportamientos observables y no detalles internos innecesarios.

Utilizar las herramientas de testing disponibles en el proyecto.

No añadir nuevas herramientas de testing sin autorización.

## 9. Definition of Done

Una tarea se considera completada cuando:

- Cumple los requisitos y criterios de aceptación.
- Respeta