# FlowDesk — Estado del desarrollo

## Estado actual

- Último incremento aprobado: F3.
- F1, F2 y F3: completados.
- Próximo incremento: F4 — Layout, routing y sistema de diseño.
- Estado de F4: Pendiente de planificación.

## Incrementos cerrados

### F1 — Inicialización

- Workspace Angular inicializado.
- TypeScript estricto.
- Angular CDK instalado.
- Estructura inicial de directorios.
- Commit inicial: 30ce0d2.

### F2 — Modelos de dominio y utilidades

- Modelos Project, Task y FocusSession.
- Tipos TaskStatus y Priority.
- Constantes y generación de identificadores.
- Funciones puras de estadísticas.
- Progreso individual por proyecto.
- Auditoría independiente aprobada.
- Informe: docs/reviews/F2-review.md.

### F3 — Persistencia y gestión del estado

- StorageService con persistencia versionada.
- FlowDeskStore con estado centralizado mediante Signals.
- CRUD inmutable y eliminaciones en cascada.
- Validación estructural y de dominio.
- Protección de datos existentes.
- Resultados mediante uniones discriminadas.
- Datos demo deterministas y eliminación selectiva.
- Hallazgo F3-001 corregido y verificado.
- Auditoría independiente aprobada.
- Informe: docs/reviews/F3-review.md.

## Última validación

- Pruebas exitosas: 69.
- Pruebas fallidas: 0.
- Archivos de pruebas: 7.
- Typecheck de aplicación: correcto.
- Typecheck de pruebas: correcto.
- Build de producción: correcto.
- Hallazgos críticos o mayores pendientes: ninguno.

## Decisiones relevantes

- ADR-0001: decisiones del dominio.
- ADR-0002: gestión del estado y persistencia.
- Project.technologies utiliza readonly string[].
- strict, noUncheckedIndexedAccess y strictTemplates activos.
- Persistencia antes de confirmar el estado.
- Integridad referencial implementada.

## Riesgos aceptados

- crypto.randomUUID() requiere contexto seguro.
- Complejidad O(P × T) aceptable para el MVP.
- Inmutabilidad principalmente mediante tipos.
- LocalStorage síncrono y con capacidad limitada.
- Sin sincronización entre pestañas.
- Sin recuperación destructiva de datos corruptos.
- Rama de bloqueo por seed inválido sin prueba directa.

## Bloqueos

Ninguno.

## Próxima acción

Planificar e implementar F4 — Layout, routing y
sistema de diseño.

## Protocolo de actualización

Actualizar este documento al cerrar cada incremento
o cuando exista un cambio significativo.

Registrar únicamente información verificable.

No marcar incrementos como completados sin auditoría,
aprobación del Tech Lead y commit correspondiente.

No duplicar requisitos, arquitectura ni tareas.