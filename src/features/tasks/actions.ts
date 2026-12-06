"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/supabase/session";
import { createClient } from "@/lib/supabase/server";
import { addLocalMinutes } from "@/features/calendar/calendar-validation";
import { saveCalendarBlock } from "@/features/calendar/actions";

import {
  isTaskPriority,
  normalizeLabels,
  parseTaskInput,
  validateTaskInput,
  type TaskValidationErrors,
} from "./validation";

export type TaskActionResult =
  | { ok: true; message: string; kind?: "deleted" | "archived" }
  | { ok: false; message: string; errors?: TaskValidationErrors };

export async function saveTaskAction(
  formData: FormData,
): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Tu sesión terminó. Inicia sesión para guardar tareas.",
    };
  }

  const { input, taskId } = parseTaskInput(formData);
  const errors = validateTaskInput(input);
  if (Object.keys(errors).length > 0) {
    return {
      ok: false,
      message: "Revisa los campos marcados antes de guardar.",
      errors,
    };
  }

  if (!isTaskPriority(input.priority)) {
    return { ok: false, message: "Elige una prioridad válida." };
  }

  const supabase = await createClient();
  const labelResult = await ensureLabels(supabase, user.id, input.labels);
  if (!labelResult.ok) {
    return { ok: false, message: labelResult.message };
  }

  const taskValues = {
    title: input.title.trim(),
    priority: input.priority,
    estimated_minutes: Number(input.estimatedMinutes),
    due_date: input.dueDate || null,
  };
  const scheduledEndAtLocal = input.startsAtLocal
    ? addLocalMinutes(input.startsAtLocal, Number(input.estimatedMinutes))
    : null;

  if (!taskId) {
    const { data: task, error } = await supabase
      .from("tasks")
      .insert({ ...taskValues, user_id: user.id })
      .select("id")
      .single();

    if (error) {
      return {
        ok: false,
        message: "No se pudo crear la tarea. Revisa tu conexión e inténtalo de nuevo.",
      };
    }

    if (labelResult.ids.length > 0) {
      const { error: relationError } = await supabase.from("task_labels").insert(
        labelResult.ids.map((labelId) => ({
          user_id: user.id,
          task_id: task.id,
          label_id: labelId,
        })),
      );

      if (relationError) {
        const { error: cleanupError } = await supabase
          .from("tasks")
          .delete()
          .eq("id", task.id)
          .eq("user_id", user.id);

        return {
          ok: false,
          message: cleanupError
            ? "La tarea se creó, pero no se pudieron guardar sus etiquetas ni deshacer la creación. Revisa la lista e inténtalo de nuevo."
            : "No se pudieron guardar las etiquetas. La tarea no se guardó; inténtalo de nuevo.",
        };
      }
    }

    if (input.startsAtLocal && scheduledEndAtLocal) {
      const blockResult = await saveCalendarBlock({
        type: "task",
        taskId: task.id,
        title: taskValues.title,
        startsAtLocal: input.startsAtLocal,
        endsAtLocal: scheduledEndAtLocal,
      });

      if (!blockResult.ok) {
        const { data: removedTask, error: rollbackError } = await supabase
          .from("tasks")
          .delete()
          .eq("id", task.id)
          .eq("user_id", user.id)
          .select("id")
          .maybeSingle();

        revalidateTaskPaths();
        revalidatePath("/calendario");

        if (rollbackError || !removedTask) {
          return {
            ok: false,
            message:
              "No se pudo guardar el horario ni deshacer la tarea. Revisa tus tareas e inténtalo de nuevo.",
          };
        }

        return {
          ok: false,
          message:
            "No se pudo guardar el horario. La tarea no se creó; inténtalo de nuevo.",
        };
      }

      revalidateTaskPaths();
      return {
        ok: true,
        message:
          blockResult.overlaps.length > 0
            ? "Tarea creada y añadida al calendario; su horario se solapa con otro bloque."
            : "Tarea creada y añadida al calendario.",
      };
    }

    revalidateTaskPaths();
    return { ok: true, message: "Tarea creada." };
  }

  const { data: existingTask, error: existingTaskError } = await supabase
    .from("tasks")
    .select("id")
    .eq("id", taskId)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .maybeSingle();

  if (existingTaskError) {
    return { ok: false, message: "No se pudo consultar la tarea." };
  }
  if (!existingTask) {
    return { ok: false, message: "La tarea ya no está disponible." };
  }

  const { data: currentRelations, error: relationQueryError } = await supabase
    .from("task_labels")
    .select("label_id")
    .eq("user_id", user.id)
    .eq("task_id", taskId);

  if (relationQueryError) {
    return {
      ok: false,
      message: "No se pudieron consultar las etiquetas de la tarea.",
    };
  }

  const currentLabelIds = new Set(
    (currentRelations ?? []).map((relation) => relation.label_id),
  );
  const nextLabelIds = new Set(labelResult.ids);
  const addedLabelIds = labelResult.ids.filter(
    (labelId) => !currentLabelIds.has(labelId),
  );

  if (addedLabelIds.length > 0) {
    const { error: addError } = await supabase.from("task_labels").insert(
      addedLabelIds.map((labelId) => ({
        user_id: user.id,
        task_id: taskId,
        label_id: labelId,
      })),
    );

    if (addError) {
      return {
        ok: false,
        message: "No se pudieron guardar las etiquetas de la tarea.",
      };
    }
  }

  const { data: updatedTask, error: updateError } = await supabase
    .from("tasks")
    .update(taskValues)
    .eq("id", taskId)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .select("id")
    .maybeSingle();

  if (updateError || !updatedTask) {
    const cleanupResult =
      addedLabelIds.length > 0
        ? await supabase
            .from("task_labels")
            .delete()
            .eq("user_id", user.id)
            .eq("task_id", taskId)
            .in("label_id", addedLabelIds)
        : null;

    return {
      ok: false,
      message:
        cleanupResult?.error
          ? "No se pudo actualizar la tarea y no se pudieron deshacer sus etiquetas nuevas."
          : "No se pudo actualizar la tarea. Inténtalo de nuevo.",
    };
  }

  const removedLabelIds = [...currentLabelIds].filter(
    (labelId) => !nextLabelIds.has(labelId),
  );

  if (removedLabelIds.length > 0) {
    const { error: removeError } = await supabase
      .from("task_labels")
      .delete()
      .eq("user_id", user.id)
      .eq("task_id", taskId)
      .in("label_id", removedLabelIds);

    if (removeError) {
      revalidateTaskPaths();
      return {
        ok: false,
        message:
          "La tarea se actualizó, pero no se pudieron quitar algunas etiquetas. Vuelve a editarla para corregirlas.",
      };
    }
  }

  revalidateTaskPaths();
  return { ok: true, message: "Tarea actualizada." };
}

