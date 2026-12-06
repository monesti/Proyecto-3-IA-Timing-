# Timing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir el MVP funcional de Timing para planificar tareas, registrar sesiones persistentes, consultar analíticas y exportar CSV.

**Architecture:** Next.js App Router entrega la interfaz responsive y operaciones de servidor; Supabase Auth identifica cada cuenta y PostgreSQL con RLS protege sus datos. Las operaciones del temporizador se serializan en PostgreSQL para persistir una sola sesión activa por cuenta y sincronizarla entre dispositivos.

**Tech Stack:** Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui, `@supabase/supabase-js`, `@supabase/ssr`, Supabase Auth y PostgreSQL con RLS.

**Spec:** `AGENTS.md`, `SPEC.md`, `DESIGN.md` y `docs/datos.mmd`.

## Global Constraints

- Todo el código de la aplicación debe construirse con Next.js (App Router), React, TypeScript, Tailwind CSS y componentes de `shadcn/ui`.
- Cada vista y componente nuevo debe adaptarse a pantallas menores a `768px` en una sola columna y sin desplazamiento horizontal.
- Todos los textos visibles para el usuario (botones, etiquetas, mensajes de error y estados vacíos) deben escribirse en español claro y nombrar la acción concreta.
- El sistema debe permitir como máximo un temporizador activo a la vez; al iniciar una nueva tarea, debe pausar automáticamente cualquier otra que esté corriendo.
- El formulario de tareas debe impedir guardar registros sin título o con duración estimada menor o igual a `0` minutos, mostrando un mensaje claro de corrección.
- Todo cambio en tareas, tiempos registrados o eventos del calendario debe guardarse de forma persistente y mantenerse visible tras recargar el navegador.
- Cada funcionalidad nueva debe verificarse con al menos 5 casos de prueba (incluyendo casos borde como campos vacíos o recarga de página); los 5 casos deben aprobarse y registrarse en `docs/PRUEBAS.md` antes de finalizar la tarea.
- Antes de iniciar una nueva versión o funcionalidad, el agente debe ejecutar `git pull` sobre `main` y crear una rama nueva con nombre descriptivo.
- Al terminar los cambios y pasar las pruebas, el agente debe ejecutar `git status` para confirmar que no hay archivos sensibles incluidos, hacer commits claros en la rama activa y pedir confirmación explícita al usuario antes de ejecutar `git push` o fusionar (`merge`) en `main`.
- Nunca escribir claves de API, contraseñas, tokens ni archivos `.env` en el código fuente, en el chat ni en commits; todas las variables privadas deben leerse desde `.env.local` (ignorado en `.gitignore`) y documentarse solo por su nombre en `.env.example`.
- El agente solo puede publicar en Vercel como enlace `Preview` cuando el usuario lo solicite explícitamente; nunca desplegar directo a producción sin aprobación previa.
- Mantener el plazo objetivo del MVP de dos días priorizando el flujo completo de cuenta, tarea, planificación, temporizador, analíticas y exportación.

## Review Focus

- Dos solicitudes simultáneas para iniciar sesiones de una misma cuenta no deben dejar dos sesiones activas ni perder el tiempo anterior; cubrir con una prueba concurrente de la RPC en el Hito 2 y repetir en el Hito 4.
- Un usuario que manipula IDs de tareas, etiquetas, bloques o sesiones de otra cuenta no debe poder leerlos ni modificarlos; cubrir con pruebas RLS de lectura/escritura entre dos usuarios en el Hito 2.
- Una sesión que cruza medianoche o se pausa tras una desconexión debe conservar la fecha local de inicio y sumar solo el tramo definido por las marcas de servidor; cubrir en el Hito 4.
- El último día de un rango CSV inclusivo y las sesiones que empiezan en ese día deben contarse una sola vez, incluso si cruzan medianoche; cubrir en el Hito 6.
- Un solapamiento entre bloques debe advertirse sin impedir guardar el bloque ni duplicar minutos reales en las analíticas; cubrir en los Hitos 5 y 6.

---

## Mapa de archivos por responsabilidad

