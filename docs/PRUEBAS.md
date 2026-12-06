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
