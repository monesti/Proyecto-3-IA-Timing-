import type { TaskPriority } from "@/features/tasks/validation";

const priorityOrder: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

export function getLocalDateString(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

export function isLocalDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
}

export function nextLocalDate(value: string): string {
  if (!isLocalDate(value)) {
    throw new RangeError("La fecha local debe tener el formato AAAA-MM-DD.");
  }

  const date = new Date(`${value}T00:00:00.000Z`);
  date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}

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