- `src/app/`: rutas App Router, layout global y estilos compartidos.
- `src/components/`: composición responsive, navegación y componentes de interfaz shadcn/ui.
- `src/features/`: UI, validaciones y operaciones de tareas, temporizador, calendario, analíticas y exportación, agrupadas por funcionalidad.
- `src/lib/supabase/`: clientes de navegador/servidor y manejo de sesión SSR.
- `supabase/schema.sql`: tablas, índices, restricciones, RPC y políticas RLS.
- `tests/integration/`: pruebas Vitest/Playwright contra el proyecto remoto de Supabase con cuentas de prueba.
- `tests/`: pruebas unitarias, de integración y de navegador.
- `docs/PRUEBAS.md`: registro verificable de los casos ejecutados por hito y el reporte de integralidad.
- `.env.example`: solo nombres de variables requeridas; `.env.local` queda fuera del control de versiones.

## Hito 1: Inicialización y cascarón responsive

**Objetivo verificable:** La aplicación Next.js arranca y presenta el layout de escritorio y celular con la identidad visual de `DESIGN.md`.

**Archivos:**
- Crear: `package.json`, `package-lock.json`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `components.json`.
- Crear: `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`.
- Crear: `src/components/app-shell.tsx`, `src/components/navigation.tsx`, `src/lib/utils.ts`, `src/app/icon.svg`.
- Crear mediante la CLI de shadcn/ui: `src/components/ui/` con los componentes usados por el layout.
- Modificar: `.gitignore`.
- Crear: `.env.example`, `docs/PRUEBAS.md`, `playwright.config.ts`, `vitest.config.mts`, `tests/e2e/layout.spec.ts`, `tests/unit/design-tokens.test.ts`.

**Pasos:**
- [ ] Antes de implementar, actualizar `main` con `git pull origin main` y crear `feat/timing-mvp`; conservar cambios ajenos del árbol de trabajo.
- [ ] Inicializar Next.js con App Router, React, TypeScript y Tailwind; configurar `shadcn/ui` con su CLI y añadir solo los componentes necesarios al cascarón.
- [ ] Traducir los tokens de `DESIGN.md` a variables semánticas de Tailwind/shadcn: fondo `#EBFBF4`, superficie `#FFFFFF`, tinta `#153F49`, borde `#D8E9E2`, verde de acción `#007A5E`, radios y tipografía del sistema.
- [ ] Implementar navegación lateral en escritorio y navegación compacta inferior en celular; mantener una sola columna bajo 768 px y reservar espacio para la navegación inferior.
- [ ] Blindar `.gitignore` para `.env*` con excepción explícita para `.env.example`, y para `node_modules/`, `.next/`, reportes y artefactos generados. Dejar en `.env.example` solo los nombres que se usarán en Hito 2, sin valores.
- [ ] Añadir scripts `lint`, `test`, `test:e2e` y `build`; crear pruebas primero y ejecutar el cascarón en navegador.
- [ ] Registrar en `docs/PRUEBAS.md` los cinco resultados reales; ejecutar `probar-integralidad` sobre el layout disponible, marcando las etapas de producto aún inexistentes como no aplicables y nunca como aprobadas.

**Verificación (todos deben aprobar y quedar registrados):**
Ejecutar: `npm run test:e2e -- tests/e2e/layout.spec.ts` y `npm run build`.

1. `npm run build` termina correctamente.
2. Playwright a 1440 px muestra navegación lateral y contenido sin desbordamiento horizontal.
3. Playwright a 390 px muestra una sola columna y navegación inferior sin desbordamiento horizontal.
4. A 767 px se conserva el layout de celular y a 768 px cambia al layout de escritorio, sin saltos ni contenido cortado.
5. La navegación es operable con teclado, muestra foco visible y presenta etiquetas en español.
6. `.env.local` queda ignorado, `.env.example` no queda ignorado y solo contiene nombres de variables sin valores.
7. El cascarón carga sin errores de consola ni de página.

**Git / `subir-a-github`:** Después de aprobar los cinco casos y registrar el resultado de integralidad del alcance disponible, usar `subir-a-github` para auditar y preparar el avance de `feat/timing-mvp` hacia `develop`. Pedir confirmación explícita antes de cualquier push o merge; no promover a `main`.

## Hito 2: Supabase, esquema, RLS y Acceso

**Objetivo verificable:** El usuario puede registrarse, iniciar y cerrar sesión; todas las entidades del diagrama están protegidas por cuenta y la base de datos impone el temporizador único.

