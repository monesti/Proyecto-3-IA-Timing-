# Registro de pruebas — Timing

## Hito 1: Inicialización y cascarón responsive

**Fecha:** 2026-12-06

**Rama:** `feat/timing-mvp`

**Alcance de integralidad:** layout disponible. Acceso, tareas, calendario, temporizador y exportación quedan pendientes de sus hitos; no se consideran pruebas aprobadas.

| # | Caso | Resultado |
|---|---|---|
| 1 | `npm run lint` y `npm test` finalizan sin errores; 3 pruebas unitarias aprobadas. | Pasó |
| 2 | `npm run build` finaliza sin errores. | Pasó |
| 3 | Escritorio 1440 px: navegación lateral visible y sin desbordamiento horizontal. | Pasó |
| 4 | Celular 320 px y 390 px: una columna, navegación inferior visible y sin desbordamiento horizontal. | Pasó |
| 5 | 767 px usa layout móvil y 768 px usa layout de escritorio. | Pasó |
| 6 | Navegación con teclado conserva foco visible; idioma y tokens visuales son los aprobados. | Pasó |
| 7 | `.env.local` queda ignorado, `.env.example` no queda ignorado y solo contiene nombres de variables sin valores. | Pasó |
| 8 | El cascarón carga sin errores de consola ni de página. | Pasó |

**Comandos y resultado:** `npm run lint` (Pasó), `npm test` (Pasó, 1 archivo/3 pruebas), `npm run test:e2e` (Pasó, 6 pruebas) y `npm run build` (Pasó).

### Ejecución de `probar-integralidad`

| Paso | Estado | Evidencia |
|---|---|---|
| Abrir en computador | Pasó | Navegación lateral y contenido visibles a 1440 px. |
| Abrir en celular menor a 768 px | Pasó | Navegación inferior y una columna; sin desbordamiento a 320, 390 y 767 px. |
| Acceso y autenticación | No aplica | Se implementa en el Hito 2. |
| Crear tarea y validar campos | No aplica | Se implementa en el Hito 3. |
| Planificar y revisar calendario | No aplica | Se implementa en el Hito 5. |
| Ejecutar temporizador y recargar | No aplica | Se implementa en el Hito 4. |
| Exportar datos | No aplica | Se implementa en el Hito 6. |
| Revisar consola, idioma y desbordamiento | Pasó | Playwright: sin errores de consola/página; interfaz en español y sin scroll horizontal. |

**Errores encontrados y correcciones:** La primera pasada de Playwright mostró una advertencia de origen local para HMR; se permitió `127.0.0.1` en `allowedDevOrigins`. La corrida final pasó sin advertencias ni errores. Los pasos no implementados quedan pendientes y no se contabilizan como aprobados.

## Hito 2: Esquema Supabase y acceso

**Fecha:** 2026-12-06

**Rama:** `feat/timing-mvp`

**Estado:** Aprobado para el alcance del Hito 2; el usuario confirmó que aplicó `supabase/schema.sql`.

| # | Caso local | Resultado |
|---|---|---|
| 1 | Validación de campos vacíos, correo inválido, contraseña ausente, contraseña menor a 6 caracteres y credenciales válidas. | Pasó |
| 2 | Acceso responsive a 320/390 px y escritorio a 1440 px, sin desbordamiento horizontal. | Pasó |
| 3 | Formulario usable a 767 px y 768 px. | Pasó |
| 4 | Visitante sin sesión que abre `/` es redirigido a `/acceso`. | Pasó |
| 5 | Navegación con teclado, idioma español y tokens aprobados. | Pasó |
| 6 | Consola y errores de página al cargar el formulario. | Pasó |
| 7 | ESLint, pruebas unitarias y build/type-check. | Pasó |

**Comandos y resultado:** `npm run lint` (Pasó), `npm test` (Pasó, 2 archivos/8 pruebas), `npm run build` (Pasó), `npm run test:integration` (Pasó, 5 pruebas remotas) y `npx playwright test tests/e2e/auth.spec.ts tests/e2e/layout.spec.ts` (Pasó, 12 pruebas; 5 de Acceso y 7 de interfaz/integralidad).

### Pruebas remotas de Acceso, RLS y concurrencia

