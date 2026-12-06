# Evidencia de Uso de IA — Proyecto Timing

## 1. Piezas obligatorias generadas con IA (sección 1.1 del enunciado)

| Pieza | Archivo(s) generado(s) | Herramienta / Modelo | Prompt / Referencia | Respaldo visual |
| :--- | :--- | :--- | :--- | :--- |
| **Moodboard** | `docs/moodboard-2.jpg` | *[Gemini]* | *"Genera un moodboard de diseño UI minimalista para Timing..."* | [Prompt moodboard](<capturas/prompt-moodboard.png>) · [Moodboard](<capturas/moodboard.png>) |
| **Wireframes** | `docs/wireframes/hoy.html`, `tareas.html`, `calendario.html`, `analiticas.html` | GitHub Copilot (Modo Agente, skill `wireframe`) | *"Lee SPEC.md y usa la skill wireframe para generar los bocetos de las pantallas principales..."* | [Uso skill wireframe](<capturas/skill-wireframe.png>) |
| **Diagramas (flujo y datos)** | `docs/flujo.mmd`, `docs/datos.mmd` | GitHub Copilot (Modo Agente, skill `show-me`) | *"Lee SPEC.md y usa la skill show-me para crear docs/flujo.mmd y docs/datos.mmd..."* | [Uso skill show-me](<capturas/skill show-me.png>) |

## 2. Evidencia adicional del proceso de diseño y desarrollo con agentes

| Etapa / Artefacto | Herramienta / Skill | Respaldo visual |
| :--- | :--- | :--- |
| **Especificación (`SPEC.md`)** | GitHub Copilot (Modo Agente, skill `brainstorming`) | [Uso skill brainstorming](<capturas/skill brainstorming.png>) |
| **Ajustes a `SPEC.md` post focus group** | GitHub Copilot (Modo Agente) | [Prompt cambios SPEC](<capturas/prompt-cambios-spec-post-focus-group.png>) |
| **Plan de implementación (`PLAN.md`)** | GitHub Copilot (Modo Agente, skill `writing-plans`) | [Uso skill writing-plans](<capturas/skill writing-plans.png>) |
| **Base de datos (`supabase/schema.sql`)** | GitHub Copilot (Modo Agente) | [Prompt BD](<capturas/prompt DB.png>) |
| **Publicación en GitHub** | GitHub Copilot (Modo Agente, skill `subir-a-github`) | [Uso skill subir-a-github](<capturas/skill subir-a-github.png>) |
| **Implementación y pruebas (Hitos 4–7)** | GitHub Copilot (Modo Agente, skill `probar-integralidad`) | [Hito 4](<capturas/hito 4.png>) · [Hito 5](<capturas/hito 5.png>) · [Hito 6](<capturas/hito6.png>) · [Hito 7](<capturas/hito7.png>) |

## 3. Capturas principales de respaldo

### Moodboard
![Prompt de moodboard](<capturas/prompt-moodboard.png>)
![Moodboard generado para Timing](moodboard-2.jpg)

### Diagramas de flujo y datos
![Uso de skill show-me](<capturas/skill show-me.png>)

### Wireframes
![Uso de skill wireframe](<capturas/skill-wireframe.png>)

### Definición de alcance, cambios del focus group y planificación
![Uso de skill brainstorming](<capturas/skill brainstorming.png>)
![Cambios a SPEC.md post focus group](<capturas/prompt-cambios-spec-post-focus-group.png>)
![Uso de skill writing-plans](<capturas/skill writing-plans.png>)