export async function toggleTaskStatus(
  taskId: string,
): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Tu sesión terminó. Inicia sesión para cambiar la tarea.",
    };
  }

  const supabase = await createClient();
  const { data: task, error: queryError } = await supabase
    .from("tasks")
    .select("id, status")
    .eq("id", taskId)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .maybeSingle();

  if (queryError) {
    return { ok: false, message: "No se pudo consultar la tarea." };
  }
  if (!task) {
    return { ok: false, message: "La tarea ya no está disponible." };
  }

  const nextStatus = task.status === "pending" ? "completed" : "pending";
  if (nextStatus === "completed") {
    const { error: completeError } = await supabase.rpc("complete_task", {
      p_task_id: taskId,
    });

    if (completeError) {
      return {
        ok: false,
        message: "No se pudo completar la tarea ni pausar su sesión activa.",
      };
    }
  } else {
    const { data: updatedTask, error: updateError } = await supabase
      .from("tasks")
      .update({ status: nextStatus })
      .eq("id", taskId)
      .eq("user_id", user.id)
      .is("archived_at", null)
      .select("id")
      .maybeSingle();

    if (updateError || !updatedTask) {
      return {
        ok: false,
        message: "No se pudo cambiar el estado de la tarea. Inténtalo de nuevo.",
      };
    }
  }

  revalidateTaskPaths();
  return {
    ok: true,
    message:
      nextStatus === "completed" ? "Tarea completada." : "Tarea pendiente.",
  };
}