**Archivos:**
- Crear: `supabase/schema.sql`, `tests/integration/supabase-rls.test.ts`.
- Crear: `src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/session.ts`.
- Crear: `src/app/(auth)/acceso/page.tsx`, `src/app/auth/callback/route.ts`, `src/features/auth/auth-form.tsx`.
- Crear: `src/features/auth/validation.ts`, `tests/e2e/auth.spec.ts`.
- Modificar: `.env.example`, `.gitignore`, `docs/PRUEBAS.md`, `package.json`.
- Crear solo local e ignorado: `.env.local` a partir de `.env.example`, completado por el usuario con configuración de Supabase; nunca incluirlo en commits.
- Para las pruebas remotas, completar además `SUPABASE_TEST_USER_A_EMAIL`, `SUPABASE_TEST_USER_A_PASSWORD`, `SUPABASE_TEST_USER_B_EMAIL`, `SUPABASE_TEST_USER_B_PASSWORD`, `SUPABASE_TEST_SIGNUP_EMAIL` y `SUPABASE_TEST_SIGNUP_PASSWORD` con cuentas dedicadas a pruebas; el usuario A no debe tener temporizadores activos. No usar cuentas personales ni una clave `service_role`.

**Interfaces:**
- `src/lib/supabase/client.ts` exporta `createClient()` para componentes de navegador.
- `src/lib/supabase/server.ts` exporta `createClient()` para Server Components, Route Handlers y Server Actions con cookies SSR.
- La RPC `start_timer_session(p_task_id uuid, p_local_start_date date)` deriva el usuario de `auth.uid()`, cierra su sesión activa y crea la nueva en una sola transacción.

**Pasos:**
- [ ] Crear `tasks`, `labels`, `task_labels`, `calendar_blocks` y `timer_sessions` conforme a `docs/datos.mmd`, con claves foráneas que preserven la propiedad por `user_id`, restricciones de campos y fechas, e índices de consulta.
- [ ] Añadir RLS y políticas `SELECT`, `INSERT`, `UPDATE` y `DELETE` restringidas a `auth.uid()` en todas las tablas de usuario; las políticas de relaciones validan también la propiedad de la tarea y etiqueta relacionada.
- [ ] Garantizar atomicidad al iniciar una sesión: tomar un bloqueo transaccional por `auth.uid()`, cerrar su sesión abierta e insertar la nueva; añadir índice único parcial `user_id WHERE ended_at IS NULL` como última barrera contra concurrencia.
- [ ] Entregar `supabase/schema.sql` para que el propietario lo ejecute manualmente en el SQL Editor del proyecto remoto de Supabase; no usar `supabase test db`, Supabase CLI ni Docker local.
- [ ] Crear cliente Supabase para navegador y servidor con `@supabase/supabase-js` y `@supabase/ssr`; leer `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_ANON_KEY` desde `.env.local`, que permanece ignorado.
- [ ] Implementar registro, login y logout con correo y contraseña, validación clara en español y persistencia de sesión Auth en SSR.
- [ ] Preparar pruebas de integración con Vitest o Playwright que usen el cliente público y cuentas de prueba separadas del usuario real; validar RLS con dos cuentas y enviar inicios simultáneos de una misma cuenta a la RPC remota. No usar `service_role` para las aserciones RLS ni dejar credenciales de prueba en el repositorio.
- [ ] Registrar al menos cinco resultados aprobados en `docs/PRUEBAS.md` y ejecutar `probar-integralidad` para Acceso y persistencia de sesión.

**Verificación (todos deben aprobar y quedar registrados):**
Ejecutar: `npm run test:e2e -- tests/e2e/auth.spec.ts` y `npm run test:integration`, apuntando al proyecto remoto configurado para pruebas. `npm test` ejecuta solo pruebas unitarias y nunca accede a Supabase.

1. Registro con correo válido crea una cuenta y permite acceder a la aplicación.
2. Login correcto abre una sesión persistente tras recargar; logout invalida la sesión y protege rutas privadas.
3. Credenciales vacías o inválidas muestran errores accionables en español y no crean sesión.
4. El usuario A no puede leer ni alterar tareas, etiquetas, bloques o sesiones del usuario B; comprobar lectura/escritura mediante RLS con dos cuentas de prueba del proyecto remoto.
5. Dos solicitudes remotas concurrentes de inicio para la misma cuenta dejan exactamente una sesión activa y la anterior queda cerrada atómicamente.

**Git / `subir-a-github`:** Ejecutar tras aprobar los cinco casos, registrar el reporte de integralidad de Acceso y auditar `git status`; pedir autorización antes de publicar `feat/timing-mvp` y avanzar la integración por `develop`. No enviar `.env.local`; no promover a `main`.

