# Timing — especificación de producto

**Estado:** aprobado
**Plazo objetivo del MVP:** dos días
**Audiencia:** estudiantes universitarios y profesionales independientes
**Plataforma:** aplicación web responsive

## 1. Propósito

Timing ayuda a planificar el trabajo con estimaciones de duración y bloques
horarios, registrar el tiempo real de foco y comparar lo planificado con lo
ejecutado. La aplicación debe hacer visible la diferencia entre una tarea que
se estimó y una sesión que realmente se trabajó, sin perder el contexto de la
agenda diaria.

## 2. Objetivos del MVP

- Crear y priorizar tareas con estimación de tiempo y fecha límite opcional.
- Planificar tareas y eventos en una agenda semanal.
- Medir tiempo real mediante sesiones de temporizador persistentes.
- Mantener como máximo un temporizador activo por cuenta y sincronizarlo entre
  dispositivos.
- Comparar bloques planificados y tiempo real, además de la estimación y el
  tiempo real de tareas completadas.
- Exportar registros a CSV para un rango de fechas elegido por el usuario.
- Ofrecer una interfaz en español, usable en escritorio y celular.

## 3. Enfoques considerados

### A. Supabase Auth + PostgreSQL con RLS — elegido

Autenticación por correo y contraseña, almacenamiento relacional gestionado y
políticas de seguridad por usuario. Las relaciones entre tareas, bloques,
etiquetas y sesiones facilitan las analíticas y la exportación, con menos
infraestructura propia que una API completa.

### B. Firebase Auth + Firestore — no elegido

Permite autenticación y sincronización, pero los informes relacionales y la
garantía de un temporizador activo por cuenta requieren más trabajo específico.

### C. API propia en Next.js + PostgreSQL — no elegido

Ofrece control sobre las operaciones, pero requiere implementar más lógica de
autenticación y servidor; no es la opción más acotada para el plazo.

El almacenamiento solo local se descarta porque los datos deben sincronizarse
entre laptop y celular.

## 4. Alcance funcional

### 4.1 Acceso

- Registro e inicio de sesión mediante correo y contraseña con Supabase Auth.
- Cada cuenta solo puede consultar y modificar sus propios datos.

### 4.2 Pantalla «Hoy»

- Es la pantalla principal y prioriza la ejecución del día.
- Muestra la fecha local, la agenda de hoy en orden horario y un resumen breve
  del día.
- Incluye un botón primario `+ Nueva tarea`, con ícono `+`, en la esquina
  superior derecha del encabezado y conserva el acceso de creación de la zona
  inferior. Ambos permiten iniciar la creación sin cambiar a «Tareas».
- Si existe una sesión activa, muestra la tarea, el tiempo transcurrido y las
  acciones para pausar o completar. Cuando no hay una sesión activa, el control
  de reproducción muestra la etiqueta explícita `Iniciar`.
- Permite iniciar desde «Hoy» una tarea planificada o pendiente sin horario, y
  crear una nueva tarea desde el botón `+ Nueva tarea`.
- Distingue las actividades completadas en la agenda con una marca de
  verificación, el estado `Completada` y un tratamiento visual atenuado; el
  estado no depende únicamente del color.
- Mantiene visibles las tareas pendientes sin bloque horario, ordenadas por
  prioridad y fecha límite.
- Muestra avisos dentro de la aplicación para tareas vencidas y con vencimiento
  hoy. No envía notificaciones push.
- Los estados vacíos indican una acción concreta, como crear una primera tarea.

### 4.3 Pantalla «Tareas»

- Separa tareas pendientes y completadas.
- Permite crear, editar, iniciar, completar y archivar tareas.
- Incluye filtros por prioridad, fecha límite y etiqueta.
- Ordena las tareas pendientes primero por prioridad (Alta, Media, Baja) y
  después por fecha límite más próxima. Las tareas sin fecha límite aparecen
  después de las que sí la tienen dentro de su nivel de prioridad.
- Campos de una tarea:
  - Título obligatorio.
  - Prioridad Alta, Media o Baja; el valor inicial es Media.
  - Estimación obligatoria en minutos enteros y mayor que cero.
  - Fecha límite opcional.
  - Al crear una tarea, fecha y hora de inicio locales opcionales; si se
    completan, se crea un bloque de calendario asociado que termina según la
    estimación de la tarea.
  - Cero o más etiquetas de texto libre, reutilizables entre tareas.
- No se requieren proyectos ni subtareas.
- Una tarea sin sesiones registradas puede eliminarse definitivamente. Si ya
  tiene tiempo registrado, se archiva para conservar su historial y sus
  analíticas.

### 4.4 Pantalla «Calendario»

- Presenta una agenda semanal vertical, de lunes a domingo, con navegación a la
  semana anterior y siguiente.
