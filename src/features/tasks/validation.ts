import {
  addLocalMinutes,
  isLocalDateTime,
} from "@/features/calendar/calendar-validation";

export type TaskPriority = "high" | "medium" | "low";
export type TaskStatus = "pending" | "completed";

export type TaskInput = {
  title: string;
  priority: string;
  estimatedMinutes: string;
  dueDate: string;
  startsAtLocal: string;
  labels: string[];
};

export type TaskValidationErrors = Partial<
  Record<
    "title" | "priority" | "estimatedMinutes" | "dueDate" | "startsAtLocal",
    string
  >
>;

export type TaskLabel = {
  id: string;
  name: string;
};

export type TaskRecord = {
  id: string;
  title: string;
  priority: TaskPriority;
  estimatedMinutes: number;
  dueDate: string | null;
  status: TaskStatus;
  labels: TaskLabel[];
  hasSessions: boolean;
};

export function isTaskPriority(value: string): value is TaskPriority {
  return value === "high" || value === "medium" || value === "low";
}

export function isTaskStatus(value: string): value is TaskStatus {
  return value === "pending" || value === "completed";
}

export function normalizeLabels(labels: string[]) {
  const seen = new Set<string>();

  return labels.reduce<string[]>((normalized, value) => {
    const name = value.trim();
    const key = name.toLowerCase();

    if (name && !seen.has(key)) {
      seen.add(key);
      normalized.push(name);
    }

    return normalized;
  }, []);
}

export function validateTaskInput(input: TaskInput): TaskValidationErrors {
  const errors: TaskValidationErrors = {};
  const title = input.title.trim();
  const estimate = input.estimatedMinutes.trim();
  const estimateValue = Number(estimate);

  if (!title) {
    errors.title = "Escribe un título para la tarea.";
  }

  if (!isTaskPriority(input.priority)) {
    errors.priority = "Elige una prioridad válida.";
  }

  if (!estimate) {
    errors.estimatedMinutes = "Escribe una estimación en minutos.";
  } else if (!/^\d+$/.test(estimate) || !Number.isSafeInteger(estimateValue) || estimateValue <= 0) {
    errors.estimatedMinutes =
      "La estimación debe ser un número entero mayor que 0.";
  }

  if (input.dueDate && !isValidDate(input.dueDate)) {
    errors.dueDate = "Elige una fecha límite válida.";
  }

  if (input.startsAtLocal && !isLocalDateTime(input.startsAtLocal)) {
    errors.startsAtLocal =
      "Selecciona una fecha y hora de inicio válidas.";
  } else if (input.startsAtLocal && !errors.estimatedMinutes) {
    try {
      addLocalMinutes(input.startsAtLocal, estimateValue);
    } catch (error) {
      if (!(error instanceof RangeError)) {
        throw error;
      }

      errors.startsAtLocal =
        "La duración estimada no permite calcular una hora final válida.";
    }
  }

  return errors;
}

export function parseTaskInput(formData: FormData) {
  const input: TaskInput = {
    title: String(formData.get("title") ?? ""),
    priority: String(formData.get("priority") ?? ""),
    estimatedMinutes: String(formData.get("estimatedMinutes") ?? ""),
    dueDate: String(formData.get("dueDate") ?? ""),
    startsAtLocal: String(formData.get("startsAtLocal") ?? ""),
    labels: normalizeLabels(
      formData.getAll("labels").map((label) => String(label)),
    ),
  };
  const taskId = String(formData.get("taskId") ?? "").trim();

  return { input, taskId: taskId || null };
}

function isValidDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}