## Hito 3: Tareas y acceso desde Hoy

**Objetivo verificable:** El usuario mantiene sus tareas, encuentra las prioritarias con filtros y puede iniciar una nueva desde el CTA de «Hoy».

**Archivos:**
- Crear: `src/app/(app)/tareas/page.tsx`, `src/features/tasks/task-form.tsx`, `src/features/tasks/task-list.tsx`, `src/features/tasks/task-filters.tsx`, `src/features/tasks/actions.ts`, `src/features/tasks/validation.ts`.
- Crear: `src/components/task-status.tsx`, `tests/e2e/tasks.spec.ts`, `tests/unit/task-validation.test.ts`.
- Modificar: `src/app/(app)/layout.tsx`, `src/app/(app)/hoy/page.tsx`, `src/components/navigation.tsx`, `docs/PRUEBAS.md`.

**Interfaces:**
- `TaskInput`: título, prioridad (`high | medium | low`), `estimatedMinutes` entero positivo, `dueDate` opcional y lista de etiquetas.
- Las Server Actions de tareas verifican el usuario autenticado y devuelven el registro guardado o un error explícito; las consultas y mutaciones siguen sometidas a RLS.

**Pasos:**
- [ ] Crear pruebas de validación que rechacen título vacío y estimación vacía, fraccionaria, cero o negativa.
- [ ] Implementar CRUD persistente, prioridades Alta/Media/Baja (Media inicial), vencimiento opcional y etiquetas reutilizables, normalizadas por usuario.
- [ ] Implementar vistas separadas de pendientes y completadas; filtrar por prioridad, fecha límite y etiqueta.
- [ ] Ordenar pendientes por prioridad Alta→Media→Baja y, dentro de cada prioridad, fecha límite ascendente; dejar sin fecha al final del nivel.
- [ ] Permitir eliminación definitiva solo sin sesiones registradas; con sesiones, ofrecer archivado que conserve el historial.
- [ ] Añadir en «Hoy» el botón prominente `+ Nueva tarea`, con nombre accesible `Nueva tarea`, y abrir el formulario sin cambiar a «Tareas».
- [ ] Confirmar persistencia al recargar, registrar cinco o más pruebas aprobadas en `docs/PRUEBAS.md` y ejecutar `probar-integralidad` para tareas, incluyendo creación desde «Hoy».

**Verificación (todos deben aprobar y quedar registrados):**
Ejecutar: `npm run test -- --run tests/unit/task-validation.test.ts` y `npm run test:e2e -- tests/e2e/tasks.spec.ts`.

1. Título vacío no se guarda y comunica cómo corregirlo.
2. Estimación vacía, decimal, cero o negativa no se guarda; un entero positivo sí.
3. Crear, editar y completar una tarea conserva sus campos tras recargar.
4. Filtros por prioridad, fecha límite y etiqueta se pueden combinar; orden y posición de tareas sin vencimiento son correctos.
5. Una tarea sin sesiones se elimina; una tarea con sesiones solo se archiva y conserva el historial.
6. El CTA de «Hoy» abre la creación y el formulario se usa en móvil sin desbordamiento horizontal.

**Git / `subir-a-github`:** Ejecutar al pasar todos los casos y la integralidad disponible de tareas, actualizar `docs/PRUEBAS.md` y auditar archivos antes de solicitar permiso para publicar/mergear hacia `develop`. Mantener `main` sin promoción hasta el cierre final.

## Hito 4: Temporizador sincronizado y pantalla Hoy

**Objetivo verificable:** «Hoy» muestra la agenda y la sesión activa de servidor, que sobrevive a recargas, cambios de dispositivo y desconexiones conforme a la especificación.

**Archivos:**
- Crear: `src/app/(app)/hoy/page.tsx`, `src/features/timer/timer-controls.tsx`, `src/features/timer/timer-state.ts`, `src/features/timer/actions.ts`, `src/features/timer/elapsed-time.ts`, `src/features/today/today-agenda.tsx`, `src/features/today/today-summary.tsx`.
- Crear: `tests/e2e/timer.spec.ts`, `tests/unit/timer-date.test.ts`, `tests/integration/timer-concurrency.test.ts`.
- Modificar: `supabase/schema.sql`, `src/components/navigation.tsx`, `docs/PRUEBAS.md`.

