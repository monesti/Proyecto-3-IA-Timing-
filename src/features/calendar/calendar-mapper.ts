import { isLocalDateTime } from "./calendar-validation";
import type { CalendarBlock } from "./types";

export type CalendarBlockRow = {
  id: string;
  task_id: string | null;
  type: string;
  title: string;
  starts_at_local: string;
  ends_at_local: string;
};

export function mapCalendarBlock(row: CalendarBlockRow): CalendarBlock | null {
  const startsAtLocal = row.starts_at_local.replace(" ", "T");
  const endsAtLocal = row.ends_at_local.replace(" ", "T");
  const startsAtMinute = startsAtLocal.slice(0, 16);
  const endsAtMinute = endsAtLocal.slice(0, 16);

  if (
    (row.type !== "task" && row.type !== "event") ||
    (row.type === "task" && row.task_id === null) ||
    (row.type === "event" && row.task_id !== null) ||
    !isLocalDateTime(startsAtMinute) ||
    !isLocalDateTime(endsAtMinute) ||
    endsAtMinute <= startsAtMinute
  ) {
    return null;
  }

  return {
    id: row.id,
    taskId: row.task_id,
    type: row.type,
    title: row.title,
    startsAtLocal,
    endsAtLocal,
  };
}
