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