**Interfaces:**
- `start_timer_session(p_task_id uuid, p_local_start_date date)`, definida en el Hito 2, es el único inicio y cambia de tarea atómicamente.
- Las acciones `pause_timer_session(p_session_id uuid)` y `complete_task(p_task_id uuid)` validan propietario y estado, guardan las marcas temporales del servidor y no descartan sesiones.

**Pasos:**
- [ ] Crear pruebas de intervalos con reloj controlado: sesión activa, pausas sucesivas, cambio de tarea, completar y cruce de medianoche.
- [ ] Implementar RPC transaccionales y políticas necesarias para iniciar, pausar y completar sin doble conteo ni cambios fuera de línea.
- [ ] Construir «Hoy» con fecha local, agenda ordenada, resumen, completadas distinguibles por marca/estado/texto atenuado y pendientes sin horario ordenadas por prioridad y vencimiento.
- [ ] Mostrar sesión activa con tarea y tiempo derivado de marcas de servidor; si no existe, mostrar acción explícita `Iniciar`. Con sesión, ofrecer acciones separadas `Pausar` y `Completar`.
- [ ] Al iniciar otra tarea, cerrar el tramo activo anterior y comenzar la nueva en la misma transacción. Completar una tarea detiene su sesión, pero conserva todo el tiempo.
- [ ] Detectar desconexión: mostrar aviso y tiempo transcurrido, bloquear inicio/pausa/completar hasta reconectar y al sincronizar guardar el intervalo desde el último cambio confirmado; no encolar acciones offline.
- [ ] Verificar recarga y dos clientes simultáneos; registrar los resultados en `docs/PRUEBAS.md` y ejecutar `probar-integralidad` para Hoy y temporizador.

**Verificación (todos deben aprobar y quedar registrados):**
Ejecutar: `npm run test -- --run tests/unit/timer-date.test.ts tests/integration/timer-concurrency.test.ts` y `npm run test:e2e -- tests/e2e/timer.spec.ts`, apuntando las pruebas de integración al proyecto remoto configurado para pruebas.

1. Iniciar, pausar y reanudar suma solo tramos activos; refrescar no reinicia ni duplica el tiempo.
2. Iniciar otra tarea cierra la sesión anterior una sola vez y deja una única sesión activa incluso desde dos clientes.
3. Completar la tarea detiene el temporizador y conserva sus sesiones; el tiempo continúa más allá de la estimación.
4. Una sesión que cruza medianoche se agrupa completamente por su fecha local de inicio.
5. Sin conexión se muestra aviso y se bloquean cambios; al reconectar, una pausa guarda el intervalo desde la última marca del servidor.
6. «Hoy» mantiene tareas sin horario, marca completadas con texto/icono y muestra controles correctos en escritorio y celular.

**Git / `subir-a-github`:** Tras aprobar las seis pruebas, registrar la integralidad del flujo disponible y confirmar en `git status` que no hay credenciales, usar `subir-a-github` para solicitar autorización para publicar e integrar por `develop`; no promover todavía a `main`.

## Hito 5: Agenda semanal y eventos

**Objetivo verificable:** «Calendario» muestra la semana de lunes a domingo con bloques de tarea y eventos independientes persistentes.

**Archivos:**
- Crear: `src/app/(app)/calendario/page.tsx`, `src/features/calendar/week-agenda.tsx`, `src/features/calendar/calendar-block-form.tsx`, `src/features/calendar/overlap-warning.tsx`, `src/features/calendar/actions.ts`, `src/features/calendar/validation.ts`.
- Crear: `tests/e2e/calendar.spec.ts`, `tests/unit/calendar-validation.test.ts`.
- Modificar: `src/components/navigation.tsx`, `docs/PRUEBAS.md`.

**Interfaces:**
- `CalendarBlockInput`: tipo `task | event`, título, `startsAtLocal`, `endsAtLocal` y `taskId` opcional; bloques de tarea requieren tarea asociada y eventos independientes no la requieren.

**Pasos:**
- [ ] Crear pruebas de intervalos locales, navegación semanal, solapamiento y validación de inicio/fin antes de implementar la UI.
- [ ] Implementar agenda vertical Lun–Dom, navegación anterior/siguiente y listado de bloques ordenado por horario.
- [ ] Permitir crear, editar y eliminar bloques puntuales de tareas y eventos independientes; validar que la hora final sea posterior a la inicial.
- [ ] Mostrar tareas con tratamiento menta y eventos con turquesa; incluir tipo y horario como texto, sin depender solo del color.
- [ ] Detectar y advertir solapamientos, pero permitir guardar; persistir cambios en Supabase y recargar la agenda desde el servidor.
- [ ] Registrar cinco o más resultados en `docs/PRUEBAS.md` y ejecutar `probar-integralidad` sobre la planificación y el calendario.

