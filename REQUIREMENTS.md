# FlowDesk — Product Requirements

## 1. Contexto

FlowDesk es una aplicación web de productividad orientada a desarrolladores de software independientes y estudiantes de ingeniería.

El producto busca centralizar la organización de proyectos, la gestión de tareas y el seguimiento del tiempo dedicado al desarrollo en un único espacio de trabajo.

## 2. Objetivo

Desarrollar una aplicación web funcional, moderna y responsive utilizando Angular y TypeScript, que permita gestionar proyectos de software y visualizar su progreso mediante una interfaz intuitiva.

## 3. Alcance del MVP

La primera versión incluirá:

- Dashboard de productividad.
- Gestión de proyectos.
- Gestión de tareas.
- Tablero Kanban interactivo.
- Temporizador de concentración.
- Persistencia local de datos.

La integración con GitHub será una funcionalidad secundaria, condicionada a la finalización del núcleo del producto.

## 4. Usuarios objetivo

- Estudiantes de ingeniería de software.
- Desarrolladores independientes.
- Programadores que gestionan proyectos personales.

## 5. Requisitos funcionales

### RF-01 — Gestión de proyectos

El usuario podrá crear, consultar, editar y eliminar proyectos.

Cada proyecto tendrá un identificador, nombre, descripción, tecnologías, fecha de creación y fecha límite opcional.

### RF-02 — Gestión de tareas

El usuario podrá crear, editar y eliminar tareas asociadas a un proyecto.

Cada tarea tendrá un identificador, título, descripción, prioridad, estado y proyecto asociado.

Los valores de prioridad serán: `low`, `medium` y `high`.

### RF-03 — Tablero Kanban

El usuario podrá visualizar las tareas de un proyecto agrupadas por estado y moverlas mediante drag and drop.

Los estados disponibles serán:

- Pendiente.
- En progreso.
- Completada.

### RF-04 — Dashboard

El sistema mostrará:

- Número de proyectos activos.
- Número de tareas pendientes.
- Número de tareas completadas.
- Porcentaje de progreso por proyecto.
- Tiempo acumulado de concentración.

Un proyecto se considera **completado** cuando tiene al menos una tarea y todas sus tareas están completadas. En cualquier otro caso (incluido un proyecto sin tareas) se considera **activo**. Este estado se calcula a partir de las tareas; no se almacena como dato del proyecto.

### RF-05 — Focus Mode

El usuario podrá iniciar, pausar, reanudar, finalizar y reiniciar un temporizador de concentración asociado a una tarea.

El temporizador seguirá la técnica Pomodoro con una duración de 25 minutos. El tiempo transcurrido se calculará mediante timestamps (incluidos los periodos de pausa), no contando ticks de reloj, para evitar inconsistencias cuando el navegador limita la actividad de la página.

Se registrará una sesión de concentración cuando el temporizador complete los 25 minutos o cuando el usuario lo finalice manualmente con una duración positiva. La duración registrada será el tiempo real transcurrido. Reiniciar el temporizador descarta la sesión en curso y no registra ninguna sesión.

### RF-06 — Persistencia

El sistema deberá conservar los proyectos, tareas y sesiones de concentración después de recargar la página mediante LocalStorage.

La persistencia usará un esquema versionado. El servicio de persistencia deberá gestionar errores de lectura y escritura, JSON corrupto, versiones incompatibles y cuota excedida. Los datos corruptos no se sobrescribirán silenciosamente: se conservarán intactos, la aplicación arrancará con estado vacío en memoria y el usuario será informado. Cuando la persistencia falle (por ejemplo, por cuota excedida), el usuario deberá ser informado en lugar de perder los cambios en silencio.

En la primera inicialización (cuando no exista ningún dato persistido) se precargarán tres proyectos ficticios con tareas y sesiones de ejemplo. Estos datos de demostración podrán eliminarse; una vez eliminados, no volverán a aparecer tras recargar la aplicación.

### RF-07 — Integración con GitHub (opcional)

El usuario podrá vincular un repositorio público a un proyecto y consultar información básica mediante la API REST de GitHub.

## 6. Reglas de negocio

- Cada proyecto debe tener un identificador único.
- Cada tarea debe pertenecer a un proyecto existente.
- El título de una tarea y el nombre de un proyecto son obligatorios.
- Una tarea solo puede tener un estado a la vez.
- El progreso de un proyecto se calcula a partir de sus tareas completadas.
- Un proyecto sin tareas tendrá un progreso del 0 %.
- Eliminar un proyecto requiere confirmación y elimina sus tareas y sesiones asociadas.
- Eliminar una tarea elimina las sesiones de concentración asociadas a ella.
- Solo puede existir un temporizador activo simultáneamente.
- Si se elimina la tarea o el proyecto asociado al temporizador activo, el temporizador se cancela.
- Las sesiones de concentración deben registrar una duración positiva.
- Los cambios realizados deben persistirse localmente.
- El estado completado/activo de un proyecto se deriva de sus tareas (ver RF-04) y no se almacena.
- Los datos de demostración solo se precargan en la primera inicialización y pueden eliminarse.

## 7. Requisitos no funcionales

- Interfaz responsive.
- Diseño visual consistente.
- Componentes reutilizables.
- Tipado estricto con TypeScript.
- Manejo de errores y estados vacíos.
- Los fallos de persistencia (lectura, escritura, datos corruptos, versión incompatible o cuota excedida) se comunican al usuario; nunca se silencian ni sobrescriben datos corruptos.
- Accesibilidad básica.
- Código mantenible y documentado.
- Pruebas unitarias para las reglas de negocio principales.

## 8. Restricciones

- Angular será el framework principal.
- No implementar un backend propio.
- No utilizar bases de datos externas.
- No implementar autenticación.
- No incorporar servicios de inteligencia artificial al producto.
- Evitar dependencias innecesarias.
- Priorizar una versión funcional sobre funcionalidades adicionales.
- No almacenar credenciales ni secretos en el código fuente.

## 9. Fuera del alcance

- Colaboración multiusuario.
- Sincronización entre dispositivos.
- Notificaciones push.
- Integración con repositorios privados.
- Gestión de roles y permisos.
- Facturación y suscripciones.
- Aplicaciones móviles nativas.

## 10. Criterios de aceptación del MVP

El MVP se considerará terminado cuando:

- Sea posible crear, editar y eliminar proyectos.
- Sea posible gestionar tareas asociadas a proyectos.
- El tablero Kanban permita modificar estados.
- El dashboard refleje los datos reales almacenados.
- El temporizador permita registrar sesiones.
- Los datos persistan después de recargar la aplicación.
- Los datos de demostración aparezcan solo en la primera inicialización y no reaparezcan tras eliminarlos.
- Un fallo de persistencia sea visible para el usuario y los datos corruptos no se sobrescriban silenciosamente.
- No existan errores críticos durante los flujos principales.
- La aplicación pueda compilarse correctamente.
- El repositorio incluya instrucciones de instalación y ejecución.

## 11. Prioridades

### P0 — Imprescindible

Gestión de proyectos, gestión de tareas, Kanban y persistencia.

### P1 — Importante

Dashboard, Focus Mode, pruebas y experiencia responsive.

### P2 — Opcional

Integración con GitHub, gráficas avanzadas y despliegue en AWS.

Las funcionalidades P2 no deben comprometer la finalización de P0 y P1.