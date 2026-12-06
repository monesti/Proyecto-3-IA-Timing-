import { getCurrentUser } from "@/lib/supabase/session";
import { createClient } from "@/lib/supabase/server";
import { isTaskPriority, isTaskStatus } from "@/features/tasks/validation";
import { addLocalDays } from "@/lib/local-date";
import type { AnalyticsDataset, DateRange } from "./analytics";

type SessionScope = "all" | "range";

export type AnalyticsDatasetResult =
  | { ok: true; dataset: AnalyticsDataset }
  | { ok: false; message: string };

export async function loadAnalyticsDataset(
  range: DateRange,
  sessionScope: SessionScope,
): Promise<AnalyticsDatasetResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Inicia sesión para consultar tus analíticas.",
    };
  }

  const supabase = await createClient();
  const [taskResult, labelResult, relationResult, blockResult, sessionResult] =
    await Promise.all([
      supabase
        .from("tasks")
        .select(
          "id, title, priority, estimated_minutes, due_date, status, archived_at",
        )
        .eq("user_id", user.id)
        .order("title"),
      supabase
        .from("labels")
        .select("id, name")
        .eq("user_id", user.id),
      supabase
        .from("task_labels")
        .select("task_id, label_id")
        .eq("user_id", user.id),
      supabase
        .from("calendar_blocks")
        .select("task_id, type, starts_at_local, ends_at_local")
        .eq("user_id", user.id)
        .eq("type", "task")
        .gte("starts_at_local", `${range.from}T00:00:00`)
        .lt(
          "starts_at_local",
          `${addLocalDays(range.to, 1)}T00:00:00`,
        )
        .order("starts_at_local"),
      sessionScope === "all"
        ? supabase
            .from("timer_sessions")
            .select("task_id, local_start_date, started_at, ended_at")
            .eq("user_id", user.id)
        : supabase
            .from("timer_sessions")
            .select("task_id, local_start_date, started_at, ended_at")
            .eq("user_id", user.id)
            .gte("local_start_date", range.from)
            .lte("local_start_date", range.to),
    ]);

  if (
    taskResult.error ||
    labelResult.error ||
    relationResult.error ||
    blockResult.error ||
    sessionResult.error
  ) {
    return {
      ok: false,
      message: "No se pudieron cargar los datos de analíticas. Inténtalo de nuevo.",
    };
  }

  const taskRows = taskResult.data ?? [];
  if (
    taskRows.some(
      (task) => !isTaskPriority(task.priority) || !isTaskStatus(task.status),
    )
  ) {
    return {
      ok: false,
      message: "Hay tareas con datos no válidos. Contacta con soporte.",
    };
  }

  const labelsById = new Map(
    (labelResult.data ?? []).map((label) => [label.id, label.name]),
  );
  const labelsByTaskId = new Map<string, string[]>();
  for (const relation of relationResult.data ?? []) {
    const labelName = labelsById.get(relation.label_id);
    if (labelName === undefined) {
      return {
        ok: false,
        message: "No se pudieron resolver las etiquetas de tus tareas.",
      };
    }

    const taskLabels = labelsByTaskId.get(relation.task_id) ?? [];
    taskLabels.push(labelName);
    labelsByTaskId.set(relation.task_id, taskLabels);
  }

  const blocks = (blockResult.data ?? []).map((block) => ({
    taskId: block.task_id,
    type: block.type,
    startsAtLocal: block.starts_at_local,
    endsAtLocal: block.ends_at_local,
  }));
  const sessions = (sessionResult.data ?? []).map((session) => ({
    taskId: session.task_id,
    localStartDate: session.local_start_date,
    startedAt: session.started_at,
    endedAt: session.ended_at,
  }));

  return {
    ok: true,
    dataset: {
      tasks: taskRows.map((task) => ({
        id: task.id,
        title: task.title,
        priority: task.priority,
        status: task.status,
        estimatedMinutes: task.estimated_minutes,
        dueDate: task.due_date,
        archivedAt: task.archived_at,
        labels: labelsByTaskId.get(task.id) ?? [],
      })),
      blocks,
      sessions,
    },
  };
}
