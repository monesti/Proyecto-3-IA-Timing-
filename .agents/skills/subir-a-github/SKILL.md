---
name: subir-a-github
description: Usar únicamente después de aprobar las pruebas de funcionalidad y ejecutar probar-integralidad (si hubo cambios de código), o al cerrar una etapa de diseño/documentación sin código, para subir cambios con flujo feat -> develop -> main de forma segura.
---

# Subida Segura a GitHub con Flujo de Ramas — Timing

## Cuándo usar esta skill
- **Si hubo cambios de código:** Solo se puede activar **después** de implementar la feature, pasar sus 5 pruebas de funcionalidad y aprobar la skill `probar-integralidad`. Prohibido usarla si hay pruebas fallando o sin ejecutar.
- **Si solo hubo cambios de diseño o documentación** (ej. `SPEC.md`, `AGENTS.md`, diagramas, wireframes o `docs/`): Se puede activar directamente al terminar la etapa, sin requerir pruebas de código.

## Procedimiento

### 1. Verificar compuerta de calidad (obligatorio)
- Revisar `git status` para identificar si se modificaron archivos de código (`src/`, `app/`, `components/`, `package.json`, etc.).
- Si hay cambios de código, comprobar en `docs/PRUEBAS.md` que las pruebas de la feature y la verificación de `probar-integralidad` figuren como **aprobadas**. Si faltan pruebas o hay errores pendientes, **detener el proceso** y ejecutar `probar-integralidad` primero.

### 2. Preparar la rama de trabajo (feature / sprint / docs)
- Ejecutar `git branch` para revisar la rama actual.
- Si se está en `main` o `develop` y la rama de la feature/sprint no existe, crearla con un nombre descriptivo (ej. `feat/temporizador`, `feat/sprint-1`, `docs/diseno`) antes de hacer commit.
- Asegurarse de que la rama `develop` exista (si aún no existe en el repositorio, crearla desde `main`).

### 3. Auditoría de seguridad y commit en la rama de trabajo
- Revisar cada archivo en `git status`: confirmar que **no** haya archivos `.env`, `.env.local`, claves, tokens ni carpetas generadas (`node_modules/`, `.next/`). Si aparece algo sensible, agregarlo a `.gitignore` y detener el flujo.
- Hacer `git add` solo sobre los archivos validados y crear un commit claro en español con prefijo (`feat:`, `fix:`, `docs:`, `chore:`).
- Pedir confirmación al usuario para subir la rama de trabajo a `origin` (`git push -u origin <rama>`).

### 4. Integración y verificación en `develop`
- Cambiar a `develop` (`git checkout develop`), actualizar con `git pull origin develop` (si existe en remoto) y hacer merge de la rama de trabajo (`git merge <rama>`).
- Si hubo cambios de código, verificar que la integración no rompió nada (ejecutar `npm run build` o comprobar que la app compila y levanta sin errores). Si algo falla, detenerse y corregir antes de continuar.
- Subir `develop` a `origin` (`git push -u origin develop`).

### 5. Promoción a `main` (solo desde `develop`)
- **Regla estricta:** Nunca hacer merge directo de una rama `feat/*` a `main`; `main` solo recibe cambios desde `develop`.
- Preguntar explícitamente al usuario si desea promover esta versión estable de `develop` a `main`.
- Solo tras aprobación explícita: cambiar a `main`, ejecutar `git merge develop`, verificar que no existan conflictos y subir con `git push origin main`.

## Resultado esperado
Cambios respaldados en `https://github.com/monesti/Proyecto-3-IA-Timing-/` respetando el flujo `rama-trabajo` -> `develop` -> `main`, con cero credenciales expuestas, pruebas de integralidad verificadas antes de subir y `main` siempre libre de errores.