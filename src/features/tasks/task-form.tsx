"use client";

import { useId, useState, useTransition, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, X } from "lucide-react";

import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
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
import { saveTaskAction, type TaskActionResult } from "./actions";
import {
  isTaskPriority,
  normalizeLabels,
  validateTaskInput,
  type TaskLabel,
  type TaskPriority,
  type TaskRecord,
  type TaskValidationErrors,
} from "./validation";

const priorityOptions = [
  { value: "high", label: "Alta" },
  { value: "medium", label: "Media" },
  { value: "low", label: "Baja" },
];

export function TaskForm({
  labels,
  task,
  className,
  variant = "default",
  size = "lg",
}: {
  labels: TaskLabel[];
  task?: TaskRecord;
  className?: string;
  variant?: "default" | "outline" | "secondary" | "ghost" | "destructive" | "link";
  size?: "default" | "sm" | "lg" | "icon" | "icon-sm";
}) {
  const router = useRouter();
  const formId = useId();
  const [open, setOpen] = useState(false);
  const [pending, startTransition] = useTransition();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [estimatedMinutes, setEstimatedMinutes] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [startsAtLocal, setStartsAtLocal] = useState("");
  const [labelInput, setLabelInput] = useState("");
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [errors, setErrors] = useState<TaskValidationErrors>({});
  const [actionResult, setActionResult] = useState<TaskActionResult | null>(null);
  const [successMessage, setSuccessMessage] = useState("");

  function handleOpenChange(nextOpen: boolean) {
    if (nextOpen) {
      setTitle(task?.title ?? "");
      setPriority(task?.priority ?? "medium");
      setEstimatedMinutes(
        task ? String(task.estimatedMinutes) : "",
      );
      setDueDate(task?.dueDate ?? "");
      setStartsAtLocal("");
      setSelectedLabels(task?.labels.map((label) => label.name) ?? []);
      setLabelInput("");
      setErrors({});
      setActionResult(null);
      setSuccessMessage("");
    }

    setOpen(nextOpen);
  }

  function addLabel(value = labelInput) {
    const nextLabel = value.trim();
    if (!nextLabel) {
      return;
    }

    setSelectedLabels((current) => normalizeLabels([...current, nextLabel]));
    setLabelInput("");
  }

  function removeLabel(labelToRemove: string) {
    setSelectedLabels((current) =>
      current.filter((label) => label.toLowerCase() !== labelToRemove.toLowerCase()),
    );
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;
    const formData = new FormData(form);
    const rawPriority = String(formData.get("priority") ?? "");
    const input = {
      title: String(formData.get("title") ?? ""),
      priority: rawPriority,
      estimatedMinutes: String(formData.get("estimatedMinutes") ?? ""),
      dueDate: String(formData.get("dueDate") ?? ""),
      startsAtLocal: String(formData.get("startsAtLocal") ?? ""),
      labels: selectedLabels,
    };
    const validationErrors = validateTaskInput(input);
    setErrors(validationErrors);
    setActionResult(null);

    if (Object.keys(validationErrors).length > 0 || !isTaskPriority(rawPriority)) {
      return;
    }

    formData.delete("labels");
    selectedLabels.forEach((label) => formData.append("labels", label));

    startTransition(async () => {
      const result = await saveTaskAction(formData);
      setActionResult(result);

      if (result.ok) {
        setSuccessMessage(result.message);
        setOpen(false);
        router.refresh();
      } else if (result.errors) {
        setErrors(result.errors);
      }
    });
  }

  return (
    <>
      <Dialog open={open} onOpenChange={handleOpenChange}>
        <DialogTrigger
          render={
            <Button
              type="button"
              variant={variant}
              size={size}
              className={className}
              aria-label={task ? `Editar ${task.title}` : "Nueva tarea"}
            />
          }
        >
          {task ? (
            <>
              <Pencil aria-hidden="true" data-icon="inline-start" />
              Editar
            </>
          ) : (
            <>
              <Plus aria-hidden="true" data-icon="inline-start" />
              Nueva tarea
            </>
          )}
        </DialogTrigger>

        <DialogContent className="w-[calc(100%-2rem)] max-h-[calc(100svh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{task ? "Editar tarea" : "Nueva tarea"}</DialogTitle>
          <DialogDescription>
            Define el título, la prioridad y el tiempo que estimas necesitar.
          </DialogDescription>
        </DialogHeader>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="flex flex-col gap-5"
        >
          {task && <input type="hidden" name="taskId" value={task.id} />}

          <FieldGroup>
            <Field data-invalid={Boolean(errors.title)}>
              <FieldLabel htmlFor={`${formId}-title`}>Título</FieldLabel>
              <Input
                id={`${formId}-title`}
                name="title"
                value={title}
                onChange={(event) => setTitle(event.currentTarget.value)}
                aria-invalid={Boolean(errors.title)}
                aria-describedby={errors.title ? `${formId}-title-error` : undefined}
                autoFocus
              />
              {errors.title && (
                <FieldError id={`${formId}-title-error`}>
                  {errors.title}
                </FieldError>
              )}
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field data-invalid={Boolean(errors.priority)}>
                <FieldLabel htmlFor={`${formId}-priority`}>Prioridad</FieldLabel>
                <Select
                  items={priorityOptions}
                  value={priority}
                  onValueChange={(value) => {
                    if (value === "high" || value === "medium" || value === "low") {
                      setPriority(value);
                    }
                  }}
                >
                  <SelectTrigger
                    id={`${formId}-priority`}
                    aria-invalid={Boolean(errors.priority)}
                    className="w-full"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectGroup>
                      {priorityOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectGroup>
                  </SelectContent>
                </Select>
                <input type="hidden" name="priority" value={priority} />
                {errors.priority && (
                  <FieldError id={`${formId}-priority-error`}>
                    {errors.priority}
                  </FieldError>
                )}
              </Field>

              <Field data-invalid={Boolean(errors.estimatedMinutes)}>
                <FieldLabel htmlFor={`${formId}-estimate`}>
                  Estimación (minutos)
                </FieldLabel>
                <Input
                  id={`${formId}-estimate`}
                  name="estimatedMinutes"
                  type="number"
                  inputMode="numeric"
                  min="1"
                  step="1"
                  value={estimatedMinutes}
                  onChange={(event) =>
                    setEstimatedMinutes(event.currentTarget.value)
                  }
                  aria-invalid={Boolean(errors.estimatedMinutes)}
                  aria-describedby={
                    errors.estimatedMinutes
                      ? `${formId}-estimate-error`
                      : `${formId}-estimate-description`
                  }
                />
                <FieldDescription id={`${formId}-estimate-description`}>
                  Escribe un número entero mayor que 0.
                </FieldDescription>
                {errors.estimatedMinutes && (
                  <FieldError id={`${formId}-estimate-error`}>
                    {errors.estimatedMinutes}
                  </FieldError>
                )}
              </Field>
            </div>

            <Field data-invalid={Boolean(errors.dueDate)}>
              <FieldLabel htmlFor={`${formId}-due-date`}>
                Fecha límite <span className="font-normal text-muted-foreground">(opcional)</span>
              </FieldLabel>
              <Input
                id={`${formId}-due-date`}
                name="dueDate"
                type="date"
                value={dueDate}
                onChange={(event) => setDueDate(event.currentTarget.value)}
                aria-invalid={Boolean(errors.dueDate)}
                aria-describedby={errors.dueDate ? `${formId}-due-error` : undefined}
              />
              {errors.dueDate && (
                <FieldError id={`${formId}-due-error`}>
                  {errors.dueDate}
                </FieldError>
              )}
            </Field>

            {!task && (
              <Field data-invalid={Boolean(errors.startsAtLocal)}>
                <FieldLabel htmlFor={`${formId}-starts-at-local`}>
                  Fecha y hora de inicio{" "}
                  <span className="font-normal text-muted-foreground">
                    (opcional)
                  </span>
                </FieldLabel>
                <Input
                  id={`${formId}-starts-at-local`}
                  name="startsAtLocal"
                  type="datetime-local"
                  value={startsAtLocal}
                  onChange={(event) =>
                    setStartsAtLocal(event.currentTarget.value)
                  }
                  aria-invalid={Boolean(errors.startsAtLocal)}
                  aria-describedby={
                    errors.startsAtLocal
                      ? `${formId}-starts-at-local-error`
                      : `${formId}-starts-at-local-description`
                  }
                />
                <FieldDescription id={`${formId}-starts-at-local-description`}>
                  Se añadirá al Calendario y su fin se calculará con la
                  estimación.
                </FieldDescription>
                {errors.startsAtLocal && (
                  <FieldError id={`${formId}-starts-at-local-error`}>
                    {errors.startsAtLocal}
                  </FieldError>
                )}
              </Field>
            )}

            <Field>
              <FieldLabel htmlFor={`${formId}-label-input`}>Etiquetas</FieldLabel>
              <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
                <Input
                  id={`${formId}-label-input`}
                  value={labelInput}
                  onChange={(event) => setLabelInput(event.currentTarget.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addLabel();
                    }
                  }}
                  placeholder="Escribe una etiqueta"
                />
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => addLabel()}
                >
                  Añadir
                </Button>
              </div>
              <FieldDescription>
                Puedes reutilizar una etiqueta guardada o escribir una nueva.
              </FieldDescription>

              {labels.length > 0 && (
                <div className="flex flex-wrap gap-2" aria-label="Etiquetas guardadas">
                  {labels
                    .filter(
                      (label) =>
                        !selectedLabels.some(
                          (selected) =>
                            selected.toLowerCase() === label.name.toLowerCase(),
                        ),
                    )
                    .map((label) => (
                      <Button
                        key={label.id}
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => addLabel(label.name)}
                      >
                        {label.name}
                      </Button>
                    ))}
                </div>
              )}

              {selectedLabels.length > 0 && (
                <div className="flex flex-wrap gap-2" aria-label="Etiquetas de la tarea">
                  {selectedLabels.map((label) => (
                    <Badge
                      key={label.toLowerCase()}
                      variant="secondary"
                      className="h-7 gap-1.5 rounded-full"
                    >
                      {label}
                      <button
                        type="button"
                        aria-label={`Quitar etiqueta ${label}`}
                        className="rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                        onClick={() => removeLabel(label)}
                      >
                        <X aria-hidden="true" className="size-3" />
                      </button>
                    </Badge>
                  ))}
                </div>
              )}

              {selectedLabels.map((label) => (
                <input
                  key={label.toLowerCase()}
                  type="hidden"
                  name="labels"
                  value={label}
                />
              ))}
            </Field>
          </FieldGroup>

          {actionResult && !actionResult.ok && !actionResult.errors && (
            <Alert variant="destructive">
              <AlertDescription>{actionResult.message}</AlertDescription>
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
            <Button type="submit" size="lg" disabled={pending}>
              {pending
                ? "Guardando…"
                : task
                  ? "Guardar cambios"
                  : "Crear tarea"}
            </Button>
          </div>
        </form>
        </DialogContent>
      </Dialog>
      {successMessage && (
        <p
          role="status"
          className="mt-2 text-center text-sm text-muted-foreground sm:text-left"
        >
          {successMessage}
        </p>
      )}
    </>
  );
}
