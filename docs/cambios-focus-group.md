# Cambios acordados con el Focus Group

Este documento registra las observaciones, el estado anterior del MVP y los
cambios acordados para que Timing resulte claro y cómodo durante el uso diario.

## Moodboard y paleta

**Antes:** El moodboard servía como referencia inicial; la paleta y su uso en la
interfaz aún no estaban aprobados.

**Después:** Se aprueba la combinación verde menta, esmeralda, turquesa y ámbar
por su comodidad visual para el uso diario y la claridad que aporta a la
jerarquía y los estados. La paleta concreta y sus usos se documentan en
[`DESIGN.md`](../DESIGN.md).

## Agregar tareas desde «Hoy»

**Antes:** La vista «Hoy» mostraba la agenda y las tareas, pero no hacía evidente
cómo crear una tarea sin cambiar a «Tareas». El control de reproducción del
temporizador tampoco nombraba explícitamente la acción.

**Después:** Se incorpora `+ Nueva tarea` como botón grande y destacado en la
zona inferior central del contenido de «Hoy». Su ícono `+` acompaña siempre la
etiqueta, y abre el formulario de creación sin salir de la vista. El control
de reproducción del temporizador lleva la etiqueta visible `Iniciar`.

## Estado de actividades en «Hoy»

**Antes:** Las actividades completadas no se distinguían de forma suficientemente
clara en la agenda del día.

**Después:** Las tareas y bloques completados muestran una marca de verificación
y el estado `Completada`, con tratamiento visual atenuado. La diferencia no
depende únicamente del color. Las tareas pendientes sin horario siguen
disponibles en «Hoy» para iniciarlas sobre la marcha; el botón `+ Nueva tarea`
permite crear otra sin cambiar a «Tareas».

## Mejoras para sprints futuros — Fase 2

Estas mejoras quedan fuera del MVP actual:

- Notificaciones externas o push para vencimientos. El MVP conserva únicamente
  avisos simples dentro de la aplicación para tareas vencidas o que vencen hoy.
- Modo oscuro.
- Selector para personalizar paletas de colores y tipografías. El MVP usa el
  diseño oficial único descrito en [`DESIGN.md`](../DESIGN.md).
