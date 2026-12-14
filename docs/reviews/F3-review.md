# FlowDesk — Auditoría activa

## Información general

- Incremento: F3 — Persistencia y gestión del estado (F3-01, F3-02, F3-03).
- Fecha: 2026-12-14.
- Tipo: Auditoría independiente inicial.
- Estado: **APROBADO** (F3-001 corregido y verificado; pendiente de la
  aprobación final del Tech Lead).
- Commit base: 30ce0d2 (único commit del repositorio).
- Referencias: `REQUIREMENTS.md`, `docs/ARCHITECTURE.md`,
  `docs/adr/0001-domain-decisions.md`,
  `docs/adr/0002-state-and-persistence.md` (prevalece sobre decisiones
  anteriores que contradigan el diseño de F3) y `TASKS.md`.

## Objetivo

Verificar de forma independiente la implementación de persistencia,
estado centralizado, validación del dominio, cascadas y datos demo de
F3, así como el cambio autorizado de `Project.technologies` a
`readonly string[]` y sus posibles regresiones sobre F2.

## Alcance de la revisión

- `src/app/core/services/storage.ts` y `storage.spec.ts`.
- `src/app/core/services/flowdesk-store.ts` y `flowdesk-store.spec.ts`.
- `src/app/core/utils/seed.ts` y `seed.spec.ts`.
- `src/app/core/models/project.ts` (cambio a `readonly string[]`).
- `src/app/core/utils/constants.ts`, `ids.ts`, `stats.ts` y sus specs
  (regresiones de F2).
- Configuración (`tsconfig.json`), documentos de gobernanza y estado
  de Git, incluidos archivos no rastreados.

No se ha modificado código productivo. Las únicas modificaciones del
auditor son cuatro pruebas independientes en `*.spec.ts` y este
informe.

## Criterios de aceptación

De `TASKS.md` (F3-01, F3-02, F3-03), de `ARCHITECTURE.md` §5/§6/§9 y
del ADR-0002:

- Storage: round-trip, ausente → empty, corrupto no sobrescribe,
  versión incompatible, cuota tipada.
- Store: señales privadas y colecciones readonly; CRUD inmutable;
  validaciones de dominio; cascadas de proyecto y tarea; una sola
  persistencia por operación; `persistenceError`; demo eliminable sin
  tocar datos del usuario.
- Seed: 3 proyectos deterministas con relaciones válidas, solo si la
  clave no existe; sin resiembra tras eliminar la demo.
- Tipos, pruebas y compilación correctos.

## Resultados de validación (comandos ejecutados)