| # | Caso remoto | Resultado |
|---|---|---|
| 1 | Login válido con la cuenta A abre la ruta privada. | Pasó |
| 2 | La sesión persiste después de recargar y logout vuelve a proteger la ruta privada. | Pasó |
| 3 | Contraseña incorrecta muestra un mensaje claro; el registro crea sesión o muestra el aviso de confirmación. | Pasó |
| 4 | RLS permite a A leer sus cinco entidades y aísla sus registros de B; bloquea la actualización e inserciones/relaciones cruzadas. | Pasó |
| 5 | Dos inicios concurrentes con `start_timer_session` dejan exactamente una sesión activa. | Pasó |

**Integralidad de Hito 2:**

| Paso | Estado | Evidencia |
|---|---|---|
| Abrir en escritorio y celular | Pasó | Playwright: 1440 px, 320/390 px y umbral 767/768 px, sin desbordamiento. |
| Registro, login, persistencia y logout | Pasó | Cinco pruebas E2E de acceso y protección de rutas. |
| Crear tarea y validar duración | No aplica | Se implementa en el Hito 3. |
| Planificar eventos y revisar calendario | No aplica | Se implementa en el Hito 5. |
| Ejecutar temporizador y revisar persistencia | No aplica | La interfaz se implementa en el Hito 4; la atomicidad RPC sí pasó en integración. |
| Exportar datos | No aplica | Se implementa en el Hito 6. |
| Consola, idioma y desbordamiento | Pasó | La suite de interfaz no detectó errores de navegador; textos en español y sin scroll horizontal. |

**Errores encontrados y correcciones:** Vitest no cargaba `.env.local` bajo `NODE_ENV=test`; se ajustó el setup de integración. Next.js detectó una lectura de reloj durante el prerender de la ruta privada, corregida con `connection()`. Se serializaron las pruebas de acceso para evitar sesiones concurrentes y se limitó el selector del alta a su panel. Las corridas finales pasaron.

## Hito 3: Gestión de tareas

**Fecha:** 2026-12-06

**Rama:** `feat/timing-mvp`

**Resultado de las pruebas específicas:** Aprobado. Pasaron las pruebas de Acceso y tareas, lint, type-check y build.

| # | Caso | Resultado |
|---|---|---|
| 1 | Registro de una cuenta nueva con dirección derivada de `SUPABASE_TEST_SIGNUP_EMAIL`; acepta sesión o aviso de confirmación. | Pasó |
| 2 | Crear tarea con prioridad, fecha límite y etiqueta; editarla, completarla y comprobar persistencia al recargar. | Pasó |
| 3 | Rechazar título y estimación vacíos, estimación decimal, cero o negativa; mostrar errores en español. | Pasó |
| 4 | Combinar filtros de prioridad, fecha límite y etiqueta; ordenar por prioridad y fecha, dejando sin fecha al final. | Pasó |
| 5 | Eliminar una tarea sin sesiones y archivar una tarea con historial, conservando su sesión. | Pasó |
| 6 | Crear una tarea desde «Hoy» en escritorio y móvil; confirmar que el CTA está disponible sin cambiar de pantalla y que no hay desbordamiento horizontal. | Pasó |
| 7 | Revisar idioma, errores de consola/página y layout a 1440, 390, 767 y 768 px. | Pasó |
| 8 | Pruebas unitarias de validación y normalización de etiquetas. | Pasó |
| 9 | `npm run lint` y `npm run build` (incluye TypeScript). | Pasó |

**Comandos y resultado:** `npm run test:e2e -- tests/e2e/auth.spec.ts` (5/5), `npm run test:e2e -- tests/e2e/layout.spec.ts tests/e2e/tasks.spec.ts` (13/13), `npm test` (15/15), `npm run lint` (Pasó) y `npm run build` (Pasó).

### Ejecución de `probar-integralidad`

| Paso | Estado | Evidencia |
|---|---|---|
| Abrir en computador | Pasó | Playwright: pantalla «Tareas» y CTA de «Hoy» visibles a 1440 px. |
| Abrir en celular menor a 768 px | Pasó | Playwright: CTA de «Hoy» y formulario utilizables a 390 px; «Tareas» verificada a 390 y 767 px sin desbordamiento horizontal. |
| Acceso y autenticación | Pasó | Las 5 pruebas de Acceso pasaron. El registro usa una dirección nueva por ejecución, derivada de la variable configurada sin imprimirla. |
| Crear tarea y validar campos | Pasó | Se probó creación válida y se bloquearon título/estimación vacíos, decimales, cero y negativos con mensajes en español. |
| Planificar y revisar calendario | No aplica | El calendario pertenece al Hito 5 y aún no está implementado. |
| Ejecutar temporizador y comprobar persistencia | No aplica | El temporizador pertenece al Hito 4 y aún no está implementado. |
| Exportar datos | No aplica | La exportación pertenece al Hito 6 y aún no está implementada. |
| Revisar consola, idioma y desbordamiento | Pasó | La suite de tareas no detectó errores de consola/página; verificó `lang="es"` y ausencia de scroll horizontal en los anchos indicados. |

