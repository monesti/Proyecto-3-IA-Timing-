"use client";

import { Button } from "@/components/ui/button";
import { Field, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import type { TaskLabel, TaskPriority } from "./validation";

export type TaskFilterState = {
  priority: TaskPriority | "all";
  dueDate: string;
  labelId: string;
};

const priorityOptions = [
  { value: "all", label: "Todas" },
  { value: "high", label: "Alta" },
  { value: "medium", label: "Media" },
  { value: "low", label: "Baja" },
];

export function TaskFilters({
  labels,
  filters,
  onChange,
  onClear,
}: {
  labels: TaskLabel[];
  filters: TaskFilterState;
  onChange: (next: TaskFilterState) => void;
  onClear: () => void;
}) {
  const labelOptions = [
    { value: "all", label: "Todas" },
    ...labels.map((label) => ({ value: label.id, label: label.name })),
  ];
  const hasFilters =
    filters.priority !== "all" || Boolean(filters.dueDate) || Boolean(filters.labelId);

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border bg-card p-4 sm:p-5">
      <FieldGroup className="grid gap-4 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="task-filter-priority">Prioridad</FieldLabel>
          <Select
            items={priorityOptions}
            value={filters.priority}
            onValueChange={(value) =>
              onChange({
                ...filters,
                priority: value === "high" || value === "medium" || value === "low"
                  ? value
                  : "all",
              })
            }
          >
            <SelectTrigger id="task-filter-priority" className="w-full">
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
        </Field>

        <Field>
          <FieldLabel htmlFor="task-filter-date">Fecha límite</FieldLabel>
          <Input
            id="task-filter-date"
            type="date"
            value={filters.dueDate}
            onChange={(event) =>
              onChange({ ...filters, dueDate: event.currentTarget.value })
            }
          />
        </Field>

        <Field>
          <FieldLabel htmlFor="task-filter-label">Etiqueta</FieldLabel>
          <Select
            items={labelOptions}
            value={filters.labelId || "all"}
            onValueChange={(value) =>
              onChange({
                ...filters,
                labelId: typeof value === "string" && value !== "all" ? value : "",
              })
            }
          >
            <SelectTrigger id="task-filter-label" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectGroup>
                {labelOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectGroup>
            </SelectContent>
          </Select>
        </Field>
      </FieldGroup>

      {hasFilters && (
        <div>
          <Button type="button" variant="outline" size="sm" onClick={onClear}>
            Limpiar filtros
          </Button>
        </div>
      )}
    </div>
  );
}