- Muestra bloques de tareas y eventos independientes (por ejemplo, clases o
  reuniones) en orden horario.
- Los eventos y bloques son horarios con inicio y fin; no hay eventos de día
  completo en este MVP.
- Un bloque de tarea se vincula a una tarea existente. Una tarea puede tener
  varios bloques; su estimación sigue siendo el total esperado de esa tarea.
- Un evento independiente no necesita una tarea asociada.
- Si dos bloques se solapan, se muestra una advertencia, pero se permite
  guardar.

### 4.5 Temporizador y registro de sesiones

- Una tarea puede tener varias sesiones. El tiempo real total es la suma de los
  tramos activos; el tiempo pausado no cuenta.
- Solo puede existir una sesión activa por cuenta, incluso entre pestañas y
  dispositivos.
- Al iniciar otra tarea, Timing pausa la sesión activa anterior y comienza la
  nueva.
- El temporizador continúa después de superar la estimación; la estimación es
  una referencia, no un límite.
- Pausar, completar y cambiar de pantalla no descarta sesiones ya guardadas.
- Al reanudar una tarea, su temporizador muestra el total de sus sesiones
  cerradas más el tiempo transcurrido de la sesión activa.
- Completar una tarea detiene su sesión activa y conserva el tiempo registrado.
- El estado de la sesión se conserva en el servidor; recargar o cambiar de
  dispositivo no reinicia el temporizador.
- La sesión completa se atribuye a la fecha local en la que comenzó, aunque
  termine después de medianoche.
- Se exige conexión para realizar cambios. Si se pierde Internet mientras el
  temporizador corre, la sesión sigue activa según sus marcas de tiempo de
  servidor. La interfaz muestra el tiempo transcurrido y un aviso, pero bloquea
  iniciar, pausar o completar hasta reconectar. Al sincronizar la pausa, se
  registra todo el intervalo desde el último cambio guardado, incluida la
  desconexión; esto puede sobreestimar el tiempo. No se encolan cambios offline.

### 4.6 Pantalla «Analíticas»

- Permite consultar un día o una semana; las semanas van de lunes a domingo.
- Compara los totales de minutos planificados en bloques de tareas con los
  minutos reales registrados por día o semana.
- Los minutos planificados se suman por bloque de tarea, incluso si dos bloques
  se solapan. Los eventos independientes no se suman como tiempo de trabajo.
- La sesión completa se suma a la fecha local en la que comenzó; no se divide
  por medianoche.
- Para tareas completadas, muestra la estimación total frente al tiempo real
  total de la tarea.
- Las tareas pendientes se muestran aparte con su avance real; no se mezclan
  con el cálculo de precisión de tareas completadas.
- Usa totales claros y una comparación visual sencilla; no requiere analítica
  predictiva.

### 4.7 Exportación CSV

- El usuario puede elegir una fecha inicial y una fecha final, ambas inclusivas,
  según las fechas locales registradas.
- Ofrece accesos rápidos para los últimos 7 días y los últimos 30 días,
  incluyendo el día actual y contando hacia atrás por fechas locales.
- La exportación es un CSV con una fila por tarea y, como mínimo, incluye
  título, prioridad, etiquetas, fecha límite, estado, minutos estimados totales,
  minutos planificados en el rango y minutos reales registrados en el rango.
- Incluye tareas con vencimiento, bloque planificado o tiempo registrado dentro
  del rango. Los minutos planificados y reales reflejan solo el rango elegido;
  la estimación es el total de la tarea.
- Las tareas archivadas se incluyen si cumplen los mismos criterios de rango;
  las eliminadas definitivamente no aparecen.
- Rechaza un rango donde la fecha inicial sea posterior a la fecha final y
  comunica cuando no hay registros para exportar.

## 5. Persistencia y datos

- Supabase Auth identifica al usuario; PostgreSQL conserva los datos y permite
  sincronizarlos entre dispositivos.
- Todas las tablas con datos de usuario incluyen una relación con el usuario
  autenticado y políticas RLS que impiden leer o modificar datos de otras
  cuentas.
- Modelo relacional mínimo:
  - **Tareas:** título, prioridad, estimación, fecha límite, estado y marcas de
    creación/actualización/archivo.
  - **Etiquetas:** nombre normalizado por usuario; relación muchos-a-muchos con
    tareas.
  - **Bloques de calendario:** propietario, tipo (tarea o evento), inicio y fin
    locales y tarea opcional; cada bloque es una ocurrencia puntual.
  - **Sesiones de tiempo:** propietario, tarea, instante de inicio y fin; una
    sesión activa se representa sin instante de fin e incluye la fecha local de
    inicio para agrupar su duración completa en ese día.
- La regla de una sesión activa por usuario debe imponerse en el servidor/base
  de datos y al iniciar una nueva sesión se debe pausar la anterior de forma
  atómica.