| Comando | Código de salida | Resultado real |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.spec.json` | 0 | Sin errores |
| `npx ng test --watch=false` (antes de las pruebas añadidas) | 0 | 7 archivos, **61 pruebas exitosas, 0 fallidas** |
| `npx ng test --watch=false` (tras las pruebas añadidas) | 0 | 7 archivos, **65 pruebas exitosas, 0 fallidas** |
| `npx ng build` | 0 | Build de producción correcto; bundle inicial 219,54 kB; salida `dist/flowdesk` |
| `git diff --check` | 0 | Sin errores; solo aviso informativo CRLF en `TASKS.md` |
| `git status --short` | 0 | Ver «Estado de Git» |
| `git log --oneline -5` | 0 | Solo `30ce0d2 chore: initialize Angular workspace` |

No se declara ninguna verificación no ejecutada.

## Estado de Git y delimitación de cambios

- **Commit único** `30ce0d2`: F2 no quedó formalmente cerrado con
  commit propio, aunque `docs/PROGRESS.md` lo da por aprobado y su
  informe está archivado en `docs/reviews/F2-review.md`. `TASKS.md`
  mantiene F2-01..03 en «◐». Es una observación de proceso, no un
  defecto de F3; el auditor no realiza commits.
- **Cambios preexistentes de F2**: modelos y utilidades sin
  seguimiento, `.gitkeep` eliminados, `TASKS.md` modificado.
- **Cambios autorizados**: reestructuración de `AGENTS.md` y
  activación de `noUncheckedIndexedAccess`/`strictTemplates` en
  `tsconfig.json`.
- **Nuevos de F3**: `storage.ts`, `flowdesk-store.ts`, `seed.ts` y sus
  specs; `docs/adr/0002-state-and-persistence.md`, `docs/reviews/`,
  `docs/PROGRESS.md` y este informe.
- **Infraestructura de agentes (ajena al producto)**: `.opencode/`,
  `opencode.json` y `config.json`. Este último contiene texto de ayuda
  del paginador `less`, no configuración de FlowDesk; debería
  eliminarse o ignorarse antes de un commit.

## Hallazgos clasificados por severidad

### F3-001 — Validación de dominio incompleta en `validateFlowDeskData`

- Severidad: **MENOR**.
- Archivo: `src/app/core/services/flowdesk-store.ts:96-167`
  (bucle de tareas en `118-132`).
- Estado: CONFIRMADO.

Comportamiento esperado (ADR-0002 D06): el store y las utilidades
puras validan durante hidratación y mutaciones, entre otras, «Estados
y prioridades válidos», además de campos obligatorios, fechas,
duraciones e integridad referencial.

Comportamiento observado: `validateFlowDeskData` comprueba id no
vacío, duplicados, título no vacío y `projectId` existente para las
tareas, pero no valida que `status` pertenezca a
`pending|in-progress|completed` ni que `priority` sea
`low|medium|high`. Tampoco valida el tipo de campos anidados como
`technologies`, `description` o `createdAt` más allá de las fechas de
proyecto y sesión.

Evidencia:

- `flowdesk-store.ts:118-132`: no hay comprobación de
  `task.status`/`task.priority`.
- `storage.ts:82-104` (`parseTask`): la validación estructural sí
  comprueba ambos valores al cargar.
- `flowdesk-store.spec.ts:89-114`: las pruebas unitarias del
  validador solo cubren duplicados, ids vacíos y fechas.

Impacto: **limitado**. En la hidratación, `StorageService` ya rechaza
estados/prioridades inválidos como `corrupt`, y las mutaciones usan
tipos estrictos, por lo que no hay un camino alcanzable sin `as` que
introduzca datos inválidos. El riesgo es de defensa en profundidad: el
validador del store es la última barrera antes de persistir y no
coincide con lo que el propio cargador aceptará después; un dato
inválido escrito por una vía no tipada quedaría persistido y luego
bloquearía la carga.

Corrección recomendada: reutilizar la misma validación estructural del
cargador o añadir las comprobaciones de estado, prioridad y tipos de
campos anidados a `validateFlowDeskData`. No es bloqueante.

## Aspectos verificados sin defecto

### Persistencia y protección de datos

- Validación estructural desde `unknown` con `isRecord`, `unknown[]`
  y parseo por entidad (`storage.ts:50-132`).
- Clasificación `LoadResult`/`SaveResult` discriminada; cuota
  (`QuotaExceededError`, códigos 22/1014), inaccesible y error de
  escritura distinguidos (`storage.ts:134-146`, `242-244`).
- Corrupto e incompatible se devuelven sin escribir; las pruebas
  comprueban que el valor almacenado permanece intacto
  (`storage.spec.ts:96-141`).
- Carga corrupta/incompatible/inaccesible o datos inválidos bloquean
  mutaciones sin escrituras (`flowdesk-store.ts:439-489`;
  `flowdesk-store.spec.ts:158`).
- Fallo de guardado conserva el estado anterior, informa y permite
  reintentar (`flowdesk-store.ts:491-508`; pruebas añadidas).
- Sin recuperación destructiva: no existe API que borre o
  sobrescriba datos bloqueados.

### Estado reactivo

- Una única `WritableSignal` privada para las entidades
  (`#dataSignal`, `flowdesk-store.ts:198`); error de persistencia en
  señal privada separada.
