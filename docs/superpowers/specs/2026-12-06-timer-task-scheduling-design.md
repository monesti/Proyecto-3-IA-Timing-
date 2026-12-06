# Diseño: reanudación del temporizador y horario al crear tareas

## Intención

Evitar que una pausa haga parecer perdido el tiempo acumulado y permitir que la
usuaria cree y planifique una tarea desde Hoy o desde el formulario actual.

## Alcance

- Sumar los segundos de las sesiones cerradas de la tarea activa al tiempo de
  su sesión activa. El servidor proporciona el acumulado; toda instancia visible
  de la barra activa (Hoy y cualquier otra pantalla que la use) consume el mismo
  total, y el contador sigue usando las marcas del servidor para actualizar el
  tramo actual.
- Añadir `+ Nueva tarea` al encabezado superior derecho de Hoy y conservar el
  botón inferior existente.
- En la creación de tareas, aceptar un inicio local opcional. Al guardar, crear
  un bloque de tipo tarea asociado al ID recién creado, con fin igual al inicio
  más la estimación. Los solapamientos siguen la regla existente del calendario:
  se permiten y se informan.
- Si falla el bloque automático, deshacer la tarea recién creada y mostrar un
  error claro.

## Enfoques considerados

- **Elegido: cálculo y escritura en servidor, reutilizando la acción existente
  del calendario.** El cliente recibe solo el acumulado necesario, no las
  sesiones. La compensación elimina la tarea si no puede guardarse el bloque.
- **Alternativa descartada: cálculo y escritura desde el navegador.** Duplica
  lógica y puede dejar una tarea creada sin su bloque.
- **Alternativa descartada: RPC transaccional.** Sería atómica, pero requiere
  cambiar el esquema y no cumple la restricción de no tocarlo.

## Restricciones y exclusiones

No modificar `supabase/schema.sql`, políticas RLS ni la lógica de métricas de
Analíticas. Si Analíticas (u otra pantalla) muestra la barra activa, deberá
mostrar el mismo tiempo acumulado sin alterar sus métricas. No quitar el CTA
inferior. El campo de inicio estará vacío por defecto; si no se completa, no se
creará ningún bloque. Se usarán las acciones, validaciones y formato local de
`calendar_blocks` ya existentes.

## Verificación prevista

Añadir pruebas enfocadas para tiempo acumulado tras pausar/reanudar, creación de
bloque asociado y su duración, ausencia de bloque sin inicio y acceso al
formulario desde ambos CTA. Ejecutar además `npm run lint` y `npm run build`.
