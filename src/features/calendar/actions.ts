"use server";

import { revalidatePath } from "next/cache";

import { getCurrentUser } from "@/lib/supabase/session";
import { createClient } from "@/lib/supabase/server";
import { mapCalendarBlock } from "./calendar-mapper";
import {
  findCalendarOverlaps,
  validateCalendarBlockInput,
} from "./calendar-validation";
import type {
  CalendarBlock,
  CalendarBlockInput,
  CalendarMutationResult,
} from "./types";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function saveCalendarBlock(
  input: CalendarBlockInput,
  blockId?: string,
): Promise<CalendarMutationResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Inicia sesión para guardar bloques del calendario.",
    };
  }

  if (blockId && !UUID_PATTERN.test(blockId)) {
    return { ok: false, message: "El bloque que intentas editar no es válido." };
  }

  const supabase = await createClient();
  let title = input.title.trim();

  if (input.type === "task" && input.taskId) {
    if (!UUID_PATTERN.test(input.taskId)) {
      return { ok: false, message: "Selecciona una tarea válida." };
    }

    const { data: task, error } = await supabase
      .from("tasks")
      .select("id, title")
      .eq("id", input.taskId)
      .eq("user_id", user.id)
      .is("archived_at", null)
      .maybeSingle();

    if (error) {
      return { ok: false, message: "No se pudo consultar la tarea seleccionada." };
    }
    if (!task) {
      return { ok: false, message: "La tarea seleccionada ya no está disponible." };
    }

    title = task.title;
  }

  const normalizedInput = { ...input, title };
  const validationErrors = validateCalendarBlockInput(normalizedInput);
  if (Object.keys(validationErrors).length > 0) {
    return {
      ok: false,
      message: "Revisa los datos marcados antes de guardar.",
      errors: validationErrors,
    };
  }

  if (blockId) {
    const { data: existingBlock, error } = await supabase
      .from("calendar_blocks")
      .select("id")
      .eq("id", blockId)
      .eq("user_id", user.id)
      .maybeSingle();

    if (error) {
      return { ok: false, message: "No se pudo consultar el bloque del calendario." };
    }
    if (!existingBlock) {
      return { ok: false, message: "El bloque que intentas editar ya no existe." };
    }
  }

  const startsAtLocal = `${input.startsAtLocal}:00`;
  const endsAtLocal = `${input.endsAtLocal}:00`;
  let overlapQuery = supabase
    .from("calendar_blocks")
    .select("id, task_id, type, title, starts_at_local, ends_at_local")
    .eq("user_id", user.id)
    .lt("starts_at_local", endsAtLocal)
    .gt("ends_at_local", startsAtLocal);

  if (blockId) {
    overlapQuery = overlapQuery.neq("id", blockId);
  }

  const { data: overlapRows, error: overlapError } = await overlapQuery;
  if (overlapError) {
    return {
      ok: false,
      message: "No se pudieron comprobar los horarios que se solapan.",
    };
  }

  const overlaps = (overlapRows ?? []).map(mapCalendarBlock);
  if (overlaps.some((block) => block === null)) {
    return {
      ok: false,
      message: "Hay un bloque del calendario con datos no válidos.",
    };
  }
  const values = {
    user_id: user.id,
    task_id: input.type === "task" ? input.taskId : null,
    type: input.type,
    title,
    starts_at_local: startsAtLocal,
    ends_at_local: endsAtLocal,
  };

  const result = blockId
    ? await supabase
        .from("calendar_blocks")
        .update(values)
        .eq("id", blockId)
        .eq("user_id", user.id)
        .select("id, task_id, type, title, starts_at_local, ends_at_local")
        .maybeSingle()
    : await supabase
        .from("calendar_blocks")
        .insert(values)
        .select("id, task_id, type, title, starts_at_local, ends_at_local")
        .single();

  if (result.error || !result.data) {
    return {
      ok: false,
      message: "No se pudo guardar el bloque. Revisa tu conexión e inténtalo de nuevo.",
    };
  }

  revalidateCalendarPaths();
  const block = mapCalendarBlock(result.data);
  if (!block) {
    return {
      ok: false,
      message: "El bloque se guardó, pero sus datos no se pudieron mostrar.",
    };
  }

  return {
    ok: true,
    block,
    overlaps: overlaps.filter((item): item is CalendarBlock => item !== null),
    message:
      overlaps.length > 0
        ? "Bloque guardado. Revisa el aviso de solapamiento."
        : "Bloque guardado.",
  };
}

export async function deleteCalendarBlock(
  blockId: string,
): Promise<CalendarMutationResult> {
  const user = await getCurrentUser();
  if (!user) {
    return {
      ok: false,
      message: "Inicia sesión para eliminar bloques del calendario.",
    };
  }
  if (!UUID_PATTERN.test(blockId)) {
    return { ok: false, message: "El bloque que intentas eliminar no es válido." };
  }

  const supabase = await createClient();
  const { data: deletedBlock, error } = await supabase
    .from("calendar_blocks")
    .delete()
    .eq("id", blockId)
    .eq("user_id", user.id)
    .select("id")
    .maybeSingle();

  if (error) {
    return {
      ok: false,
      message: "No se pudo eliminar el bloque. Revisa tu conexión e inténtalo de nuevo.",
    };
  }
  if (!deletedBlock) {
    return { ok: false, message: "El bloque ya no existe o no está disponible." };
  }

  revalidateCalendarPaths();
  return { ok: true, overlaps: [], message: "Bloque eliminado." };
}

function revalidateCalendarPaths() {
  revalidatePath("/calendario");
  revalidatePath("/hoy");
}