- Colecciones expuestas con `computed` y tipos `readonly`;
  `persistenceError` con `asReadonly()` (`202-213`).
- Copia de `technologies` al hidratar, crear y actualizar
  (`169-179`, `228`, `249`, `258`); verificado con pruebas existentes
  y añadida.
- Actualizaciones inmutables: cada mutación construye un candidato y
  una sola `set` tras persistir (`491-508`).
- Estadísticas reactivas desde el estado (`206-213`; prueba
  `flowdesk-store.spec.ts:549`).

### Integridad del dominio

- Ids no vacíos y únicos por colección; campos obligatorios; fechas
  ISO con componentes de calendario reales; duraciones positivas y
  finitas; integridad referencial de tareas/sesiones
  (`flowdesk-store.ts:57-167`).
- `TaskChanges` excluye `projectId` y la implementación lo ignora
  aunque llegue por cast (  `flowdesk-store.ts:45`, `325-353`; prueba
  `flowdesk-store.spec.ts:369`).
- `MutationResult` discriminado; los errores esperados se representan
  como resultados, sin excepciones genéricas.

### Operaciones y cascadas

- CRUD de proyectos, tareas y sesiones con validación centralizada en
  `commit`.
- Sesiones derivan `projectId` de la tarea y `plannedSeconds` por
  defecto de `POMODORO_SECONDS` (`375-395`).
- Borrado de proyecto elimina tareas y sesiones en una sola
  persistencia (`285-306`); borrado de tarea elimina sus sesiones
  (`359-373`).
- Una sola escritura por operación exitosa (verificado por conteo de
  `saveCalls` en las pruebas).
- Sin cambios parciales si el guardado falla (pruebas añadidas).

### Datos demo

- Tres proyectos con ids deterministas (`seed.ts:5-9`), relaciones
  válidas y objetos nuevos por llamada (`seed.spec.ts`).
- Siembra solo con `LoadResult 'empty'`; confirmación en memoria solo
  tras guardado correcto (`flowdesk-store.ts:451-480`).
- Fallo de siembra informa sin bloquear y permite mutaciones
  posteriores (`flowdesk-store.spec.ts:144-156`).
- Sin resiembra tras eliminar la demo (`flowdesk-store.spec.ts:610`).
- `deleteDemoData` elimina solo la demo y preserva proyectos, tareas y
  sesiones del usuario (`flowdesk-store.ts:412-437`;
  `flowdesk-store.spec.ts:577`).

### Regresión de F2 por `Project.technologies readonly`

Sin regresiones: todos los productores asignan arrays nuevos
(`storage.ts:75`, `flowdesk-store.ts:170/228/249/258`, `seed.ts`) y la
suite completa compila y pasa con `strict`, `noUncheckedIndexedAccess`
y `strictTemplates` activos.

## Observaciones y mejoras opcionales (no defectos)

- **OBS-F3-01 (INFORMATIVO)**: `NewSession.plannedSeconds` admite un
  valor distinto de 1500 si el llamador lo proporciona
  (`flowdesk-store.ts:52`, `392`). `ARCHITECTURE.md` §4 lo describe
  como «siempre 1500». El temporizador (F8) será el responsable de
  pasar el valor correcto; podría derivarse siempre de
  `POMODORO_SECONDS` si se desea centralizar la invariante.
- **OBS-F3-02 (INFORMATIVO)**: `seed.ts` (utils) importa el tipo
  `FlowDeskData` de `services/storage`. Es un `import type` sin ciclo
  en runtime; no contradice ninguna regla arquitectónica documentada,
  pero invierte la dirección habitual utils → services.
- **OBS-F3-03 (proceso)**: F2 no está formalmente cerrado (sin commit
  propio; `TASKS.md` mantiene «◐») aunque fue aprobado. Corresponde al
  Tech Lead.
