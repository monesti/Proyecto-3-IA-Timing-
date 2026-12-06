"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, ListTodo, RotateCcw, Timer } from "lucide-react";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty";
import { deleteOrArchiveTask, toggleTaskStatus } from "./actions";
import { TaskFilters, type TaskFilterState } from "./task-filters";
import { TaskForm } from "./task-form";
import type { TaskLabel, TaskPriority, TaskRecord } from "./validation";

const priorityOrder: Record<TaskPriority, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const priorityLabels: Record<TaskPriority, string> = {
  high: "Alta",
  medium: "Media",
  low: "Baja",
};

export function TaskList({
  tasks,
  labels,
}: {
  tasks: TaskRecord[];
  labels: TaskLabel[];
}) {
  const [filters, setFilters] = useState<TaskFilterState>({
    priority: "all",
    dueDate: "",
    labelId: "",
  });
  const [notice, setNotice] = useState("");

  const filteredTasks = [...tasks]
    .filter((task) => filters.priority === "all" || task.priority === filters.priority)
    .filter((task) => !filters.dueDate || task.dueDate === filters.dueDate)
    .filter(
      (task) =>
        !filters.labelId ||
        task.labels.some((label) => label.id === filters.labelId),
    )
    .sort(compareTasks);
  const pendingTasks = filteredTasks.filter((task) => task.status === "pending");
  const completedTasks = filteredTasks.filter(
    (task) => task.status === "completed",
  );
  const filtersActive =
    filters.priority !== "all" || Boolean(filters.dueDate) || Boolean(filters.labelId);

  function showNotice(message: string) {
    setNotice(message);
  }

  return (
    <div className="flex flex-col gap-8">
      {notice && (
        <p
          role="status"
          className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-foreground"
        >
          {notice}
        </p>
      )}

      <TaskFilters
        labels={labels}
        filters={filters}
        onChange={setFilters}
        onClear={() =>
          setFilters({ priority: "all", dueDate: "", labelId: "" })
        }
      />

      {tasks.length === 0 ? (
        <Empty className="min-h-64 border border-dashed bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListTodo aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle role="heading" aria-level={2}>
              Aún no hay tareas
            </EmptyTitle>
            <EmptyDescription>
              Crea una tarea para definir qué quieres completar y cuánto tiempo
              estimas que necesitarás.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <TaskForm labels={labels} size="default" />
          </EmptyContent>
        </Empty>
      ) : filteredTasks.length === 0 ? (
        <Empty className="min-h-56 border border-dashed bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ListTodo aria-hidden="true" />
            </EmptyMedia>
            <EmptyTitle role="heading" aria-level={2}>
              No hay tareas con estos filtros
            </EmptyTitle>
            <EmptyDescription>
              Cambia los filtros o límpialos para ver tus tareas.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                setFilters({ priority: "all", dueDate: "", labelId: "" })
              }
            >
              Limpiar filtros
            </Button>
          </EmptyContent>
        </Empty>
      ) : (
        <>
          <TaskSection
            title="Pendientes"
            tasks={pendingTasks}
            labels={labels}
            onStatusChange={showNotice}
            onTaskRemoved={showNotice}
            showEmpty={filtersActive}
          />
          <TaskSection
            title="Completadas"
            tasks={completedTasks}
            labels={labels}
            onStatusChange={showNotice}
            onTaskRemoved={showNotice}
            showEmpty={filtersActive}
          />
        </>
      )}
    </div>
  );
}

