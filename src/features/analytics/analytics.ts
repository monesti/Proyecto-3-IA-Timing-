import {
  addLocalDays,
  isLocalDate,
} from "../../lib/local-date";

export type AnalyticsPeriod = {
  kind: "day" | "week";
  date: string;
};

export type AnalyticsTask = {
  id: string;
  title: string;
  priority: "high" | "medium" | "low";
  status: "pending" | "completed";
  estimatedMinutes: number;
  dueDate: string | null;
  archivedAt: string | null;
  labels: string[];
};

export type AnalyticsCalendarBlock = {
  taskId: string | null;
  type: "task" | "event";
  startsAtLocal: string;
  endsAtLocal: string;
};

export type AnalyticsSession = {
  taskId: string;
  localStartDate: string;
  startedAt: string;
  endedAt: string | null;
};

export type AnalyticsDataset = {
  tasks: AnalyticsTask[];
  blocks: AnalyticsCalendarBlock[];
  sessions: AnalyticsSession[];
};

export type DateRange = {
  from: string;
  to: string;
};

export type AnalyticsTaskMetric = {
  taskId: string;
  title: string;
  priority: AnalyticsTask["priority"];
  estimatedMinutes: number;
  actualMinutes: number;
  archivedAt: string | null;
};

export type AnalyticsDay = {
  date: string;
  plannedMinutes: number;
  actualMinutes: number;
};

export type AnalyticsSummary = DateRange & {
  plannedMinutes: number;
  actualMinutes: number;
  days: AnalyticsDay[];
  completedTasks: AnalyticsTaskMetric[];
  pendingTasks: AnalyticsTaskMetric[];
};

const LOCAL_TIMESTAMP_PATTERN =
  /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)(?::([0-5]\d)(?:\.(\d{1,6}))?)?$/;

export function validateAnalyticsPeriod(
  period: { kind: string; date: string },
): string | null {
  if (period.kind !== "day" && period.kind !== "week") {
    return "Selecciona un período válido.";
  }
  if (!isLocalDate(period.date)) {
    return "Selecciona una fecha local válida.";
  }

  return null;
}

export function getAnalyticsRange(period: AnalyticsPeriod): DateRange {
  const validationError = validateAnalyticsPeriod(period);
  if (validationError) {
    throw new RangeError(validationError);
  }
  if (period.kind === "day") {
    return { from: period.date, to: period.date };
  }

  const weekday = new Date(`${period.date}T00:00:00.000Z`).getUTCDay();
  const monday = addLocalDays(period.date, -((weekday + 6) % 7));
  return { from: monday, to: addLocalDays(monday, 6) };
}

export function isDateWithinRange(date: string, range: DateRange): boolean {
  if (!isLocalDate(date)) {
    throw new RangeError("La fecha del registro no es válida.");
  }

  return date >= range.from && date <= range.to;
}

export function getTaskBlockDurationSeconds(
  block: AnalyticsCalendarBlock,
): number {
  if (block.type === "event") {
    return 0;
  }
  if (!block.taskId) {
    throw new RangeError("Un bloque de tarea debe tener una tarea asociada.");
  }

  const duration =
    parseLocalTimestamp(block.endsAtLocal) -
    parseLocalTimestamp(block.startsAtLocal);
  if (duration <= 0) {
    throw new RangeError("La hora final del bloque debe ser posterior al inicio.");
  }

  return duration / 1000;
}

export function getSessionDurationSeconds(
  session: AnalyticsSession,
  serverNow: string,
): number {
  if (!isLocalDate(session.localStartDate)) {
    throw new RangeError("La fecha local de inicio de la sesión no es válida.");
  }

  const start = Date.parse(session.startedAt);
  const end = Date.parse(session.endedAt ?? serverNow);
  if (!Number.isFinite(start) || !Number.isFinite(end)) {
    throw new RangeError("Las marcas de tiempo de la sesión no son válidas.");
  }

  return Math.max(0, (end - start) / 1000);
}

export function roundSecondsToMinutes(seconds: number): number {
  if (!Number.isFinite(seconds) || seconds < 0) {
    throw new RangeError("El tiempo en segundos debe ser no negativo.");
  }

  return Math.round(seconds / 60);
}

