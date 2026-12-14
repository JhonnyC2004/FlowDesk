# FlowDesk — Auditoría activa

## Información general

- Incremento: F2 — Modelos de dominio y utilidades.
- Fecha: 2026-12-14.
- Tipo: Reauditoría independiente (tras correcciones del Desarrollador).
- Estado: **APROBADO** (VF-001 corregido y verificado; pendiente del
  cierre por el Tech Lead).
- Commit base: 30ce0d2. Los cambios de F2 viven en el árbol de trabajo
  (archivos modificados y sin seguimiento); F2 no está commiteado.

## Objetivo

Verificar de forma independiente que los hallazgos F2-001 a F2-005
están corregidos y que los modelos, constantes y utilidades del
dominio cumplen `REQUIREMENTS.md`, `docs/ARCHITECTURE.md`,
`docs/adr/0001-domain-decisions.md` y `TASKS.md`.

## Alcance de la revisión

- `src/app/core/models/` (`enums.ts`, `project.ts`, `task.ts`,
  `focus-session.ts`).
- `src/app/core/utils/` (`constants.ts`, `ids.ts`, `stats.ts` y sus
  `*.spec.ts`).
- `TASKS.md`, `AGENTS.md`, `docs/PROGRESS.md`, `docs/REVIEW_CURRENT.md`,
  `docs/adr/0001-domain-decisions.md`.
- Configuración de TypeScript (`tsconfig.json`, `tsconfig.app.json`,
  `tsconfig.spec.json`) y `angular.json`.
- Estado de Git del árbol de trabajo, incluidos archivos no rastreados.

No se audita F3 ni se ha modificado código productivo. La única
modificación del auditor es una prueba independiente en
`src/app/core/utils/stats.spec.ts` (ver más abajo) y este informe.

## Criterios de aceptación

De TASKS.md (F2-01, F2-02, F2-03) y del rol de auditor:

- Modelos estrictos, sin `any`, nombres en inglés y `Project` sin
  campo de estado.
- Constantes del dominio sin valores mágicos fuera de utilidades.
- `projectProgress`, `isProjectCompleted` y `dashboardStats` con
  pruebas: 0 tareas → 0 %; completado solo con ≥ 1 tarea y todas
  completadas.
- Contratos del dominio conforme al ADR-0001.
- Typecheck, pruebas y compilación satisfactorios.
- Sin hallazgos críticos o mayores pendientes.

## Resultados de validación (comandos ejecutados)

