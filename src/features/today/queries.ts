import { getCurrentUser } from "@/lib/supabase/session";
import { createClient } from "@/lib/supabase/server";
import {
  isTaskPriority,
  isTaskStatus,
  type TaskLabel,
} from "@/features/tasks/validation";

import type {
  ActiveTimerSession,
  TodayPageData,
  TodayTask,
} from "./types";

export type TodayPageDataResult =
  | { ok: true; data: TodayPageData }
  | { ok: false; message: string };

export async function getTodayPageData(): Promise<TodayPageDataResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, message: "Inicia sesión para consultar tu agenda." };
  }

  const supabase = await createClient();
  const [taskResult, sessionResult, labelResult] = await Promise.all([
    supabase
      .from("tasks")
      .select("id, title, priority, estimated_minutes, due_date, status")
      .eq("user_id", user.id)
      .is("archived_at", null),
    supabase
      .from("timer_sessions")
      .select("id, task_id, started_at")
      .eq("user_id", user.id)
      .is("ended_at", null)
      .maybeSingle(),
    supabase
      .from("labels")
      .select("id, name")
      .eq("user_id", user.id)
      .order("name"),
  ]);

  if (taskResult.error || sessionResult.error || labelResult.error) {
    return {
      ok: false,
      message: "No se pudo cargar tu agenda y temporizador. Inténtalo de nuevo.",
    };
  }

  const rows = taskResult.data ?? [];
  if (
    rows.some(
      (task) => !isTaskPriority(task.priority) || !isTaskStatus(task.status),
    )
  ) {
    return {
      ok: false,
      message: "Hay tareas con datos no válidos. Contacta con soporte.",
    };
  }

  const tasks: TodayTask[] = rows.map((task) => ({
    id: task.id,
    title: task.title,
    priority: task.priority,
    estimatedMinutes: task.estimated_minutes,
    dueDate: task.due_date,
    status: task.status,
  }));
  const activeSession: ActiveTimerSession | null = sessionResult.data
    ? {
        id: sessionResult.data.id,
        taskId: sessionResult.data.task_id,
        startedAt: sessionResult.data.started_at,
      }
    : null;
  const labels: TaskLabel[] = labelResult.data ?? [];

  return {
    ok: true,
    data: {
      tasks,
      labels,
      activeSession,
      serverNow: new Date().toISOString(),
    },
  };
}
