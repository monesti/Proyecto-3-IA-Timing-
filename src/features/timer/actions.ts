"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/supabase/session";
import { createClient } from "@/lib/supabase/server";
import {
  isLocalDate,
  nextLocalDate,
} from "@/features/timer/timer-state";
import type { TodayCalendarBlock } from "@/features/today/types";

export type TimerActionResult =
  | { ok: true; message: string }
  | { ok: false; message: string };

export type TodayCalendarResult =
  | { ok: true; blocks: TodayCalendarBlock[] }
  | { ok: false; message: string };

const uuidPattern =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getTodayCalendarBlocks(
  localDate: string,
): Promise<TodayCalendarResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, message: "Inicia sesión para consultar tu agenda." };
  }

  if (!isLocalDate(localDate)) {
    return { ok: false, message: "La fecha local de la agenda no es válida." };
  }

  const supabase = await createClient();
  const [dayStart, dayEnd] = [
    `${localDate}T00:00:00`,
    `${nextLocalDate(localDate)}T00:00:00`,
  ];
  const { data, error } = await supabase
    .from("calendar_blocks")
    .select("id, task_id, type, title, starts_at_local, ends_at_local")
    .eq("user_id", user.id)
    .lt("starts_at_local", dayEnd)
    .gt("ends_at_local", dayStart)
    .order("starts_at_local");

  if (error) {
    return {
      ok: false,
      message: "No se pudo cargar la agenda de hoy. Inténtalo de nuevo.",
    };
  }

  return {
    ok: true,
    blocks: (data ?? []).map((block) => ({
      id: block.id,
      taskId: block.task_id,
      type: block.type,
      title: block.title,
      startsAtLocal: block.starts_at_local,
      endsAtLocal: block.ends_at_local,
    })),
  };
}

export async function startTimerSession(
  taskId: string,
  localStartDate: string,
): Promise<TimerActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Tu sesión terminó. Inicia sesión para iniciar el temporizador.",
    };
  }

  if (!uuidPattern.test(taskId) || !isLocalDate(localStartDate)) {
    return {
      ok: false,
      message: "La tarea o la fecha local de inicio no son válidas.",
    };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("start_timer_session", {
    p_task_id: taskId,
    p_local_start_date: localStartDate,
  });

  if (error) {
    return {
      ok: false,
      message:
        error.code === "42501"
          ? "La tarea ya no está disponible para iniciar."
          : "No se pudo iniciar el temporizador. Revisa tu conexión e inténtalo de nuevo.",
    };
  }

  revalidateTimerPaths();
  return { ok: true, message: "Temporizador iniciado." };
}

export async function pauseTimerSession(
  sessionId: string,
): Promise<TimerActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Tu sesión terminó. Inicia sesión para pausar el temporizador.",
    };
  }

  if (!uuidPattern.test(sessionId)) {
    return { ok: false, message: "La sesión seleccionada no es válida." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("pause_timer_session", {
    p_session_id: sessionId,
  });

  if (error) {
    return {
      ok: false,
      message:
        error.code === "42501"
          ? "La sesión ya no está activa."
          : "No se pudo pausar el temporizador. Revisa tu conexión e inténtalo de nuevo.",
    };
  }

  revalidateTimerPaths();
  return { ok: true, message: "Temporizador pausado." };
}

export async function completeTask(
  taskId: string,
): Promise<TimerActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Tu sesión terminó. Inicia sesión para completar la tarea.",
    };
  }

  if (!uuidPattern.test(taskId)) {
    return { ok: false, message: "La tarea seleccionada no es válida." };
  }

  const supabase = await createClient();
  const { error } = await supabase.rpc("complete_task", {
    p_task_id: taskId,
  });

  if (error) {
    return {
      ok: false,
      message:
        error.code === "42501"
          ? "La tarea ya no está disponible para completar."
          : "No se pudo completar la tarea. Revisa tu conexión e inténtalo de nuevo.",
    };
  }

  revalidateTimerPaths();
  return { ok: true, message: "Tarea completada." };
}

function revalidateTimerPaths() {
  revalidatePath("/hoy");
  revalidatePath("/tareas");
  revalidatePath("/");
}
