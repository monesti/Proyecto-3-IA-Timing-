"use server";

import { addLocalDays, isLocalDate } from "@/lib/local-date";
import { getCurrentUser } from "@/lib/supabase/session";
import { createClient } from "@/lib/supabase/server";
import { mapCalendarBlock } from "./calendar-mapper";
import { getWeekStart } from "./calendar-validation";
import type { CalendarBlock, CalendarTaskOption } from "./types";

export type CalendarDataResult =
  | { ok: true; blocks: CalendarBlock[] }
  | { ok: false; message: string };

export type CalendarTasksResult =
  | { ok: true; tasks: CalendarTaskOption[] }
  | { ok: false; message: string };

export async function getCalendarTasks(): Promise<CalendarTasksResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, message: "Inicia sesión para consultar tus tareas." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("tasks")
    .select("id, title, status")
    .eq("user_id", user.id)
    .is("archived_at", null)
    .order("title");

  if (error) {
    return {
      ok: false,
      message: "No se pudieron cargar las tareas para el calendario.",
    };
  }

  return {
    ok: true,
    tasks: (data ?? []).map((task) => ({
      id: task.id,
      title: task.title,
      status: task.status,
    })),
  };
}

export async function getCalendarBlocks(
  weekStart: string,
): Promise<CalendarDataResult> {
  if (!isLocalDate(weekStart) || getWeekStart(weekStart) !== weekStart) {
    return { ok: false, message: "La semana solicitada no es válida." };
  }

  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Inicia sesión para consultar los bloques del calendario.",
    };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("calendar_blocks")
    .select("id, task_id, type, title, starts_at_local, ends_at_local")
    .eq("user_id", user.id)
    .gte("starts_at_local", `${weekStart}T00:00:00`)
    .lt("starts_at_local", `${addLocalDays(weekStart, 7)}T00:00:00`)
    .order("starts_at_local");

  if (error) {
    return {
      ok: false,
      message: "No se pudo cargar el calendario. Revisa tu conexión e inténtalo de nuevo.",
    };
  }

  const rows = data ?? [];
  const blocks = rows.map(mapCalendarBlock);
  if (blocks.some((block) => block === null)) {
    return {
      ok: false,
      message: "El calendario contiene un bloque con datos no válidos.",
    };
  }

  return {
    ok: true,
    blocks: blocks.filter((block): block is CalendarBlock => block !== null),
  };
}
