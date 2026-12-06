"use client";

import { useEffect, useMemo, useState, useTransition } from "react";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from "lucide-react";

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
import { Separator } from "@/components/ui/separator";
import { cn } from "@/lib/utils";
import { useLocalDate } from "@/lib/use-local-date";
import { deleteCalendarBlock } from "./actions";
import { CalendarBlockForm } from "./calendar-block-form";
import {
  formatCalendarDay,
  formatCalendarTime,
  formatWeekRange,
  getWeekDates,
  getWeekStart,
  shiftWeek,
} from "./calendar-validation";
import { getCalendarBlocks } from "./queries";
import type {
  CalendarBlock,
  CalendarMutationResult,
  CalendarTaskOption,
} from "./types";

const EMPTY_BLOCKS: CalendarBlock[] = [];

export function WeekAgenda({ tasks }: { tasks: CalendarTaskOption[] }) {
  const localDate = useLocalDate();
  const [selectedWeekStart, setSelectedWeekStart] = useState<string | null>(
    null,
  );
  const weekStart = useMemo(
    () =>
      selectedWeekStart ??
      (localDate ? getWeekStart(localDate) : null),
    [localDate, selectedWeekStart],
  );
  const [loadState, setLoadState] = useState<{
    weekStart: string;
    blocks: CalendarBlock[];
    error: string;
  } | null>(null);
  const [operationError, setOperationError] = useState("");
  const [overlapNotice, setOverlapNotice] = useState<CalendarBlock[]>([]);
  const [pending, startTransition] = useTransition();
  const currentLoad = loadState?.weekStart === weekStart ? loadState : null;
  const blocks = currentLoad?.blocks ?? EMPTY_BLOCKS;
  const loadError = currentLoad?.error ?? "";

  useEffect(() => {
    if (!weekStart) {
      return;
    }

    let active = true;
    startTransition(async () => {
      try {
        const result = await getCalendarBlocks(weekStart);
        if (!active) {
          return;
        }

        setLoadState({
          weekStart,
          blocks: result.ok ? result.blocks : [],
          error: result.ok ? "" : result.message,
        });
      } catch (error) {
        if (error instanceof Error && active) {
          setLoadState({
            weekStart,
            blocks: [],
            error:
              "No se pudo cargar el calendario. Comprueba tu conexión e inténtalo de nuevo.",
          });
        } else if (!(error instanceof Error)) {
          throw error;
        }
      }
    });

    return () => {
      active = false;
    };
  }, [weekStart]);

  const weekDates = useMemo(
    () => (weekStart ? getWeekDates(weekStart) : []),
    [weekStart],
  );
  const blocksByDate = useMemo(() => {
    const groups = new Map<string, CalendarBlock[]>();
    for (const date of weekDates) {
      groups.set(date, []);
    }

    for (const block of blocks) {
      const date = block.startsAtLocal.slice(0, 10);
      const dayBlocks = groups.get(date);
      if (dayBlocks) {
        dayBlocks.push(block);
      }
    }

    for (const dayBlocks of groups.values()) {
      dayBlocks.sort((first, second) =>
        first.startsAtLocal.localeCompare(second.startsAtLocal),
      );
    }

    return groups;
  }, [blocks, weekDates]);

  function showSavedBlock(
    result: Extract<CalendarMutationResult, { ok: true }>,
  ) {
    if (result.block) {
      const savedBlock = result.block;
      const savedWeek = getWeekStart(savedBlock.startsAtLocal.slice(0, 10));
      if (savedWeek !== weekStart) {
        setSelectedWeekStart(savedWeek);
      } else {
        setLoadState((current) => {
          const currentBlocks =
            current?.weekStart === savedWeek ? current.blocks : [];
          const next = currentBlocks.filter(
            (block) => block.id !== savedBlock.id,
          );
          return {
            weekStart: savedWeek,
            blocks: [...next, savedBlock].sort((a, b) =>
              a.startsAtLocal.localeCompare(b.startsAtLocal),
            ),
            error: "",
          };
        });
      }
    }
    setOverlapNotice(result.overlaps);
    setOperationError("");
  }

  function moveWeek(direction: -1 | 1) {
    if (!weekStart) {
      return;
    }
    setOperationError("");
    setOverlapNotice([]);
    setSelectedWeekStart(shiftWeek(weekStart, direction));
  }

  function showDeletedBlock(blockId: string) {
    if (weekStart) {
      setLoadState((current) => {
        if (current?.weekStart !== weekStart) {
          return current;
        }
        return {
          ...current,
          blocks: current.blocks.filter((block) => block.id !== blockId),
        };
      });
    }
    setOperationError("");
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6 sm:px-6 md:px-8 md:py-10">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-sm font-medium text-muted-foreground">Planificación</p>
          <h1 className="font-heading text-3xl font-semibold tracking-tight">
            Calendario
          </h1>
          <p className="text-sm text-muted-foreground">
            Organiza tus tareas y eventos durante la semana.
          </p>
        </div>
        <CalendarBlockForm
          tasks={tasks}
          blocks={blocks}
          defaultDate={weekStart ?? ""}
          disabled={!weekStart || pending}
          onSaved={showSavedBlock}
        />
      </header>

      <section
        aria-label="Agenda semanal"
        className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-heading text-lg font-semibold">
            {weekStart ? formatWeekRange(weekStart) : "Cargando semana…"}
          </h2>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Semana anterior"
              disabled={!weekStart || pending}
              onClick={() => moveWeek(-1)}
            >
              <ChevronLeft aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!weekStart || pending}
              onClick={() =>
                setSelectedWeekStart(
                  localDate ? getWeekStart(localDate) : null,
                )
              }
            >
              Esta semana
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Semana siguiente"
              disabled={!weekStart || pending}
              onClick={() => moveWeek(1)}
            >
              <ChevronRight aria-hidden="true" />
            </Button>
          </div>
        </div>

        {overlapNotice.length > 0 && (
          <Alert>
            <AlertTriangle aria-hidden="true" />
            <AlertTitle>Bloque guardado con solapamiento</AlertTitle>
            <AlertDescription>
              <p>Coincide con estos bloques; ambos se conservaron:</p>
              <ul className="list-disc pl-4">
                {overlapNotice.map((block) => (
                  <li key={block.id}>
                    {block.title} ({formatCalendarTime(block.startsAtLocal)}–{formatCalendarTime(block.endsAtLocal)})
                  </li>
                ))}
              </ul>
            </AlertDescription>
          </Alert>
        )}

        {operationError && (
          <Alert variant="destructive">
            <AlertDescription>{operationError}</AlertDescription>
          </Alert>
        )}

        {loadError ? (
          <Alert variant="destructive">
            <AlertDescription>{loadError}</AlertDescription>
          </Alert>
        ) : !weekStart || pending ? (
          <p role="status" className="py-8 text-center text-sm text-muted-foreground">
            Cargando bloques del calendario…
          </p>
        ) : (
          <div>
            {weekDates.map((date, index) => {
              const dayBlocks = blocksByDate.get(date) ?? [];
              return (
                <section key={date} aria-labelledby={`calendar-day-${date}`}>
                  <div className="flex flex-col gap-3 py-5 first:pt-2 sm:flex-row sm:items-start">
                    <h3
                      id={`calendar-day-${date}`}
                      className="w-full shrink-0 font-medium sm:w-48"
                    >
                      {formatCalendarDay(date)}
                    </h3>
                    <div className="flex min-w-0 flex-1 flex-col gap-3">
                      {dayBlocks.length === 0 ? (
                        <p className="text-sm text-muted-foreground">
                          Sin bloques programados.
                        </p>
                      ) : (
                        <ul className="flex flex-col gap-3">
                          {dayBlocks.map((block) => (
                            <CalendarBlockItem
                              key={block.id}
                              block={block}
                              tasks={tasks}
                              blocks={blocks}
                              onSaved={showSavedBlock}
                              onDeleted={showDeletedBlock}
                              onError={setOperationError}
                            />
                          ))}
                        </ul>
                      )}
                      <CalendarBlockForm
                        tasks={tasks}
                        blocks={blocks}
                        defaultDate={date}
                        disabled={pending}
                        onSaved={showSavedBlock}
                      />
                    </div>
                  </div>
                  {index < weekDates.length - 1 && <Separator />}
                </section>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}

function CalendarBlockItem({
  block,
  tasks,
  blocks,
  onSaved,
  onDeleted,
  onError,
}: {
  block: CalendarBlock;
  tasks: CalendarTaskOption[];
  blocks: CalendarBlock[];
  onSaved: (result: Extract<CalendarMutationResult, { ok: true }>) => void;
  onDeleted: (blockId: string) => void;
  onError: (message: string) => void;
}) {
  const [pending, startTransition] = useTransition();
  const [deleteOpen, setDeleteOpen] = useState(false);

  function removeBlock() {
    startTransition(async () => {
      const result = await deleteCalendarBlock(block.id);
      if (!result.ok) {
        onError(result.message);
        return;
      }
      onDeleted(block.id);
      setDeleteOpen(false);
    });
  }

  return (
    <li
      className={cn(
        "flex min-w-0 flex-col gap-3 rounded-lg border border-transparent p-3 sm:flex-row sm:items-center sm:justify-between sm:p-4",
        block.type === "task"
          ? "bg-secondary text-secondary-foreground"
          : "bg-accent text-accent-foreground",
      )}
    >
      <div className="flex min-w-0 flex-col gap-1">
        <p className="break-words font-medium">{block.title}</p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <Badge variant="outline">
            {block.type === "task" ? "Tarea" : "Evento independiente"}
          </Badge>
          <span>
            {formatCalendarTime(block.startsAtLocal)}–{formatCalendarTime(block.endsAtLocal)}
          </span>
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2 self-end sm:self-auto">
        <CalendarBlockForm
          tasks={tasks}
          blocks={blocks}
          block={block}
          defaultDate={block.startsAtLocal.slice(0, 10)}
          disabled={pending}
          onSaved={onSaved}
        />
        <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
          <AlertDialogTrigger
            render={
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Eliminar ${block.title}`}
                disabled={pending}
              />
            }
          >
            <Trash2 aria-hidden="true" />
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>¿Eliminar este bloque?</AlertDialogTitle>
              <AlertDialogDescription>
                Se eliminará “{block.title}” del calendario. Esta acción no se puede deshacer.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                variant="destructive"
                disabled={pending}
                onClick={(event) => {
                  event.preventDefault();
                  removeBlock();
                }}
              >
                {pending ? "Eliminando…" : "Eliminar bloque"}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </li>
  );
}
