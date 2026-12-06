import type {
  TaskLabel,
  TaskPriority,
  TaskStatus,
} from "@/features/tasks/validation";

export type TodayTask = {
  id: string;
  title: string;
  priority: TaskPriority;
  estimatedMinutes: number;
  dueDate: string | null;
  status: TaskStatus;
};

export type TodayCalendarBlock = {
  id: string;
  taskId: string | null;
  type: "task" | "event";
  title: string;
  startsAtLocal: string;
  endsAtLocal: string;
};

export type ActiveTimerSession = {
  id: string;
  taskId: string;
  startedAt: string;
};

export type TodayPageData = {
  tasks: TodayTask[];
  labels: TaskLabel[];
  activeSession: ActiveTimerSession | null;
  accumulatedSeconds: number;
  serverNow: string;
};
