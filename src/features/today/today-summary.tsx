import { CalendarCheck2, ListTodo } from "lucide-react";

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { TodayCalendarBlock, TodayTask } from "./types";

export function TodaySummary({
  tasks,
  blocks,
}: {
  tasks: TodayTask[];
  blocks: TodayCalendarBlock[];
}) {
  const scheduledTasks = new Set(
    blocks
      .filter((block) => block.type === "task" && block.taskId)
      .map((block) => block.taskId),
  );
  const pendingTasks = tasks.filter((task) => task.status === "pending");
  const completedTasks = tasks.filter((task) => task.status === "completed");
  const unscheduledTasks = pendingTasks.filter(
    (task) => !scheduledTasks.has(task.id),
  );

  return (
    <section aria-label="Resumen del día" className="grid gap-3 sm:grid-cols-2">
      <Card className="shadow-none">
        <CardHeader className="flex-row items-center gap-3 pb-0">
          <CalendarCheck2 aria-hidden="true" className="text-primary" />
          <CardTitle>Agenda</CardTitle>
        </CardHeader>
        <CardContent className="pt-2 text-sm text-muted-foreground">
          {blocks.length} {blocks.length === 1 ? "actividad planificada" : "actividades planificadas"}
        </CardContent>
      </Card>
      <Card className="shadow-none">
        <CardHeader className="flex-row items-center gap-3 pb-0">
          <ListTodo aria-hidden="true" className="text-primary" />
          <CardTitle>Tareas</CardTitle>
        </CardHeader>
        <CardContent className="pt-2 text-sm text-muted-foreground">
          {pendingTasks.length} pendientes, {completedTasks.length} completadas
          {unscheduledTasks.length > 0 &&
            `; ${unscheduledTasks.length} sin horario`}
        </CardContent>
      </Card>
    </section>
  );
}
