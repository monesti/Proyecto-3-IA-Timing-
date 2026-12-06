import { getCurrentUser } from "@/lib/supabase/session";
import { createClient } from "@/lib/supabase/server";

import {
  isTaskPriority,
  isTaskStatus,
  type TaskLabel,
  type TaskRecord,
} from "./validation";

type LabelsResult =
  | { ok: true; labels: TaskLabel[] }
  | { ok: false; message: string };

export type TaskPageData =
  | { ok: true; tasks: TaskRecord[]; labels: TaskLabel[] }
  | { ok: false; message: string };

export async function getTaskLabels(): Promise<LabelsResult> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, message: "Inicia sesión para consultar tus etiquetas." };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("labels")
    .select("id, name")
    .eq("user_id", user.id)
    .order("name");

  if (error) {
    return {
      ok: false,
      message: "No se pudieron cargar tus etiquetas. Inténtalo de nuevo.",
    };
  }

  return { ok: true, labels: data ?? [] };
}

export async function getTaskPageData(): Promise<TaskPageData> {
  const user = await getCurrentUser();
  if (!user) {
    return { ok: false, message: "Inicia sesión para consultar tus tareas." };
  }

  const supabase = await createClient();
  const [taskResult, labelResult] = await Promise.all([
    supabase
      .from("tasks")
      .select(
        "id, title, priority, estimated_minutes, due_date, status, archived_at",
      )
      .eq("user_id", user.id)
      .is("archived_at", null),
    supabase
      .from("labels")
      .select("id, name")
      .eq("user_id", user.id)
      .order("name"),
  ]);

  if (taskResult.error || labelResult.error) {
    return {
      ok: false,
      message: "No se pudieron cargar tus tareas. Inténtalo de nuevo.",
    };
  }

  const taskRows = taskResult.data ?? [];
  const labels = labelResult.data ?? [];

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

  if (taskRows.length === 0) {
    return { ok: true, tasks: [], labels };
  }

  const taskIds = taskRows.map((task) => task.id);
  const [taskLabelResult, sessionResult] = await Promise.all([
    supabase
      .from("task_labels")
      .select("task_id, label_id")
      .eq("user_id", user.id)
      .in("task_id", taskIds),
    supabase
      .from("timer_sessions")
      .select("task_id")
      .eq("user_id", user.id)
      .in("task_id", taskIds),
  ]);

  if (taskLabelResult.error || sessionResult.error) {
    return {
      ok: false,
      message: "No se pudieron cargar los detalles de tus tareas.",
    };
  }

  const labelsById = new Map(labels.map((label) => [label.id, label]));
  const labelsByTaskId = new Map<string, TaskLabel[]>();

  for (const relation of taskLabelResult.data ?? []) {
    const label = labelsById.get(relation.label_id);
    if (!label) {
      continue;
    }

    const taskLabels = labelsByTaskId.get(relation.task_id) ?? [];
    taskLabels.push(label);
    labelsByTaskId.set(relation.task_id, taskLabels);
  }

  const taskIdsWithSessions = new Set(
    (sessionResult.data ?? []).map((session) => session.task_id),
  );
  const tasks: TaskRecord[] = taskRows.map((task) => ({
    id: task.id,
    title: task.title,
    priority: task.priority,
    estimatedMinutes: task.estimated_minutes,
    dueDate: task.due_date,
    status: task.status,
    labels: labelsByTaskId.get(task.id) ?? [],
    hasSessions: taskIdsWithSessions.has(task.id),
  }));

  return { ok: true, tasks, labels };
}
