import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty";
import type {
  AnalyticsDay,
  AnalyticsSummary as AnalyticsSummaryData,
  AnalyticsTaskMetric,
} from "./analytics";

const shortDateOptions: Intl.DateTimeFormatOptions = {
  day: "numeric",
  month: "short",
};

export function AnalyticsSummary({
  summary,
}: {
  summary: AnalyticsSummaryData;
}) {
  const rangeLabel =
    summary.from === summary.to
      ? formatLocalDate(summary.from, { day: "numeric", month: "long", year: "numeric" })
      : `${formatLocalDate(summary.from)} – ${formatLocalDate(summary.to, {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}`;

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="grid min-w-0 gap-4 sm:grid-cols-2">
        <MetricCard
          title="Tiempo planificado"
          description="Minutos de bloques de tareas en el período"
          value={summary.plannedMinutes}
        />
        <MetricCard
          title="Tiempo real"
          description="Sesiones agrupadas por su fecha local de inicio"
          value={summary.actualMinutes}
        />
      </div>

      <Card>
        <CardHeader>
          <h2 className="font-heading text-base leading-snug font-medium">
            Actividad diaria
          </h2>
          <CardDescription>
            {rangeLabel}. Cada bloque de tarea cuenta por separado; los eventos
            no suman minutos de trabajo.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col gap-4">
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-3 rounded-sm bg-primary"
                />
                Planificado
              </span>
              <span className="inline-flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="size-3 rounded-sm bg-accent"
                />
                Real
              </span>
            </div>
            {summary.days.map((day) => (
              <DayBar key={day.date} day={day} />
            ))}
          </div>
        </CardContent>
      </Card>

      <section aria-labelledby="completed-analytics-title">
        <h2
          id="completed-analytics-title"
          className="mb-3 font-heading text-xl font-semibold"
        >
          Tareas completadas
        </h2>
        <Card>
          <CardContent className="pt-4">
            {summary.completedTasks.length > 0 ? (
              <TaskMetricList
                tasks={summary.completedTasks}
                mode="completed"
              />
            ) : (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>No hay tareas completadas</EmptyTitle>
                  <EmptyDescription>
                    La comparación histórica aparecerá al completar tareas.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="pending-analytics-title">
        <h2
          id="pending-analytics-title"
          className="mb-3 font-heading text-xl font-semibold"
        >
          Tareas pendientes
        </h2>
        <Card>
          <CardContent className="pt-4">
            {summary.pendingTasks.length > 0 ? (
              <TaskMetricList tasks={summary.pendingTasks} mode="pending" />
            ) : (
              <Empty className="border">
                <EmptyHeader>
                  <EmptyTitle>No hay tareas pendientes</EmptyTitle>
                  <EmptyDescription>
                    Las tareas pendientes se mostrarán aquí con su tiempo real
                    acumulado.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
}

function MetricCard({
  title,
  description,
  value,
}: {
  title: string;
  description: string;
  value: number;
}) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{description}</CardDescription>
        <CardTitle>{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="font-heading text-3xl font-semibold tabular-nums">
          {value} <span className="text-base font-medium">min</span>
        </p>
      </CardContent>
    </Card>
  );
}

function DayBar({ day }: { day: AnalyticsDay }) {
  const maxMinutes = Math.max(day.plannedMinutes, day.actualMinutes, 1);
  const date = formatLocalDate(day.date);

  return (
    <div className="grid min-w-0 gap-2 sm:grid-cols-[6rem_minmax(0,1fr)_8rem] sm:items-center sm:gap-4">
      <p className="text-sm font-medium">{date}</p>
      <div
        role="img"
        aria-label={`${date}: ${day.plannedMinutes} minutos planificados y ${day.actualMinutes} minutos reales`}
        className="flex min-w-0 flex-col gap-1.5"
      >
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${(day.plannedMinutes / maxMinutes) * 100}%` }}
          />
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-accent"
            style={{ width: `${(day.actualMinutes / maxMinutes) * 100}%` }}
          />
        </div>
      </div>
      <p className="text-sm text-muted-foreground sm:text-right">
        {day.plannedMinutes} / {day.actualMinutes} min
        <span className="sr-only"> planificados y reales</span>
      </p>
    </div>
  );
}

function TaskMetricList({
  tasks,
  mode,
}: {
  tasks: AnalyticsTaskMetric[];
  mode: "completed" | "pending";
}) {
  return (
    <ul className="flex min-w-0 flex-col divide-y divide-border">
      {tasks.map((task) => {
        const progress = Math.min(
          100,
          Math.round((task.actualMinutes / task.estimatedMinutes) * 100),
        );

        return (
          <li
            key={task.taskId}
            className="flex min-w-0 flex-col gap-2 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex min-w-0 flex-wrap items-center gap-2">
                <span className="break-words font-medium">{task.title}</span>
                {task.archivedAt && <Badge variant="outline">Archivada</Badge>}
              </div>
              <span className="text-sm text-muted-foreground">
                {mode === "completed"
                  ? `Estimación total: ${task.estimatedMinutes} min`
                  : `Avance real: ${task.actualMinutes} min de ${task.estimatedMinutes} min estimados`}
              </span>
            </div>
            {mode === "completed" ? (
              <p className="shrink-0 text-sm font-medium tabular-nums">
                Real: {task.actualMinutes} min
              </p>
            ) : (
              <div className="flex w-full shrink-0 flex-col gap-1 sm:w-40">
                <div
                  role="progressbar"
                  aria-label={`Avance real de ${task.title}`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={progress}
                  className="h-2 overflow-hidden rounded-full bg-muted"
                >
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${progress}%` }}
                  />
                </div>
                <span className="text-right text-xs text-muted-foreground">
                  {progress}% del estimado
                </span>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function formatLocalDate(
  date: string,
  options?: Intl.DateTimeFormatOptions,
): string {
  const value = new Date(`${date}T00:00:00`);
  return new Intl.DateTimeFormat("es", options ?? shortDateOptions).format(value);
}
