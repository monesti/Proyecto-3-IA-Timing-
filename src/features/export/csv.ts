import {
  getSessionDurationSeconds,
  getTaskBlockDurationSeconds,
  isDateWithinRange,
  roundSecondsToMinutes,
  type AnalyticsDataset,
  type DateRange,
} from "../analytics/analytics";
import { addLocalDays, isLocalDate } from "../../lib/local-date";

export type { DateRange } from "../analytics/analytics";

export const TASKS_CSV_HEADERS = [
  "Título",
  "Prioridad",
  "Etiquetas",
  "Fecha límite",
  "Estado",
  "Estimación total (min)",
  "Minutos planificados en el rango",
  "Minutos reales en el rango",
] as const;

export function validateCsvRange(range: DateRange): string | null {
  if (!isLocalDate(range.from) || !isLocalDate(range.to)) {
    return "Selecciona fechas locales válidas para exportar.";
  }
  if (range.from > range.to) {
    return "La fecha inicial no puede ser posterior a la fecha final.";
  }

  return null;
}

export function getCsvQuickRange(
  preset: "last7" | "last30",
  today: string,
): DateRange {
  if (!isLocalDate(today)) {
    throw new RangeError("La fecha local de hoy no es válida.");
  }

  const daysBack = preset === "last7" ? 6 : preset === "last30" ? 29 : null;
  if (daysBack === null) {
    throw new RangeError("El período rápido no es válido.");
  }

  return { from: addLocalDays(today, -daysBack), to: today };
}

export function buildTasksCsv(
  dataset: AnalyticsDataset,
  range: DateRange,
  serverNow: string,
): { csv: string; rowCount: number } {
  const validationError = validateCsvRange(range);
  if (validationError) {
    throw new RangeError(validationError);
  }
  if (!Number.isFinite(Date.parse(serverNow))) {
    throw new RangeError("La hora del servidor no es válida.");
  }

  const taskBlocks = dataset.blocks.filter(
    (block) =>
      block.type === "task" &&
      block.taskId !== null &&
      isDateWithinRange(block.startsAtLocal.replace(" ", "T").slice(0, 10), range),
  );
  const sessions = dataset.sessions.filter((session) =>
    isDateWithinRange(session.localStartDate, range),
  );
  const rows = dataset.tasks.flatMap((task) => {
    const blocksForTask = taskBlocks.filter((block) => block.taskId === task.id);
    const sessionsForTask = sessions.filter(
      (session) => session.taskId === task.id,
    );
    const dueInRange = task.dueDate
      ? isDateWithinRange(task.dueDate, range)
      : false;

    if (
      !dueInRange &&
      blocksForTask.length === 0 &&
      sessionsForTask.length === 0
    ) {
      return [];
    }

    const plannedSeconds = blocksForTask.reduce(
      (total, block) => total + getTaskBlockDurationSeconds(block),
      0,
    );
    const actualSeconds = sessionsForTask.reduce(
      (total, session) =>
        total + getSessionDurationSeconds(session, serverNow),
      0,
    );
    const status = task.archivedAt
      ? `Archivada (${task.status === "completed" ? "completada" : "pendiente"})`
      : task.status === "completed"
        ? "Completada"
        : "Pendiente";

    return [
      [
        task.title,
        formatPriority(task.priority),
        task.labels.join("; "),
        task.dueDate ?? "",
        status,
        String(task.estimatedMinutes),
        String(roundSecondsToMinutes(plannedSeconds)),
        String(roundSecondsToMinutes(actualSeconds)),
      ],
    ];
  });

  return {
    csv: [
      TASKS_CSV_HEADERS.map(escapeCsvField).join(","),
      ...rows.map((row) => row.map(escapeCsvField).join(",")),
    ].join("\r\n"),
    rowCount: rows.length,
  };
}

export function escapeCsvField(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replaceAll('"', '""')}"`;
  }

  return value;
}

function formatPriority(priority: AnalyticsDataset["tasks"][number]["priority"]) {
  switch (priority) {
    case "high":
      return "Alta";
    case "medium":
      return "Media";
    case "low":
      return "Baja";
  }
}
