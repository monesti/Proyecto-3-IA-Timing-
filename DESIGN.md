# Diseño visual de Timing

## Dirección

Timing organiza jornadas de estudio y trabajo mediante agenda, tareas y tiempo
medido. La interfaz mantiene una base clara para uso prolongado y reserva los
colores más vivos del moodboard para indicar acciones, bloques y estados. No usa
degradados ni color como único indicador.

La paleta se tomó de [moodboard-2.jpg](docs/moodboard-2.jpg), aprobado por el
Focus Group. La versión oscura del esmeralda se añade para que las acciones con
texto blanco cumplan contraste legible.

## Paleta oficial

### Colores de marca

| Nombre | Hexadecimal | Uso |
| --- | --- | --- |
| Verde esmeralda | `#00B485` | Acento de marca, indicadores y detalles; no usar con texto blanco pequeño. |
| Verde acción | `#007A5E` | Botón primario y controles que llevan texto blanco. Contraste 5.32:1 sobre blanco. |
| Verde menta | `#ACEAD5` | Fondo suave de tareas y bloques completados, siempre acompañado de etiqueta e icono. |
| Turquesa | `#34E2D7` | Categorías y bloques de calendario; combinar con texto azul petróleo. |
| Ámbar | `#ECB03E` | Vencimientos próximos y avisos que requieren atención, con texto oscuro. |
| Amarillo suave | `#FEF4A3` | Resaltado secundario y notas; no representa por sí solo un estado. |

### Neutros

| Nombre | Hexadecimal | Uso |
| --- | --- | --- |
| Fondo menta claro | `#EBFBF4` | Fondo general de página. |
| Superficie | `#FFFFFF` | Formularios, paneles y tarjetas de contenido. |
| Tinta azul petróleo | `#153F49` | Texto principal, títulos e iconos. |
| Texto secundario | `#587077` | Descripciones y metadatos no prioritarios. |
| Borde | `#D8E9E2` | Separadores, campos y límites de superficies. |

Los valores de los cinco acentos corresponden a muestras del moodboard. El verde
acción es una variante de contraste: el esmeralda de marca sobre blanco no
alcanza contraste suficiente para texto blanco de botón. El texto y los iconos
deben mantener contraste legible sobre cada superficie.

## Tipografía

- **Familia:** `Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
- **Carga:** preferir la fuente disponible en el sistema y no depender de una
  fuente remota.
- **Jerarquía:** títulos de pantalla 28–32 px, encabezados de sección 20 px,
  texto principal 16 px y etiquetas o metadatos 14 px.
- **Temporizador y métricas:** números tabulares (`font-variant-numeric: tabular-nums`)
  para que el ancho no cambie al avanzar el contador.
- **Legibilidad:** interlineado de 1.5 para texto principal; títulos y controles
  alineados a la izquierda salvo el CTA principal de «Hoy».

## Espaciado y composición

Usar una escala basada en múltiplos de 4 px, priorizando la cuadrícula de 8 px:

| Token | Valor | Uso habitual |
| --- | --- | --- |
| `xs` | 4 px | Separación entre icono y texto compacto. |
| `sm` | 8 px | Separación entre elementos relacionados. |
| `md` | 16 px | Relleno de controles y separación entre filas. |
| `lg` | 24 px | Relleno interno de paneles y distancia entre grupos. |
| `xl` | 32 px | Separación entre secciones. |
| `2xl` | 48 px | Márgenes amplios en escritorio. |

- **Escritorio:** navegación lateral; agenda y resumen en el área principal;
  sesión del temporizador visible en la parte superior. «Hoy» muestra el botón
  `+ Nueva tarea` en la esquina superior derecha y conserva el CTA inferior.
- **Celular, menos de 768 px:** una sola columna, sin desplazamiento horizontal
  y navegación inferior. «Hoy» muestra el botón `+ Nueva tarea` en el
  encabezado y conserva el botón inferior a ancho disponible sobre la
  navegación; reservar espacio en el contenido para que no tape la agenda.
- Usar 16 px de margen lateral en celular y 24–32 px entre áreas principales en
  escritorio.

## Bordes y superficies

- Bordes de 1 px en `#D8E9E2`; usar divisores para ordenar la agenda sin
  encajonar cada elemento.
- Radio de 8 px en campos y botones, 12 px en paneles y 999 px en etiquetas
  pequeñas.
- Tarjetas blancas sobre el fondo menta claro. Evitar sombras decorativas y
  reservar elevación sutil para capas que realmente flotan.
- Mantener estados de foco visibles con un anillo de 2 px en verde acción y
  separación de 2 px del control.

## Botones y acciones

### Acción principal: `+ Nueva tarea`

- Mostrar el ícono `+` junto al texto exacto `Nueva tarea`; el nombre accesible
  completo es `Nueva tarea`.
- Usar fondo verde acción `#007A5E`, texto e ícono blancos, peso semibold,
  radio de 8 px y altura mínima de 52 px.
- En «Hoy», ubicar una instancia en la esquina superior derecha del encabezado
  y conservar la instancia inferior centrada en escritorio. En celular, la
  instancia del encabezado permanece visible y la inferior ocupa el ancho
  disponible sobre la navegación, sin cubrir el contenido.
- Mantenerlo claramente visible desde «Hoy» para crear una tarea sin cambiar a
  «Tareas».
- Al pasar el puntero, usar `#006B52`; al enfocar con teclado, mostrar el anillo
  de foco. No comunicar disponibilidad solo mediante color.

### Temporizador

- Cuando no hay sesión activa, mostrar el ícono de reproducción acompañado de
  la etiqueta `Iniciar`.
- Durante una sesión activa, mostrar `Pausar` y `Completar` como acciones
  separadas y nombradas. Conservar la misma acción y etiqueta entre vistas.
- Mantener los controles con altura mínima de 44 px y un área táctil suficiente
  en celular.

### Variantes

- **Secundario:** fondo blanco, texto azul petróleo y borde de 1 px; para
  acciones de menor prioridad como filtros o navegación contextual.
- **Terciario:** texto e icono azul petróleo sobre fondo transparente; para
  acciones auxiliares no destructivas.
- **Deshabilitado:** superficie `#E6EEEA`, texto `#587077` y explicación visible
  cuando la acción no esté disponible.

## Estados en agenda y tareas

- **Pendiente:** título normal y etiquetas de prioridad o tiempo junto al nombre
  de la actividad.
- **Completada:** marca de verificación, etiqueta `Completada` y texto atenuado;
  se puede añadir tachado ligero al título. La diferencia no depende solo del
  verde menta.
- **Vencimiento próximo:** acento ámbar y texto que indique el vencimiento.
- **Bloque de calendario:** menta para tareas y turquesa para eventos; incluir
  siempre el tipo y el horario como texto.

## Criterios de interfaz

- Toda la interfaz visible usa español claro y etiquetas que nombran la acción.
- Los colores refuerzan la jerarquía; iconos y texto comunican el estado sin
  depender del color.
- Priorizar foco visible, controles cómodos al tacto y contraste legible.
- El modo oscuro y la selección personalizada de paleta o tipografía quedan
  fuera del MVP; ver la [Sección 8 de SPEC.md](SPEC.md).