**Resultado de integralidad:** Aprobado para las funcionalidades disponibles en el Hito 3. Calendario, temporizador y exportación permanecen como `No aplica` hasta sus hitos correspondientes.

**Errores encontrados y correcciones:** una corrida previa de Acceso falló porque el correo de prueba ya estaba registrado; la prueba ahora añade un sufijo basado en `Date.now()` antes de `@`, y la corrida posterior pasó. La primera corrida de tareas también detectó un selector de etiqueta ambiguo y avisos de renderizado dinámico; se corrigieron y las suites finales pasaron. No se detectaron errores de navegador en las corridas finales.

## Hito 4: Temporizador sincronizado y pantalla Hoy

**Fecha:** 2026-12-06

**Rama:** `feat/timing-mvp`

**SQL:** Las funciones `pause_timer_session` y `complete_task` y sus permisos se agregaron a `supabase/schema.sql`; el usuario confirmó que las ejecutó en SQL Editor antes de las pruebas finales.

| # | Caso | Resultado |
|---|---|---|
| 1 | La fecha de Hoy usa componentes locales; valida fechas ISO, cambios de mes/año y formato en español sin desplazar el día. | Pasó |
| 2 | Los pendientes se ordenan por prioridad y vencimiento, dejando sin fecha al final; el tiempo transcurrido usa marcas del servidor. | Pasó |
| 3 | Hoy muestra la agenda en orden horario, distingue tareas completadas con icono, estado y texto atenuado, y ordena los pendientes sin horario. | Pasó |
| 4 | Iniciar una tarea conserva la sesión y el tiempo del servidor al recargar. | Pasó |
| 5 | Iniciar otra tarea cierra la sesión anterior, conserva ambas y deja una sola sesión activa. | Pasó |
| 6 | Pausar y reanudar crea sesiones sucesivas sin borrar el historial. | Pasó |
| 7 | Completar una tarea detiene su sesión y conserva su historial. | Pasó |
| 8 | Sin conexión, se muestra un aviso y se bloquean las acciones del temporizador; al reconectar se sincroniza la agenda. | Pasó |
| 9 | Hoy funciona a 1440, 390, 767 y 768 px, sin desbordamiento horizontal y con navegación correspondiente. | Pasó |
| 10 | `npm run build` completa la compilación, generación de rutas y validación de TypeScript. | Pasó |

**Comandos y resultado:** `npm run test -- --run tests/unit/timer-date.test.ts` (Pasó, 7 pruebas), `npm run test:e2e -- tests/e2e/timer.spec.ts` (Pasó, 7 pruebas) y `npm run build` (Pasó).

**Alcance de verificación:** No se ejecutó `tests/integration/timer-concurrency.test.ts` ni suites de hitos anteriores, conforme al alcance solicitado. El cambio entre tareas se verificó en Playwright de forma secuencial; la prueba separada de dos solicitudes concurrentes queda pendiente.

## Hito 5: Calendario semanal y eventos

**Fecha:** 2026-12-06

**Rama:** `feat/timing-mvp`

**SQL:** No se modificó `supabase/schema.sql`; se utilizó la tabla `calendar_blocks` existente.

| # | Caso | Resultado |
|---|---|---|
| 1 | La agenda inicia el lunes, termina el domingo y cambia correctamente entre semanas anterior y siguiente. | Pasó |
| 2 | Los bloques de tarea conservan `task_id` y persisten al recargar; se probaron también la edición y eliminación. | Pasó |
| 3 | Los eventos independientes guardan `task_id` nulo, aparecen ordenados por hora y persisten al recargar. | Pasó |
| 4 | El solapamiento muestra una advertencia clara, permite guardar ambos bloques y conserva los horarios introducidos. | Pasó |
| 5 | Se rechazan horas iguales o anteriores con mensaje correctivo; el formulario móvil y la agenda no desbordan horizontalmente. | Pasó |
| 6 | La pantalla se adapta a 1440, 390, 767 y 768 px, con navegación correspondiente. | Pasó |
| 7 | Las pruebas unitarias cubren validación de fecha/hora local, asociación de tareas, rango semanal y solapamientos contiguos. | Pasó |
| 8 | `npm run build` completa la compilación, generación de rutas y validación de TypeScript. | Pasó |

