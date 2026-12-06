import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createClient: vi.fn(),
  getCurrentUser: vi.fn(),
  saveCalendarBlock: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/session", () => ({
  getCurrentUser: mocks.getCurrentUser,
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: mocks.createClient,
}));
vi.mock("@/features/calendar/actions", () => ({
  saveCalendarBlock: mocks.saveCalendarBlock,
}));

import { saveTaskAction } from "../../src/features/tasks/actions";

function createMockSupabase() {
  const taskBuilder = {
    delete: vi.fn().mockReturnThis(),
    eq: vi.fn().mockReturnThis(),
    insert: vi.fn().mockReturnThis(),
    maybeSingle: vi.fn().mockResolvedValue({
      data: { id: "task-1" },
      error: null,
    }),
    select: vi.fn().mockReturnThis(),
    single: vi.fn().mockResolvedValue({
      data: { id: "task-1" },
      error: null,
    }),
  };
  const labelBuilder = {
    eq: vi.fn().mockResolvedValue({ data: [], error: null }),
    select: vi.fn().mockReturnThis(),
  };
  const from = vi.fn((table: string) =>
    table === "labels" ? labelBuilder : taskBuilder,
  );

  return { from, taskBuilder };
}

function taskFormData() {
  const formData = new FormData();
  formData.set("title", "Preparar entrega");
  formData.set("priority", "medium");
  formData.set("estimatedMinutes", "25");
  formData.set("dueDate", "");
  formData.set("startsAtLocal", "2026-12-06T09:30");
  return formData;
}

describe("guardado de tareas con bloque automático", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("deshace la tarea si falla la creación del bloque de calendario", async () => {
    const supabase = createMockSupabase();
    mocks.getCurrentUser.mockResolvedValue({ id: "user-1" });
    mocks.createClient.mockResolvedValue(supabase);
    mocks.saveCalendarBlock.mockResolvedValue({
      ok: false,
      message: "No se pudo guardar el bloque.",
    });

    const result = await saveTaskAction(taskFormData());

    expect(result).toEqual({
      ok: false,
      message: "No se pudo guardar el horario. La tarea no se creó; inténtalo de nuevo.",
    });
    expect(mocks.saveCalendarBlock).toHaveBeenCalledWith({
      type: "task",
      taskId: "task-1",
      title: "Preparar entrega",
      startsAtLocal: "2026-12-06T09:30",
      endsAtLocal: "2026-12-06T09:55",
    });
    expect(supabase.taskBuilder.delete).toHaveBeenCalledOnce();
  });
});
