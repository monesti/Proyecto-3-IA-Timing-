# AGENTS.md — Timing

Timing es una aplicación web responsive para organizar el tiempo. Cuenta con temporizadores, calendarios y analíticas para ayudar al usuario a definir prioridades y medir su cumplimiento.

## Instrucciones generales
- **Uso de skills:** Antes de diseñar pantallas, escribir planes o desplegar, el agente debe consultar y seguir las skills disponibles en `.agents/skills/`.
- **Stack técnico:** Todo el código de la aplicación debe construirse con Next.js (App Router), React, TypeScript, Tailwind CSS y componentes de `shadcn/ui`.

## Reglas de producto y diseño
- **Versión para celulares:** Cada vista y componente nuevo debe adaptarse a pantallas menores a `768px` en una sola columna y sin desplazamiento horizontal.
- **Idioma de interfaz:** Todos los textos visibles para el usuario (botones, etiquetas, mensajes de error y estados vacíos) deben escribirse en español claro y nombrar la acción concreta (por ejemplo, "Iniciar temporizador" en lugar de "Enviar").
- **Temporizadores:** El sistema debe permitir como máximo un temporizador activo a la vez; al iniciar una nueva tarea, debe pausar automáticamente cualquier otra que esté corriendo.
- **Validación de tareas y calendario:** El formulario de tareas debe impedir guardar registros sin título o con duración estimada menor o igual a `0` minutos, mostrando un mensaje claro de corrección.
- **Persistencia de datos:** Todo cambio en tareas, tiempos registrados o eventos del calendario debe guardarse de forma persistente y mantenerse visible tras recargar el navegador.

## Testing y verificación
- **Pruebas por funcionalidad:** Cada funcionalidad nueva debe verificarse con al menos 5 casos de prueba (incluyendo casos borde como campos vacíos o recarga de página); los 5 casos deben aprobarse y registrarse en `docs/PRUEBAS.md` antes de finalizar la tarea.

## Flujo de Git (ramas, pull y push)
- **Ramas por versión o funcionalidad:** Antes de iniciar una nueva versión o funcionalidad, el agente debe ejecutar `git pull` sobre `main` y crear una rama nueva con nombre descriptivo (por ejemplo, `feat/temporizador`, `feat/calendario` o `fix/analiticas`).
- **Commits y push controlados:** Al terminar los cambios y pasar las pruebas, el agente debe ejecutar `git status` para confirmar que no hay archivos sensibles incluidos, hacer commits claros en la rama activa y pedir confirmación explícita al usuario antes de ejecutar `git push` o fusionar (`merge`) en `main`.

## Seguridad y gobernanza
- **Cero credenciales en el repositorio:** Nunca escribir claves de API, contraseñas, tokens ni archivos `.env` en el código fuente, en el chat ni en commits; todas las variables privadas deben leerse desde `.env.local` (ignorado en `.gitignore`) y documentarse solo por su nombre en `.env.example`.
- **Despliegue en Vercel:** El agente solo puede publicar en Vercel como enlace `Preview` cuando el usuario lo solicite explícitamente; nunca desplegar directo a producción sin aprobación previa.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
