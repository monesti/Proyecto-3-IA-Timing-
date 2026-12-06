"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { Pencil, Plus } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { saveCalendarBlock } from "./actions";
import {
  toDateTimeLocalInput,
  validateCalendarBlockInput,
} from "./calendar-validation";
import { OverlapWarning } from "./overlap-warning";
import type {
  CalendarBlock,
  CalendarBlockErrors,
  CalendarBlockInput,
  CalendarBlockType,
  CalendarMutationResult,
  CalendarTaskOption,
} from "./types";

export function CalendarBlockForm({
  tasks,
  blocks,
  block,
  defaultDate,
  disabled = false,
  onSaved,
}: {
  tasks: CalendarTaskOption[];
  blocks: CalendarBlock[];
  block?: CalendarBlock;
  defaultDate: string;
  disabled?: boolean;
  onSaved: (result: Extract<CalendarMutationResult, { ok: true }>) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [type, setType] = useState<CalendarBlockType>("event");
  const [taskId, setTaskId] = useState("");
  const [title, setTitle] = useState("");
  const [startsAtLocal, setStartsAtLocal] = useState("");
  const [endsAtLocal, setEndsAtLocal] = useState("");
  const [errors, setErrors] = useState<CalendarBlockErrors>({});
  const [message, setMessage] = useState("");

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setType(block?.type ?? "event");
      setTaskId(block?.taskId ?? "");
      setTitle(block?.type === "event" ? block.title : "");
      setStartsAtLocal(
        block
          ? toDateTimeLocalInput(block.startsAtLocal)
          : `${defaultDate}T09:00`,
      );
      setEndsAtLocal(
        block
          ? toDateTimeLocalInput(block.endsAtLocal)
          : `${defaultDate}T10:00`,
      );
      setErrors({});
      setMessage("");
    }

    setOpen(nextOpen);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const selectedTask = tasks.find((task) => task.id === taskId);
    const input: CalendarBlockInput = {
      type,
      taskId: type === "task" ? taskId || null : null,
      title: type === "task" ? selectedTask?.title ?? "" : title,
      startsAtLocal,
      endsAtLocal,
    };
    const validationErrors = validateCalendarBlockInput(input);
    setErrors(validationErrors);
    setMessage("");

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    startTransition(async () => {
      const result = await saveCalendarBlock(input, block?.id);
      if (!result.ok) {
        setMessage(result.message);
        if (result.errors) {
          setErrors(result.errors);
        }
        return;
      }

      onSaved(result);
      setOpen(false);
    });
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger
        render={
          <Button
            type="button"
            variant={block ? "outline" : "default"}
            size={block ? "sm" : "default"}
            aria-label={block ? `Editar ${block.title}` : "Nuevo bloque"}
            disabled={disabled}
          />
        }
      >
        {block ? (
          <>
            <Pencil aria-hidden="true" data-icon="inline-start" />
            Editar
          </>
        ) : (
          <>
            <Plus aria-hidden="true" data-icon="inline-start" />
            Nuevo bloque
          </>
        )}
      </DialogTrigger>

      <DialogContent className="w-[calc(100%-2rem)] max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{block ? "Editar bloque" : "Nuevo bloque"}</DialogTitle>
          <DialogDescription>
            Añade una tarea al calendario o crea un evento independiente.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <FieldGroup>
            <Field data-invalid={Boolean(errors.type)}>
              <FieldLabel htmlFor={`${id}-type`}>Tipo de bloque</FieldLabel>
              <Select
                items={[
                  { value: "task", label: "Tarea" },
                  { value: "event", label: "Evento independiente" },
                ]}
                value={type}
                onValueChange={(value) => {
                  if (value === "task" || value === "event") {
                    setType(value);
                    setErrors((current) => ({ ...current, type: undefined }));
                  }
                }}
              >
                <SelectTrigger
                  id={`${id}-type`}
                  aria-invalid={Boolean(errors.type)}
                  className="w-full"
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    <SelectItem value="task">Tarea</SelectItem>
                    <SelectItem value="event">Evento independiente</SelectItem>
                  </SelectGroup>
                </SelectContent>
              </Select>
              {errors.type && <FieldError>{errors.type}</FieldError>}
            </Field>

            {type === "task" ? (
              <Field data-invalid={Boolean(errors.taskId)}>
                <FieldLabel htmlFor={`${id}-task`}>Tarea asociada</FieldLabel>
                <Select
                  items={tasks.map((task) => ({
                    value: task.id,
                    label: task.title,
                  }))}
                  value={taskId}
                  onValueChange={(value) => setTaskId(value ?? "")}
                >
                  <SelectTrigger
                    id={`${id}-task`}
                    aria-invalid={Boolean(errors.taskId)}
                    className="w-full"
                  >
                    <SelectValue placeholder="Selecciona una tarea" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {tasks.map((task) => (
                        <SelectItem key={task.id} value={task.id}>
                          {task.title}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                {tasks.length === 0 && (
                  <FieldDescription>
                    Primero crea una tarea para añadirla al calendario.
                  </FieldDescription>
                )}
                {errors.taskId && <FieldError>{errors.taskId}</FieldError>}
              </Field>
            ) : (
              <Field data-invalid={Boolean(errors.title)}>
                <FieldLabel htmlFor={`${id}-title`}>Nombre del evento</FieldLabel>
                <Input
                  id={`${id}-title`}
                  value={title}
                  onChange={(event) => setTitle(event.currentTarget.value)}
                  aria-invalid={Boolean(errors.title)}
                  maxLength={160}
                  autoFocus
                />
                {errors.title && <FieldError>{errors.title}</FieldError>}
              </Field>
            )}

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.startsAtLocal)}>
                <FieldLabel htmlFor={`${id}-start`}>Fecha y hora de inicio</FieldLabel>
                <Input
                  id={`${id}-start`}
                  type="datetime-local"
                  value={startsAtLocal}
                  onChange={(event) =>
                    setStartsAtLocal(event.currentTarget.value)
                  }
                  aria-invalid={Boolean(errors.startsAtLocal)}
                />
                {errors.startsAtLocal && (
                  <FieldError>{errors.startsAtLocal}</FieldError>
                )}
              </Field>
              <Field data-invalid={Boolean(errors.endsAtLocal)}>
                <FieldLabel htmlFor={`${id}-end`}>Fecha y hora de fin</FieldLabel>
                <Input
                  id={`${id}-end`}
                  type="datetime-local"
                  value={endsAtLocal}
                  onChange={(event) => setEndsAtLocal(event.currentTarget.value)}
                  aria-invalid={Boolean(errors.endsAtLocal)}
                />
                {errors.endsAtLocal && (
                  <FieldError>{errors.endsAtLocal}</FieldError>
                )}
              </Field>
            </div>
            <FieldDescription>
              Las horas se guardan en la hora local del calendario.
            </FieldDescription>
          </FieldGroup>

          <OverlapWarning
            input={{ startsAtLocal, endsAtLocal }}
            blocks={blocks}
            ignoredBlockId={block?.id}
          />

          {message && (
            <Alert variant="destructive">
              <AlertDescription>{message}</AlertDescription>
            </Alert>
          )}

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={pending}
            >
              Cancelar
            </Button>
            <Button
              type="submit"
              disabled={pending || (type === "task" && tasks.length === 0)}
            >
              {pending ? "Guardando…" : block ? "Guardar cambios" : "Crear bloque"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
