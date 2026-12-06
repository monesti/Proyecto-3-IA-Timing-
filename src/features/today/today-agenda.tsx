"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Check, Clock3, ListTodo } from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import {
  completeTask,
  getTodayCalendarBlocks,
  pauseTimerSession,
  startTimerSession,
} from "@/features/timer/actions";
import {
  comparePendingTasks,
  formatLocalDate,
  getLocalDateString,
} from "@/features/timer/timer-state";
import { TimerControls } from "@/features/timer/timer-controls";
import type { TimerActionResult } from "@/features/timer/actions";
import type {
  ActiveTimerSession,
  TodayCalendarBlock,
  TodayPageData,
  TodayTask,
} from "./types";
import { TodaySummary } from "./today-summary";

const priorityLabels = {
  high: "Alta",
  medium: "Media",
  low: "Baja",
} as const;

export function TodayAgenda({ data }: { data: TodayPageData }) {
  const router = useRouter();
  const [localDate, setLocalDate] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [calendarBlocks, setCalendarBlocks] = useState<TodayCalendarBlock[]>([]);
  const [blocksLoaded, setBlocksLoaded] = useState(false);
  const [blocksError, setBlocksError] = useState("");
  const [actionError, setActionError] = useState("");
  const [actionMessage, setActionMessage] = useState("");
  const [actionPending, setActionPending] = useState(false);
  const [syncVersion, setSyncVersion] = useState(0);
  const [syncMessage, setSyncMessage] = useState("");

  useEffect(() => {
    setLocalDate(getLocalDateString(new Date()));
    setOnline(navigator.onLine);

    function handleOffline() {
      setOnline(false);
      setSyncMessage("");
    }

    function handleOnline() {
      setOnline(true);
      setSyncMessage("Conexión restablecida. Sincronizando tu agenda.");
      setSyncVersion((current) => current + 1);
      setLocalDate(getLocalDateString(new Date()));
      router.refresh();
    }

    const dateInterval = window.setInterval(() => {
      const currentDate = getLocalDateString(new Date());
      setLocalDate((previous) =>
        previous === currentDate ? previous : currentDate,
      );
    }, 30_000);

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);

    return () => {
      window.clearInterval(dateInterval);
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
    };
  }, [router]);

  useEffect(() => {
    if (!localDate || !online || !navigator.onLine) {
      setBlocksLoaded(false);
      return;
    }

    let active = true;
    setBlocksLoaded(false);
    setBlocksError("");

    void getTodayCalendarBlocks(localDate)
      .then((result) => {
        if (!active) {
          return;
        }

        if (!result.ok) {
          setBlocksError(result.message);
          setBlocksLoaded(true);
          return;
        }

        setCalendarBlocks(result.blocks);
        setBlocksLoaded(true);
        setBlocksError("");
        if (syncVersion > 0) {
          setSyncMessage("Conexión restablecida. La agenda está sincronizada.");
        }
      })
      .catch((error: unknown) => {
        if (error instanceof Error && active) {
          setBlocksError(
            "No se pudo sincronizar la agenda. Comprueba tu conexión e inténtalo de nuevo.",
          );
          setBlocksLoaded(true);
        } else if (!(error instanceof Error)) {
          throw error;
        }
      });

    return () => {
      active = false;
    };
  }, [localDate, online, syncVersion]);

  const tasksById = useMemo(
    () => new Map(data.tasks.map((task) => [task.id, task])),
    [data.tasks],
  );
  const activeTask = data.activeSession
    ? tasksById.get(data.activeSession.taskId) ?? null
    : null;
  const scheduledTaskIds = useMemo(
    () =>
      new Set(
        calendarBlocks
          .filter((block) => block.type === "task" && block.taskId)
          .map((block) => block.taskId),
      ),
    [calendarBlocks],
  );
  const unscheduledTasks = useMemo(
    () =>
      data.tasks
        .filter(
          (task) =>
            task.status === "pending" && !scheduledTaskIds.has(task.id),
        )
        .sort(comparePendingTasks),
    [data.tasks, scheduledTaskIds],
  );
  const overdueTasks = localDate
    ? data.tasks.filter(
        (task) =>
          task.status === "pending" &&
          task.dueDate !== null &&
          task.dueDate < localDate,
      )
    : [];
  const dueTodayTasks = localDate
    ? data.tasks.filter(
        (task) =>
          task.status === "pending" &&
          task.dueDate !== null &&
          task.dueDate === localDate,
      )
    : [];

  async function runAction(
    action: () => Promise<TimerActionResult>,
  ): Promise<void> {
    if (!online || !navigator.onLine) {
      setActionError("Conéctate a Internet para cambiar el temporizador.");
      return;
    }

    setActionError("");
    setActionMessage("");
    setActionPending(true);

    try {
      const result = await action();
      if (!result.ok) {
        setActionError(result.message);
        return;
      }

      setActionMessage(result.message);
    } catch (error: unknown) {
      if (error instanceof Error) {
        setActionError(
          "No se pudo sincronizar el cambio. Revisa tu conexión e inténtalo de nuevo.",
        );
      } else {
        throw error;
      }
    } finally {
      setActionPending(false);
    }
  }

  function startTask(taskId: string) {
    if (!localDate) {
      setActionError("Espera a que se cargue la fecha local para iniciar.");
      return;
    }
    void runAction(() => startTimerSession(taskId, localDate));
  }

  function pauseActiveSession(session: ActiveTimerSession | null) {
    if (session) {
      void runAction(() => pauseTimerSession(session.id));
    }
  }

  function completeActiveTask(task: TodayTask | null) {
    if (task) {
      void runAction(() => completeTask(task.id));
    }
  }

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium text-muted-foreground">Fecha local</p>
        <time
          dateTime={localDate ?? undefined}
          className="text-lg font-medium capitalize"
        >
          {localDate ? formatLocalDate(localDate) : "Cargando fecha local…"}
        </time>
      </div>

      {!online && (
        <Alert variant="destructive" role="status">
          <AlertTitle>Sin conexión a Internet</AlertTitle>
          <AlertDescription>
            El temporizador sigue según la última marca del servidor. Iniciar,
            pausar y completar estarán disponibles cuando vuelva la conexión.
          </AlertDescription>
        </Alert>
      )}
      {syncMessage && online && (
        <p role="status" className="text-sm text-muted-foreground">
          {syncMessage}
        </p>
      )}
      {actionError && (
        <Alert variant="destructive">
          <AlertTitle>No se pudo sincronizar el cambio</AlertTitle>
          <AlertDescription>{actionError}</AlertDescription>
        </Alert>
      )}
      {actionMessage && (
        <p role="status" className="text-sm text-muted-foreground">
          {actionMessage}
        </p>
      )}

      <TimerControls
        activeSession={data.activeSession}
        taskTitle={activeTask?.title ?? null}
        serverNow={data.serverNow}
        online={online}
        pending={actionPending}
        onPause={() => pauseActiveSession(data.activeSession)}
        onComplete={() => completeActiveTask(activeTask)}
      />

      {localDate && (
        <TodaySummary tasks={data.tasks} blocks={calendarBlocks} />
      )}

      {(overdueTasks.length > 0 || dueTodayTasks.length > 0) && (
        <div className="flex flex-col gap-2">
          {overdueTasks.length > 0 && (
            <Alert variant="destructive">
              <AlertTitle>
                {overdueTasks.length === 1
                  ? "Tienes una tarea vencida"
                  : `Tienes ${overdueTasks.length} tareas vencidas`}
              </AlertTitle>
              <AlertDescription>
                {overdueTasks.map((task) => task.title).join(", ")}
              </AlertDescription>
            </Alert>
          )}
          {dueTodayTasks.length > 0 && (
            <Alert className="border-warning bg-warning-soft text-warning-foreground">
              <AlertTitle>
                {dueTodayTasks.length === 1
                  ? "Una tarea vence hoy"
                  : `${dueTodayTasks.length} tareas vencen hoy`}
              </AlertTitle>
              <AlertDescription className="text-warning-foreground">
                {dueTodayTasks.map((task) => task.title).join(", ")}
              </AlertDescription>
            </Alert>
          )}
        </div>
      )}

      <section aria-labelledby="today-agenda-heading" className="flex flex-col gap-4">
        <div>
          <h2
            id="today-agenda-heading"
            className="text-xl font-semibold tracking-tight"
          >
            Agenda de hoy
          </h2>
          <p className="text-sm text-muted-foreground">
            Actividades ordenadas por hora de inicio.
          </p>
        </div>

        {!blocksLoaded ? (
          <p role="status" className="rounded-xl border border-border bg-card px-4 py-5 text-sm text-muted-foreground">
            {online ? "Cargando agenda…" : "La agenda se actualizará al reconectar."}
          </p>
        ) : blocksError ? (
          <Alert variant="destructive">
            <AlertTitle>No se pudo cargar la agenda</AlertTitle>
            <AlertDescription>{blocksError}</AlertDescription>
          </Alert>
        ) : calendarBlocks.length === 0 ? (
          <Empty className="border border-dashed bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <CalendarDays aria-hidden="true" />
              </EmptyMedia>
              <EmptyTitle role="heading" aria-level={3}>
                No hay actividades planificadas para hoy
              </EmptyTitle>
              <EmptyDescription>
                Inicia una tarea pendiente o crea una tarea para organizar tu día.
              </EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ol
            aria-label="Agenda de hoy"
            className="divide-y divide-border rounded-xl border border-border bg-card px-4 sm:px-5"
          >
            {[...calendarBlocks]
              .sort((first, second) =>
                first.startsAtLocal.localeCompare(second.startsAtLocal),
              )
              .map((block) => (
                <ScheduledActivity
                  key={block.id}
                  block={block}
                  task={block.taskId ? tasksById.get(block.taskId) ?? null : null}
                  activeTaskId={data.activeSession?.taskId ?? null}
                  online={online}
                  pending={actionPending}
                  onStart={startTask}
                />
              ))}
          </ol>
        )}
      </section>

      <section
        aria-labelledby="unscheduled-heading"
        className="flex flex-col gap-4"
      >
        <div>
          <h2
            id="unscheduled-heading"
            className="text-xl font-semibold tracking-tight"
          >
            Pendientes sin horario
          </h2>
          <p className="text-sm text-muted-foreground">
            Ordenadas por prioridad y fecha límite.
          </p>
        </div>
        {unscheduledTasks.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border bg-card px-4 py-5 text-sm text-muted-foreground">
            No tienes tareas pendientes sin horario.
          </p>
        ) : (
          <ul
            aria-label="Tareas pendientes sin horario"
            className="divide-y divide-border rounded-xl border border-border bg-card px-4 sm:px-5"
          >
            {unscheduledTasks.map((task) => (
              <TaskActivity
                key={task.id}
                task={task}
                activeTaskId={data.activeSession?.taskId ?? null}
                online={online}
                pending={actionPending}
                onStart={startTask}
              />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function ScheduledActivity({
  block,
  task,
  activeTaskId,
  online,
  pending,
  onStart,
}: {
  block: TodayCalendarBlock;
  task: TodayTask | null;
  activeTaskId: string | null;
  online: boolean;
  pending: boolean;
  onStart: (taskId: string) => void;
}) {
  const isCompleted = task?.status === "completed";
  const isActive = task?.id === activeTaskId;

  return (
    <li
      className={`flex min-w-0 flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between ${
        isCompleted ? "text-muted-foreground" : ""
      }`}
    >
      <div className="flex min-w-0 items-start gap-3">
        {isCompleted ? (
          <Check aria-hidden="true" className="mt-1 size-4 shrink-0" />
        ) : (
          <Clock3 aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
        )}
        <div className="min-w-0 flex-1">
          <h3
            className={`break-words font-medium ${
              isCompleted ? "line-through" : "text-foreground"
            }`}
          >
            {block.type === "task" ? task?.title ?? block.title : block.title}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
            <span>
              {formatLocalTime(block.startsAtLocal)}–{formatLocalTime(block.endsAtLocal)}
            </span>
            <Badge variant={block.type === "event" ? "secondary" : "outline"}>
              {block.type === "event" ? "Evento" : "Tarea"}
            </Badge>
            {task && <Badge variant="outline">{priorityLabels[task.priority]}</Badge>}
            {isCompleted && <Badge variant="secondary">Completada</Badge>}
            {isActive && <Badge variant="secondary">En curso</Badge>}
          </div>
        </div>
      </div>
      {task?.status === "pending" && !isActive && (
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-auto"
          disabled={!online || pending}
          aria-busy={pending}
          onClick={() => onStart(task.id)}
        >
          <Clock3 aria-hidden="true" data-icon="inline-start" />
          Iniciar
        </Button>
      )}
    </li>
  );
}

function TaskActivity({
  task,
  activeTaskId,
  online,
  pending,
  onStart,
}: {
  task: TodayTask;
  activeTaskId: string | null;
  online: boolean;
  pending: boolean;
  onStart: (taskId: string) => void;
}) {
  const isActive = task.id === activeTaskId;

  return (
    <li className="flex min-w-0 flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <ListTodo aria-hidden="true" className="mt-1 size-4 shrink-0 text-primary" />
        <div className="min-w-0 flex-1">
          <h3 className="break-words font-medium">{task.title}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge
              variant={
                task.priority === "high"
                  ? "destructive"
                  : task.priority === "medium"
                    ? "secondary"
                    : "outline"
              }
            >
              {priorityLabels[task.priority]}
            </Badge>
            <span>{task.estimatedMinutes} min estimados</span>
            {task.dueDate && <span>Vence: {formatDueDate(task.dueDate)}</span>}
            {isActive && <Badge variant="secondary">En curso</Badge>}
          </div>
        </div>
      </div>
      {!isActive && (
        <Button
          type="button"
          variant="outline"
          className="w-full sm:w-auto"
          disabled={!online || pending}
          aria-busy={pending}
          onClick={() => onStart(task.id)}
        >
          <Clock3 aria-hidden="true" data-icon="inline-start" />
          Iniciar
        </Button>
      )}
    </li>
  );
}

function formatLocalTime(value: string) {
  const normalized = value.replace(" ", "T");
  return new Intl.DateTimeFormat("es", {
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(normalized));
}

function formatDueDate(value: string) {
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}