**Verificación (todos deben aprobar y quedar registrados):**
Ejecutar: `npm run test -- --run tests/unit/calendar-validation.test.ts` y `npm run test:e2e -- tests/e2e/calendar.spec.ts`.

1. La semana comienza lunes, termina domingo y los controles anterior/siguiente cambian el rango correcto.
2. Un bloque de tarea queda vinculado a una tarea existente y sobrevive a la recarga.
3. Un evento independiente se guarda sin `task_id` y aparece ordenado en la semana.
4. Un solapamiento muestra aviso claro, pero se puede guardar; los bloques mantienen el horario introducido.
5. Inicio igual/posterior al fin se rechaza con mensaje correctivo; el formulario móvil no desborda.

**Git / `subir-a-github`:** Ejecutar tras cinco casos aprobados, reporte de integralidad y auditoría de `git status`; solicitar autorización para publicar/integrar el avance en `develop`. No promover a `main`.

## Hito 6: Analíticas y exportación CSV

**Objetivo verificable:** El usuario compara tiempo planificado y real por día/semana y descarga las tareas que corresponden a un rango local inclusivo.

**Archivos:**
- Crear: `src/app/(app)/analiticas/page.tsx`, `src/features/analytics/period-selector.tsx`, `src/features/analytics/analytics-summary.tsx`, `src/features/analytics/queries.ts`, `src/features/export/csv-form.tsx`, `src/features/export/csv.ts`, `src/features/export/actions.ts`.
- Crear: `tests/e2e/analytics-export.spec.ts`, `tests/unit/analytics.test.ts`, `tests/unit/csv.test.ts`.
- Modificar: `src/components/navigation.tsx`, `docs/PRUEBAS.md`.

**Interfaces:**
- `getAnalytics(period: { kind: "day" | "week"; date: string })` devuelve totales planificados/registrados y resultados por tarea.
- `exportTasksCsv(range: { from: string; to: string })` valida fechas locales inclusivas y devuelve CSV con título, prioridad, etiquetas, fecha límite, estado, estimación total, minutos planificados y minutos reales del rango.

**Pasos:**
- [ ] Escribir pruebas para periodos día/semana, semanas lunes–domingo, bloques solapados, sesiones que cruzan medianoche y cálculo de CSV antes de implementar consultas.
- [ ] Sumar minutos planificados por cada bloque de tarea, incluidos bloques solapados; excluir eventos independientes de los totales de trabajo.
- [ ] Agrupar cada sesión real íntegramente por su `local_start_date`; separar tareas completadas (estimación total vs. real total) de pendientes (avance real).
- [ ] Implementar visualización sencilla de totales día/semana y exportación CSV con fechas inicial/final inclusivas y accesos rápidos últimos 7/30 días contando hoy.
- [ ] Incluir tareas con vencimiento, bloque o sesión en el rango; incluir archivadas que cumplan criterios; exportar minutos de planificación/real del rango y estimación total; excluir eliminadas.
- [ ] Rechazar fecha inicial posterior a fecha final y mostrar estado vacío cuando no existan filas; verificar contenido y delimitación del CSV generado.
- [ ] Registrar cinco o más resultados en `docs/PRUEBAS.md` y ejecutar `probar-integralidad` incluyendo exportación.

**Verificación (todos deben aprobar y quedar registrados):**
Ejecutar: `npm run test -- --run tests/unit/analytics.test.ts tests/unit/csv.test.ts` y `npm run test:e2e -- tests/e2e/analytics-export.spec.ts`.

1. Los totales de día y semana usan fechas locales y semanas Lun–Dom; cada bloque de tarea suma por separado y los eventos no suman.
2. Una sesión que cruza medianoche se asigna completa a la fecha local en que comenzó, sin duplicados.
3. Completadas muestran estimación total vs. real total; pendientes muestran avance separado y no afectan precisión de completadas.
4. CSV de 7/30 días incluye hoy y extremos; fecha inicial posterior a la final se rechaza; rango vacío comunica que no hay registros.
5. El CSV incluye columnas requeridas y tareas archivadas elegibles; prueba explícita de límite final inclusivo y sin duplicar sesiones que cruzan medianoche.
6. Descargar/abrir el CSV conserva texto español, comillas y caracteres con acento de títulos y etiquetas.