| Comando | Código de salida | Resultado real |
|---|---|---|
| `git status --short` | 0 | Árbol con `AGENTS.md`/`TASKS.md` modificados, `.gitkeep` eliminados y archivos de F2 sin seguimiento |
| `git diff -- AGENTS.md TASKS.md` | 0 | Reescritura de AGENTS.md (80 inserciones / 190 eliminaciones) y estados F2 a «◐» en TASKS.md |
| `git diff --check` | 0 | Sin errores de espacio; solo aviso informativo CRLF en `TASKS.md` |
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.spec.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.app.json --noUncheckedIndexedAccess` | 0 | Sin errores (evaluación por CLI, sin cambiar configuración) |
| `npx tsc --noEmit -p tsconfig.spec.json --noUncheckedIndexedAccess` | 0 | Sin errores (evaluación por CLI, sin cambiar configuración) |
| `npx ng test --watch=false` (antes de la prueba añadida) | 0 | 4 archivos, **21 pruebas exitosas, 0 fallidas** |
| `npx ng test --watch=false` (tras la prueba añadida) | 0 | 4 archivos, **22 pruebas exitosas, 0 fallidas** |
| `npx ng build` | 0 | Build de producción correcto; bundle inicial 219,54 kB; salida en `dist/flowdesk` |

No se declara ninguna verificación no ejecutada.

## Verificación individual de hallazgos

### F2-001 — Progreso individual de los proyectos

- Severidad original: MAYOR (provisional).
- Estado anterior: PENDIENTE DE VERIFICACIÓN.
- **Resultado: CORREGIDO / CERRADO.**

Evidencia:

- `src/app/core/utils/stats.ts:13`: `progressByProject: Readonly<Record<string, number>>`
  forma parte de `DashboardStats`.
- `src/app/core/utils/stats.ts:59-61`: se construye para todos los
  proyectos a partir de `projectProgress` sobre las tareas válidas.
- Pruebas: `stats.spec.ts:127` (progreso individual de varios
  proyectos: 0, 0, 50, 100 y tarea huérfana sin entrada), `stats.spec.ts:147`
  (objeto nuevo en cada llamada) y `stats.spec.ts:217` (caso vacío con
  `progressByProject: {}`).

Sobre el contrato `Readonly<Record<string, number>>`: respeta las
decisiones aprobadas. El ADR-0001 (D07) exige incluir el progreso
individual; no impone una representación concreta. `Readonly` es una
garantía de tipo (no congela en ejecución), coherente con D07
(«las funciones no modificarán las colecciones recibidas») y con el
enfoque de solo lectura de ARCH §5. Como cada llamada devuelve un
objeto nuevo, no existe estado compartido mutable entre consumidores.

### F2-002 — Decisiones del dominio no documentadas

- Severidad original: MENOR.
- Estado anterior: PENDIENTE DE VERIFICACIÓN.
- **Resultado: CORREGIDO / CERRADO.**

Evidencia:

- `docs/adr/0001-domain-decisions.md` existe con estado «Aceptado»
  (D01–D10).
- Coherencia con ARCHITECTURE.md: los modelos (§4), progreso y
  finalización (§5), reglas de negocio (§6) y persistencia (§9) son
  consistentes con D02–D10. El ADR precisa decisiones que la
  arquitectura dejaba abiertas: rango 0–100 sin redondeo (D05),
  `pendingTasks` excluye `in-progress` (D07), ignorar registros
  huérfanos (D08) y las constantes de persistencia (D09).
- Implementación conforme: `projectProgress` devuelve 0–100 sin
  redondeo; `isProjectCompleted` exige ≥ 1 tarea y todas completadas;
  `dashboardStats` ignora tareas huérfanas y sesiones con tarea
  inexistente o proyecto inconsistente (`stats.ts:45-52`); constantes
  con los valores del ADR (`constants.ts:1-5`).

No se detectan contradicciones entre documentación e implementación
que exijan intervención del Tech Lead sobre documentos protegidos.

### F2-003 — Cierre prematuro del incremento

- Severidad original: MENOR.
- Estado anterior: PENDIENTE.
- **Resultado: CORREGIDO / CERRADO.**

Evidencia: `TASKS.md` muestra F2-01, F2-02 y F2-03 en estado «◐»
(en curso/revisión), y la fila de la Fase 2 en la tabla resumen
mantiene la aprobación pendiente («☐»). F2 no está marcado como
completado ni aprobado.

### F2-004 — Escenarios de prueba insuficientes

- Severidad original: MENOR (provisional).
- Estado anterior: PENDIENTE DE VERIFICACIÓN.
- **Resultado: CORREGIDO / CERRADO.**

Cobertura verificada en `stats.spec.ts`:

- Proyecto sin tareas: líneas 42-45 y 128-129.
- Proyecto con tareas y ninguna completada: líneas 128-133.
- Proyecto parcialmente completado: líneas 134-136.
- Proyecto con todas las tareas completadas: líneas 137-139.
- Progreso individual de múltiples proyectos: líneas 127-145.
- Tareas huérfanas: líneas 155-167 y 169-180 (prueba añadida).
- Sesiones con relaciones inconsistentes: líneas 191-208.
- Inmutabilidad de las colecciones recibidas: líneas 229-259
  (congelación de objetos y arrays; cualquier mutación lanzaría
  `TypeError` en modo estricto).

### F2-005 — Configuración estricta de TypeScript

- Severidad original: INFORMATIVO.
- Estado anterior: PENDIENTE DE VERIFICACIÓN.
- **Resultado: VERIFICADO. Sin defecto. No se modificó la configuración.**

Configuración efectiva:

- `strict: true` en `tsconfig.json:6`, heredado por
  `tsconfig.app.json` y `tsconfig.spec.json` (ambos extienden
  `tsconfig.json`). También activos `noImplicitOverride`,
  `noPropertyAccessFromIndexSignature`, `noImplicitReturns` y
  `noFallthroughCasesInSwitch`.
- `strictTemplates`: **no declarado** en `angularCompilerOptions`
  (`tsconfig.json:18-22` solo define i18n legacy, `strictInjectionParameters`
  y `strictInputAccessModifiers`). Su valor por defecto en Angular es
  `false`, por lo que el chequeo estricto de plantillas está
  desactivado.
- `noUncheckedIndexedAccess`: **no declarado**, por lo que está
  desactivado.

Impacto evaluado:

- `noUncheckedIndexedAccess` (comprobado empíricamente por CLI, sin
  cambiar archivos): ambos typechecks pasan con la opción activada
  (código de salida 0), es decir, el código actual de F2 no se rompe.
  Su activación añadiría `| undefined` a los accesos indexados; los
  consumidores futuros de `progressByProject[id]` (Dashboard, F7) y el
  parseo de datos externos (F3) tendrían que manejar el caso ausente.
  Es una red de seguridad recomendable.
- `strictTemplates`: no fue posible comprobarlo empíricamente sin
  modificar la configuración del proyecto (prohibido). Su impacto se
  limita al chequeo de plantillas: F2 no aporta plantillas y el shell
  actual (F1) usa expresiones simples. Se recomienda activarlo antes
  de F4, cuando se escriban las primeras plantillas con enlaces a
  modelos del dominio; requiere aprobación del Tech Lead por ser un
  cambio de configuración.

## Hallazgos nuevos

No se identificaron defectos nuevos en el código de F2.

Observaciones de gobernanza/documentación (no bloquean F2):

- **OBS-001 (MENOR, pendiente de confirmación del Tech Lead)**:
  `AGENTS.md` fue reescrito en el árbol de trabajo (264 líneas
  afectadas) y `TASKS.md:12` sigue referenciando una estructura de
  secciones de AGENTS.md que ya no existe («§9 truncado, faltan
  §§10–12»). No es verificable que la reescritura esté autorizada.
  Acción: el Tech Lead debe confirmarla y actualizar la referencia.
- **OBS-002 (INFORMATIVO)**: `docs/PROGRESS.md` aún indica «Requiere
  correcciones» y 17 pruebas; deberá actualizarse al cierre del
  incremento por el rol responsable (no modificable por el auditor).
- **OBS-003 (INFORMATIVO)**: `.opencode/` y `opencode.json` no están
  rastreados; son configuración de herramientas de agentes, ajena al
  código de producto de F2.

## Pruebas añadidas o modificadas

- `src/app/core/utils/stats.spec.ts:169-180` (añadida por el auditor):
  «does not let orphan tasks affect project completion or progress».
  Verifica que una tarea huérfana no altera `completedProjects`,
  `activeProjects` ni `progressByProject`. No existía cobertura de esa
  combinación (los tests previos solo comprobaban contadores).
- No se debilitó ni eliminó ninguna prueba existente.
- Resultado tras el cambio: 22 pruebas exitosas, 0 fallidas.

## Riesgos residuales

Para aceptación por el Tech Lead:

- `crypto.randomUUID()` requiere contexto seguro (HTTPS o localhost)
  (ADR-0001, D01). Aceptado previamente.
- Complejidad O(P × T) del cálculo de progreso; aceptable para el MVP
  (ADR-0001). Aceptado previamente.
- La integridad referencial completa se implementará en F3; las
  funciones estadísticas ya ignoran registros inconsistentes (D08).
- `Readonly<Record<string, number>>` no congela en ejecución; mitigado
  porque `dashboardStats` crea un objeto nuevo por llamada.
- `strictTemplates` y `noUncheckedIndexedAccess` permanecen
  desactivados; se recomienda evaluarlos con el Tech Lead antes de F4.
- La reescritura de `AGENTS.md` en el árbol de trabajo requiere
  confirmación/autorización del Tech Lead.

## Veredicto final

**APROBADO** para F2: los hallazgos F2-001 a F2-005 están corregidos o
verificados, las verificaciones obligatorias se ejecutaron con éxito
(typecheck, 22/22 pruebas y build) y no quedan hallazgos críticos o
mayores pendientes en el código de F2.

La aprobación definitiva, la actualización de `TASKS.md`/`PROGRESS.md`
y el cierre del incremento corresponden al Tech Lead.

---

# Verificación final previa al cierre (2026-12-14)

## Alcance

Limitada a los cambios posteriores a la reauditoría aprobada:

- Activación autorizada de `noUncheckedIndexedAccess` y
  `strictTemplates` en `tsconfig.json`.
- Detección de regresiones en tipos, pruebas, compilación y Git.
- Confirmación de las decisiones aceptadas por el Tech Lead:
  `Readonly<Record<string, number>>` (F2-001) y reestructuración de
  `AGENTS.md` (OBS-001). Ambas quedan cerradas por aceptación del
  Tech Lead y no se reauditan.

## Resultados de validación

| Comando | Código de salida | Resultado real |
|---|---|---|
| `git status --short` | 0 | Sin cambios en `tsconfig*.json` ni `angular.json`; se mantiene el resto del árbol de F2 |
| `git diff -- tsconfig.json tsconfig.app.json tsconfig.spec.json angular.json` | 0 | Salida vacía: ninguna configuración modificada |
| `git diff --check` | 0 | Sin errores; solo aviso informativo CRLF en `TASKS.md` |
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.spec.json` | 0 | Sin errores |
| `npx ng test --watch=false` | 0 | 4 archivos, **22 pruebas exitosas, 0 fallidas** |
| `npx ng build` | 0 | Build de producción correcto; bundle inicial 219,54 kB; salida `dist/flowdesk` |

