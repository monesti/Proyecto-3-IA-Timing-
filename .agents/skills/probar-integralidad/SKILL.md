---
name: probar-integralidad
description: Usar después de probar una nueva feature y antes de subir cambios a GitHub, para simular un flujo completo de usuario en Timing y generar un reporte de errores y mejoras.
---

# Prueba de Integralidad — Timing

## Cuándo usar esta skill
Activar esta skill después de haber testeado una funcionalidad nueva y siempre antes de hacer `git push` a GitHub o desplegar en Vercel.

## Procedimiento
1. **Abrir la aplicación:** Levantar la app en el navegador (en vista de computador y luego en vista móvil menor a `768px`).
2. **Simular el flujo completo de usuario paso a paso:**
   - **Acceso:** Registrarse o iniciar sesión (si la funcionalidad está habilitada en esta versión).
   - **Creación de tarea:** Crear una nueva tarea, asignarle un título y un tiempo estimado válido (y verificar que bloquee campos vacíos o tiempo `0`).
   - **Planificación:** Definir un horario para la tarea dentro del calendario y visualizar el calendario completo.
   - **Ejecución:** Utilizar el temporizador con la tarea creada, pausarlo/completarlo y verificar que los datos se guarden al recargar la página.
   - **Exportación y extras:** Probar la exportación de datos y cualquier otro elemento interactivo visible en pantalla.
3. **Revisar errores y usabilidad:** Inspeccionar la consola del navegador en busca de errores, revisar que los textos estén en español claro y comprobar que no haya desplazamiento horizontal en celular.

## Resultado esperado
Un reporte detallado (guardado o actualizado en `docs/PRUEBAS.md`) con:
- El estado (`Pasó` / `Falló`) de cada paso del flujo simulado.
- La lista de errores técnicos o problemas de usabilidad encontrados.
- Sugerencias concretas para solucionar cada problema antes de subir los cambios a GitHub.