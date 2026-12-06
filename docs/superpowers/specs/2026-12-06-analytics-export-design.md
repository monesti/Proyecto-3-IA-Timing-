# Diseño: Analíticas y exportación CSV

## Intención

Completar el MVP con una vista que compare planificación y tiempo registrado
para un día o semana, y permita exportar tareas por fechas locales inclusivas.
Los resultados deben respetar las reglas de atribución temporal de Timing y
mantener separados el avance de tareas pendientes y la comparación histórica
de tareas completadas.

## Objetivos y límites

- Implementar `/analiticas` con selector Día/Semana, semana de lunes a domingo,
  totales legibles y visualizaciones simples con tarjetas y barras Tailwind.
- Sumar la duración completa de cada bloque de tarea por su fecha local de
  inicio; contar también bloques solapados y excluir eventos independientes.
- Atribuir cada sesión completa a `local_start_date`, sin dividirla al cruzar
  medianoche. Para una sesión activa, medir hasta la hora actual del servidor.
- Comparar todas las tareas completadas: estimación total frente al tiempo real
  histórico total. La comparación es independiente del selector, porque el
  modelo actual no conserva una fecha fiable de finalización. Las tareas
  pendientes mostrarán aparte el tiempo real acumulado y su estimación; nunca
  entran en la comparación de completadas.
- Exportar una fila por tarea elegible, incluidas las archivadas, con minutos
  planificados y reales limitados al rango local inclusivo.
- No modificar el esquema, instalar librerías de gráficos ni implementar
  análisis predictivos, filtros adicionales o exportaciones distintas de CSV.

## Enfoques considerados

1. **Consultas de servidor y agregadores TypeScript puros — elegido.** Las
   consultas Supabase bajo la sesión autenticada cargan tareas, etiquetas,
   bloques y sesiones del usuario; funciones puras agregan los datos y generan
   CSV. Esto evita cambios SQL y hace comprobables las reglas con Vitest.
2. **RPC/vistas SQL.** Reduce los datos transferidos, pero traslada reglas
   difíciles de revisar a SQL y requiere cambios de esquema/permisos que no
   hacen falta para este hito.
3. **Consultar y agregar directamente en el cliente.** Simplifica el servidor,
   pero expone más datos y dispersa reglas temporales en la interfaz.

## Decisiones de comportamiento

- Los rangos Día/Semana y CSV usan fechas civiles `YYYY-MM-DD`; no se
  convierten a UTC para decidir límites.
- El período analítico incluye ambos extremos. Para la semana, el día elegido
  determina su lunes; los siete días desde lunes hasta domingo forman el rango.
- Cada bloque planificado aporta su duración completa al rango si la fecha
  local de inicio está dentro de él. Si varios bloques se solapan, se suman
  individualmente. Los eventos no aportan minutos planificados.
- Cada sesión aporta su duración activa completa al rango si su
  `local_start_date` está dentro de él; no se duplica ni se reparte por fecha.
- Los accesos rápidos CSV calculan hoy y los 6 o 29 días anteriores en hora
  local, respectivamente.
- Un CSV sin filas no inicia descarga y muestra un estado vacío. Un rango
  inválido conserva los valores del formulario y comunica qué corregir.
- Una tarea es elegible si su fecha límite, la fecha local de inicio de al
  menos un bloque de tarea o `local_start_date` de al menos una sesión cae
  dentro del rango; basta una coincidencia. Las tareas archivadas se incluyen
  bajo la misma regla. Las eliminadas ya no están en la tabla y no se exportan.
- Los minutos se suman en segundos y se redondean al minuto más cercano al
  presentar métricas o exportar.
- El CSV tendrá, en este orden, las columnas «Título», «Prioridad»,
  «Etiquetas», «Fecha límite», «Estado», «Estimación total (min)»,
  «Minutos planificados en el rango» y «Minutos reales en el rango». La
  prioridad/estado serán legibles en español, etiquetas unidas por `; ` y
  campos escapados conforme al formato CSV. La descarga se emitirá como UTF-8
  con BOM para compatibilidad con hojas de cálculo.

## Arquitectura e interfaces

- `src/features/analytics/analytics.ts`: tipos y funciones puras de validación
  de período, rangos locales y agregación por día/semana y tarea.
- `src/features/analytics/queries.ts`: lecturas autenticadas de tareas
  (incluidas archivadas), relaciones de etiquetas, bloques y sesiones;
  devolverá datos con errores explícitos.
- `src/features/analytics/period-selector.tsx`: selector Día/Semana y carga de
  resultados para la fecha local elegida.
- `src/features/analytics/analytics-summary.tsx`: tarjetas de totales,
  comparación de completadas y avance de pendientes.
- `src/features/export/csv.ts`: validación del rango, selección de tareas
  elegibles, agregación limitada al rango y serialización CSV pura.
- `src/features/export/actions.ts`: valida entrada de exportación, obtiene
  datos autenticados y devuelve CSV, nombre de archivo y cantidad de filas.
- `src/features/export/csv-form.tsx`: controles de fechas, accesos rápidos,
  validación, descarga UTF-8 y estado vacío.
- `src/app/(app)/analiticas/page.tsx`: carga inicial, composición de métricas y
  exportación.
- `src/components/navigation.tsx`: habilitar el enlace «Analíticas».
- `tests/unit/analytics.test.ts`, `tests/unit/csv.test.ts` y
  `tests/e2e/analytics-export.spec.ts`: reglas temporales, CSV y flujo visible.
- `docs/PRUEBAS.md`: registro del alcance y resultados solicitados.

## Casos que debe cubrir la verificación

- Día, semana lunes-domingo, saltos de mes/año y fecha local inválida.
- Bloques de tarea solapados sumados individualmente; eventos excluidos.
- Sesión activa y sesión que cruza medianoche atribuidas una sola vez a su
  fecha local inicial.
- Completadas comparadas con totales históricos; avance de pendientes separado.
- Inclusión CSV por vencimiento, inicio de bloque o inicio local de sesión;
  extremos inclusivos, archivadas elegibles, rango vacío e inicio posterior al
  fin.
- Escape de comas, comillas, saltos de línea y caracteres españoles.
- Playwright con carga/recarga, accesos rápidos, rango inválido y responsive
  sin desplazamiento horizontal.

## Restricciones de implementación

Seguir el stack y los componentes existentes (Next.js App Router, React,
TypeScript, Tailwind y shadcn/ui), los textos en español y el layout móvil de
una columna bajo 768 px. No tocar las modificaciones locales preexistentes ni
crear commits o hacer push. Ejecutar solo las dos pruebas unitarias nombradas,
el spec Playwright del Hito 6 y `npm run build`.