No se detectan regresiones: los resultados coinciden con los de la
reauditoría aprobada (22/22 pruebas y build correcto).

## Hallazgos

### VF-001 — Configuración autorizada no aplicada

- Severidad: **MAYOR** (incumplimiento de una decisión autorizada; no
  es un defecto del código de F2).
- Archivo: `tsconfig.json`.
- Estado: **CORREGIDO / CERRADO** (verificado el 2026-12-14).

Comportamiento esperado:

- `compilerOptions.noUncheckedIndexedAccess: true`.
- `angularCompilerOptions.strictTemplates: true`.

Conforme a la autorización del Tech Lead.

Comportamiento observado:

- Ninguna de las dos opciones está declarada (`tsconfig.json:5-22`).
- Una búsqueda en todo el repositorio no encuentra declaraciones
  fuera de este informe.
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.spec.json` y
  `angular.json` no están modificados respecto a HEAD.

Evidencia:

- Contenido actual de `tsconfig.json`: `compilerOptions` mantiene
  `strict: true` y las opciones previas, sin `noUncheckedIndexedAccess`;
  `angularCompilerOptions` mantiene solo i18n legacy,
  `strictInjectionParameters` y `strictInputAccessModifiers`.
- `git status --short` y `git diff` de los archivos de configuración.

Impacto:

- La configuración efectiva sigue con `strictTemplates` y
  `noUncheckedIndexedAccess` desactivados. La autorización no está
  implementada y el endurecimiento no protegerá F3/F4.
- El código actual compila con `noUncheckedIndexedAccess` activado
  por CLI (verificado en la reauditoría con código de salida 0), por
  lo que el riesgo de aplicarlo es bajo. `strictTemplates` no puede
  comprobarse sin aplicar el cambio.

Corrección recomendada:

- El Desarrollador debe añadir ambas opciones en `tsconfig.json`
  (requiere autorización ya concedida), ejecutar de nuevo las
  verificaciones y solicitar una nueva verificación.
- El auditor no ha modificado la configuración.

### Verificación de la corrección (2026-12-14)

El Tech Lead aplicó manualmente la corrección. Comprobación puntual:

- `tsconfig.json:17`: `noUncheckedIndexedAccess: true`.
- `tsconfig.json:23`: `strictTemplates: true`.
- Sin otras alteraciones: `git diff` de `tsconfig.json` muestra
  únicamente esas dos líneas añadidas; `tsconfig.app.json`,
  `tsconfig.spec.json` y `angular.json` permanecen sin cambios.

| Comando | Código de salida | Resultado real |
|---|---|---|
| `npx tsc --noEmit -p tsconfig.app.json` | 0 | Sin errores |
| `npx tsc --noEmit -p tsconfig.spec.json` | 0 | Sin errores |
| `npx ng test --watch=false` | 0 | 4 archivos, **22 pruebas exitosas, 0 fallidas** |
| `npx ng build` | 0 | Build de producción correcto con `strictTemplates` activo; bundle inicial 219,54 kB; salida `dist/flowdesk` |
| `git diff --check` | 0 | Sin errores; solo aviso informativo CRLF en `TASKS.md` |

Resultado: VF-001 **CORREGIDO y CERRADO**. La configuración efectiva
es `strict: true`, `noUncheckedIndexedAccess: true` y
`strictTemplates: true`, sin regresiones en tipos, pruebas ni build.

## Otras comprobaciones

- No se han alterado otras configuraciones: no hay cambios en
  `tsconfig.app.json`, `tsconfig.spec.json` ni `angular.json`.
- `Readonly<Record<string, number>>` para `progressByProject`:
  aceptado por el Tech Lead; F2-001 cerrado.
- Reestructuración de `AGENTS.md`: autorizada por el Tech Lead;
  OBS-001 cerrado. La referencia de `TASKS.md:12` a la antigua
  estructura puede actualizarse al cerrar el incremento.
- No se añadieron ni modificaron pruebas en esta intervención.

## Veredicto final

**APROBADO** para F2.

Trazabilidad: la verificación final previa emitió REQUIERE CORRECCIONES
por VF-001 (configuración autorizada no aplicada). Tras la corrección
del Tech Lead y la verificación puntual, VF-001 queda cerrado y no
existen hallazgos críticos o mayores pendientes.

El incremento cumple los requisitos de F2, la configuración estricta
completa está activa y las verificaciones obligatorias se ejecutaron
con éxito (typecheck, 22/22 pruebas y build de producción). El cierre
del incremento y su commit corresponden al Tech Lead.
