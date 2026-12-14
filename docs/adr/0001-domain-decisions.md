# ADR-0001 — Decisiones del dominio

## Estado

Aceptado.

## Fecha

2026-12-14.

## Contexto

Durante el incremento F2 de FlowDesk se definieron
los modelos del dominio, las constantes y las
utilidades necesarias para implementar las reglas
de negocio de la aplicación.

Es necesario formalizar estas decisiones para
garantizar consistencia durante los siguientes
incrementos.

## Decisiones

### D01 — Generación de identificadores

Utilizar crypto.randomUUID() para generar
identificadores únicos.

No utilizar Math.random() como alternativa.

La aplicación requiere un contexto seguro
(HTTPS o localhost).

### D02 — Representación de fechas

Almacenar las fechas como cadenas en formato ISO 8601.

La presentación y el formato de las fechas serán
responsabilidad de la interfaz de usuario.

### D03 — Estados de las tareas

Utilizar los siguientes valores:

- pending
- in-progress
- completed

Los valores internos permanecerán en inglés.
La interfaz mostrará sus equivalentes en español.

### D04 — Prioridades de las tareas

Utilizar los siguientes valores:

- low
- medium
- high

No incorporar prioridades adicionales sin
aprobación del Tech Lead.

### D05 — Progreso de los proyectos

Calcular el progreso mediante la relación entre
las tareas completadas y el total de tareas
pertenecientes al proyecto.

Un proyecto sin tareas tendrá un progreso de 0%.

El resultado interno estará entre 0 y 100,
sin redondeo obligatorio.

El redondeo será responsabilidad de la interfaz.

### D06 — Finalización de proyectos

Un proyecto se considera completado únicamente
cuando contiene al menos una tarea y todas sus
tareas están completadas.

Un proyecto sin tareas no se considera completado.

El estado del proyecto será derivado, no almacenado.

### D07 — Estadísticas del dominio

Las estadísticas serán calculadas mediante
funciones puras, sin efectos secundarios.

Las funciones no modificarán las colecciones
recibidas como argumentos.

Las estadísticas del dashboard incluirán:

- Proyectos activos.
- Proyectos completados.
- Tareas pendientes.
- Tareas en progreso.
- Tareas completadas.
- Tiempo total de concentración.
- Progreso individual de cada proyecto.

Las tareas pendientes no incluyen las tareas
en progreso.

### D08 — Integridad referencial

Las tareas deben pertenecer a proyectos existentes.

Las sesiones de concentración deben pertenecer
a tareas y proyectos existentes y consistentes.

Las funciones estadísticas ignorarán registros
huérfanos o relaciones inconsistentes.

La responsabilidad principal de prevenir estos
registros corresponderá al servicio de estado
que será implementado en F3.

### D09 — Persistencia

Utilizar las siguientes constantes:

- STORAGE_KEY: flowdesk:v1
- STORAGE_SCHEMA_VERSION: 1

La implementación de persistencia corresponde
al incremento F3.

### D10 — Sesiones de concentración

La duración predeterminada de una sesión
Pomodoro será de 1500 segundos (25 minutos).

Las duraciones serán representadas en segundos.

Las sesiones registradas deberán tener una
duración positiva.

La validación de estas reglas corresponderá
al servicio de estado y al temporizador.

## Alternativas consideradas

- Generar identificadores mediante Math.random().
- Almacenar fechas como objetos Date.
- Persistir estadísticas y porcentajes calculados.
- Almacenar explícitamente el estado de los proyectos.
- Utilizar etiquetas de negocio en español dentro
  del modelo de dominio.

Estas alternativas fueron descartadas para reducir
inconsistencias, duplicación de información y
complejidad innecesaria.

## Consecuencias positivas

- Modelos de dominio consistentes.
- Menor duplicación de información.
- Funciones estadísticas fáciles de probar.
- Separación entre dominio e interfaz.
- Mayor facilidad de mantenimiento.
- Contratos claros para los siguientes incrementos.

## Limitaciones y riesgos aceptados

- crypto.randomUUID() requiere un contexto seguro.
- Las estadísticas se recalculan a partir del estado.
- La complejidad O(P × T) del cálculo de progreso
  es aceptable para el alcance actual del MVP.
- La integridad referencial depende de las
  validaciones que se implementarán en F3.

## Alcance

Este ADR formaliza decisiones del dominio.

No autoriza la implementación anticipada de
persistencia, temporizadores, servicios externos
ni funcionalidades posteriores a F2.

## Referencias

- REQUIREMENTS.md
- docs/ARCHITECTURE.md
- TASKS.md