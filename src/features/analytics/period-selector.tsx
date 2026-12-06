"use client";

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
import type { AnalyticsPeriod } from "./analytics";

export function PeriodSelector({
  period,
  disabled,
  onChange,
}: {
  period: AnalyticsPeriod | null;
  disabled: boolean;
  onChange: (period: AnalyticsPeriod) => void;
}) {
  return (
    <FieldGroup className="grid min-w-0 gap-4 sm:grid-cols-2">
      <Field>
        <FieldLabel htmlFor="analytics-period">Período</FieldLabel>
        <Select
          value={period?.kind ?? ""}
          disabled={disabled || !period}
          onValueChange={(value) => {
            if (period && (value === "day" || value === "week")) {
              onChange({ ...period, kind: value });
            }
          }}
        >
          <SelectTrigger id="analytics-period" className="w-full">
            <SelectValue placeholder="Selecciona un período" />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="day">Día</SelectItem>
              <SelectItem value="week">Semana</SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
      </Field>
      <Field>
        <FieldLabel htmlFor="analytics-date">Fecha local</FieldLabel>
        <Input
          id="analytics-date"
          type="date"
          value={period?.date ?? ""}
          disabled={disabled || !period}
          onChange={(event) => {
            if (period) {
              onChange({ ...period, date: event.currentTarget.value });
            }
          }}
        />
      </Field>
    </FieldGroup>
  );
}