**Comandos y resultado:** `npm run test -- --run tests/unit/calendar-validation.test.ts` (Pasó, 6 pruebas), `npm run test:e2e -- tests/e2e/calendar.spec.ts` (Pasó, 5 pruebas) y `npm run build` (Pasó).

**Alcance de verificación:** No se ejecutaron regresiones de hitos anteriores ni la prueba de integralidad; se limitaron las verificaciones a los casos solicitados.

## Hito 6: Analíticas y exportación CSV

**Fecha:** 2026-12-06

**Rama:** `feat/timing-mvp`

| # | Caso | Resultado |
|---|---|---|
| 1 | Rangos locales de día y semana de lunes a domingo; el selector usa la fecha local. | Pasó |
| 2 | Los bloques solapados suman su duración completa, los eventos no suman minutos y el tiempo real se agrupa por fecha local de inicio. | Pasó |
| 3 | Las tareas completadas comparan estimación total con tiempo real histórico; las pendientes muestran avance separado. | Pasó |
| 4 | El CSV incluye los dos extremos, tareas archivadas elegibles, etiquetas y texto UTF-8 con escape de comillas y comas; una sesión que cruza medianoche aparece una sola vez. | Pasó |
| 5 | Los accesos rápidos cubren hoy y los seis o veintinueve días anteriores; se rechaza un rango invertido y se informa cuando no hay filas. | Pasó |
| 6 | La pantalla y la exportación se adaptan a 390, 767, 768 y 1440 px, sin desbordamiento horizontal. | Pasó |
| 7 | Las pruebas unitarias específicas de analíticas y CSV. | Pasó |
| 8 | `npm run build` completa la compilación, generación de rutas y validación de TypeScript. | Pasó |

**Comandos y resultado:** `npm run test -- --run tests/unit/analytics.test.ts tests/unit/csv.test.ts` (Pasó, 11 pruebas), `npm run test:e2e -- tests/e2e/analytics-export.spec.ts` (Pasó, 6 pruebas) y `npm run build` (Pasó).

**Alcance de verificación:** No se ejecutaron regresiones de hitos anteriores, lint, pruebas de integración ni `probar-integralidad`; se limitaron las verificaciones a los casos solicitados. No se modificó `supabase/schema.sql`.

## Hito 7: Verificación integral y cierre del MVP

**Fecha:** 2026-12-06

**Rama:** `feat/timing-mvp`

**Resultado:** Las verificaciones de código, integración y flujos funcionales terminaron aprobadas. No se hicieron commits, push ni merge.

### Calidad y regresión

| Comando / área | Resultado |
|---|---|
| `npm run lint` | Pasó, sin errores ni avisos. |
| `npm test` | Pasó, 7 archivos y 39 pruebas. |
| `npm run test:integration` | Pasó, 5 pruebas de RLS y concurrencia. |
| `npm run build` | Pasó, incluida la comprobación de TypeScript y generación de rutas. |
| Playwright, corrida completa serial | 31 pasaron; 2 aserciones de prueba fallaron y 3 casos posteriores no se ejecutaron por el modo serial. |
| Playwright, repetición enfocada de `auth.spec.ts` y `tasks.spec.ts` | Pasó, 11/11. |

En total, los 36 casos E2E pasaron entre la corrida completa y la repetición enfocada: los 25 casos de Analíticas/CSV, Calendario, layout y Temporizador pasaron en la corrida completa; los 11 casos afectados de Acceso y Tareas pasaron al repetirse. No se repitió toda la suite tras esos dos ajustes, de acuerdo con la instrucción de volver a verificar solo las áreas afectadas.

### Flujo de integralidad