export function aggregateAnalytics(
  dataset: AnalyticsDataset,
  period: AnalyticsPeriod,
  serverNow: string,
): AnalyticsSummary {
  const { from, to } = getAnalyticsRange(period);
  if (!Number.isFinite(Date.parse(serverNow))) {
    throw new RangeError("La hora del servidor no es válida.");
  }

  const days = buildDates(from, to).map((date) => ({
    date,
    plannedSeconds: 0,
    actualSeconds: 0,
  }));
  const daysByDate = new Map(days.map((day) => [day.date, day]));
  const actualSecondsByTask = new Map<string, number>();
  let totalPlannedSeconds = 0;
  let totalActualSeconds = 0;

  for (const block of dataset.blocks) {
    if (block.type !== "task" || !block.taskId) {
      continue;
    }

    const date = block.startsAtLocal.replace(" ", "T").slice(0, 10);
    if (!isDateWithinRange(date, { from, to })) {
      continue;
    }

    const durationSeconds = getTaskBlockDurationSeconds(block);
    const day = daysByDate.get(date);
    if (day) {
      day.plannedSeconds += durationSeconds;
    }
    totalPlannedSeconds += durationSeconds;
  }

  for (const session of dataset.sessions) {
    const durationSeconds = getSessionDurationSeconds(session, serverNow);
    actualSecondsByTask.set(
      session.taskId,
      (actualSecondsByTask.get(session.taskId) ?? 0) + durationSeconds,
    );

    if (!isDateWithinRange(session.localStartDate, { from, to })) {
      continue;
    }

    const day = daysByDate.get(session.localStartDate);
    if (day) {
      day.actualSeconds += durationSeconds;
    }
    totalActualSeconds += durationSeconds;
  }

  const taskMetrics = dataset.tasks.map((task): AnalyticsTaskMetric => ({
    taskId: task.id,
    title: task.title,
    priority: task.priority,
    estimatedMinutes: task.estimatedMinutes,
    actualMinutes: roundSecondsToMinutes(
      actualSecondsByTask.get(task.id) ?? 0,
    ),
    archivedAt: task.archivedAt,
  }));
  const sortByTitle = (first: AnalyticsTaskMetric, second: AnalyticsTaskMetric) =>
    first.title.localeCompare(second.title, "es");

  return {
    from,
    to,
    plannedMinutes: roundSecondsToMinutes(totalPlannedSeconds),
    actualMinutes: roundSecondsToMinutes(totalActualSeconds),
    days: days.map(({ date, plannedSeconds, actualSeconds }) => ({
      date,
      plannedMinutes: roundSecondsToMinutes(plannedSeconds),
      actualMinutes: roundSecondsToMinutes(actualSeconds),
    })),
    completedTasks: taskMetrics
      .filter((task) =>
        dataset.tasks.find((source) => source.id === task.taskId)?.status ===
        "completed",
      )
      .sort(sortByTitle),
    pendingTasks: taskMetrics
      .filter((task) =>
        dataset.tasks.find((source) => source.id === task.taskId)?.status ===
        "pending",
      )
      .sort(sortByTitle),
  };
}

function buildDates(from: string, to: string): string[] {
  const dates: string[] = [];
  for (let date = from; date <= to; date = addLocalDays(date, 1)) {
    dates.push(date);
  }
  return dates;
}

function parseLocalTimestamp(value: string): number {
  const normalized = value.replace(" ", "T");
  const match = LOCAL_TIMESTAMP_PATTERN.exec(normalized);
  if (!match || !isLocalDate(match[1])) {
    throw new RangeError("La fecha y hora local del bloque no es válida.");
  }

  const midnight = Date.parse(`${match[1]}T00:00:00.000Z`);
  const hours = Number(match[2]);
  const minutes = Number(match[3]);
  const seconds = Number(match[4] ?? "0");
  const milliseconds = Number((match[5] ?? "").slice(0, 3).padEnd(3, "0"));

  return (
    midnight +
    hours * 3_600_000 +
    minutes * 60_000 +
    seconds * 1000 +
    milliseconds
  );
}