function TaskSection({
  title,
  tasks,
  labels,
  onStatusChange,
  onTaskRemoved,
  showEmpty,
}: {
  title: string;
  tasks: TaskRecord[];
  labels: TaskLabel[];
  onStatusChange: (message: string) => void;
  onTaskRemoved: (message: string) => void;
  showEmpty: boolean;
}) {
  const headingId = `tasks-${title.toLowerCase()}`;

  return (
    <section aria-labelledby={headingId} className="flex flex-col gap-3">
      <h2 id={headingId} className="text-xl font-semibold tracking-tight">
        {title} <span className="text-base font-normal text-muted-foreground">({tasks.length})</span>
      </h2>
      {tasks.length === 0 ? (
        <p className="rounded-lg border border-dashed border-border bg-card px-4 py-5 text-sm text-muted-foreground">
          {showEmpty
            ? `No hay tareas ${title.toLowerCase()} con estos filtros.`
            : `No hay tareas ${title.toLowerCase()}.`}
        </p>
      ) : (
        <ul
          aria-label={`Tareas ${title.toLowerCase()}`}
          className="divide-y divide-border rounded-xl border border-border bg-card px-4 sm:px-5"
        >
          {tasks.map((task) => (
            <TaskRow
              key={task.id}
              task={task}
              labels={labels}
              onStatusChange={onStatusChange}
              onTaskRemoved={onTaskRemoved}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function TaskRow({
  task,
  labels,
  onStatusChange,
  onTaskRemoved,
}: {
  task: TaskRecord;
  labels: TaskLabel[];
  onStatusChange: (message: string) => void;
  onTaskRemoved: (message: string) => void;
}) {
  const isCompleted = task.status === "completed";
  const priorityVariant =
    task.priority === "high"
      ? "destructive"
      : task.priority === "medium"
        ? "secondary"
        : "outline";

  return (
    <li className="flex min-w-0 flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <TaskStatusButton task={task} onStatusChange={onStatusChange} />
        <div className="min-w-0 flex-1">
          <h3
            className={
              isCompleted
                ? "break-words text-base font-medium text-muted-foreground line-through"
                : "break-words text-base font-medium"
            }
          >
            {task.title}
          </h3>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            <Badge variant={priorityVariant}>{priorityLabels[task.priority]}</Badge>
            {isCompleted && <Badge variant="outline">Completada</Badge>}
            <span className="inline-flex items-center gap-1">
              <Timer aria-hidden="true" className="size-4" />
              {task.estimatedMinutes} min
            </span>
            {task.dueDate && (
              <span>Fecha límite: {formatDueDate(task.dueDate)}</span>
            )}
          </div>
          {task.labels.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {task.labels.map((label) => (
                <Badge key={label.id} variant="outline" className="rounded-full">
                  {label.name}
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 pl-12 sm:shrink-0 sm:pl-0">
        <TaskForm
          labels={labels}
          task={task}
          variant="outline"
          size="sm"
        />
        <TaskRemoval task={task} onTaskRemoved={onTaskRemoved} />
      </div>
    </li>
  );
}

function TaskStatusButton({
  task,
  onStatusChange,
}: {
  task: TaskRecord;
  onStatusChange: (message: string) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const isCompleted = task.status === "completed";

  function handleClick() {
    setError("");
    startTransition(async () => {
      const result = await toggleTaskStatus(task.id);
      if (!result.ok) {
        setError(result.message);
        return;
      }

      onStatusChange(result.message);
      router.refresh();
    });
  }

  return (
    <div className="flex shrink-0 flex-col items-center gap-1">
      <Button
        type="button"
        variant={isCompleted ? "secondary" : "outline"}
        size="icon-sm"
        aria-label={
          isCompleted
            ? `Marcar ${task.title} como pendiente`
            : `Marcar ${task.title} como completada`
        }
        aria-busy={pending}
        disabled={pending}
        onClick={handleClick}
      >
        {isCompleted ? (
          <RotateCcw aria-hidden="true" data-icon="inline-start" />
        ) : (
          <Check aria-hidden="true" data-icon="inline-start" />
        )}
      </Button>
      {error && (
        <span role="alert" className="max-w-40 text-center text-xs text-destructive">
          {error}
        </span>
      )}
    </div>
  );
}

function TaskRemoval({
  task,
  onTaskRemoved,
}: {
  task: TaskRecord;
  onTaskRemoved: (message: string) => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const willArchive = task.hasSessions;

  function handleRemove() {
    setError("");
    startTransition(async () => {
      const result = await deleteOrArchiveTask(task.id);
      if (!result.ok) {
        setError(result.message);
        return;
      }

      setOpen(false);
      onTaskRemoved(result.message);
      router.refresh();
    });
  }

  return (
    <AlertDialog
      open={open}
      onOpenChange={(nextOpen) => {
        setOpen(nextOpen);
        if (nextOpen) {
          setError("");
        }
      }}
    >
      <AlertDialogTrigger
        render={
          <Button
            type="button"
            variant="outline"
            size="sm"
            aria-label={`${willArchive ? "Archivar" : "Eliminar"} ${task.title}`}
          />
        }
      >
        {willArchive ? "Archivar" : "Eliminar"}
      </AlertDialogTrigger>
      <AlertDialogContent className="w-[calc(100%-2rem)]">
        <AlertDialogHeader>
          <AlertDialogTitle>
            {willArchive ? "Archivar tarea" : "Eliminar tarea"}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {willArchive
              ? "La tarea se ocultará de la lista y conservará sus sesiones registradas."
              : "Esta tarea se eliminará de forma permanente porque aún no tiene sesiones."}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <Alert variant="destructive">
            <AlertTitle>No se pudo completar la acción</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            variant={willArchive ? "default" : "destructive"}
            disabled={pending}
            onClick={(event) => {
              event.preventDefault();
              handleRemove();
            }}
          >
            {pending
              ? "Procesando…"
              : willArchive
                ? "Archivar tarea"
                : "Eliminar tarea"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

function compareTasks(first: TaskRecord, second: TaskRecord) {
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

function formatDueDate(value: string) {
  return new Intl.DateTimeFormat("es", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00.000Z`));
}
