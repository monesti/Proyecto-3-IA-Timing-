import type { TaskPriority } from "@/features/tasks/validation";
import {
  getLocalDateString,
  isLocalDate,
  nextLocalDate,
} from "../../lib/local-date";

export { getLocalDateString, isLocalDate, nextLocalDate } from "../../lib/local-date";

const priorityOrder: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function formatLocalDate(value: string): string {
  if (!isLocalDate(value)) {
    throw new RangeError("La fecha local debe tener el formato AAAA-MM-DD.");
  }

  return new Intl.DateTimeFormat("es", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}

export function comparePendingTasks(
  first: {
    priority: TaskPriority;
    dueDate: string | null;
    title: string;
  },
  second: {
    priority: TaskPriority;
    dueDate: string | null;
    title: string;
  },
): number {
  const priorityDifference =
    priorityOrder[first.priority] - priorityOrder[second.priority];
  if (priorityDifference !== 0) {
    return priorityDifference;
  }

  if (first.dueDate === null && second.dueDate !== null) {
    return 1;
  }
  if (first.dueDate !== null && second.dueDate === null) {
    return -1;
  }
  if (first.dueDate && second.dueDate && first.dueDate !== second.dueDate) {
    return first.dueDate.localeCompare(second.dueDate);
  }

  return first.title.localeCompare(second.title, "es");
}
