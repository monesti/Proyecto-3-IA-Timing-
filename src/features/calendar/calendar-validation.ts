import { addLocalDays, isLocalDate } from "../../lib/local-date";
import type {
  CalendarBlock,
  CalendarBlockErrors,
  CalendarBlockInput,
} from "./types";

const LOCAL_DATE_TIME_PATTERN =
  /^(\d{4}-\d{2}-\d{2})T([01]\d|2[0-3]):([0-5]\d)$/;

export function isLocalDateTime(value: string): boolean {
  const match = LOCAL_DATE_TIME_PATTERN.exec(value);
  return Boolean(match && isLocalDate(match[1]));
}

export function addLocalMinutes(value: string, minutes: number): string {
  if (!isLocalDateTime(value) || !Number.isSafeInteger(minutes) || minutes <= 0) {
    throw new RangeError("La fecha, hora y duración deben ser válidas.");
  }

  const end = new Date(`${value}:00.000Z`);
  end.setUTCMinutes(end.getUTCMinutes() + minutes);
  if (!Number.isFinite(end.getTime())) {
    throw new RangeError("No se pudo calcular una hora final válida.");
  }

  const result = end.toISOString().slice(0, 16);
  if (!isLocalDateTime(result)) {
    throw new RangeError("La hora final queda fuera del rango permitido.");
  }

  return result;
}

export function validateCalendarBlockInput(
  input: CalendarBlockInput,
): CalendarBlockErrors {
  const errors: CalendarBlockErrors = {};

  if (input.type !== "task" && input.type !== "event") {
    errors.type = "Selecciona un tipo de bloque válido.";
  }

  if (input.type === "task" && !input.taskId) {
    errors.taskId = "Selecciona la tarea que ocupará este horario.";
  }

  if (input.type === "event" && input.taskId) {
    errors.taskId = "Los eventos independientes no deben tener una tarea asociada.";
  }

  if (!input.title.trim()) {
    errors.title =
      input.type === "task"
        ? "La tarea seleccionada no tiene un título válido."
        : "Escribe un nombre para el evento.";
  }

  if (!isLocalDateTime(input.startsAtLocal)) {
    errors.startsAtLocal = "Selecciona una fecha y hora de inicio válidas.";
  }

  if (!isLocalDateTime(input.endsAtLocal)) {
    errors.endsAtLocal = "Selecciona una fecha y hora de fin válidas.";
  }

  if (
    isLocalDateTime(input.startsAtLocal) &&
    isLocalDateTime(input.endsAtLocal) &&
    input.endsAtLocal <= input.startsAtLocal
  ) {
    errors.endsAtLocal = "La hora final debe ser posterior a la hora inicial.";
  }

  return errors;
}

export function getWeekStart(value: string): string {
  if (!isLocalDate(value)) {
    throw new RangeError("La fecha debe tener el formato AAAA-MM-DD.");
  }

  const weekday = new Date(`${value}T00:00:00.000Z`).getUTCDay();
  const daysSinceMonday = (weekday + 6) % 7;
  return addLocalDays(value, -daysSinceMonday);
}

export function getWeekDates(weekStart: string): string[] {
  if (!isLocalDate(weekStart) || getWeekStart(weekStart) !== weekStart) {
    throw new RangeError("La semana debe comenzar en lunes.");
  }

  return Array.from({ length: 7 }, (_, index) => addLocalDays(weekStart, index));
}

export function shiftWeek(weekStart: string, direction: -1 | 1): string {
  if (!isLocalDate(weekStart) || getWeekStart(weekStart) !== weekStart) {
    throw new RangeError("La semana debe comenzar en lunes.");
  }

  return addLocalDays(weekStart, direction * 7);
}

export function formatWeekRange(weekStart: string): string {
  const dates = getWeekDates(weekStart);
  const first = new Date(`${dates[0]}T00:00:00.000Z`);
  const last = new Date(`${dates[6]}T00:00:00.000Z`);
  const firstLabel = new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(first);
  const lastLabel = new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(last);

  return `${firstLabel} – ${lastLabel}`;
}

export function formatCalendarDay(value: string): string {
  const date = new Date(`${value}T00:00:00.000Z`);
  const label = new Intl.DateTimeFormat("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(date);

  return label.charAt(0).toLocaleUpperCase("es") + label.slice(1);
}

export function formatCalendarTime(value: string): string {
  return value.slice(11, 16);
}

export function toDateTimeLocalInput(value: string): string {
  return value.slice(0, 16);
}

export function findCalendarOverlaps(
  input: Pick<CalendarBlockInput, "startsAtLocal" | "endsAtLocal">,
  blocks: CalendarBlock[],
  ignoredBlockId?: string,
): CalendarBlock[] {
  if (
    !isLocalDateTime(input.startsAtLocal) ||
    !isLocalDateTime(input.endsAtLocal) ||
    input.endsAtLocal <= input.startsAtLocal
  ) {
    return [];
  }

  return blocks.filter((block) => {
    if (block.id === ignoredBlockId) {
      return false;
    }

    const startsAtLocal = toDateTimeLocalInput(block.startsAtLocal);
    const endsAtLocal = toDateTimeLocalInput(block.endsAtLocal);

    return (
      startsAtLocal < input.endsAtLocal && endsAtLocal > input.startsAtLocal
    );
  });
}