- **OBS-F3-04 (infraestructura)**: `config.json` contiene ayuda de
  `less`; `.opencode/` y `opencode.json` son configuración de agentes.
  Ajenos a F3; conviene limpiarlos antes de commitear.

## Pruebas añadidas o modificadas

Añadidas por el auditor (4, todas en verde):

- `storage.spec.ts`: proyecto con `technologies: [42]` → `corrupt` y
  valor almacenado intacto (valida el parseo anidado y la no
  sobrescritura).
- `flowdesk-store.spec.ts`: actualizar proyecto copia `technologies`
  (mutar el array externo no afecta al estado ni a lo persistido).
- `flowdesk-store.spec.ts`: el borrado en cascada de proyecto que no
  puede persistirse conserva proyecto, tareas y sesiones (sin cambios
  parciales).
- `flowdesk-store.spec.ts`: la actualización que no puede persistirse
  conserva el estado anterior y permite reintentar con éxito.

No se debilitó ni eliminó ninguna prueba existente. Resultado:
**65 pruebas exitosas, 0 fallidas** en 7 archivos.

## Riesgos residuales

Para aceptación por el Tech Lead:

- LocalStorage síncrono, cuota limitada y sin sincronización entre
  pestañas (ADR-0002, riesgos aceptados).
- Sin recuperación desde datos corruptos/incompatibles en F3; el
  usuario queda bloqueado hasta una intervención futura (ADR-0002 D04).
- Inmutabilidad garantizada principalmente por tipos; no hay
  congelación profunda en runtime (ADR-0002 D02).
- `crypto.randomUUID()` requiere contexto seguro (ADR-0001).
- F3-001 (MENOR) pendiente de decisión: corregir o aceptar.
- F2 sin cierre formal con commit.

## Veredicto final

**APROBADO** para F3.

Cumple los criterios de aceptación, supera las verificaciones
obligatorias (typecheck, 65/65 pruebas y build de producción) y no
presenta hallazgos críticos o mayores. Queda F3-001 como observación
MENOR no bloqueante para decisión del Tech Lead.

La aprobación definitiva, la actualización de `TASKS.md`/`PROGRESS.md`
y el cierre del incremento corresponden al Tech Lead.

---

# Reauditoría de F3-001 (2026-12-14)

## Alcance

Limitada exclusivamente a la corrección de F3-001 y sus posibles
regresiones: `storage.ts` (`hasValidStructure`), `flowdesk-store.ts`
(`validateFlowDeskData`, validación de siembra) y las pruebas nuevas.

## Verificación individual de F3-001

- **Estado de F3-001: CORREGIDO.**

### Reutilización de parsers

- `storage.ts:140-155`: `hasValidStructure` aplica
  `parseProject`/`parseTask`/`parseFocusSession`, los mismos que usa
  `load` (`storage.ts:221-246`). No se duplican reglas estructurales.

### Orden de validación

- `flowdesk-store.ts:104-107`: `validateFlowDeskData` ejecuta
  `hasValidStructure` antes de las invariantes de dominio (ids,
  obligatorios, fechas, duraciones, referencias).

### Enums y campos anidados en runtime

- Estados, prioridades, `technologies`, `description`, `createdAt` y
  campos numéricos no finitos se rechazan con `invalid-structure`
  mediante los parsers.
- Pruebas: `flowdesk-store.spec.ts:117-157` (validador),
  `storage.spec.ts:185-201` (`hasValidStructure`) y
  `flowdesk-store.spec.ts:160-177` (hidratación bloqueada).

### No persistencia de estados inválidos