| Paso | Estado | Evidencia |
|---|---|---|
| Acceso y sesión | Pasó | Registro, login, persistencia al recargar, logout y protección de rutas; 5/5 pruebas E2E enfocadas. En navegador se verificaron los errores de campos vacíos en español. |
| Tareas | Pasó | Crear, editar, completar, validaciones, filtros, orden, eliminación y archivado con historial; 6/6 pruebas E2E enfocadas. |
| Hoy y temporizador | Pasó | Fecha local, agenda, inicio/cambio de tarea, pausa, reanudación, completar, persistencia y desconexión/reconexión; 7/7 pruebas E2E. |
| Calendario | Pasó | Navegación semanal, bloques asociados, eventos independientes, solapamientos, validaciones y persistencia; 5/5 pruebas E2E. |
| Analíticas y CSV | Pasó | Periodos locales, métricas, rangos inclusivos, filas elegibles y exportación; 6/6 pruebas E2E. |
| Responsive y accesibilidad básica | Pasó | Pruebas a 320/390/767/768/1440 px, una columna en móvil, sin desbordamiento horizontal, idioma español y foco visible. |
| Consola del navegador | Pasó | Sin errores de consola ni de página en las comprobaciones E2E de acceso, layout y tareas; la vista de acceso también se comprobó en navegador. |

### Configuración y almacenamiento

- `.env.example` documenta únicamente `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY`, sin valores.
- La búsqueda del código de la aplicación no encontró uso de `localStorage`; la autenticación persiste con cookies de Supabase.
- No se leyó ni se imprimió `.env.local`; no se añadieron credenciales ni secretos al repositorio.
- No se modificó `supabase/schema.sql`.

### Hallazgos corregidos

La corrida completa identificó dos condiciones de sincronización/selección en pruebas E2E, no fallos funcionales de la aplicación:

1. La prueba de registro seleccionaba cualquier elemento `role="status"`, lo que también encontraba el estado transitorio «Cargando agenda…» cuando ya estaba visible el encabezado «Hoy». Se limitó el selector al texto exacto del aviso de confirmación.
2. La prueba de orden leía la lista inmediatamente después de cambiar el filtro de prioridad. Se añadió una espera explícita a que la tarea de prioridad baja vuelva a estar visible antes de comparar el orden.

Las 11 pruebas E2E afectadas pasaron tras las correcciones y `npm run lint` volvió a pasar. No quedan errores funcionales o de usabilidad identificados en el alcance revisado.

## Ajustes en `main`: temporizador, acceso a tareas y horario automático

**Fecha:** 2026-12-06

**Alcance:** acumular el tiempo de sesiones cerradas al reanudar, añadir el CTA
superior de «Hoy» conservando el inferior y permitir crear un bloque de
calendario al asignar fecha/hora de inicio a una tarea.

| # | Caso | Resultado |
|---|---|---|
| 1 | Pausar y reanudar conserva el historial y muestra como transcurrido el tiempo acumulado de la tarea. | Pasó |
| 2 | Los botones superior e inferior de «Nueva tarea» abren el formulario en escritorio y celular, sin desbordamiento horizontal. | Pasó |
| 3 | Crear una tarea sin fecha/hora de inicio no crea un bloque de calendario. | Pasó |
| 4 | Crear una tarea con inicio genera un único bloque asociado y calcula el fin sumando la estimación, incluso al cruzar el año. | Pasó |
| 5 | Si el bloque automático se solapa, la tarea y su bloque se guardan y se muestra el aviso de solapamiento. | Pasó |
| 6 | Crear, editar y completar una tarea conserva el resultado al recargar. | Pasó |
| 7 | Pruebas unitarias de temporizador, validación de calendario, validación de tareas y rollback al fallar la creación del bloque. | Pasó, 28 pruebas |
| 8 | `npm run lint` y `npm run build` (incluye TypeScript). | Pasó |

**Comandos y resultado:** `npm run test -- --run
tests/unit/timer-date.test.ts tests/unit/calendar-validation.test.ts
tests/unit/task-validation.test.ts tests/unit/task-actions.test.ts` (Pasó, 4
archivos/28 pruebas); Playwright enfocado en los seis casos anteriores (Pasó,
6/6); `npm run lint` (Pasó); `npm run build` (Pasó).

**Corrección durante la verificación:** el primer build detectó que la consulta
de Supabase devolvía marcas `started_at`/`ended_at`, mientras el helper usa
`startedAt`/`endedAt`. Se adaptaron las propiedades en el límite de consulta y
las comprobaciones finales pasaron. Tras ese ajuste, se repitió la prueba E2E
de pausa/reanudación (Pasó, 1/1).

No se modificaron `supabase/schema.sql`, políticas RLS ni código de Analíticas.
No se leyó ni imprimió `.env.local`; no se hicieron commits, push ni merge.