export async function deleteOrArchiveTask(
  taskId: string,
): Promise<TaskActionResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Tu sesión terminó. Inicia sesión para gestionar la tarea.",
    };
  }

  const supabase = await createClient();
  const { data: task, error: taskError } = await supabase
    .from("tasks")
    .select("id")
    .eq("id", taskId)
    .eq("user_id", user.id)
    .is("archived_at", null)
    .maybeSingle();

  if (taskError) {
    return { ok: false, message: "No se pudo consultar la tarea." };
  }
  if (!task) {
    return { ok: false, message: "La tarea ya no está disponible." };
  }

  const sessionResult = await countTaskSessions(supabase, user.id, taskId);
  if (!sessionResult.ok) {
    return { ok: false, message: sessionResult.message };
  }
  if (sessionResult.count > 0) {
    return archiveTask(supabase, user.id, taskId);
  }

  const { data: deletedTask, error: deleteError } = await supabase
    .from("tasks")
    .delete()
    .eq("id", taskId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (deleteError?.code === "23503") {
    const latestSessionResult = await countTaskSessions(
      supabase,
      user.id,
      taskId,
    );
    if (!latestSessionResult.ok) {
      return { ok: false, message: latestSessionResult.message };
    }
    if (latestSessionResult.count > 0) {
      return archiveTask(supabase, user.id, taskId);
    }
  }

  if (deleteError || !deletedTask) {
    return {
      ok: false,
      message: "No se pudo eliminar la tarea. Inténtalo de nuevo.",
    };
  }

  revalidateTaskPaths();
  return {
    ok: true,
    message: "Tarea eliminada.",
    kind: "deleted",
  };
}

async function ensureLabels(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  names: string[],
): Promise<{ ok: true; ids: string[] } | { ok: false; message: string }> {
  const { data: currentLabels, error: queryError } = await supabase
    .from("labels")
    .select("id, name")
    .eq("user_id", userId);

  if (queryError) {
    return {
      ok: false,
      message: "No se pudieron consultar tus etiquetas. Inténtalo de nuevo.",
    };
  }

  const labels = [...(currentLabels ?? [])];
  const labelIds: string[] = [];

  for (const name of normalizeLabels(names)) {
    const existing = labels.find(
      (label) => label.name.trim().toLowerCase() === name.toLowerCase(),
    );

    if (existing) {
      labelIds.push(existing.id);
      continue;
    }

    const { data: createdLabel, error: insertError } = await supabase
      .from("labels")
      .insert({ user_id: userId, name })
      .select("id, name")
      .single();

    if (insertError?.code === "23505") {
      const { data: refreshedLabels, error: refreshError } = await supabase
        .from("labels")
        .select("id, name")
        .eq("user_id", userId);

      if (refreshError) {
        return {
          ok: false,
          message: "No se pudieron consultar tus etiquetas. Inténtalo de nuevo.",
        };
      }

      const concurrentLabel = (refreshedLabels ?? []).find(
        (label) => label.name.trim().toLowerCase() === name.toLowerCase(),
      );
      if (!concurrentLabel) {
        return {
          ok: false,
          message: "No se pudo guardar una etiqueta. Inténtalo de nuevo.",
        };
      }

      labels.push(concurrentLabel);
      labelIds.push(concurrentLabel.id);
      continue;
    }

    if (insertError || !createdLabel) {
      return {
        ok: false,
        message: "No se pudo guardar una etiqueta. Inténtalo de nuevo.",
      };
    }

    labels.push(createdLabel);
    labelIds.push(createdLabel.id);
  }

  return { ok: true, ids: labelIds };
}

async function countTaskSessions(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  taskId: string,
) {
  const { count, error } = await supabase
    .from("timer_sessions")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .eq("task_id", taskId);

  if (error || count === null) {
    return {
      ok: false as const,
      message: "No se pudo comprobar el historial de la tarea.",
    };
  }

  return { ok: true as const, count };
}

async function archiveTask(
  supabase: Awaited<ReturnType<typeof createClient>>,
  userId: string,
  taskId: string,
): Promise<TaskActionResult> {
  const { data: archivedTask, error } = await supabase
    .from("tasks")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", taskId)
    .eq("user_id", userId)
    .is("archived_at", null)
    .select("id")
    .maybeSingle();

  if (error || !archivedTask) {
    return {
      ok: false,
      message: "No se pudo archivar la tarea ni conservar su historial.",
    };
  }

  revalidateTaskPaths();
  return {
    ok: true,
    message: "Tarea archivada; su historial se conservó.",
    kind: "archived",
  };
}

function revalidateTaskPaths() {
  revalidatePath("/hoy");
  revalidatePath("/tareas");
  revalidatePath("/");
}