- Las sesiones se registran en el servidor y se atribuyen a la fecha local de
  inicio; no se guarda una zona IANA fija ni se reparte una sesión entre fechas.
- Los bloques guardan sus fechas y horas locales como valores de calendario.
- Las credenciales de Supabase se configuran mediante variables de entorno
  locales; nunca se incluyen valores secretos en el repositorio ni en esta
  especificación.

## 6. Diseño y experiencia

- **Composición:** escritorio con navegación lateral y contenido alineado a la
  izquierda; la agenda de Hoy ocupa el área principal y la sesión activa queda
  inmediatamente visible. En celular, contenido en una sola columna y
  navegación compacta inferior.
- La paleta aprobada a partir del moodboard, la tipografía, el espaciado, los
  bordes y los estilos de botones se especifican en `DESIGN.md`.
- Los acuerdos y cambios observados por el Focus Group se registran en
  `docs/cambios-focus-group.md`.

### Reglas de interfaz

- Todo el texto visible está en español claro y nombra acciones concretas.
- A menos de 768 px, cada vista usa una sola columna y no presenta
  desplazamiento horizontal.

## 7. Casos borde y reglas de aceptación

- No se guarda una tarea sin título ni con estimación vacía, decimal, igual a
  cero o negativa; se indica cómo corregirla.
- Iniciar una tarea pausa la sesión anterior sin duplicar tiempo, incluso si la
  sesión previa se inició en otro dispositivo.
- Recargar la aplicación o abrirla en otro dispositivo mantiene la sesión
  activa y su tiempo transcurrido.
- Pausas sucesivas suman únicamente los tramos activos.
- Una sesión que cruza medianoche se atribuye completa a la fecha local en la
  que comenzó.
- Una desconexión durante una sesión muestra un aviso y puede causar
  sobreconteo hasta que el usuario pueda sincronizar la pausa. No se puede
  iniciar ni modificar una sesión mientras la aplicación esté sin conexión.
- Los solapamientos horarios se advierten, pero no bloquean el guardado.
- Los minutos planificados suman cada bloque de tarea por separado; una sesión
  real nunca se duplica aunque coincida con varios bloques.
- Completar una tarea no borra sesiones.
- Archivar una tarea con actividad conserva su historial para analíticas y CSV.
- La exportación valida fechas, incluye ambos extremos del rango y maneja el
  resultado vacío con un mensaje claro.
- Tareas, bloques, sesiones, etiquetas y eventos sobreviven a recargas y se
  sincronizan tras iniciar sesión en otro dispositivo.

## 8. Fuera de alcance / sprints futuros

- Sincronización con Google Calendar, Apple Calendar u otros calendarios.
- Notificaciones externas o push de vencimientos, tanto del navegador como del
  sistema. En el MVP solo aparecen avisos simples dentro de la aplicación para
  tareas vencidas o que vencen hoy.
- Modo oscuro.
- Selector de paletas de colores y tipografías; el MVP utiliza la identidad
  visual única de `DESIGN.md`.
- Eventos y bloques de tareas recurrentes; todos los bloques del MVP son
  ocurrencias puntuales.
- Recuperación de contraseña por correo; el MVP incluye registro e inicio de
  sesión con correo y contraseña.
- Subtareas, agrupación por proyectos o colaboración entre usuarios.
- Uso sin conexión general; la aplicación requiere conexión para modificar
  datos.
- Aplicación móvil nativa.
- Planificación automática, recomendaciones predictivas o funciones de IA.
- Exportación a PDF, importación de datos o integraciones externas.

## 9. Restricciones técnicas y verificación

- La implementación seguirá el stack del repositorio: Next.js App Router,
  React, TypeScript, Tailwind CSS y componentes shadcn/ui.
- Las operaciones de inicio de temporizador deben proteger la regla de una
  sesión activa por cuenta frente a solicitudes simultáneas.
- La seguridad de datos se valida mediante políticas RLS y pruebas de acceso
  entre usuarios distintos.
- Antes de dar por terminada cada funcionalidad, se ejecutan al menos cinco
  casos de prueba, incluidos campos vacíos y recarga, y se registran en
  `docs/PRUEBAS.md`, según las reglas del repositorio.
- El alcance de dos días se conserva priorizando el flujo completo de cuenta,
  tarea, planificación, temporizador, analíticas y exportación sobre
  personalización visual o funciones adicionales.

## 10. Decisiones que quedan al constructor

- Elegir la estructura exacta de tablas, índices, funciones/transacciones y
  migraciones de Supabase, manteniendo las reglas de este documento.
- Agrupar los minutos de sesión por la fecha local de inicio guardada en el
  registro, sin dividirlos al cambiar de día.
- Definir detalles menores de presentación de gráficos, confirmaciones y
  mensajes, respetando el idioma y el diseño responsive.
