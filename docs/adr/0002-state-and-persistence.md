# ADR-0002 — Gestión del estado y persistencia

## Estado

Aceptado.

## Fecha

2026-12-14.

## Contexto

FlowDesk necesita centralizar el estado, garantizar
la integridad del dominio y persistir los datos
mediante LocalStorage.

## Decisiones

### D01 — Estado centralizado

Una única WritableSignal privada contiene proyectos,
tareas y sesiones.

Las colecciones se exponen mediante computed y
contratos readonly.

### D02 — Encapsulamiento

Todas las señales escribibles son privadas.

Las propiedades anidadas utilizan contratos readonly.
Las referencias mutables externas se copian al ingresar.

No se garantiza congelación profunda en runtime.

### D03 — Persistencia

Las operaciones son síncronas.

Cada mutación sigue este orden:

1. Comprobar bloqueo.
2. Construir estado candidato.
3. Validar invariantes.
4. Persistir estado candidato.
5. Confirmar estado mediante una única actualización.

Si falla el guardado, se conserva el estado anterior.

### D04 — Protección de datos existentes

Una carga corrupta, incompatible o inaccesible bloquea
las mutaciones del store.

No se sobrescriben los datos existentes.

Los fallos de escritura no generan bloqueo permanente.

No se implementa recuperación destructiva en F3.

### D05 — Contratos de resultados

StorageService utiliza LoadResult y SaveResult.

FlowDeskStore utiliza MutationResult.

Todos son uniones discriminadas.

Los errores esperados se representan mediante resultados
tipados, no mediante excepciones genéricas.

El bloqueo pertenece exclusivamente al store.

### D06 — Validación

StorageService valida la estructura de datos externos.

El store y las utilidades puras validan las invariantes
del dominio durante hidratación y mutaciones.

Se comprueban:

- Identificadores únicos y no vacíos.
- Campos obligatorios.
- Estados y prioridades válidos.
- Fechas ISO válidas.
- Duraciones positivas y finitas.
- Integridad referencial.

### D07 — Operaciones del dominio

Las eliminaciones en cascada se persisten como una
única operación.

No se permite reasignar tareas a otros proyectos.

Las sesiones incluyen plannedSeconds.

### D08 — Datos de demostración

Tres proyectos con identificadores deterministas.

La siembra ocurre únicamente cuando la clave de
persistencia no existe.

La demo se confirma en memoria solo si se guarda
correctamente.

Su eliminación preserva los proyectos del usuario
y sus entidades relacionadas.

### D09 — Dependencias y alcance

No se incorporan dependencias adicionales.

No se implementan interfaces gráficas, temporizadores,
sincronización entre pestañas ni recuperación destructiva.

## Alternativas descartadas

- Actualizaciones optimistas del estado.
- Múltiples señales escribibles para las entidades.
- Persistencia asíncrona artificial.
- Sobrescritura automática de datos corruptos.
- Exposición pública de señales escribibles.
- Excepciones genéricas para errores esperados.

## Consecuencias

- Estado centralizado y consistente.
- Mutaciones predecibles.
- Mayor protección frente a pérdida de datos.
- Contratos explícitos para los futuros componentes.
- Validaciones reutilizables y comprobables.

## Riesgos aceptados

- LocalStorage es síncrono.
- Capacidad de almacenamiento limitada.
- Sin sincronización entre pestañas.
- Inmutabilidad garantizada principalmente por tipos.

Estas limitaciones son aceptables para el MVP.