**Git / `subir-a-github`:** Ejecutar después de que pasen las seis pruebas, quede registrado el flujo de analíticas/exportación y la auditoría de secretos esté limpia; pedir permiso para publicar e integrar en `develop`. No promover a `main`.

## Hito 7: Verificación integral, seguridad y preparación Vercel

**Objetivo verificable:** Todo el MVP pasa el flujo integrado, pruebas responsive y revisión de aislamiento; el proyecto compila y queda preparado para un despliegue Preview, sin desplegarlo.

**Archivos:**
- Modificar según hallazgos: `src/app/`, `src/features/`, `src/components/`, `src/lib/supabase/`, `supabase/schema.sql`, `tests/`, `.gitignore`, `.env.example`, `docs/PRUEBAS.md`.
- Crear o modificar solo si el proceso real lo requiere: `vercel.json` y documentación de configuración no secreta; no guardar `.vercel` con secretos ni valores privados en el repositorio.
- Mantener `.env.local` local e ignorado.

**Pasos:**
- [ ] Ejecutar el flujo completo con `probar-integralidad` en navegador: Acceso, crear tarea válida e inválida, planificarla, usar temporizador, recargar, exportar y revisar todos los controles interactivos.
- [ ] Recorrer escritorio y celular menor a 768 px; comprobar consola sin errores, textos en español, foco/estados accesibles y ausencia de scroll horizontal.
- [ ] Repetir pruebas RLS entre dos cuentas y la carrera de inicios concurrentes; revisar políticas para cada tabla y que ninguna mutación dependa solo de ocultar controles en cliente.
- [ ] Ejecutar `npm run lint`, `npm run test`, `npm run test:e2e`, pruebas de Supabase y `npm run build`; corregir fallos antes de marcar casos como aprobados.
- [ ] Completar `docs/PRUEBAS.md` con evidencia/resultados, al menos cinco casos por hito, estado de cada etapa integral, errores encontrados y correcciones; no marcar como pasada una prueba no ejecutada.
- [ ] Preparar configuración de Preview: revisar variables necesarias en Vercel por nombre, build y branch preview, sin escribir sus valores en archivos, logs o commits. Seguir `deploy-to-vercel` solo para preparar la configuración; no publicar sin solicitud explícita.
- [ ] Revisar `git status`, confirmar ausencia de `.env.local`, tokens, builds y archivos sensibles; dejar commits claros en `feat/timing-mvp`.

**Verificación final (todos deben aprobar y quedar registrados):**
1. Flujo completo de alta/login, tarea, calendario, sesión, recarga y CSV se completa en escritorio; no hay errores de consola.
2. El mismo recorrido funciona en viewport móvil de 390 px y 767 px sin desplazamiento horizontal ni controles tapados.
3. RLS bloquea lecturas y escrituras cruzadas entre cuentas, y las pruebas concurrentes dejan máximo una sesión activa.
4. `npm run lint`, `npm run test`, `npm run test:e2e`, pruebas de integración contra el proyecto remoto y `npm run build` terminan con código cero.
5. El reporte `docs/PRUEBAS.md` contiene al menos cinco casos aprobados por hito, resultados reales de integralidad y ningún fallo pendiente oculto.
6. La configuración de Preview está lista, no hay secretos en el repositorio y no se realizó despliegue.

**Git / `subir-a-github`:** Al pasar toda la verificación, ejecutar `subir-a-github` para auditar y proponer la integración `feat/timing-mvp` → `develop`. Pedir autorización explícita antes de cada push/merge. Solo después de validar `develop`, solicitar aprobación separada para promocionar `develop` → `main`; nunca fusionar `feat/*` directamente a `main`. Cualquier despliegue Vercel requiere además solicitud explícita y será Preview, no producción.

## Dependencias y orden

Los hitos se ejecutan en orden: Hito 1 prepara la app; Hito 2 fija auth y contratos de datos; Hito 3 crea la entidad tarea que consumen Hoy, calendario y analíticas; Hito 4 implementa sesiones antes de presentar datos reales; Hito 5 produce bloques usados por analíticas; Hito 6 consume bloques/sesiones y exporta; Hito 7 valida y prepara la entrega. No implementar capacidades fuera del alcance MVP establecido en `SPEC.md`.