- Toda mutación pasa por `commit` (`flowdesk-store.ts:507-524`), que
  valida antes de `save`. La prueba
  `flowdesk-store.spec.ts:179-232` cubre `updateTask` con estado
  inválido, `addTask` con prioridad inválida, `addProject` con
  `technologies` inválidas y `updateProject` con `description`
  inválida: todas devuelven `invalid-structure`, no escriben
  (`saveCalls` sin cambios, `persisted` nulo) y conservan el estado
  anterior (longitudes y descripción verificadas).

### Hidratación y siembra

- Hidratación: `initialize` (`450-461`) valida el estado cargado antes
  de asignarlo; si es inválido bloquea sin escribir. Probado en
  `160-177`.
- Siembra: `seedInitialData` (`480-496`) valida `createSeedData()`
  antes de guardar y bloquea si es inválido. No hay prueba directa de
  esa rama porque el seed es estático y ya se verifica su integridad
  en `seed.spec.ts`; riesgo residual mínimo (solo alcanzable con un
  defecto en el propio seed).

### Dependencias

- Sin ciclos: `storage.ts` solo importa modelos y constantes;
  `seed.ts` importa únicamente el tipo `FlowDeskData` de storage;
  `flowdesk-store.ts` importa seed y storage. Ninguno de los módulos
  inferiores importa al store.

### Pruebas nuevas (4)

1. `storage.spec.ts:185` — `hasValidStructure` válido y rechazo de
   estado inválido, `technologies` no string, colecciones ausentes y
   `null`.
2. `flowdesk-store.spec.ts:117` — el validador rechaza enums y campos
   anidados inválidos en runtime.
3. `flowdesk-store.spec.ts:160` — hidratación bloqueada con estado o
   prioridad inválidos, sin escrituras.
4. `flowdesk-store.spec.ts:179` — mutaciones inválidas en runtime sin
   cambio de estado ni persistencia.

Son relevantes, no redundantes y suficientes para el hallazgo.

### Cambio de expectativa NaN (invalid-duration → invalid-structure)

Justificado y sin debilitamiento: `NaN` no es un número finito y
`parseFocusSession` lo rechaza estructuralmente antes de las
invariantes (`flowdesk-store.spec.ts:575-580`). La prueba sigue
exigiendo el rechazo y que no se registre ninguna sesión, y la rama
`invalid-duration` sigue cubierta con `durationSeconds: 0`
(`571-574`).

### Modificaciones fuera del alcance

- El conjunto de archivos rastreados y no rastreados no cambia
  respecto a la auditoría anterior; `tsconfig.json` conserva solo las
  dos opciones autorizadas. Como los archivos de F3 no están bajo
  seguimiento, Git no permite un diff de contenido; por inspección,
  los cambios se limitan a `storage.ts`, `flowdesk-store.ts` y los dos
  specs indicados.

## Resultados de validación (reauditoría)

| Comando | Código de salida | Resultado real |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.spec.json` | 0 | Sin errores |
| `npx ng test --watch=false` | 0 | 7 archivos, **69 pruebas exitosas, 0 fallidas** |
| `npx ng build` | 0 | Build de producción correcto; bundle inicial 219,54 kB; salida `dist/flowdesk` |
| `git diff --check` | 0 | Sin errores; solo aviso informativo CRLF en `TASKS.md` |

## Riesgos residuales

- La rama de bloqueo por seed inválido no está ejercitada por pruebas.
- Persisten los riesgos aceptados de F3 (LocalStorage síncrono,
  sin recuperación destructiva, inmutabilidad por tipos).
- F2 sigue sin cierre formal con commit.

## Veredicto final de F3

**APROBADO** para F3.

F3-001 queda **CORREGIDO**: la validación estructural reutiliza los
parsers de la carga, se aplica antes de las invariantes en hidratación,
siembra y mutaciones, y ningún estado estructuralmente inválido puede
persistirse. Las verificaciones obligatorias se superan (typecheck,
69/69 pruebas y build) sin hallazgos críticos o mayores pendientes.

La aprobación definitiva y el cierre del incremento corresponden al
Tech Lead.
