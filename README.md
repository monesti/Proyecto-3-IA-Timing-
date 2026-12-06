# Timing — Gestión de tareas, temporizador sincronizado y calendario semanal

Aplicación web responsive para organizar jornadas de estudio y trabajo comparando tiempo estimado vs. tiempo real, construida en el marco del **Proyecto 3 de IIC103G (Pontificia Universidad Católica de Chile)**.

- **Aplicación desplegada (Vercel):** https://proyecto-3-ia-timing.vercel.app
- **Stack:** Next.js (App Router), React, TypeScript, Tailwind CSS, shadcn/ui y Supabase (PostgreSQL + Auth + RLS).

---

## 1. Requisitos previos

- **Node.js 20+** y **npm**
- Una cuenta gratuita en [Supabase](https://supabase.com) para la base de datos y autenticación

---

## 2. Conexión y configuración de la base de datos (Supabase)

Timing persiste los datos en PostgreSQL mediante **Supabase** con aislamiento por usuario (**Row Level Security — RLS**). Para conectar una instancia propia:

1. Crea un proyecto nuevo en [Supabase](https://supabase.com).
2. Abre **SQL Editor** en el panel de Supabase, pega el contenido completo de [`supabase/schema.sql`](supabase/schema.sql) y ejecútalo. Esto crea:
   - Tablas: `tasks`, `labels`, `task_labels`, `calendar_blocks` y `timer_sessions`.
   - Políticas **RLS** para que cada usuario acceda únicamente a sus propios registros.
   - Funciones **RPC** de temporizador y cierre: `start_timer_session`, `pause_timer_session` y `complete_task`.
3. En **Authentication → Providers → Email**, asegúrate de tener habilitado el proveedor de correo y **desactiva *Confirm email*** si deseas registro e ingreso inmediato en pruebas locales.
4. En **Authentication → URL Configuration**, configura:
   - **Site URL:** `http://localhost:3000` (o tu URL de Vercel en producción)
   - **Redirect URLs:** `http://localhost:3000/**` (y `https://<tu-dominio>.vercel.app/**` si despliegas)

---

## 3. Variables de entorno

Por seguridad, este repositorio **no incluye credenciales ni archivos `.env`**. Solo se documentan los nombres de las variables en [`.env.example`](.env.example).

1. Copia el archivo de plantilla en la raíz del proyecto:
   ```bash
   cp .env.example .env.local